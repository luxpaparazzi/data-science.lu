import { parentPort } from "node:worker_threads";
import { loadPyodide } from "pyodide";
import { executePython } from "./runtime/atlas-python-runtime.js";
import { needsSampleFiles } from "./runtime/atlas-python-samples.js";
import { readFile, readdir } from "node:fs/promises";

const ready = loadPyodide();
let sampleFiles;
parentPort.on("message", async ({ code }) => {
  try {
    if (needsSampleFiles(code) && !sampleFiles) {
      const names = await readdir("assets/data_atlas/sample_data");
      sampleFiles = Object.fromEntries(await Promise.all(names.map(async (name) =>
        [name, await readFile(`assets/data_atlas/sample_data/${name}`)])));
    }
    parentPort.postMessage(await executePython(ready, code, sampleFiles));
  } catch (error) {
    parentPort.postMessage({ stdout: [], stderr: [], value: "", figures: [], error: `Sample files failed to load: ${error}` });
  }
});
