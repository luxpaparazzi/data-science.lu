const result = await new Deno.Command("node", {
  args: [
    "-e",
    `const esbuild = require("esbuild");` +
      `for (const [entry, output] of [["atlas/atlas-share-entry.js", "atlas-share.js"],` +
      `["atlas/study-highlight-entry.js", "study-highlight.js"]]) { ` +
      `const banner = entry.includes("study-highlight") ? ` +
      `{ js: "/*\\n" + require("fs").readFileSync("node_modules/highlight.js/LICENSE", "utf8") + "\\n*/" } : undefined; ` +
      `esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: "browser", ` +
      `format: "iife", outfile: "_site/assets/" + output, banner }); } ` +
      // The SQLRooms workspace is an ES module loaded on demand; licences stay in the bundle comments.
      `esbuild.buildSync({ entryPoints: ["atlas/sqlrooms-room-entry.js"], bundle: true, platform: "browser", ` +
      `format: "esm", jsx: "automatic", loader: { ".jsx": "jsx" }, minify: true, legalComments: "eof", ` +
      `define: { "process.env.NODE_ENV": '"production"' }, outfile: "_site/assets/atlas-sqlrooms.js" });`,
  ],
  stdout: "inherit",
  stderr: "inherit",
}).output();
if (!result.success) throw new Error("Could not bundle the sharing, study and SQLRooms scripts");
