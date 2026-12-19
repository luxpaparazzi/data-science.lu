import { createHash } from "node:crypto";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import initSqlJs from "sql.js";
import { sqlSetup } from "../assets/atlas-sql-data.js";
import { sqliteCode } from "../assets/atlas-sql-code.js";
import { executeSql } from "../assets/atlas-sql-runtime.js";

await Promise.all(["sql-wasm.js", "sql-wasm.wasm"].map((file) =>
  copyFile(`node_modules/sql.js/dist/${file}`, `assets/${file}`)
));

const SQL = await initSqlJs();
const catalogue = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
const reviewed = JSON.parse(await readFile("_translations/atlas-reviewed-sql.json", "utf8"));
const chapters = catalogue.chapters.flatMap((chapter) => [
  chapter.landing_page,
  ...(chapter.groups
    ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics])
    : chapter.infographics || []),
  ...(chapter.further ? [chapter.further] : []),
]);
const results = {};
let skipped = 0;
let failed = 0;
for (const topic of [...catalogue.root_pages, ...chapters]) {
  for (const example of topic.examples || []) {
    if (example.language !== "SQL") continue;
    const key = `${topic.name}\0${example.title}`;
    if (Object.hasOwn(results, key)) throw new Error(`Duplicate SQL example: ${key}`);
    const fingerprint = createHash("sha256").update(example.code).digest("hex");
    if (reviewed[key] !== fingerprint) {
      skipped++;
      continue;
    }
    const code = sqliteCode(example.title, example.code);
    const result = executeSql(SQL, sqlSetup, code);
    if (result.error) {
      failed++;
      console.error(`SQLite example failed: ${topic.name}: ${example.title}\n${result.error}`);
    }
    results[key] = { source: example.code, code, ...result };
  }
}
await writeFile("assets/atlas-sql-results.json", JSON.stringify({ setup: sqlSetup, examples: results }));
console.log(`Atlas SQL results: ${Object.keys(results).length} reviewed, ${failed} failed, ${skipped} not reviewed.`);
if (failed) process.exitCode = 1;
