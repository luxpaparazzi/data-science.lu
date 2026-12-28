// Historical illustration only. Use the site-owned generator.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
const local=process.argv.includes('--package');
const root=local?'':'assets/data_atlas/';
const atlas=JSON.parse(readFileSync(root+'infographics.json','utf8'));
const groups={demos:atlas.demo_pages, studies:atlas.study_pages};
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const css=`.atlas-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,305px),1fr));gap:22px;align-items:start}.atlas-cards a{display:block;color:#17394d!important;text-decoration:none!important;background:#fff;border:1px solid #ccdfe5;border-radius:12px;overflow:hidden;height:100%}.atlas-cards img{width:100%;display:block;aspect-ratio:1200/630;object-fit:contain;background:#eef5f8}.atlas-cards h2{color:#006e66;font-size:1.26rem;margin:20px 20px 8px;padding:0;border:0}.atlas-cards p{margin:10px 20px 22px;line-height:1.5}.atlas-cards small{display:block;margin:10px 20px 22px;color:#496578}.atlas-cards a:hover h2,.atlas-cards a:focus-visible h2{text-decoration:underline}.atlas-cards a:focus-visible{outline:3px solid #138671}`;
let menu='';
for(const [group,items] of Object.entries(groups)){
 const title=atlas.directory_pages[group].title;
 const seen=new Set();
 const html=items.map(d=>{
  if(!d.public_path.startsWith('/'+group+'/')||seen.has(d.public_path)||!existsSync(root+d.source_path)||!existsSync(root+d.open_graph.image_path)) throw Error('Check record '+d.id);
  seen.add(d.public_path);
  const href=local?'../'+d.source_path:d.public_path;
  const src=(local?'../':'/assets/data_atlas/')+d.open_graph.image_path;
  return '<a href="'+esc(href)+'"><img loading="lazy" src="'+esc(src)+'" alt="'+esc(d.open_graph.image_alt)+'"><h2>'+esc(d.menu_title || d.name)+'</h2><p>'+esc(d.directory_description)+'</p>'+(d.dataset_note?'<small>'+esc(d.dataset_note)+'</small>':'')+'</a>';
 }).join('\n');
 if(!html)throw Error('Empty '+title);
 const body='<style>'+css+'</style>\n<div class="atlas-cards">'+html+'</div>';
 const base=local?'':process.argv.includes('--prepare')?'website-changes/':'';
 mkdirSync(base+group,{recursive:true});
 if(local)writeFileSync('website-changes/'+group+'/index.qmd','---\ntitle: '+title+'\npage-layout: full\n---\n\n```{=html}\n'+body.replaceAll(/href="\.\.\/((?:studies|demos)\/[^"]+?)\/index.html"/g,'href="/$1/"').replaceAll('src="../png/','src="/assets/data_atlas/png/')+'\n```\n');
 if(local)writeFileSync(group+'/index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' | Data-Science.lu</title><style>body{margin:4vw auto;max-width:1220px;padding:0 4vw;background:#f4f8fa;color:#14364b;font:17px/1.45 system-ui}nav a{margin-right:1em;color:#006e66}h1{font-size:2.4em}</style><nav><a href="../index.html">Data Atlas</a><a href="../demos/index.html">Demos</a><a href="../studies/index.html">Studies</a></nav><main><h1>'+title+'</h1>'+body+'</main></html>');
 else writeFileSync(base+group+'/index.qmd','---\ntitle: '+title+'\npage-layout: full\n---\n\n```{=html}\n'+body+'\n```\n');
 menu+='      - text: '+title+'\n        menu:\n          - href: '+group+'/index.qmd\n            text: '+atlas.directory_pages[group].overview_label+'\n';
 for(const d of items)menu+='          - href: '+JSON.stringify(d.public_path)+'\n            text: '+JSON.stringify(d.menu_title || d.name)+'\n';
 if(group==='demos')menu+='          - href: experiments.qmd\n            text: Testing\n';
}
const tools=atlas.site_tools_menu;
if(tools.length!==7 || new Set(tools.map(x=>x.target)).size!==7 || tools.some(x=>!atlas.reading_order.includes(x.target))) throw Error('Invalid Tools menu');
const toolsBlock=['      # BEGIN ATLAS TOOLS','      - text: Tools','        menu:',...tools.flatMap(x=>['          - href: "/data-atlas/'+x.target+'/"','            text: '+JSON.stringify(x.label)]),'      # END ATLAS TOOLS'].join('\n');
if(local){
 writeFileSync('website-changes/atlas/tools-menu.yml',toolsBlock+'\n');
 writeFileSync('website-changes/atlas/directories.yml','      # BEGIN ATLAS DIRECTORIES\n'+menu+'      # END ATLAS DIRECTORIES\n');
}
if(!local){
 const file='_quarto.yml',src=readFileSync(file,'utf8');
 const block=/^      # BEGIN ATLAS DIRECTORIES\r?\n[\s\S]*?^      # END ATLAS DIRECTORIES/m;
 if(!block.test(src))throw Error('Apply the navigation patch first.');
 const toolsRE=/^      # BEGIN ATLAS TOOLS\r?\n[\s\S]*?^      # END ATLAS TOOLS/m;
 if(!toolsRE.test(src))throw Error('Replace the existing Tools entry with tools-menu.yml first.');
 const next=src.replace(toolsRE,()=>toolsBlock).replace(block,()=>'      # BEGIN ATLAS DIRECTORIES\n'+menu+'      # END ATLAS DIRECTORIES');
 if(next!==src)writeFileSync(file,next);
}
