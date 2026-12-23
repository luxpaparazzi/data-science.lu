import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";

test("Git outputs merge only into matching catalogue examples", async () => {
  const source = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
  const deltas = JSON.parse(await readFile("atlas/runtime/atlas-git-output.json", "utf8"));
  const original = JSON.stringify(source);
  const { catalog, unmatched } = mergeAtlasDeltas(source, deltas);
  assert.deepEqual(unmatched, []);
  assert.equal(JSON.stringify(source), original);

  const pages = atlasPages(catalog);
  const git = pages.filter((page) => page.id === "git_fundamentals" || page.id === "git_intermediate");
  for (const page of git) {
    for (const example of page.examples) {
      const expected = deltas[page.id]?.[example.title];
      assert.equal(example.site.output, expected?.output);
      if (expected) assert.match(example.site.output, /Illustrative/i);
    }
  }

  const changed = structuredClone(source);
  const title = Object.keys(deltas.git_intermediate)[0];
  assert.ok(title, "Expected at least one Git output to check for stale examples");
  const example = atlasPages(changed).find((page) => page.id === "git_intermediate")
    .examples.find((item) => item.title === title);
  assert.ok(example, "Expected the Git output to match a catalogue example");
  example.code += "\necho changed";
  const stale = mergeAtlasDeltas(changed, deltas);
  const staleExample = atlasPages(stale.catalog).find((page) => page.id === "git_intermediate")
    .examples.find((item) => item.title === title);
  assert.equal(staleExample.site.output, undefined);
  assert.deepEqual(stale.unmatched, [`git_intermediate\0${example.title}`]);
});
