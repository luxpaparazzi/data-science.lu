import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs";
import { executePython } from "./atlas-python-runtime.js";

const ready = loadPyodide();

self.onmessage = async ({ data: { code } }) => {
  self.postMessage(await executePython(ready, code));
};
