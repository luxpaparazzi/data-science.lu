// Module worker for the ROC interaction. It implements the message protocol of the supplied
// roc/controller.mjs pythonRunner on the host's pinned Pyodide release. The supplied listing only
// imports plotly.io to call pio.show(), so a stub captures that figure instead of installing Plotly.
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs";

const capture = `
import sys, types
_atlas_capture = types.SimpleNamespace(figure=None)
def _atlas_show(fig, *args, **kwargs):
    if hasattr(fig, "to_plotly_json"):
        fig = fig.to_plotly_json()
    _atlas_capture.figure = fig
_plotly = sys.modules.get("plotly") or types.ModuleType("plotly")
_plotly_io = types.ModuleType("plotly.io")
_plotly_io.show = _atlas_show
_plotly.io = _plotly_io
sys.modules["plotly"] = _plotly
sys.modules["plotly.io"] = _plotly_io
`;

let pyodide;
let shared;

async function engine() {
  if (!pyodide) {
    pyodide = await loadPyodide();
    pyodide.runPython(capture);
  }
  return pyodide;
}

function figure(py) {
  const json = py.runPython(
    "import json\n_fig = _atlas_capture.figure\n_atlas_capture.figure = None\njson.dumps(_fig) if _fig is not None else ''",
  );
  if (!json) throw new Error("The Python listing did not call pio.show().");
  return JSON.parse(json);
}

self.onmessage = async ({ data }) => {
  const { id, key, value, edited, code, source } = data;
  try {
    const py = await engine();
    if (source) py.FS.writeFile(`${key}.json`, JSON.stringify(source));
    if (edited) {
      const scope = py.globals.get("dict")();
      try {
        py.runPython(edited, { globals: scope });
      } finally {
        scope.destroy();
      }
    } else {
      if (!shared) {
        shared = py.globals.get("dict")();
        py.runPython(code.setup, { globals: shared });
      }
      py.runPython(code.code.replace("VALUE", String(Number(value))), { globals: shared });
    }
    self.postMessage({ id, fig: figure(py) });
  } catch (error) {
    self.postMessage({ id, error: String(error?.message || error) });
  }
};
