// Works in a release ZIP and in the merged website source tree.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';

const assets = existsSync('assets/data_atlas/infographics.json')
  ? new URL('../assets/data_atlas/', import.meta.url)
  : new URL('../../', import.meta.url);
await import(new URL('example-groups.js', assets));
const catalog = JSON.parse(readFileSync(new URL('infographics.json', assets), 'utf8'));

function* lessons(value) {
  if (!value || typeof value !== 'object') return;
  if (value.examples?.[0]?.language) yield value;
  for (const child of Object.values(value)) yield* lessons(child);
}

for (const page of lessons(catalog)) {
  test(page.id, () => {
    const groups = globalThis.groupAtlasExamples(catalog, page);
    const indexes = [];
    for (const group of groups) {
      assert.ok(group.list.length > 0);
      assert.equal(new Set(group.list.map(row => row.e.language)).size, 1);
      for (const row of group.list) {
        assert.equal(row.e, page.examples[row.k]);
        assert.equal(row.e.section, group.section);
        assert.equal(row.e.panel_label,group.label);
        indexes.push(row.k);
      }
    }
    assert.deepEqual(indexes.sort((a, b) => a - b), page.examples.map((_, i) => i));
    for (const project of [true, false]) {
      const keys = groups.filter(g => g.project === project).map(g => g.section);
      if (keys.includes('plot') && keys.includes('python')) {
        assert.ok(keys.indexOf('plot') < keys.indexOf('python'));
      }
    }
  });
}
