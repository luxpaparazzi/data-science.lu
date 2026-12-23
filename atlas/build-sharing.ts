const result = await new Deno.Command("node", {
  args: [
    "-e",
    `const esbuild = require("esbuild");` +
      `for (const [entry, output] of [["atlas/atlas-share-entry.js", "atlas-share.js"],` +
      `["atlas/study-highlight-entry.js", "study-highlight.js"]]) { ` +
      `const banner = entry.includes("study-highlight") ? ` +
      `{ js: "/*\\n" + require("fs").readFileSync("node_modules/highlight.js/LICENSE", "utf8") + "\\n*/" } : undefined; ` +
      `esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: "browser", ` +
      `format: "iife", outfile: "_site/assets/" + output, banner }); }`,
  ],
  stdout: "inherit",
  stderr: "inherit",
}).output();
if (!result.success) throw new Error("Could not bundle the sharing and study scripts");
