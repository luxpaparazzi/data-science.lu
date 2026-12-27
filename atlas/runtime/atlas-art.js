export function createAtlasArt({catalog, byId, topicUrl = id => `#${id}`, sectionUrl = (page, id) => `${topicUrl(page)}#${encodeURIComponent(id)}`, eager = false}) {
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function art(v){
 if(!v.wide?.length)return flatArt(v)
 let described=false
 function slice(start,end,w=0){
  const h=end-start
  if(h<.01)return ''
  const inSlice=items=>(items||[]).filter(q=>{const y=(q.top+q.height/2)*v.height/100;return y>=start&&y<end}).map(q=>({...q,top:(q.top*v.height/100-start)*100/h,height:q.height*v.height/h}));
  const content=flatArt({...v,hotspots:inSlice(v.hotspots),section_hotspots:inSlice(v.section_hotspots)},!described).replace('<object class="atlas" style="',`<object class="atlas atlas-panel-image" style="top:${-100*start/h}%;`)
  described=true
  return `<div class="atlas-panel-scroll"><div class="atlas-panel" style="aspect-ratio:400 / ${h};min-width:${w/16}rem">${content}</div></div>`
 }
 let html='',last=0
 for(const [y,h,w] of v.wide){html+=slice(last,y)+slice(y,y+h,w);last=y+h}
 return html+slice(last,v.height)
}
function spots(v){return `<div class="spots">${(v.hotspots||[]).map(h=>{
 const target=v.diagram_topic?.[h.target]||h.target;
 const name=byId.get(target)?.name||byId.get(h.target)?.name||target;
 return `<a href="${esc(topicUrl(target))}" title="${esc(name)}" aria-label="${esc(name)}" style="left:${h.left}%;top:${h.top}%;width:${h.width}%;height:${h.height}%"></a>`
}).join('')}${(v.section_hotspots||[]).map(h=>`<a href="${esc(sectionUrl(v.id,h.target))}" title="${esc(h.label)}" aria-label="${esc(h.label)}" style="left:${h.left}%;top:${h.top}%;width:${h.width}%;height:${h.height}%"></a>`).join('')}</div>`}
function flatArt(v,accessible=true){
 const url=esc(new URL(v.path,catalog.url).href);
 const context=v.lesson_context?.embedded_in_svg?v.lesson_context:null;
 const summary=[v.image_alt||v.name||v.path.split("/").pop(),context?.technical_objective,context?.business_question,context?.example_data].filter(Boolean).join(' ');
 return `<object class="atlas" style="aspect-ratio:${v.width} / ${v.height}" type="image/svg+xml" data-file="${url}"${eager?` data="${url}"`:''} tabindex="-1"${accessible?` role="img" aria-label="${esc(summary)}"`:' aria-hidden="true"'}></object>${spots(v)}`
}
return {art,spots,flatArt};
}
