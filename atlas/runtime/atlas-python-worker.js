import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs";
import { executePython } from "./atlas-python-runtime.js";
import { needsSampleFiles, sampleFileNames } from "./atlas-python-samples.js";

const ready = loadPyodide();
ready.then(() => self.postMessage({ type: "ready" }), (error) =>
  self.postMessage({ type: "startup-error", error: String(error) }));
const sampleFiles = {};
let manifest;

self.onmessage = async ({ data: { code, requiredFiles = [], requiredPackages = [], includeAllFiles = false } }) => {
  try {
    let files;
    if (needsSampleFiles(code, requiredFiles)) {
      if (!manifest) {
        const response = await fetch(new URL("atlas-sample-files.json", self.location.href));
        if (!response.ok) throw new Error(`Sample file manifest: HTTP ${response.status}`);
        manifest = await response.json();
      }
      const names = sampleFileNames(code, requiredFiles, manifest, includeAllFiles);
      await Promise.all(names.filter((name) => !Object.hasOwn(sampleFiles, name)).map(async (name) => {
        const path = name.startsWith("Demo-Luxembourg-Population/data/")
          ? `/assets/data_atlas/${name}` : `/sample_data/${name}`;
        const response = await fetch(new URL(path, self.location.origin));
        if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
        sampleFiles[name] = new Uint8Array(await response.arrayBuffer());
      }));
      files = Object.fromEntries(names.map((name) => [name, sampleFiles[name]]));
    }
    self.postMessage(await executePython(ready, code, files, requiredFiles, requiredPackages,
      (packages) => self.postMessage({ type: "packages", packages })));
  } catch (error) {
    self.postMessage({ stdout: [], stderr: [], value: "", figures: [], error: `Sample files failed to load: ${error}` });
  }
};
