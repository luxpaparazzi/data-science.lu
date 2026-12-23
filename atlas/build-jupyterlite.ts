const root = Deno.cwd();
const source = `${root}/assets/data_atlas/Demo-Luxembourg-Population`;
const work = `${root}/.quarto/jupyterlite`;
const contents = `${work}/contents`;
await Deno.mkdir(`${contents}/sample_data`, { recursive: true });
for (const path of [
  "analyse.ipynb",
  "sample_data/luxembourg_population.csv",
  "sample_data/lustat_population.xml",
  "sample_data/area_names.csv",
]) {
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
