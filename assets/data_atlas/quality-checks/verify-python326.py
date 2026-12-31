"""Run three catalogue examples with a local Pyodide distribution and Chromium."""
import argparse
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("distribution", type=Path)
dist = parser.parse_args().distribution.resolve(strict=True)
assert (dist / "pyodide.js").is_file()
catalogue = json.loads((root / "atlas-content.json").read_bytes())

def examples(node):
    if isinstance(node, list):
        for item in node:
            yield from examples(item)
    elif isinstance(node, dict):
        if "share_lesson" in node:
            yield from node.get("examples", [])
        else:
            for child in node.values():
                yield from examples(child)

records = {e["id"]: e for e in examples(catalogue["chapters"])}
worker = """
onmessage = async ({data}) => {
  try {
    importScripts(data.url + 'pyodide.js');
    const py = await loadPyodide({indexURL:data.url});
    if (py.version !== data.version) throw Error(py.version);
    for (const test of data.tests) {
      const output = [];
      if (test.packages.length) await py.loadPackage(test.packages);
      for (const [name, text] of test.files) py.FS.writeFile(name, text);
      py.setStdout({batched: line => output.push(line)});
      py.runPython('__file__ = "example.py"');
      py.runPython(test.code);
      if (output.join("\\n").trim() !== test.expected.trim()) throw Error(test.id + JSON.stringify(output));
    }
    postMessage("PASS");
  } catch (error) { postMessage(String(error)); }
}
"""
tests = []
for key in ["raspberry_pi-sample-35", "iot_data_pipelines-sample-30", "iot_data_pipelines-sample-29"]:
    example = records[key]
    assert example["browser_runnable"] and not example["browser_blockers"]
    inputs = []
    for item in example["required_files"]:
        path = (root / item["path"]).resolve(strict=True)
        assert path.is_relative_to(root)
        inputs.append([path.name, path.read_text(encoding="utf-8")])
    tests.append(dict(id=key, files=inputs, packages=example["required_packages"],
                      code=example["setup"]+"\n"+example["code"], expected=example["saved_text"]))

with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(dist))) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            page = browser.new_page()
            url = f"http://127.0.0.1:{server.server_port}/"
            page.goto(url)
            result = page.evaluate("""({worker, data}) => new Promise((resolve,reject) => {
              const w = new Worker(URL.createObjectURL(new Blob([worker], {type:'text/javascript'})));
              w.onmessage = event => { w.terminate(); resolve(event.data); };
              w.onerror = event => reject(Error(event.message));
              w.postMessage(data);
              setTimeout(() => reject(Error('Worker timeout')), 90000);
            })""", dict(worker=worker, data=dict(url=url,tests=tests,version=catalogue["python_browser_runtime"]["version"])))
            browser.close()
            assert result == "PASS", result
            print("PASS", [test["id"] for test in tests])
    finally:
        server.shutdown()
