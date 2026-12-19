export async function executePython(ready, code) {
  const stdout = [];
  const stderr = [];
  let globals;
  let pyodide;
  try {
    pyodide = await ready;
    pyodide.setStdout({ batched: (line) => stdout.push(line) });
    pyodide.setStderr({ batched: (line) => {
      if (line !== "Matplotlib is building the font cache; this may take a moment.") stderr.push(line);
    } });
    await pyodide.loadPackagesFromImports(code);
    pyodide.runPython('import os, warnings\nos.environ["MPLBACKEND"] = "Agg"\nwarnings.filterwarnings("ignore", message="FigureCanvasAgg is non-interactive, and thus cannot be shown", category=UserWarning)');
    globals = pyodide.runPython("{}");
    globals.set("__atlas_source__", code);
    const needsSeaborn = pyodide.runPython(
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
    return { stdout, stderr, value, figures };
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
    if (globals) globals.destroy();
  }
}
