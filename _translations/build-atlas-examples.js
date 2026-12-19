import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { Worker } from "node:worker_threads";
import { sampleSetup } from "../assets/atlas-example-data.js";
import { outputStatements } from "../assets/atlas-example-output.js";
import { displayCode } from "../assets/atlas-example-code.js";

const catalogue = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
const reviewed = JSON.parse(await readFile("_translations/atlas-reviewed-examples.json", "utf8"));
const chapters = catalogue.chapters.flatMap((chapter) => [
  chapter.landing_page,
  ...(chapter.groups
    ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics])
    : chapter.infographics || []),
  ...(chapter.further ? [chapter.further] : []),
]);
const pages = [...catalogue.root_pages, ...chapters];
const results = {};
const seen = new Set();
let worker;
let executed = 0;
let failed = 0;

function run(code) {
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
    current.postMessage({ code });
  });
}

for (const page of pages) {
  for (const example of page.examples || []) {
    if (example.language !== "Python") continue;
    const key = `${page.name}\0${example.title}`;
    if (seen.has(key)) throw new Error(`Duplicate atlas example: ${page.name}: ${example.title}`);
    seen.add(key);
    const setup = example.setup || sampleSetup(page.name, example.title);
    const extra = outputStatements(page.name, example.title);
    const displayed = displayCode(page.name, example.title, example.code);
    const fingerprint = createHash("sha256").update(JSON.stringify([setup, example.code, displayed, extra])).digest("hex");
    if (reviewed[key] !== fingerprint) continue;
    const code = extra ? `${displayed}\n\n${extra}` : displayed;
    const result = await run(setup ? `${setup}\n\n${code}` : code);
    executed++;
    if (result.error) {
      failed++;
      console.error(`Atlas example failed: ${page.name}: ${example.title}\n${result.error}`);
    }
    results[key] = { source: example.code, displayed, setup, extra, ...result };
  }
}
if (worker) await worker.terminate();
await writeFile("assets/atlas-example-results.json", JSON.stringify(results));
console.log(`Atlas example results: ${executed} executed, ${failed} failed, ${seen.size - executed} not reviewed.`);
if (failed) process.exitCode = 1;
