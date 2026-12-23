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
