import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { atlasExampleResultKey, atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import "./runtime/example-groups.js";

test("example result identifiers distinguish all catalogue examples", async () => {
  const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
  const keys = atlasPages(catalog).flatMap((page) =>
    (page.examples || []).map((example, index) => atlasExampleResultKey(page, example, index)));
  assert.equal(new Set(keys).size, keys.length, "Example result identifiers must be unique");
});

test("example groups retain catalogue indexes and plots before Python", async () => {
  const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
  for (const page of atlasPages(catalog).filter((item) => item.examples?.length)) {
    const groups = globalThis.groupAtlasExamples(catalog, page);
    const indexes = [];
    for (const group of groups) {
      assert.ok(group.list.length, page.id);
      assert.equal(new Set(group.list.map((row) => row.e.language)).size, 1, page.id);
      const definition = catalog.example_groups.find((item) =>
        item.section === group.section && item.project === group.project);
      const section = catalog.sections.find((item) => item.id === group.section);
      assert.equal(group.label, definition?.label ?? section.label, page.id);
      for (const row of group.list) {
        assert.equal(row.e, page.examples[row.k], page.id);
        assert.equal(row.e.section, group.section, page.id);
        indexes.push(row.k);
      }
    }
    assert.deepEqual(indexes.sort((a, b) => a - b), page.examples.map((_, i) => i), page.id);
    for (const project of [true, false]) {
      const sections = groups.filter((group) => group.project === project).map((group) => group.section);
      if (sections.includes("plot") && sections.includes("python")) {
        assert.ok(sections.indexOf("plot") < sections.indexOf("python"), page.id);
      }
    }
  }
});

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
      if (expected && example.runner === "isomorphic-git") {
        assert.equal(example.site.output, undefined);
        assert.equal(expected.source, example.local_source);
      } else {
        assert.equal(example.site.output, expected?.output);
        if (expected) assert.match(example.site.output, /Illustrative/i);
      }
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
