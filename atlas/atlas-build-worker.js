import { parentPort } from "node:worker_threads";
import { loadPyodide } from "pyodide";
import { executePython } from "./runtime/atlas-python-runtime.js";
import { needsSampleFiles, sampleFileNames } from "./runtime/atlas-python-samples.js";
import { readFile } from "node:fs/promises";
import { listAtlasFiles } from "./atlas-sample-files.js";

const ready = loadPyodide();
let manifest;
const sampleFiles = {};
parentPort.on("message", async ({ code, requiredFiles = [], requiredPackages = [] }) => {
  try {
    let files;
    if (needsSampleFiles(code, requiredFiles)) {
      if (!manifest) manifest = await listAtlasFiles("assets/data_atlas");
      const names = sampleFileNames(code, requiredFiles, manifest);
      await Promise.all(names.filter((name) => !Object.hasOwn(sampleFiles, name)).map(async (name) => {
        const path = name.startsWith("Demo-Luxembourg-Population/data/") ? name : `sample_data/${name}`;
        sampleFiles[name] = await readFile(`assets/data_atlas/${path}`);
      }));
      files = Object.fromEntries(names.map((name) => [name, sampleFiles[name]]));
    }
    parentPort.postMessage(await executePython(ready, code, files, requiredFiles, requiredPackages));
  } catch (error) {
    parentPort.postMessage({ stdout: [], stderr: [], value: "", figures: [], error: `Sample files failed to load: ${error}` });
  }
});
