if (Deno.args.length > 1 || (Deno.args.length === 1 && Deno.args[0] !== "--no-execute")) {
  throw new Error("Usage: quarto run atlas/validate-site.ts [--no-execute]");
}

const steps = [
  {
    name: "Node regression tests",
    command: "node",
    args: ["--test", "atlas/atlas-catalog-deltas_test.js", "atlas/atlas-share_test.js", "atlas/population-demo_test.js"],
  },
  { name: "Quarto render", command: "quarto", args: ["render", ...Deno.args] },
  {
    name: "Atlas publication tests",
    command: Deno.execPath(),
    args: [
      "test", "--allow-read", "--allow-write", "--allow-run",
      "_translations/build-notebooks_test.ts", "atlas/atlas-benchmark_test.ts", "atlas/atlas-examples_test.ts",
      "atlas/build-atlas-pages_test.ts", "atlas/atlas-static-render_test.ts", "atlas/build-blog_test.ts", "atlas/fix-blog-feed_test.ts",
      "atlas/publish-atlas_test.ts", "atlas/validate-seo_test.ts",
    ],
  },
];

for (const step of steps) {
  console.log(`\n${step.name}`);
  const result = await new Deno.Command(step.command, {
    args: step.args,
    stdout: "inherit",
    stderr: "inherit",
  }).output();
  if (!result.success) throw new Error(`${step.name} failed (${result.code})`);
}
