import { readdir } from "node:fs/promises";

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
