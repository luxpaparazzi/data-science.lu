async function boot(encoded) {
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const url = URL.createObjectURL(
    new Blob([await new Response(stream).arrayBuffer()], {
      type: "text/javascript",
    }),
  );
  try {
    importScripts(url);
  } finally {
    URL.revokeObjectURL(url);
  }
  return self.startPython();
}
const cache = {},
  prep = {},
  jsJobs = {},
  reads = {};
let python;
async function execute(d) {
  const { key, lang, i, value, source, engine, code } = d;
  if (source) {
    cache[key] = source;
    reads[key] = (reads[key] || 0) + 1;
  }
  const data = cache[key];
  let fig;
  if (lang === "py") {
    if (!python) {
      python = boot(engine);
      const py = await python;
      py.runPython(`import sys, types, json
from js import Object
def _show(figure, **kwargs):
    global _atlas_figure
    _atlas_figure = figure
package = types.ModuleType("plotly")
package.io = types.ModuleType("plotly.io")
package.io.show = _show
sys.modules["plotly"] = package
sys.modules["plotly.io"] = package.io
_atlas_cache = {}
_read_json = json.load
def _load(file, *args, **kwargs):
    if file.name in _atlas_cache and not args and not kwargs:
        return _atlas_cache[file.name]
    return _read_json(file, *args, **kwargs)
json.load = _load`);
    }
    const py = await python;
    if (!prep[key]) {
      py.FS.writeFile(key + ".json", JSON.stringify(data));
      self.inputData = data;
      py.runPython(
        'from js import inputData\n_atlas_cache["' +
          key +
          '.json"] = inputData.to_py()',
      );
      prep[key] = true;
    }
    if (!prep[i]) {
      const ns = py.runPython("dict()");
      if (!d.edited) py.runPython(code.setup, { globals: ns });
      prep[i] = ns;
    }
    py.runPython("_atlas_figure = None");
    py.runPython(d.edited || code.code.replace("VALUE", String(value)), {
      globals: prep[i],
    });
    fig = JSON.parse(py.runPython("json.dumps(_atlas_figure)"));
  } else {
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    const show = (_, traces, layout) => {
      fig = { data: traces, layout };
    };
    const localFile = async (path) => {
      if (path !== "./" + key + ".json" && path !== key + ".json")
        throw Error("Use the named project file.");
      return { ok: true, json: async () => data };
    };
    if (d.edited) {
      await new AsyncFunction("Plotly", "fetch", d.edited)(
        { newPlot: show },
        localFile,
      );
    } else {
      if (!jsJobs[i]) {
        const compile = new AsyncFunction(
          "fetch",
          code.setup + "\nreturn (VALUE, Plotly)=>{\n" + code.code + "\n}",
        );
        jsJobs[i] = await compile(localFile);
      }
      jsJobs[i](value, { newPlot: show });
    }
  }
  if (!Array.isArray(fig?.data))
    throw Error("Include the Plotly display command in the example.");
  return { fig, reads };
}
let queue = Promise.resolve();
onmessage = (e) => {
  const d = e.data;
  queue = queue
    .then(() => execute(d))
    .then((info) => postMessage({ ...info, id: d.id }))
    .catch((error) => postMessage({ id: d.id, error: String(error) }));
};
