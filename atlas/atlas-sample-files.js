import { readdir } from "node:fs/promises";
import { isCurrentSampleFile } from "./retired-plots.js";

export async function listSampleFiles(directory, prefix = "") {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await listSampleFiles(`${directory}/${entry.name}`, name));
    else if (entry.isFile()) files.push(name);
    else throw new Error(`Unexpected sample data entry: ${name}`);
  }
  return files;
}

export async function listAtlasFiles(root) {
  const [samples, demo] = await Promise.all([
    listSampleFiles(`${root}/sample_data`),
    listSampleFiles(`${root}/Demo-Luxembourg-Population/data`),
  ]);
  return [...samples.filter(isCurrentSampleFile),
    ...demo.map((name) => `Demo-Luxembourg-Population/data/${name}`)];
}
