// Import from atlas/ in the Quarto project or directly from the release.
const base = import.meta.url.includes('/website-changes/atlas/') ? '../../' : '../assets/data_atlas/';
await import(new URL(base+'example-groups.js',import.meta.url));
export function presentationFor(catalog, resolveTopic, resolveDemo = page=>page.public_path) {
 const shared=globalThis.AtlasPresentation;
 const ctx=shared.context(catalog,resolveTopic,resolveDemo);
 return {...ctx,order:page=>shared.orderPanels(page,catalog),installGroups:shared.installGroups,
  code(page,renderSnippet){
   return globalThis.groupAtlasExamples(catalog,page).map(group=>{
    const label=group.label.replaceAll('&','&amp;').replaceAll('<','&lt;');
    return '<details class="fold exampleCode" data-section="'+group.section+'"'+(group.list.every(({e})=>e.visibility)?' hidden':'')+'><summary>'+label+'</summary>'+
     group.list.map(({e,k})=>e.visibility==='project-or-direct'?'<div class="directSample" hidden>'+renderSnippet(e,k,group)+'</div>':renderSnippet(e,k,group)).join('')+'</details>';
   }).join('');
  }
 };
}
