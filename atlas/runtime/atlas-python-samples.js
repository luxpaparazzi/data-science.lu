export function needsSampleFiles(code) {
  return /sample_data\//i.test(code);
}

export function installSampleFiles(pyodide, globals, files, code) {
  if (!files) throw new Error("Sample files could not be loaded");
  const directory = `${pyodide.FS.cwd()}/sample_data`;
  pyodide.FS.mkdirTree(directory);
  for (const [name, bytes] of Object.entries(files)) {
    if (!/^[a-zA-Z0-9_.-]+$/.test(name)) throw new Error(`Invalid sample file name: ${name}`);
    pyodide.FS.writeFile(`${directory}/${name}`, bytes);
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
