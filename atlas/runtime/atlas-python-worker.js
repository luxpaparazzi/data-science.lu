import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs";
import { executePython } from "./atlas-python-runtime.js";
import { needsSampleFiles } from "./atlas-python-samples.js";

const ready = loadPyodide();
let sampleFiles;

self.onmessage = async ({ data: { code } }) => {
  try {
    if (needsSampleFiles(code) && !sampleFiles) {
      const manifest = await fetch(new URL("atlas-sample-files.json", self.location.href));
      if (!manifest.ok) throw new Error(`Sample file manifest: HTTP ${manifest.status}`);
      const names = await manifest.json();
      sampleFiles = Object.fromEntries(await Promise.all(names.map(async (name) => {
        if (!/^[a-zA-Z0-9_.-]+$/.test(name)) throw new Error(`Invalid sample file name: ${name}`);
        const response = await fetch(new URL(`/sample_data/${name}`, self.location.origin));
        if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
        return [name, new Uint8Array(await response.arrayBuffer())];
      })));
    }
    self.postMessage(await executePython(ready, code, sampleFiles));
  } catch (error) {
    self.postMessage({ stdout: [], stderr: [], value: "", figures: [], error: `Sample files failed to load: ${error}` });
  }
};
