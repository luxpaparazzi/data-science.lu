import { executePython } from "../assets/atlas-python-runtime.js";

Deno.test("Python worker returns a usable error and can run another example", async () => {
  let closedFigures = false;
  let writeStdout = (_line: string) => {};
  const pyodide = {
    setStdout(options: { batched: (line: string) => void }) { writeStdout = options.batched; },
    setStderr() {},
    async loadPackagesFromImports() { writeStdout("Loading dependencies"); },
    runPython(code: string) {
      if (code === "{}") return { set() {}, delete() {}, destroy() {} };
      if (code.includes('close("all")')) {
        closedFigures = true;
        return "[]";
      }
      return undefined;
    },
    async runPythonAsync(code: string) {
      if (code === "fail") throw new Error("bad input");
      writeStdout("Example output");
      return 42;
    },
  };
  const error = await executePython(Promise.resolve(pyodide), "fail");
  if (!String(error.error).includes("bad input") || !Array.isArray(error.figures) || !closedFigures) {
    throw new Error("Worker must report errors with an empty figure list and clean up figures");
  }
  const result = await executePython(Promise.resolve(pyodide), "succeed");
  if (result.value !== "42" || JSON.stringify(result.stdout) !== '["Example output"]') {
    throw new Error("Worker must recover and keep package-loading messages out of example output");
  }
});
