// Private HTTP reader only. Reuse the Atlas worker's file mapping, isolated scope and figure capture.
let engine;
const extra=new Set();
self.onmessage=async({data})=>{
 try{
  if(!engine){
   const indexURL='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
   importScripts(indexURL+'pyodide.js');
   engine=await loadPyodide({indexURL});
  }
  self.postMessage({ready:true,loaded:[...Object.keys(engine.loadedPackages),...extra]});
  const files={};
  for(const {path} of data.files){
   if(!/^(sample_data|Demo-Luxembourg-Population\/data)\/[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..'))throw Error('Invalid sample path');
   const r=await fetch('../'+path);
   if(!r.ok)throw Error('Missing input '+path);
   files[path.replace(/^sample_data\//,'')]=new Uint8Array(await r.arrayBuffer());
  }
  const msg=await executePython(engine,data.code,files,data.files,data.packages);
  msg.result=[...msg.stdout,...msg.stderr,msg.value].filter(x=>x!=='').join('\n');
  self.postMessage(msg);
 }catch(error){self.postMessage({error:error.message||String(error),loadFailed:!engine})}
};
function needsSampleFiles(code, requiredFiles = []) {
  return requiredFiles.length > 0 || /(?:sample_data\/|Demo-Luxembourg-Population\/data\/)/i.test(code);
}

function validName(name) {
  return name.split("/").every((part) => /^[a-zA-Z0-9_.-]+$/.test(part) && part !== "." && part !== "..");
}

const demoPrefix = "Demo-Luxembourg-Population/data/";

function sampleFileNames(code, requiredFiles, available, includeAllFiles = false) {
  const names = new Set();
  for (const file of requiredFiles || []) {
    const name = file.path.startsWith("sample_data/") ? file.path.slice("sample_data/".length)
      : file.path.startsWith(demoPrefix) ? file.path : "";
    if (!validName(name)) throw new Error(`Invalid sample file path: ${file.path}`);
    names.add(name);
  }
  for (const match of code.matchAll(/sample_data\/([a-zA-Z0-9_./-]+)/gi)) {
    if (available.includes(match[1])) names.add(match[1]);
  }
  for (const match of code.matchAll(/Demo-Luxembourg-Population\/data\/[a-zA-Z0-9_./-]+/g)) {
    if (available.includes(match[0])) names.add(match[0]);
  }
  if ((includeAllFiles || !requiredFiles?.length) && needsSampleFiles(code, requiredFiles)) {
    for (const name of available) names.add(name);
  }
  for (const name of names) {
    if (!validName(name) || !available.includes(name)) {
      throw new Error(`Sample file is not available: ${name}`);
    }
  }
  return [...names];
}

function installSampleFiles(pyodide, globals, files, code) {
  if (!files) throw new Error("Sample files could not be loaded");
  const directory = `${pyodide.FS.cwd()}/sample_data`;
  pyodide.FS.mkdirTree(directory);
  for (const [name, bytes] of Object.entries(files)) {
    if (!validName(name)) throw new Error(`Invalid sample file name: ${name}`);
    const target = name.startsWith(demoPrefix) ? `${pyodide.FS.cwd()}/${name}` : `${directory}/${name}`;
    const parent = name.lastIndexOf("/");
    if (parent !== -1) pyodide.FS.mkdirTree(target.slice(0, target.lastIndexOf("/")));
    pyodide.FS.writeFile(target, bytes);
  }
  if (!/https?:\/\/www\.data-science\.lu\/sample_data\//i.test(code)) return false;
  globals.set("__atlas_sample_dir__", directory);
  globals.set("__atlas_use_requests__", /\brequests\b/.test(code));
  pyodide.runPython(`
import io as _atlas_io
import os as _atlas_os
import urllib.request as _atlas_urllib
import urllib.error as _atlas_urlerror
from urllib.parse import urlparse as _atlas_parse
from email.message import Message as _AtlasHeaders

def _atlas_path(url):
    value = getattr(url, "full_url", url)
    parsed = _atlas_parse(value)
    prefix = "/sample_data/"
    if parsed.scheme not in ("http", "https") or parsed.hostname != "www.data-science.lu" or not parsed.path.startswith(prefix):
        return None
    name = parsed.path[len(prefix):]
    if not name or _atlas_os.path.basename(name) != name:
        raise ValueError("Invalid sample file path")
    return _atlas_os.path.join(__atlas_sample_dir__, name)

class _AtlasResponse(_atlas_io.BytesIO):
    def __init__(self, data, url):
        super().__init__(data)
        self.headers = _AtlasHeaders()
        self.status = 200
        self.url = url
    def getcode(self):
        return self.status
    def geturl(self):
        return self.url

_atlas_original_urlopen = _atlas_urllib.urlopen
def _atlas_urlopen(url, *args, **kwargs):
    path = _atlas_path(url)
    if path is None:
        return _atlas_original_urlopen(url, *args, **kwargs)
    try:
        with open(path, "rb") as source:
            return _AtlasResponse(source.read(), getattr(url, "full_url", url))
    except FileNotFoundError:
        raise _atlas_urlerror.HTTPError(str(url), 404, "Sample file not found", {}, None)
_atlas_urllib.urlopen = _atlas_urlopen

if __atlas_use_requests__:
    import requests as _atlas_requests
    _atlas_original_get = _atlas_requests.get
    def _atlas_get(url, *args, **kwargs):
        path = _atlas_path(url)
        if path is None:
            return _atlas_original_get(url, *args, **kwargs)
        response = _atlas_requests.Response()
        response.url = url
        try:
            with open(path, "rb") as source:
                response._content = source.read()
            response.status_code = 200
        except FileNotFoundError:
            response._content = b"Sample file not found"
            response.status_code = 404
        return response
    _atlas_requests.get = _atlas_get

def __atlas_restore_sample_network():
    _atlas_urllib.urlopen = _atlas_original_urlopen
    if __atlas_use_requests__:
        _atlas_requests.get = _atlas_original_get
`, { globals });
  return true;
}

async function executePython(ready, code, sampleFiles, requiredFiles = [], requiredPackages = []) {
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
      if(!extra.has("plotly"))await pyodide.runPythonAsync('import micropip\nawait micropip.install(["tenacity==9.0.0", "plotly==5.24.1"], deps=False)');extra.add('plotly');
    }
    pyodide.runPython('import os, warnings\nos.environ["MPLBACKEND"] = "Agg"\nwarnings.filterwarnings("ignore", message="FigureCanvasAgg is non-interactive, and thus cannot be shown", category=UserWarning)');
    globals = pyodide.runPython("{}");
    globals.set("__name__", "__main__");
    if (needsSampleFiles(code, requiredFiles)) {
      restoreSampleNetwork = installSampleFiles(pyodide, globals, sampleFiles, code);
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
      if(!extra.has('seaborn'))await pyodide.runPythonAsync('import micropip\nawait micropip.install(["seaborn==0.13.2"], deps=False)');extra.add('seaborn');
    }
    if (needsMatplotlib) {
      pyodide.runPython('import matplotlib\nmatplotlib.rcdefaults()\nmatplotlib.rcParams["figure.figsize"] = (4, 2.4)\nmatplotlib.rcParams["figure.autolayout"] = True');
    }
    self.postMessage({ready:true,loaded:[...Object.keys(pyodide.loadedPackages),...extra]});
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
