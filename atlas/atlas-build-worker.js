import { parentPort } from "node:worker_threads";
import { loadPyodide } from "pyodide";
import { executePython } from "./runtime/atlas-python-runtime.js";

const ready = loadPyodide();
parentPort.on("message", async ({ code }) => {
  parentPort.postMessage(await executePython(ready, code));
});
