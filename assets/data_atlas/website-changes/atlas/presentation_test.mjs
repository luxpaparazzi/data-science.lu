import {presentationFor} from './presentation.mjs';
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const base=import.meta.url.includes('/website-changes/atlas/')?'../../':'../assets/data_atlas/';
const catalog=JSON.parse(readFileSync(new URL(base+'infographics.json',import.meta.url)));
function* records(v){
 if(!v||typeof v!=='object')return;
 if(v.editorial&&v.heading&&v.id)yield v;
 for(const p of Object.values(v))yield* records(p);
}
const pages=new Map([...records(catalog)].map(p=>[p.id,p]));
const view=presentationFor(catalog,id=>pages.get(id).seo.canonical_url);
let html='',examples=0,stories=0;
for(const chapter of catalog.chapters)for(const page of records(chapter)){
 if(page.chapter_end)html+=view.ending(page,chapter,t=>'<span>'+t.id+'</span>');
}
for(const page of pages.values()){
 if(page.worked_example?.presentation==='narrative'){
  assert.match(view.narrative(page.worked_example),/atlasCase/);stories++;
 }
 for(const box of view.boxes(page)){
  assert.ok(box.introduction.length>0);
  for(const g of box.groups){
   assert.equal(g.summary,g.label+' · '+g.description);
   for(const {e,k} of g.samples){assert.equal(page.examples[k],e);examples++}
  }
 }
}
assert.deepEqual(new Set(pages.keys()),new Set(catalog.reading_order));
assert.equal(pages.size,catalog.reading_order.length);
assert.equal(stories,71);
const grouped = [...pages.values()].flatMap(p=>(p.example_boxes||[]).flatMap(box=>box.groups.flatMap(g=>g.example_ids||[])));
assert.equal(new Set(grouped).size, grouped.length);
assert.equal(examples,grouped.length);
assert.equal(html.match(/class="more atlasEnding/g).length,14);
assert.equal(html.match(/<article /g).length,69);
assert.equal(new Set([...html.matchAll(/<tr id="([^"]+)"/g)].map(m=>m[1])).size,188);
assert.doesNotMatch(html,/undefined|href="#|<details open/);
console.log('Static chapter endings, narratives, routes and example indices OK');
