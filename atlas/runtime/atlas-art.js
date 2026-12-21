export function createAtlasArt({catalog, byId, topicUrl = id => `#${id}`, eager = false}) {
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function art(v){
 if(!v.wide?.length)return flatArt(v)
 function slice(start,end,w=0){
  const h=end-start
  if(h<.01)return ''
  const hotspots=v.hotspots.filter(q=>{const y=(q.top+q.height/2)*v.height/100;return y>=start&&y<end}).map(q=>({...q,top:(q.top*v.height/100-start)*100/h,height:q.height*v.height/h}))
  const content=flatArt({...v,hotspots}).replace('<object class="atlas" style="',`<object class="atlas atlas-panel-image" style="top:${-100*start/h}%;`)
  return `<div class="atlas-panel-scroll"><div class="atlas-panel" style="aspect-ratio:400 / ${h};min-width:${w/16}rem">${content}</div></div>`
 }
 let html='',last=0
 for(const [y,h,w] of v.wide){html+=slice(last,y)+slice(y,y+h,w);last=y+h}
 return html+slice(last,v.height)
}
function spots(v){return `<div class="spots">${v.hotspots.map(h=>`<a href="${esc(topicUrl(h.target))}" title="${esc(byId.get(h.target).name)}" aria-label="${esc(byId.get(h.target).name)}" style="left:${h.left}%;top:${h.top}%;width:${h.width}%;height:${h.height}%"></a>`).join('')}</div>`}
function flatArt(v){const url=esc(new URL(v.path,catalog.url).href);return `<object class="atlas" style="aspect-ratio:${v.width} / ${v.height}" type="image/svg+xml" data-file="${url}"${eager?` data="${url}"`:''} tabindex="-1" role="img" aria-label="${esc(v.name||v.path.split("/").pop())}"></object>${spots(v)}`}
return {art,spots,flatArt};
}
