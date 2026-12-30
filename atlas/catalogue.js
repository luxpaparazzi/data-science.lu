// Single source of the supplied Atlas catalogue location for generators, scripts and tests.
// The Atlas release decides the filename; change it here only. Browser and Python sources repeat it as
// literals, which atlas/catalogue_test.js keeps in step.
// Shared by Node and Deno: keep this module free of static runtime-specific imports.

export const CATALOGUE_FILE = "atlas-content.json";
export const CATALOGUE_PATH = `assets/data_atlas/${CATALOGUE_FILE}`;
export const CATALOGUE_URL_PATH = `/${CATALOGUE_PATH}`;
export const CATALOGUE_PUBLIC_URL = `https://www.data-science.lu${CATALOGUE_URL_PATH}`;

/** Reads the installed catalogue relative to the repository root (the working directory by default). */
export async function readCatalogue(root = ".") {
  const path = `${String(root).replace(/[\\/]+$/, "")}/${CATALOGUE_PATH}`;
  if (globalThis.Deno) return JSON.parse(await globalThis.Deno.readTextFile(path));
  const nodeFs = "node:fs/promises";
  const { readFile } = await import(nodeFs);
  return JSON.parse(await readFile(path, "utf8"));
}
