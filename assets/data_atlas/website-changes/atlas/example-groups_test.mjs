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
    assert.ok(!('problems' in box || 'intro' in box || 'count' in box));
    assert.ok(box.introduction.length && box.introduction.every(t=>t.trim()));
    assert.equal(new Set(box.introduction).size,box.introduction.length);
    assert.ok(box.groups.length);
    if(box.section_index !== undefined) {
      const section=(page.duckdb_sections||page.implementation_sections)[box.section_index];
      assert.ok(Number.isInteger(box.section_index) && section && !section.collapsed);
    }
    for (const group of box.groups) {
        assert.ok(group.label.trim() && group.description.trim());
        assert.ok(['implementation','worked_example','simulation'].includes(group.kind));
        if(group.kind!=='implementation'){
          assert.ok(!group.example_ids && (group.kind!=='worked_example'||page.worked_example));
          continue;
        }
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
  assert.deepEqual(indices.sort((a,b) => a-b), page.examples.map((_, i) => i),
    'Each original index must appear exactly once');
}
for (const page of pages) test(page.id, () => checkPage(page));

test('Reject broken group references, duplicate membership and obsolete fields and missing text', () => {
  const source = pages.find(p => p.example_boxes[0].groups[0].example_ids?.length > 1);
  assert.ok(source);
  for (const mutate of [
    (box, ids) => { ids[0] = 'missing-id'; },
    (box, ids) => { ids[0] = ids[1]; },
    box => { box.count = 0; },
    box => { box.introduction = []; },
    box => { box.groups[0].description = ''; },
    box => { box.project_id = 'missing-project'; },
    box => { box.groups[0].section = 'missing-section'; },
  ]) {
    const page = structuredClone(source);
    const box = page.example_boxes[0];
    mutate(box, box.groups[0].example_ids);
    assert.throws(() => checkPage(page), assert.AssertionError);
  }
});

test('Complete catalogue inventory including independent cases',()=>{
  function* boxes(v){
    if (!v || typeof v!=='object')return;
    if(v.example_boxes)yield* v.example_boxes;
    for(const child of Object.values(v))yield* boxes(child);
  }
  assert.equal(catalog.schema_version,54);
  for(const page of pages){
    assert.ok(page.seo.display_title.trim(),page.id);
    for(const box of page.example_boxes){
      for(const row of box.groups)assert.ok(row.label.trim() && row.description.trim(),page.id);
    }
  }
  const all=[...boxes(catalog)],rows=all.flatMap(b=>b.groups);
  assert.equal(all.length,404);
  assert.deepEqual(['implementation','worked_example','simulation'].map(k=>rows.filter(r=>r.kind===k).length),[626,71,5]);
  assert.equal(keys.length,674);
});
