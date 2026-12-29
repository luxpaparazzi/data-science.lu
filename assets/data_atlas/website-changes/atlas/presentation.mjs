// Import from atlas/ in the Quarto project or directly from the release.
const base = import.meta.url.includes('/website-changes/atlas/') ? '../../' : '../assets/data_atlas/';
await import(new URL(base+'example-groups.js',import.meta.url));
export function presentationFor(catalog, resolveTopic, resolveDemo = page=>page.public_path) {
 const shared=globalThis.AtlasPresentation;
 const ctx=shared.context(catalog,resolveTopic,resolveDemo);
 return {...ctx,order:page=>shared.orderPanels(page,catalog),installGroups:shared.installGroups,
  // Reference data adapter only. Host markup and editor controls stay with the site.
  boxes(page) {
   const entries=new Map((page.examples||[]).map((e,k)=>[e.id,{e,k}]));
   return (page.example_boxes||[]).map(box=>({
    ...box,
    groups:box.groups.map(g=>({
     ...g,summary:g.label+' · '+g.description,
     samples:(g.example_ids||[]).map(id=>{
      if(!entries.has(id))throw Error('Missing example '+id+' in '+page.id);
      return entries.get(id)
     })
    }))
   }));
  }
 };
}
