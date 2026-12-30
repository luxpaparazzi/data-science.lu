import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { CATALOGUE_FILE, CATALOGUE_PATH, CATALOGUE_URL_PATH, readCatalogue } from "./catalogue.js";

// Browser and Python code cannot import catalogue.js, so they repeat the location as literals.
const mirrors = {
  "atlas/atlas-page.js": CATALOGUE_URL_PATH,
  "atlas/runtime/atlas-catalog.js": CATALOGUE_PATH.replace(/^assets\//, ""),
  "atlas/runtime/atlas-gallery.js": CATALOGUE_URL_PATH,
  "atlas/runtime/atlas-render-parts.js": CATALOGUE_URL_PATH,
  "atlas/generate-site-social.py": `CATALOGUE_FILE = "${CATALOGUE_FILE}"`,
  "atlas/check-rendered-menus.py": `CATALOGUE_PATH = '${CATALOGUE_PATH}'`,
};

test("the configured Atlas catalogue exists and is the release catalogue", async () => {
  const catalogue = await readCatalogue();
  assert.equal(typeof catalogue.schema_version, "number");
  assert.ok(Array.isArray(catalogue.chapters) && catalogue.chapters.length > 0);
});

test("browser and Python catalogue literals mirror atlas/catalogue.js", () => {
  for (const [file, expected] of Object.entries(mirrors)) {
    assert.ok(readFileSync(file, "utf8").includes(expected), `${file} must reference ${expected}`);
  }
});

test("maintained sources no longer name a retired catalogue filename", () => {
  const retired = ["infographics.json"];
  const offenders = [];
  const visit = (directory) => {
    for (const name of readdirSync(directory)) {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) {
        if (!["node_modules", "test-fixtures"].includes(name)) visit(path);
      } else if (/\.(?:[cm]?js|ts|py|ya?ml|html)$/.test(name) && path !== join("atlas", "catalogue_test.js")) {
        const text = readFileSync(path, "utf8");
        retired.filter((old) => text.includes(old)).forEach((old) => offenders.push(`${path}: ${old}`));
      }
    }
  };
  ["atlas", "_translations", ".github"].forEach(visit);
  ["_quarto.yml"].forEach((file) => {
    if (retired.some((old) => readFileSync(file, "utf8").includes(old))) offenders.push(file);
  });
  assert.deepEqual(offenders, []);
});
