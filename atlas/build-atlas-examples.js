import { readFile, writeFile } from "node:fs/promises";
import { Worker } from "node:worker_threads";
import { listAtlasFiles } from "./atlas-sample-files.js";
import { atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { formatted } from "./runtime/atlas-code-format.js";
import { readCatalogue } from "./catalogue.js";

const source = await readCatalogue();
const deltas = JSON.parse(await readFile("atlas/runtime/atlas-git-output.json", "utf8"));
const { catalog: catalogue, unmatched } = mergeAtlasDeltas(source, deltas);
if (unmatched.length) throw new Error(`Atlas example deltas need review: ${unmatched.join(", ")}`);
const sampleFiles = await listAtlasFiles("assets/data_atlas");
await writeFile("atlas/runtime/atlas-sample-files.json", JSON.stringify(sampleFiles));
const pages = atlasPages(catalogue);
for (const page of pages) {
  for (const example of page.examples || []) {
    for (const [markup, code] of [["highlighted", "code"], ["setuphtml", "setup"]]) {
      const plain = formatted(example[code] ?? "", "");
      if (example[markup] && example[markup] !== plain && formatted(example[code], example[markup]) === plain) {
        console.warn(`Atlas highlighting does not match the source; displaying plain code: ${page.id}: ${example.title} (${markup})`);
      }
    }
  }
}
const results = {};
const seen = new Set();
let worker;
let executed = 0;
let failed = 0;
let unavailable = 0;

function run(code, requiredFiles, requiredPackages) {
  if (!worker) worker = new Worker(new URL("./atlas-build-worker.js", import.meta.url));
  return new Promise((resolve) => {
    const current = worker;
    const done = (result) => {
      clearTimeout(timer);
      current.removeListener("message", onMessage);
      current.removeListener("error", onError);
      resolve(result);
    };
    const onMessage = (result) => done(result);
    const onError = (error) => {
      worker = undefined;
      void current.terminate();
      done({ error: `Python runtime failed: ${error.message}` });
    };
    const timer = setTimeout(() => {
      worker = undefined;
      void current.terminate();
      done({ error: "Execution stopped after 120 seconds." });
    }, 120000);
    current.once("message", onMessage);
    current.once("error", onError);
    current.postMessage({ code, requiredFiles, requiredPackages });
  });
}

for (const page of pages) {
  for (const example of page.examples || []) {
    if (example.language !== "Python") continue;
    const key = example.site.resultKey;
    if (seen.has(key)) throw new Error(`Duplicate atlas example ID: ${page.id}: ${example.id}`);
    seen.add(key);
    const setup = example.setup;
    const extra = example.site.extra;
    const displayed = example.site.displayed;
    const code = extra ? `${displayed}\n\n${extra}` : displayed;
    if (example.browser_runnable !== true) {
      unavailable++;
      console.warn(`Atlas example requires another runtime: ${page.name}: ${example.title} (${example.browser_reason || "not available in the browser"})`);
      results[key] = {
        source: example.code,
        displayed,
        setup,
        extra,
        error: example.browser_reason || "This example requires another runtime.",
      };
      continue;
    }
    const result = await run(setup ? `${setup}\n\n${code}` : code, example.required_files, example.required_packages);
    executed++;
    if (result.error) {
      const unsupportedRuntime = example.browser_blockers?.some((blocker) =>
        ["spark_runtime", "native_dependency", "pytorch_runtime", "unsupported_package"].includes(blocker)) &&
        result.error.startsWith("Error: No known package with name");
      if (unsupportedRuntime) {
        unavailable++;
        console.warn(`Atlas example requires another runtime: ${page.name}: ${example.title} (${example.browser_reason || "not available in Pyodide"})`);
        result.error = `${example.browser_reason || "This example requires another runtime."}\n${result.error}`;
      } else {
        failed++;
        console.error(`Atlas example failed: ${page.name}: ${example.title}\n${result.error}`);
      }
    }
    results[key] = { source: example.code, displayed, setup, extra, ...result };
  }
}
if (worker) await worker.terminate();
await writeFile("atlas/runtime/atlas-example-results.json", JSON.stringify(results));
console.log(`Atlas example results: ${executed} attempted, ${failed} failed, ${unavailable} require another runtime.`);
if (failed) process.exitCode = 1;
