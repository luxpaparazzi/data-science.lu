import { installSampleFiles, needsSampleFiles } from "./atlas-python-samples.js";

export async function executePython(ready, code, sampleFiles, requiredFiles = [], requiredPackages = [], onPackagesReady = () => {}) {
  const stdout = [];
  const stderr = [];
  let globals;
  let pyodide;
  let restoreSampleNetwork = false;
  let restorePlotly = false;
  try {
    pyodide = await ready;
    pyodide.setStdout({ batched: (line) => stdout.push(line) });
    pyodide.setStderr({ batched: (line) => {
      if (line !== "Matplotlib is building the font cache; this may take a moment.") stderr.push(line);
    } });
    const bundledPackages = requiredPackages.filter((name) => name !== "plotly" && name !== "seaborn");
    if (bundledPackages.length) await pyodide.loadPackage(bundledPackages);
    await pyodide.loadPackagesFromImports(code);
    if (/\b(?:read_parquet|to_parquet)\s*\(/.test(code)) {
      await pyodide.loadPackage("pyarrow");
    }
    if (requiredPackages.includes("plotly") || /\b(?:import plotly|from plotly)\b/.test(code)) {
      await pyodide.loadPackage(["micropip", "pandas"]);
      await pyodide.runPythonAsync('import micropip\nawait micropip.install("plotly==5.24.1")');
    }
    pyodide.runPython('import os, warnings\nos.environ["MPLBACKEND"] = "Agg"\nwarnings.filterwarnings("ignore", message="FigureCanvasAgg is non-interactive, and thus cannot be shown", category=UserWarning)');
    globals = pyodide.runPython("{}");
    globals.set("__name__", "__main__");
    if (needsSampleFiles(code, requiredFiles)) {
      restoreSampleNetwork = installSampleFiles(pyodide, globals, sampleFiles, code);
    }
    if (requiredFiles.length) {
      // Catalogue scripts may locate their companion files with Path(__file__); the script sits beside the first declared file.
      const staged = `${pyodide.FS.cwd()}/${requiredFiles[0].path}`;
      globals.set("__file__", `${staged.slice(0, staged.lastIndexOf("/"))}/example.py`);
    }
    if (/\b(?:import plotly|from plotly)\b/.test(code)) {
      pyodide.runPython(`
import plotly.basedatatypes as __atlas_plotly_module__
__atlas_plotly_figures__ = []
__atlas_plotly_show__ = __atlas_plotly_module__.BaseFigure.show
def __atlas_capture_plotly__(figure, *args, **kwargs):
    __atlas_plotly_figures__.append(figure.to_json())
__atlas_plotly_module__.BaseFigure.show = __atlas_capture_plotly__
`, { globals });
      restorePlotly = true;
    }
    globals.set("__atlas_source__", code);
    const needsSeaborn = requiredPackages.includes("seaborn") || pyodide.runPython(
      '"seaborn" in __import__("pyodide.code", fromlist=["find_imports"]).find_imports(__atlas_source__)',
      { globals },
    );
    const needsMatplotlib = needsSeaborn || pyodide.runPython(
      '"matplotlib" in __import__("pyodide.code", fromlist=["find_imports"]).find_imports(__atlas_source__)',
      { globals },
    );
    globals.delete("__atlas_source__");
    if (needsSeaborn) {
      await pyodide.loadPackage("micropip");
      await pyodide.runPythonAsync('import micropip\nawait micropip.install("seaborn==0.13.2")');
    }
    onPackagesReady([...new Set([...Object.keys(pyodide.loadedPackages || {}), ...requiredPackages])]);
    if (needsMatplotlib) {
      pyodide.runPython('import matplotlib\nmatplotlib.rcdefaults()\nmatplotlib.rcParams["figure.figsize"] = (4, 2.4)\nmatplotlib.rcParams["figure.autolayout"] = True');
    }
    stdout.length = 0;
    const result = await pyodide.runPythonAsync(code, { globals });
    let value = "";
    if (result !== undefined && result !== null) {
      value = String(result);
      if (typeof result === "object" && typeof result.destroy === "function") result.destroy();
    }
    const figures = JSON.parse(pyodide.runPython(`
import base64, io, json, sys
images = []
if "matplotlib.pyplot" in sys.modules:
    pyplot = sys.modules["matplotlib.pyplot"]
    for number in pyplot.get_fignums():
        buffer = io.BytesIO()
        pyplot.figure(number).savefig(buffer, format="png", bbox_inches="tight")
        images.append(base64.b64encode(buffer.getvalue()).decode("ascii"))
    pyplot.close("all")
json.dumps(images)
`));
    const interactiveFigures = restorePlotly
      ? JSON.parse(pyodide.runPython('__import__("json").dumps(__atlas_plotly_figures__)', { globals }))
      : [];
    return { stdout, stderr, value, figures, interactiveFigures };
  } catch (error) {
    if (pyodide) {
      try {
        pyodide.runPython('import sys\nif "matplotlib.pyplot" in sys.modules:\n    sys.modules["matplotlib.pyplot"].close("all")');
      } catch (cleanupError) {
        stderr.push(`Could not clean up figures: ${cleanupError}`);
      }
    }
    return { stdout, stderr, value: "", figures: [], error: String(error) };
  } finally {
    if (restoreSampleNetwork) {
      pyodide.runPython("__atlas_restore_sample_network()", { globals });
    }
    if (restorePlotly) {
      pyodide.runPython("__atlas_plotly_module__.BaseFigure.show = __atlas_plotly_show__", { globals });
    }
    if (globals) globals.destroy();
  }
}
