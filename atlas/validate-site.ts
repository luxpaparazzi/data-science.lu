import { updateSiteAtlasMenu } from "./site-atlas-menu.js";
import { validateSitebuilderGuide } from "./validate-sitebuilder.ts";

if (Deno.args.length > 1 || (Deno.args.length === 1 && Deno.args[0] !== "--no-execute")) {
  throw new Error("Usage: quarto run atlas/validate-site.ts [--no-execute]");
}

await validateSitebuilderGuide("assets/data_atlas");
console.log("[OK] The Atlas contains one authoritative SITEBUILDER.md");

function seconds(name: string, fallback: number): number {
  const value = Deno.env.get(name);
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${name} must be a positive number of seconds`);
  return parsed;
}

type Step = { name: string; command: string; args: string[]; timeout: string; defaultTimeout: number };
const progressMs = seconds("ATLAS_VALIDATE_PROGRESS_SECONDS", 30) * 1000;
const stallMs = seconds("ATLAS_VALIDATE_STALL_SECONDS", 120) * 1000;

async function runStep(step: Step, capture = false): Promise<Deno.CommandOutput> {
  const options = {
    name: step.name, command: step.command, args: step.args,
    timeoutMs: seconds(step.timeout, step.defaultTimeout) * 1000, progressMs, stallMs,
  };
  return await new Deno.Command("node", {
    args: ["atlas/validation-process.js", JSON.stringify(options)],
    stdout: capture ? "piped" : "inherit",
    stderr: "inherit",
  }).output();
}

// Environment diagnostics
console.log("\n=== Environment checks ===");

async function checkEnvironment(
  label: string,
  command: string,
  args: string[] = []
) {
  try {
    const result = await runStep({
      name: label, command, args, timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30,
    }, true);

    const output = new TextDecoder()
      .decode(result.stdout)
      .trim();

    if (result.success) {
      console.log(`[OK] ${label}: ${output}`);
    } else {
      console.warn(`[WARNING] ${label}: unavailable`);
    }
  } catch {
    console.warn(`[WARNING] ${label}: not found`);
  }
}

// Quarto installation
await checkEnvironment(
  "Quarto executable",
  Deno.build.os === "windows" ? "where.exe" : "which",
  ["quarto"]
);

await checkEnvironment("Quarto version", "quarto", ["--version"]);
await checkEnvironment("Quarto paths", "quarto", ["--paths"]);

// Bundled Deno runtime
console.log(`[OK] Deno executable: ${Deno.execPath()}`);
console.log(`[OK] Deno version: ${Deno.version.deno}`);

// Other build dependencies
await checkEnvironment("Node.js", "node", ["--version"]);
await checkEnvironment("Python", "python", ["--version"]);
await checkEnvironment("JupyterLite", "jupyter-lite", ["--version"]);
await checkEnvironment("Git", "git", ["--version"]);

console.log("=== Environment checks completed ===\n");

const steps = [
  {
    name: "Node regression tests",
    command: "node",
    args: [
      "--test", "atlas/atlas-catalog-deltas_test.js", "atlas/atlas-share-directory_test.js", "atlas/atlas-share_test.js",
      "atlas/atlas-sql_test.js", "atlas/atlas-shared-data_test.js", "atlas/population-demo_test.js", "atlas/validation-process_test.js", "atlas/site-atlas-menu_test.js",
    ],
    timeout: "ATLAS_VALIDATE_NODE_TESTS_TIMEOUT_SECONDS", defaultTimeout: 900,
  },
  { name: "Generate Atlas directories", command: "node",
    args: ["atlas/build-directories.mjs"],
    timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30 },
  { name: "Quarto render", command: "quarto", args: ["render", ...Deno.args],
    timeout: "ATLAS_VALIDATE_RENDER_TIMEOUT_SECONDS", defaultTimeout: 3600 },
  { name: "Rendered menu validation", command: "python", args: ["-B", "atlas/check-rendered-menus.py", "_site"],
    timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30 },
  {
    name: "Atlas publication tests",
    command: Deno.execPath(),
    args: [
      "test", "--allow-read", "--allow-write", "--allow-run",
      "_translations/build-notebooks_test.ts", "atlas/adsense-placement_test.ts", "atlas/atlas-architecture_test.ts",
      "atlas/atlas-benchmark_test.ts", "atlas/atlas-examples_test.ts", "atlas/atlas-experiments_test.ts",
      "atlas/atlas-frame_test.ts", "atlas/atlas-pageviews_test.ts", "atlas/atlas-python-worker_test.ts",
      "atlas/atlas-tools_test.ts",
      "atlas/build-atlas-pages_test.ts", "atlas/atlas-static-render_test.ts", "atlas/build-blog_test.ts", "atlas/fix-blog-feed_test.ts",
      "atlas/publish-atlas_test.ts", "atlas/validate-seo_test.ts", "atlas/validate-sitebuilder_test.ts",
    ],
    timeout: "ATLAS_VALIDATE_PUBLICATION_TESTS_TIMEOUT_SECONDS", defaultTimeout: 900,
  },
  { name: "Browser regression tests", command: "node", args: ["--test", "atlas/browser-regression_test.js"],
    timeout: "ATLAS_VALIDATE_BROWSER_TIMEOUT_SECONDS", defaultTimeout: 900 },
];

if (!Deno.env.get("GITHUB_ACTIONS")) {
  steps[0].args.push("atlas/indexnow/indexnow_test.js");
}

try {
  for (const step of steps) {
    console.log(`\n${step.name}`);
    if (step.name === "Quarto render") {
      const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
      const config = await Deno.readTextFile("_quarto.yml");
      const updated = updateSiteAtlasMenu(config, catalog.site_atlas_menu);
      if (updated !== config) await Deno.writeTextFile("_quarto.yml", updated);
    }
    const result = await runStep(step);
    if (!result.success) throw new Error(`${step.name} failed (${result.code})`);
    if (step.name === "Quarto render" && !Deno.env.get("GITHUB_ACTIONS")) {
      console.log("\nIndexNow local preview (read-only; no submission)");
      const audit = await runStep({
        name: "IndexNow local preview", command: "node", args: ["atlas/indexnow/submit.js", "--local-preview", "_site"],
        timeout: "ATLAS_VALIDATE_AUDIT_TIMEOUT_SECONDS", defaultTimeout: 300,
      });
      if (!audit.success) console.error("IndexNow preview failed; review the warning before deployment. The site build is unaffected.");
    }
  }
} finally {
  if (!Deno.env.get("GITHUB_ACTIONS")) {
    for (const check of [
      { name: "Git status", command: "git", args: ["--no-pager", "status", "--short"] },
      { name: "Git unstaged whitespace check", command: "git", args: ["--no-pager", "-c", "core.safecrlf=false", "diff", "--check"] },
      { name: "Git staged whitespace check", command: "git", args: ["--no-pager", "-c", "core.safecrlf=false", "diff", "--cached", "--check"] },
      { name: "Latest GitHub IndexNow report", command: "node", args: ["atlas/indexnow/last-deployment.js"] },
    ]) {
      console.log(`\n${check.name}`);
      try {
        const result = await runStep({
          ...check, timeout: "ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS", defaultTimeout: 30,
        }, check.command === "git");
        if (check.command === "git") {
          const lines = new TextDecoder().decode(result.stdout).trimEnd().split(/\r?\n/).filter(Boolean);
          for (const line of lines.slice(0, 20)) {
            const safe = line.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "?");
            console.log(safe.length > 300 ? `${safe.slice(0, 300)}... [line truncated]` : safe);
          }
          if (lines.length > 20) console.log(`[${lines.length - 20} additional lines omitted]`);
        }
        if (!result.success) console.error(`${check.name} failed (${result.code}); review the output above.`);
      } catch (error) {
        console.error(`${check.name} could not run: ${error}`);
      }
    }
  }
}
