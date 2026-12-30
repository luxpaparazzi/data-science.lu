import { validateSitebuilderGuide } from "./validate-sitebuilder.ts";
import {
  BROWSER_GROUPS, blockedBy, checksForChanges, INDEXNOW_TESTS, isGenerated, needsRender, NODE_UNIT_TESTS, PUBLICATION_TESTS,
  SCAN_EXCLUDES,
} from "./validation-plan.js";

const USAGE = "Usage: quarto run atlas/validate-site.ts [--no-execute] [--reuse]";
const options = new Set(Deno.args);
if (options.size !== Deno.args.length || [...options].some((option) => !["--no-execute", "--reuse"].includes(option))) {
  throw new Error(USAGE);
}
const reuse = options.has("--reuse");

await validateSitebuilderGuide("assets/data_atlas");
console.log("[OK] The Atlas contains one authoritative SITEBUILDER.md");

function seconds(name: string, fallback: number): number {
  const value = Deno.env.get(name);
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${name} must be a positive number of seconds`);
  return parsed;
}

type Status = "passed" | "failed" | "skipped" | "reused" | "warning";
type Step = {
  id: string; name: string; command: string; args: string[]; timeout: string; defaultTimeout: number;
  needs?: string[]; advisory?: boolean; env?: Record<string, string>; checks?: string[];
};
type Result = { status: Status; seconds: number; note?: string; finishedAt?: string };
type Snapshot = Record<string, { size: number; mtime: number; hash: string }>;
// files: sources when this run started; renderFiles: sources the current _site was rendered from.
type State = { finishedAt: string; files: Snapshot; renderFiles?: Snapshot; steps: Record<string, Result> };

const progressMs = seconds("ATLAS_VALIDATE_PROGRESS_SECONDS", 30) * 1000;
const stallMs = seconds("ATLAS_VALIDATE_STALL_SECONDS", 120) * 1000;
const local = !Deno.env.get("GITHUB_ACTIONS");
const statePath = ".atlas-dev/validation-state.json";
Deno.env.set("ATLAS_VALIDATE_NO_GIT", "1");

async function runStep(step: Step, capture = false, prefixOutput = false): Promise<Deno.CommandOutput> {
  const monitored = {
    name: step.name, command: step.command, args: step.args, env: step.env, prefixOutput,
    timeoutMs: seconds(step.timeout, step.defaultTimeout) * 1000, progressMs, stallMs,
  };
  return await new Deno.Command("node", {
    args: ["atlas/validation-process.js", JSON.stringify(monitored)],
    stdout: capture ? "piped" : "inherit",
    stderr: "inherit",
  }).output();
}

console.log("\n=== Environment checks ===");

async function checkEnvironment(label: string, command: string, args: string[] = []) {
  try {
    const result = await runStep({
      id: label, name: label, command, args, timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30,
    }, true);
    const output = new TextDecoder().decode(result.stdout).trim();
    if (result.success) console.log(`[OK] ${label}: ${output}`);
    else console.warn(`[WARNING] ${label}: unavailable`);
  } catch {
    console.warn(`[WARNING] ${label}: not found`);
  }
}

// Independent diagnostics run concurrently; their order in the log is not significant.
await Promise.all([
  checkEnvironment("Quarto executable", Deno.build.os === "windows" ? "where.exe" : "which", ["quarto"]),
  checkEnvironment("Quarto version", "quarto", ["--version"]),
  checkEnvironment("Quarto paths", "quarto", ["--paths"]),
  checkEnvironment("Node.js", "node", ["--version"]),
  checkEnvironment("Python", "python", ["--version"]),
  checkEnvironment("JupyterLite", "jupyter-lite", ["--version"]),
]);
console.log(`[OK] Deno executable: ${Deno.execPath()}`);
console.log(`[OK] Deno version: ${Deno.version.deno}`);
console.log("[SKIPPED] Repository Git diagnostics (ATLAS_VALIDATE_NO_GIT=1)");
console.log("=== Environment checks completed ===\n");

const browserStep = (engine: string): Step => ({
  id: `browser-${engine}`, name: `Browser tests (${engine})`, command: "node",
  args: ["--test", "atlas/browser-regression_test.js"], env: { ATLAS_BROWSERS: engine },
  timeout: "ATLAS_VALIDATE_BROWSER_TIMEOUT_SECONDS", defaultTimeout: 900, needs: ["preview"],
  checks: BROWSER_GROUPS.map(({ name }) => `browser:${name}`),
});

// Steps start as soon as their prerequisites pass, so independent work overlaps.
const steps: Step[] = [
  { id: "unit", name: "Node unit tests", command: "node", args: ["--test", ...NODE_UNIT_TESTS],
    timeout: "ATLAS_VALIDATE_NODE_TESTS_TIMEOUT_SECONDS", defaultTimeout: 900, checks: ["unit"] },
  ...(local ? [{ id: "indexnow-tests", name: "IndexNow tests", command: "node", args: ["--test", ...INDEXNOW_TESTS],
    timeout: "ATLAS_VALIDATE_NODE_TESTS_TIMEOUT_SECONDS", defaultTimeout: 900, checks: ["indexnow"] }] : []),
  { id: "directories", name: "Generate Atlas directories", command: "node", args: ["atlas/build-directories.mjs"],
    timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30 },
  { id: "render", name: "Quarto render", command: "quarto", args: ["render", "--no-execute"],
    timeout: "ATLAS_VALIDATE_RENDER_TIMEOUT_SECONDS", defaultTimeout: 3600, needs: ["directories"] },
  { id: "live-sources", name: "Record live sources", command: "node", args: ["atlas/live-sources.mjs", "record"],
    timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 120, needs: ["render"] },
  ...(local ? [{ id: "indexnow-preview", name: "IndexNow local preview (read-only)", command: "node",
    args: ["atlas/indexnow/submit.js", "--local-preview", "_site"], advisory: true,
    timeout: "ATLAS_VALIDATE_AUDIT_TIMEOUT_SECONDS", defaultTimeout: 300, needs: ["render"] }] : []),
  { id: "menus", name: "Rendered menu validation", command: "python", args: ["-B", "atlas/check-rendered-menus.py", "_site"],
    timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30, needs: ["render"], checks: ["menus"] },
  { id: "publication", name: "Atlas publication tests", command: Deno.execPath(),
    args: ["test", "--allow-read", "--allow-write", "--allow-run", ...PUBLICATION_TESTS],
    timeout: "ATLAS_VALIDATE_PUBLICATION_TESTS_TIMEOUT_SECONDS", defaultTimeout: 900, needs: ["render"], checks: ["publication"] },
  { id: "preview", name: "Ensure static preview", command: "node", args: ["atlas/preview-server.mjs", "ensure"],
    timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30, needs: ["render"] },
  browserStep("chromium"),
  browserStep("firefox"),
];

async function readState(): Promise<State | null> {
  try {
    return JSON.parse(await Deno.readTextFile(statePath));
  } catch {
    return null;
  }
}

const EXCLUDED = new Set(SCAN_EXCLUDES);

// Content hashes of the repository sources; unchanged size and mtime reuse the earlier hash.
async function snapshot(earlier: Snapshot = {}, directory = ".", prefix = "", files: Snapshot = {}): Promise<Snapshot> {
  for await (const entry of Deno.readDir(directory)) {
    if ((!prefix && EXCLUDED.has(entry.name)) || entry.name === "node_modules" || entry.name === ".git") continue;
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory) await snapshot(earlier, `${directory}/${entry.name}`, path, files);
    else if (entry.isFile && !isGenerated(path)) {
      const info = await Deno.stat(`${directory}/${entry.name}`);
      const mtime = info.mtime?.getTime() ?? 0;
      const known = earlier[path];
      const hash = known && known.size === info.size && known.mtime === mtime ? known.hash
        : encodeHex(await crypto.subtle.digest("SHA-256", await Deno.readFile(`${directory}/${entry.name}`)));
      files[path] = { size: info.size, mtime, hash };
    }
  }
  return files;
}

function encodeHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function changedPaths(before: Snapshot = {}, after: Snapshot): string[] {
  const paths = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...paths].filter((path) => before[path]?.hash !== after[path]?.hash).sort();
}

const previous = await readState();
const scanStart = Date.now();
const files = await snapshot(previous?.files ?? {});
console.log(`Source snapshot: ${Object.keys(files).length} files in ${((Date.now() - scanStart) / 1000).toFixed(1)}s`);

// With --reuse, an earlier pass stays valid unless files it depends on changed since that run started.
const reusable = new Map<string, string>();
const browserGroups = new Map<string, string[]>();
if (reuse && !previous) console.log("[--reuse] No earlier validation state; running every step.");
if (reuse && previous) {
  const edited = changedPaths(previous.files, files);
  const renderEdits = changedPaths(previous.renderFiles, files).filter((path) => needsRender(path));
  const renderValid = Boolean(previous.renderFiles) && ["passed", "reused"].includes(previous.steps.render?.status ?? "") &&
    !renderEdits.length;
  const { checks, unmapped } = checksForChanges(edited);
  console.log(`[--reuse] Changed since the last validation: ${edited.length ? edited.join(", ") : "none"}`);
  console.log(`[--reuse] Render ${renderValid ? "still valid" : `required${renderEdits.length ? `: ${renderEdits.slice(0, 20).join(", ")}${renderEdits.length > 20 ? ", ..." : ""}` : ""}`}`);
  for (const step of steps) {
    const earlier = previous.steps[step.id];
    if (!earlier || !["passed", "reused"].includes(earlier.status)) continue;
    if (["directories", "render", "live-sources"].includes(step.id)) {
      if (renderValid) reusable.set(step.id, "render inputs unchanged");
      continue;
    }
    // Cheap or advisory steps always run; steps reading _site need a still-valid render.
    if (!step.checks || ((step.needs ?? []).length && !renderValid) || unmapped.some((path) => needsRender(path))) continue;
    const affected = step.checks.filter((check) => checks.includes(check));
    if (!affected.length) reusable.set(step.id, "no affecting changes");
    else if (step.id.startsWith("browser-") && affected.length < step.checks.length) {
      browserGroups.set(step.id, affected.map((check) => check.slice("browser:".length)));
    }
  }
}

const results = new Map<string, Result>();
const started = Date.now();
const running = new Map<string, Promise<void>>();

async function execute(step: Step, parallel: boolean) {
  const reason = reusable.get(step.id);
  if (reason) {
    results.set(step.id, { status: "reused", seconds: 0, note: reason, finishedAt: previous?.steps[step.id]?.finishedAt });
    console.log(`[REUSED] ${step.name}: ${reason}`);
    return;
  }
  const groups = browserGroups.get(step.id);
  const effective = groups ? { ...step, env: { ...step.env, ATLAS_TEST_GROUPS: groups.join(",") } } : step;
  console.log(`\n[START] ${step.name}${groups ? ` (affected groups: ${groups.join(", ")})` : ""}`);
  const begin = Date.now();
  let status: Status;
  try {
    const result = await runStep(effective, false, parallel);
    status = result.success ? "passed" : step.advisory ? "warning" : "failed";
  } catch (error) {
    console.error(`${step.name} could not run: ${error}`);
    status = step.advisory ? "warning" : "failed";
  }
  results.set(step.id, { status, seconds: (Date.now() - begin) / 1000, finishedAt: new Date().toISOString(),
    note: groups ? `groups: ${groups.join(", ")}` : undefined });
}

// Starts every step whose prerequisites have settled; a failure skips only its dependants.
while (results.size < steps.length) {
  for (const step of steps) {
    if (results.has(step.id) || running.has(step.id)) continue;
    if ((step.needs ?? []).some((need) => !results.has(need))) continue;
    const blocker = blockedBy(step, results);
    if (blocker) {
      results.set(step.id, { status: "skipped", seconds: 0, note: `${blocker} did not pass` });
      console.log(`[SKIPPED] ${step.name}: ${blocker} did not pass`);
      continue;
    }
    running.set(step.id, execute(step, true).finally(() => running.delete(step.id)));
  }
  if (running.size) await Promise.race(running.values());
}

if (local) {
  console.log("\nRepository Git diagnostics: skipped (ATLAS_VALIDATE_NO_GIT=1)");
  const report: Step = { id: "github-report", name: "Latest GitHub IndexNow report", command: "node",
    args: ["atlas/indexnow/last-deployment.js"], advisory: true,
    timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30 };
  steps.push(report);
  await execute(report, false);
}

const render = results.get("render");
const state: State = {
  finishedAt: new Date().toISOString(),
  files,
  renderFiles: render?.status === "passed" ? files : render?.status === "reused" ? previous?.renderFiles : undefined,
  steps: Object.fromEntries(results),
};
await Deno.mkdir(".atlas-dev", { recursive: true });
await Deno.writeTextFile(statePath, `${JSON.stringify(state, null, 2)}\n`);

console.log("\n=== Validation summary ===");
for (const step of steps) {
  const result = results.get(step.id)!;
  console.log(`${result.status.toUpperCase().padEnd(8)} ${step.name.padEnd(40)} ${result.seconds.toFixed(1).padStart(8)}s` +
    `${result.note ? `  (${result.note})` : ""}`);
}
console.log(`Total ${((Date.now() - started) / 1000).toFixed(1)}s`);
const failed = steps.filter((step) => ["failed", "skipped"].includes(results.get(step.id)!.status));
if (failed.length) {
  console.error(`Validation incomplete: ${failed.map((step) => step.name).join(", ")}`);
  Deno.exit(1);
}
