const root = Deno.cwd();
const source = `${root}/assets/data_atlas/Demo-Luxembourg-Population`;
const work = `${root}/.quarto/jupyterlite`;
const contents = `${work}/contents`;
await Deno.mkdir(contents, { recursive: true });
for (const path of [
  "analyse.ipynb",
  "sample_data/luxembourg_population.csv",
  "sample_data/lustat_population.xml",
  "sample_data/area_names.csv",
  "density.py",
  "notebook_dashboard.py",
  "density-view.js",
  "density-view.css",
  "density-view.html",
  "check-annual.sql",
  "notebook_views.py",
  "notebook-views/frame.html",
  "notebook-views/document.html",
  "notebook-views/dashboard.html",
  "notebook-views/table.html",
  "notebook-views/map.svg",
  "notebook-views/municipality.svg",
  "data/rows.json",
  "data/map.json",
  "data/density/areas.json",
  "data/density/DF_X010.csv",
  "data/density/DF_X020.csv",
  "ds/analyse.ipynb",
  "ds/density_analysis.py",
  "ds/summary.json",
  "ds/backtest.json",
]) {
  const parent = path.lastIndexOf("/");
  if (parent !== -1) await Deno.mkdir(`${contents}/${path.slice(0, parent)}`, { recursive: true });
  await Deno.copyFile(`${source}/${path}`, `${contents}/${path}`);
}

const command = new Deno.Command("jupyter-lite", {
  args: ["build", "--lite-dir", work, "--contents", contents, "--output-dir", `${root}/_site/jupyterlite`],
  cwd: work,
  stdout: "inherit",
  stderr: "inherit",
});
const result = await command.output();
if (!result.success) throw new Error(`JupyterLite build failed (${result.code})`);
const output = `${root}/_site/jupyterlite`;
for (const path of ["files/analyse.ipynb", "files/ds/analyse.ipynb"]) await Deno.stat(`${output}/${path}`);
let storageSupported = false;
for await (const entry of Deno.readDir(`${output}/build`)) {
  if (entry.isFile && entry.name.endsWith(".js") &&
      (await Deno.readTextFile(`${output}/build/${entry.name}`)).includes("contentsStorageName")) {
    storageSupported = true;
    break;
  }
}
if (!storageSupported) throw new Error("JupyterLite copy storage support was not found");
const config = await Deno.readTextFile(`${output}/config-utils.js`);
const hook = "  const config = await jupyterConfigData();";
if (config.split(hook).length !== 2) throw new Error("JupyterLite startup changed; review notebook recovery");
const entryPath = `${output}/notebooks/index.html`;
const entry = await Deno.readTextFile(entryPath);
const original = "../config-utils.js";
const replacement = "../atlas-config-v232.js";
if (!entry.includes(original) && !entry.includes(replacement)) throw new Error("Missing JupyterLite configuration entry");
const recovery = `
  const copy = new URLSearchParams(location.search).get("atlasCopy");
  if (copy && /^[0-9a-f]{32}$/.test(copy)) {
    const name = "Data Atlas copy " + copy;
    config.contentsStorageName = name;
    config.workspacesStorageName = name;
    document.title = "Data Atlas · original copy";
  }
`;
await Deno.writeTextFile(`${output}/atlas-config-v232.js`, config.replace(hook, hook + recovery));
await Deno.writeTextFile(entryPath, entry.replace(original, replacement));

async function noindexJupyterLiteHtml(directory: string): Promise<void> {
  for await (const entry of await Deno.readDir(directory)) {
    const file = `${directory}/${entry.name}`;
    if (entry.isDirectory) await noindexJupyterLiteHtml(file);
    else if (entry.isFile && entry.name.toLowerCase().endsWith(".html")) {
      let html = await Deno.readTextFile(file);
      html = html.replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi, "");
      if (/<head\b[^>]*>/i.test(html)) {
        html = html.replace(/<head\b[^>]*>/i, (head) =>
          `${head}<meta name="robots" content="noindex,nofollow">`);
      } else if (/<html\b[^>]*>/i.test(html)) {
        html = html.replace(/<html\b[^>]*>/i, (htmlTag) =>
          `${htmlTag}<head><meta name="robots" content="noindex,nofollow"></head>`);
      } else {
        html = `<head><meta name="robots" content="noindex,nofollow"></head>\n${html}`;
      }
      await Deno.writeTextFile(file, html);
    }
  }
}
await noindexJupyterLiteHtml(output);
