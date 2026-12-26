/** Run at the site root with the matching catalogue and integrated renderer.
 * Tests the common presentation routines with the site's page link convention.
 * Site-specific references and template layout need post-merge browser checks.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const catalog = JSON.parse(await readFile('assets/data_atlas/infographics.json', 'utf8'));
const all = [];
function visit(v) {
  if (v && typeof v === 'object') {
    if (v.editorial && v.seo) all.push(v);
    else Object.values(v).forEach(visit);
  }
}
visit(catalog);
// Expose private helpers for a local function-level test without altering the site module.
const source = await readFile('atlas/runtime/atlas-render-parts.js','utf8');
const parts = source.replace(/return\s*\{\s*renderTopic,/, 'return {notesFor,followUp,renderTopic,');
assert.notEqual(parts,source,'Update fixture for the host module exports');
const module = await import('data:text/javascript;base64,'+Buffer.from(parts).toString('base64'));
const link=(v,label,fragment)=>'<a href="'+v.seo.canonical_url+(fragment?'#'+fragment:'')+'">'+(label||v.name)+'</a>';
const host = module.createAtlasRenderParts({catalog,all,wanted:new Set(),link});
test('One publication of each reviewed passage and separate resource links',()=>{
  let panels=0, count=0, studies=0;
  for (const v of all){
    const text=host.explanation(v), panel=host.notesFor(v), follow=host.followUp(v);
    const notes=v.notes||[], quotes=notes.filter(n=>n.quote);
    const result=text+panel;
    assert.equal((result.match(/class="sourceNote"/g)||[]).length, quotes.length,v.id);
    assert.equal(panel.includes('Claims / Citations'),notes.some(n=>n.placement==='claims'),v.id);
    if(panel)panels++;
    for(const n of quotes){
      const citation=(n.placement==='claims'?panel:text).replaceAll('&amp;','&').replaceAll('&#39;',"'");
      assert(citation.includes('“'+n.text+'”') && citation.includes(n.sources[0].label) && citation.includes(n.sources[0].url),v.id);
      count++;
    }
    for (const topic of v.study_topics||[]){
      for(const r of topic.readings){
        assert(follow.includes('studyReadings')&&follow.includes(r.url),v.id);
        studies++;
      }
    }
  }
  assert.deepEqual([all.length,panels,count,studies],[210,10,17,4]);
});
test('Further Reading preserves study cards, practice and useful links without generic references',()=>{
  let articles=0, plots=0, groups=0;
  for (const v of all.filter(v=>v.gap && v.id!==catalog.tool_directory.subject)){
    const cards=host.furtherCards(v);
    groups+=(cards.match(/class="studyGroup"/g)||[]).length;
    plots+=(cards.match(/class="miniPlot"/g)||[]).length;
    assert.doesNotMatch(cards,/Tool references|<b>Topic:|<b>From:|<summary>Tools|studyGroup[^>]*>[^<]*<span>/);
    for(const t of v.gap.topics){
      assert(cards.includes('id="'+t.id+'"'));
      if(t.practice_prompt)assert(cards.includes('Try it'));
      articles++;
    }
  }
  assert.deepEqual([articles,groups,plots],[158,51,8]);
});
