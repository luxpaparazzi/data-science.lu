// Fast development checks: runs only the selected or affected test groups against the existing _site,
// serving edited CSS, JavaScript and SVG sources live. Never renders; reports when a render is needed.
import { existsSync, statSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import {
  ALL_CHECKS, BROWSER_GROUPS, checksForChanges, INDEXNOW_TESTS, needsRender, NODE_UNIT_TESTS, PUBLICATION_TESTS,
} from "./validation-plan.js";
import { LIVE_SOURCES_PATH, loadLiveSources, walkFiles } from "./live-sources.mjs";
import { runMonitored } from "./validation-process.js";

const USAGE = `Usage: node atlas/dev-check.mjs [check ...] [options]

Checks: ${ALL_CHECKS.join(", ")}, browser (all browser groups)
With no check, the checks affected by files edited since the last render are selected.

Options:
  --changed <a,b>       Select checks affected by these repository paths
  --since-render        Select checks affected by files edited since the last render (default)
  --browsers <list>     Browser engines (default: chromium; final validation uses both)
  --grep <regex>        Run only browser tests whose names match
  --no-live             Test the rendered _site files instead of edited live sources
  --list                Show the checks, browser groups and their tests' selection rules`;

function parseArguments(argv) {
  const options = { checks: [], browsers: "chromium", live: true };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = () => {
      const next = argv[++index];
      if (next === undefined) throw new Error(`${argument} needs a value\n\n${USAGE}`);
      return next;
    };
    if (argument === "--changed") options.changed = value().split(",").filter(Boolean);
    else if (argument === "--since-render") options.sinceRender = true;
    else if (argument === "--browsers") options.browsers = value();
    else if (argument === "--grep") options.grep = value();
    else if (argument === "--no-live") options.live = false;
    else if (argument === "--list") options.list = true;
    else if (argument === "--help" || argument === "-h") options.help = true;
    else if (argument === "browser") options.checks.push(...BROWSER_GROUPS.map(({ name }) => `browser:${name}`));
    else if (ALL_CHECKS.includes(argument)) options.checks.push(argument);
    else throw new Error(`Unknown argument: ${argument}\n\n${USAGE}`);
  }
  return options;
}

const EDIT_EXCLUDES = new Set(["_site", "node_modules", ".git", "archive", ".atlas-dev", ".quarto", "test-results", "_freeze"]);

async function filesEditedSinceRender() {
  let since;
  if (existsSync(LIVE_SOURCES_PATH)) since = Date.parse((await loadLiveSources()).recordedAt);
  else if (existsSync("_site/index.html")) since = statSync("_site/index.html").mtimeMs;
  else throw new Error("No rendered _site found; run the consolidated validator first.");
  const edited = [];
  for await (const path of walkFiles(".", EDIT_EXCLUDES)) {
    if (statSync(path).mtimeMs > since) edited.push(path);
  }
  return { since: new Date(since), edited };
}

function findDeno() {
  if (process.env.DENO && existsSync(process.env.DENO)) return process.env.DENO;
  const names = process.platform === "win32" ? ["quarto.exe", "quarto.cmd"] : ["quarto"];
  for (const directory of (process.env.PATH ?? "").split(delimiter)) {
    for (const name of names) {
      if (!existsSync(join(directory, name))) continue;
      const tools = join(dirname(join(directory, name)), "tools");
      for (const arch of ["x86_64", "aarch64", ""]) {
        const candidate = join(tools, arch, process.platform === "win32" ? "deno.exe" : "deno");
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  return "deno";
}

function commandFor(check, options) {
  if (check === "unit") return { command: "node", args: ["--test", ...NODE_UNIT_TESTS] };
  if (check === "indexnow") return { command: "node", args: ["--test", ...INDEXNOW_TESTS] };
  if (check === "menus") return { command: "python", args: ["-B", "atlas/check-rendered-menus.py", "_site"] };
  if (check === "publication") {
    return { command: findDeno(), args: ["test", "--allow-read", "--allow-write", "--allow-run", ...PUBLICATION_TESTS] };
  }
  throw new Error(`No command for ${check}`);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) return console.log(USAGE);
  if (options.list) {
    console.log(USAGE);
    console.log("\nBrowser groups:");
    for (const { name, description } of BROWSER_GROUPS) console.log(`  browser:${name.padEnd(11)} ${description}`);
    console.log("\nList every browser test with its group: ATLAS_LIST_TESTS=1 node atlas/browser-regression_test.js");
    return;
  }
  let checks = options.checks;
  if (options.changed || options.sinceRender || !checks.length) {
    let paths = options.changed;
    if (!paths) {
      const { since, edited } = await filesEditedSinceRender();
      console.log(`Files edited since the last render (${since.toISOString()}): ${edited.length ? edited.join(", ") : "none"}`);
      paths = edited;
    }
    const affected = checksForChanges(paths);
    checks = [...new Set([...checks, ...affected.checks])];
    if (affected.unmapped.length) {
      console.log(`No quick check maps to: ${affected.unmapped.join(", ")}. Select checks explicitly or run the consolidated validator.`);
    }
    if (options.live) {
      const live = existsSync(LIVE_SOURCES_PATH) ? (await loadLiveSources()).map : new Map();
      const liveFiles = new Set([...live.values()].map((path) => path.replaceAll("\\", "/")));
      const stale = paths.filter((path) => needsRender(path) &&
        ![...liveFiles].some((source) => source.endsWith(`/${path.replaceAll("\\", "/")}`)));
      if (stale.length) console.log(`Not visible without a render (checks still use the previous output): ${stale.join(", ")}`);
    }
  }
  if (!checks.length) return console.log("Nothing to check.");
  checks = ALL_CHECKS.filter((check) => checks.includes(check));
  console.log(`Running: ${checks.join(", ")}`);

  const browserGroups = checks.filter((check) => check.startsWith("browser:")).map((check) => check.slice(8));
  const jobs = checks.filter((check) => !check.startsWith("browser:")).map((check) => ({ name: check, ...commandFor(check, options) }));
  if (browserGroups.length) {
    jobs.push({
      name: `browser:${browserGroups.join("+")}`, command: "node",
      args: ["--test", "--test-reporter=spec", ...(options.grep ? ["--test-name-pattern", options.grep] : []), "atlas/browser-regression_test.js"],
      env: {
        ATLAS_TEST_GROUPS: browserGroups.join(","), ATLAS_BROWSERS: options.browsers,
        ...(options.live ? { ATLAS_LIVE_SOURCES: "1" } : {}),
      },
    });
  }
  const started = Date.now();
  // Independent checks run concurrently; one failing never stops the others.
  const results = await Promise.all(jobs.map(async (job) => {
    const begin = Date.now();
    const code = await runMonitored({
      ...job, timeoutMs: 1800000, progressMs: 30000, stallMs: 120000, prefixOutput: jobs.length > 1,
    });
    return { name: job.name, code, seconds: (Date.now() - begin) / 1000 };
  }));
  console.log("\nSummary");
  for (const { name, code, seconds } of results) {
    console.log(`  ${(code === 0 ? "PASS" : "FAIL").padEnd(5)} ${name.padEnd(40)} ${seconds.toFixed(1).padStart(7)}s`);
  }
  console.log(`  Total ${((Date.now() - started) / 1000).toFixed(1)}s`);
  if (results.some(({ code }) => code !== 0)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 2;
});
