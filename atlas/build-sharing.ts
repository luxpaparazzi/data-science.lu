const result = await new Deno.Command("node", {
  args: [
    "-e",
    `require("esbuild").buildSync({ entryPoints: ["atlas/atlas-share-entry.js"], bundle: true, ` +
      `platform: "browser", format: "iife", outfile: "_site/assets/atlas-share.js" })`,
  ],
  stdout: "inherit",
  stderr: "inherit",
}).output();
if (!result.success) throw new Error("Could not bundle the sharing menu");
