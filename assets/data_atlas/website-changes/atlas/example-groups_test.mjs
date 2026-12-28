// Run from either the extracted Atlas or the integrated website.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const assets = new URL(import.meta.url.includes('/website-changes/atlas/')
  ? '../../' : '../assets/data_atlas/', import.meta.url);
await import(new URL('example-groups.js', assets));
const catalog = JSON.parse(readFileSync(new URL('infographics.json', assets), 'utf8'));

function* lessons(value) {
  if (!value || typeof value !== 'object') return;
  if (value.examples?.[0]?.language) yield value;
  for (const child of Object.values(value)) yield* lessons(child);
}

const pages = [...lessons(catalog)];
const keys = pages.flatMap(p => p.examples.map(e => e.id));
test('Complete catalogue and unique example IDs', () => {
  assert.ok(pages.length && keys.every(Boolean));
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(new Set(pages.map(p => p.id)).size, pages.length);
  assert.ok(pages.every(p => catalog.reading_order.includes(p.id)));
});

function checkPage(page) {
  // The helper supplies original indices. Boxes determine display order.
  const entries = new Map();
  for (const group of globalThis.groupAtlasExamples(catalog, page)) {
    assert.ok(group.list.length && group.label);
    assert.equal(new Set(group.list.map(row => row.e.language)).size, 1);
    for (const {e, k} of group.list) {
      assert.equal(e, page.examples[k]);
      assert.equal(e.section, group.section);
      assert.ok(!entries.has(e.id), 'Duplicate helper entry ' + e.id);
      entries.set(e.id, {e, k});
    }
  }
  const indices = [];
  assert.ok(page.example_boxes?.length, 'Missing example_boxes');
  for (const box of page.example_boxes) {
    assert.ok(box.project_id === null || catalog.project_order.includes(box.project_id),
      'Unknown project ' + box.project_id);
    const start = indices.length;
    for (const problem of box.problems) {
      assert.ok(problem.title && problem.groups.length, 'Empty problem');
      const sections = problem.groups.map(g => g.section);
      const ordered = ['plot', 'python', 'sql'].filter(s => sections.includes(s));
      assert.deepEqual(sections.filter(s => ordered.includes(s)), ordered, 'Technology order');
      for (const group of problem.groups) {
        const languages = new Set();
        for (const id of group.example_ids) {
          assert.ok(entries.has(id), 'Unknown example ' + id);
          const {e, k} = entries.get(id);
          assert.equal(e.project_id, box.project_id, 'Project mismatch ' + id);
          assert.equal(e.section, group.section, 'Section mismatch ' + id);
          assert.ok(e.example_anchor, 'Missing anchor ' + id);
          languages.add(e.language);
          indices.push(k);
        }
        assert.equal(languages.size, 1, 'Empty or mixed group');
      }
    }
    assert.equal(indices.length - start, box.count, 'Incorrect box count');
  }
  assert.deepEqual(indices.sort((a,b) => a-b), page.examples.map((_, i) => i),
    'Each original index must appear exactly once');
}
for (const page of pages) test(page.id, () => checkPage(page));

test('Reject broken group references, duplicate membership and wrong totals', () => {
  const source = pages.find(p => p.example_boxes[0].problems[0].groups[0].example_ids.length > 1);
  assert.ok(source);
  for (const mutate of [
    (box, ids) => { ids[0] = 'missing-id'; },
    (box, ids) => { ids[0] = ids[1]; },
    box => { box.count++; },
    box => { box.project_id = 'missing-project'; },
    box => { box.problems[0].groups[0].section = 'missing-section'; },
  ]) {
    const page = structuredClone(source);
    const box = page.example_boxes[0];
    mutate(box, box.problems[0].groups[0].example_ids);
    assert.throws(() => checkPage(page), assert.AssertionError);
  }
});
