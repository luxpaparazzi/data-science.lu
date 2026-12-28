import { copyFile, readFile, writeFile } from "node:fs/promises";
import initSqlJs from "sql.js";
import { atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { executeSql, isSampleDatabasePath } from "./runtime/atlas-sql-runtime.js";

await Promise.all(["sql-wasm.js", "sql-wasm.wasm"].map((file) =>
  copyFile(`node_modules/sql.js/dist/${file}`, `atlas/runtime/${file}`)
));

const SQL = await initSqlJs();
const source = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
const deltas = JSON.parse(await readFile("atlas/runtime/atlas-git-output.json", "utf8"));
const { catalog: catalogue, unmatched } = mergeAtlasDeltas(source, deltas);
if (unmatched.length) throw new Error(`Atlas example deltas need review: ${unmatched.join(", ")}`);
const databases = new Map();
const results = {};
let failed = 0;
for (const topic of atlasPages(catalogue)) {
  for (const example of topic.examples || []) {
    if (example.language !== "SQL" || example.dialect !== "SQLite" || example.browser_runnable === false) continue;
    const key = example.site.resultKey;
    if (Object.hasOwn(results, key)) throw new Error(`Duplicate SQL example: ${key}`);
    const setup = example.setup?.trim() ? example.setup : undefined;
    const code = example.site.sqliteCode;
    if (!isSampleDatabasePath(example.database) || !code) {
      throw new Error(`Invalid SQLite source for ${key}`);
    }
    if (!databases.has(example.database)) {
      databases.set(example.database, await readFile(`assets/data_atlas/${example.database}`));
    }
    const result = executeSql(SQL, setup || "", code, databases.get(example.database), null);
    if (result.error) {
      failed++;
      console.error(`SQLite example failed: ${topic.name}: ${example.title}\n${result.error}`);
    }
    results[key] = { source: example.code, code, setup, database: example.database, ...result };
  }
}
await writeFile("atlas/runtime/atlas-sql-results.json", JSON.stringify({ examples: results }));
console.log(`Atlas SQL results: ${Object.keys(results).length} attempted, ${failed} failed.`);
if (failed) process.exitCode = 1;
