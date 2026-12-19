import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { Worker } from "node:worker_threads";
import { atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";

const source = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
const deltas = JSON.parse(await readFile("atlas/runtime/atlas-git-output.json", "utf8"));
const { catalog: catalogue, unmatched } = mergeAtlasDeltas(source, deltas);
if (unmatched.length) throw new Error(`Atlas example deltas need review: ${unmatched.join(", ")}`);
const reviewed = JSON.parse(await readFile("atlas/atlas-reviewed-examples.json", "utf8"));
const sampleFiles = await readdir("assets/data_atlas/sample_data");
await writeFile("atlas/runtime/atlas-sample-files.json", JSON.stringify(sampleFiles));
const pages = atlasPages(catalogue);
const results = {};
const seen = new Set();
let worker;
let executed = 0;
let failed = 0;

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
    const key = `${page.name}\0${example.title}`;
    if (seen.has(key)) throw new Error(`Duplicate atlas example: ${page.name}: ${example.title}`);
    seen.add(key);
    const setup = example.setup;
    const extra = example.site.extra;
    const displayed = example.site.displayed;
    const fingerprint = createHash("sha256").update(JSON.stringify([
      setup, example.code, displayed, extra, example.required_files, example.required_packages,
    ])).digest("hex");
    if (reviewed[key] !== fingerprint) continue;
    const code = extra ? `${displayed}\n\n${extra}` : displayed;
    const result = await run(setup ? `${setup}\n\n${code}` : code, example.required_files, example.required_packages);
    executed++;
    if (result.error) {
      failed++;
      console.error(`Atlas example failed: ${page.name}: ${example.title}\n${result.error}`);
    }
    results[key] = { source: example.code, displayed, setup, extra, ...result };
  }
}
if (worker) await worker.terminate();
await writeFile("atlas/runtime/atlas-example-results.json", JSON.stringify(results));
console.log(`Atlas example results: ${executed} executed, ${failed} failed, ${seen.size - executed} not reviewed.`);
if (failed) process.exitCode = 1;
