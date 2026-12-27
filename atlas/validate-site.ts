if (Deno.args.length > 1 || (Deno.args.length === 1 && Deno.args[0] !== "--no-execute")) {
  throw new Error("Usage: quarto run atlas/validate-site.ts [--no-execute]");
}

// Environment diagnostics
console.log("\n=== Environment checks ===");

async function checkEnvironment(
  label: string,
  command: string,
  args: string[] = []
) {
  try {
    const result = await new Deno.Command(command, {
      args,
      stdout: "piped",
      stderr: "piped",
    }).output();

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
      "atlas/atlas-sql_test.js", "atlas/atlas-shared-data_test.js", "atlas/population-demo_test.js",
    ],
  },
  { name: "Quarto render", command: "quarto", args: ["render", ...Deno.args] },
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
      "atlas/publish-atlas_test.ts", "atlas/validate-seo_test.ts",
    ],
  },
];

if (!Deno.env.get("GITHUB_ACTIONS")) {
  steps[0].args.push("atlas/indexnow/indexnow_test.js");
}

try {
  for (const step of steps) {
    console.log(`\n${step.name}`);
    const result = await new Deno.Command(step.command, {
      args: step.args,
      stdout: "inherit",
      stderr: "inherit",
    }).output();
    if (!result.success) throw new Error(`${step.name} failed (${result.code})`);
    if (step.name === "Quarto render" && !Deno.env.get("GITHUB_ACTIONS")) {
      console.log("\nIndexNow local preview (read-only; no submission)");
      const audit = await new Deno.Command("node", {
        args: ["atlas/indexnow/submit.js", "--local-preview", "_site"],
        stdout: "inherit",
        stderr: "inherit",
      }).output();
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
        const result = await new Deno.Command(check.command, {
          args: check.args, stdout: check.command === "git" ? "piped" : "inherit", stderr: "inherit",
        }).output();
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
