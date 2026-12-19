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
  assert.equal(git.flatMap((page) => page.examples).length, 12);
  for (const example of git.flatMap((page) => page.examples)) {
    assert.match(example.site.output, /Illustrative/i);
  }

  const changed = structuredClone(source);
  const example = atlasPages(changed).find((page) => page.id === "git_intermediate").examples[0];
  example.code += "\necho changed";
  const stale = mergeAtlasDeltas(changed, deltas);
  assert.equal(atlasPages(stale.catalog).find((page) => page.id === "git_intermediate").examples[0].site.output, undefined);
  assert.deepEqual(stale.unmatched, [`git_intermediate\0${example.title}`]);
});
