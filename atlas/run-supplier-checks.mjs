// Runs the supplier's read-only Atlas quality checks in sequence and summarises each result.
// A failing check does not stop the remaining checks; the exit code is non-zero if any failed.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const atlasRoot = path.join(repository, "assets", "data_atlas");
const python = process.env.PYTHON ?? "python";
const wrapper = path.join(repository, "atlas", "run-supplier-check.py");

const checks = [
  // The supplied ZIP sits beside the extracted package as assets/data_atlas.zip.
  ["verify-delivery --strict", python, ["-B", wrapper, "verify-delivery.py", "--strict", "--archive", "../data_atlas.zip"]],
  ["metadata_release", python, ["-B", wrapper, "metadata_release.py", "--previous", "release-history/Atlas_v324_metadata_baseline.zip", "--review", "release-history/v326.csv"]],
  ["build-review --check", python, ["-B", wrapper, "build-review.py", "--check"]],
  ["verify-render-contract", python, ["-B", wrapper, "verify-render-contract.py"]],
  ["verify-examples", python, ["-B", wrapper, "verify-examples.py"]],
  ["verify-connected --browser", python, ["-B", wrapper, "verify-connected.py", "--browser"]],
  ["verify-navigation --browser", python, ["-B", wrapper, "verify-navigation.py", "--browser"]],
  // The project's Pyodide npm package is the 0.27.7 distribution with the sqlite3 wheel.
  ["verify-python326", python, ["-B", wrapper, "verify-python326.py", path.join(repository, "node_modules", "pyodide")]],
  ["verify-v320", python, ["-B", wrapper, "verify-v320.py"]],
  ["verify-interactions.mjs", "node", ["quality-checks/verify-interactions.mjs"]],
  ["verify-standalone.mjs", "node", ["quality-checks/verify-standalone.mjs"]],
  ["verify-interactions-browser", python, ["-B", wrapper, "verify-interactions-browser.py"]],
  ["verify-portable", python, ["-B", wrapper, "verify-portable.py"]],
  ["stage-standalone", python, ["-B", wrapper, "stage-standalone.py", "{staged}"]],
  ["verify-standalone (staged)", python, ["-B", wrapper, "verify-standalone.py"]],
  ["verify-report-editor", python, ["-B", wrapper, "verify-report-editor.py"]],
];
const only = process.argv.slice(2);
const results = [];
for (const [name, command, args] of checks) {
  if (only.length && !only.some((filter) => name.includes(filter))) continue;
  const started = Date.now();
  console.log(`\n=== ${name} ===`);
  const run = spawnSync(command, args, {
    cwd: atlasRoot,
    stdio: "inherit",
    // Supplier scripts call read_text() without an encoding; Windows would otherwise decode
    // UTF-8 expectations (·, ×, ²) with the ANSI code page and report false mismatches.
    env: { ...process.env, PYTHONUTF8: "1" },
  });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  const status = run.error ? `could not start: ${run.error.message}` : run.status === 0 ? "passed" : `failed (exit ${run.status})`;
  results.push({ name, status, seconds });
}
console.log("\nSupplier check summary");
for (const { name, status, seconds } of results) console.log(`  ${status.padEnd(18)} ${name} (${seconds}s)`);
process.exitCode = results.every(({ status }) => status === "passed") ? 0 : 1;
