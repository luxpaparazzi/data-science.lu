import { atlasExampleCaption } from "./atlas-example-caption.js";
import { referenceLanguagesFor, renderReferenceAlternatives } from "./atlas-reference-links.js";

export function createAtlasRenderParts({catalog, all, wanted, link, exampleLink=undefined, formatted, toolTable, art, edition, experimentMarkup, benchmarkMarkup=undefined, presentation=undefined}) {
 // Escape all catalogue-provided text at the HTML boundary.
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const defaultPresentation=globalThis.AtlasPresentation?.context?.(catalog);
 const renderNarrative=presentation?.narrative||defaultPresentation?.narrative;
 const workedSummary=(group,topic)=>{
  try{return atlasExampleCaption(group.label,group.description)}catch(error){
   throw new Error(`Invalid worked-example caption in ${topic.id}`,{cause:error});
  }
 };
 // Build lookup indexes once so all sections resolve catalogue IDs consistently.
 const byId=new Map(all.map(v=>[v.id,v]));
 const sectionOwners=new Map();
 for(const page of all)for(const section of page.implementation_sections||[]){
  const bodyIds=[...String(section.body||'').matchAll(/\bid=["']([^"']+)["']/gi)].map(match=>match[1]);
  for(const anchor of [section.anchor,...(section.subanchors||[]),...bodyIds].filter(Boolean)){
   const previous=sectionOwners.get(anchor);
   sectionOwners.set(anchor,previous===undefined||previous===page?page:null);
  }
 }
 const exampleOwners=new Map();
 for(const page of all)for(const example of page.examples||[]){
  for(const anchor of [example.id,example.example_anchor].filter(Boolean)){
   const previous=exampleOwners.get(anchor);
   exampleOwners.set(anchor,previous===undefined||previous===page?page:null);
  }
 }
 const furtherById=new Map(all.flatMap(page=>(page.gap?.topics||[]).map(topic=>[topic.id,{page,topic}])));
 const studyById=new Map(all.flatMap(page=>(page.study_topics||[]).map(topic=>[topic.id,{page,topic}])));
 const demoPages=catalog.demo_pages||[];
 const studyPages=catalog.study_pages||[];
 const directoryPages=[...demoPages,...studyPages];
 const demosById=new Map(demoPages.map(page=>[page.id,page]));
 const directoryPagesById=new Map(directoryPages.map(page=>[page.id,page]));
 const visiblePage=page=>page.publication_status!=='private_evaluation'||catalog.sitebuilder_include_private_evaluation===true;
 const pageForSourcePath=path=>directoryPages.find(page=>path===page.source_path||
  path.startsWith(page.source_path+'?')||path.startsWith(page.source_path+'#'));
 const publicUrlForSourcePath=path=>{
  const page=pageForSourcePath(path);
  return page?publicPageUrl(page)+path.slice(page.source_path.length):undefined;
 };
 const galleryOwner=all.find(page=>page.plot_gallery?.role==='gallery');
 function targetLink(id,label){
  const route=catalog.supplementary_routes?.[id];
  if(route){
   const page=byId.get(route.destination);
   if(!page)throw new Error(`Unknown supplementary destination ${route.destination}`);
   return link(page,label||page.name,route.fragment||undefined);
  }
  const fragment=furtherById.get(id)||studyById.get(id);
  const page=fragment?.page||sectionOwners.get(id)||byId.get(id)||byId.get(catalog.further_aliases?.[id]);
  if(!page)throw new Error(`Unknown Atlas target ${id}`);
  return link(page,label||fragment?.topic.title||page.name,fragment||sectionOwners.has(id)?id:undefined);
 }
 function exampleLinks(value){
  if(!value.example_links?.length)return '';
  const links=value.example_links.map(item=>{
   const page=byId.get(item.subject);
   if(!page)throw new Error(`Unknown example subject ${item.subject}`);
   return exampleLink(page,item.anchor,item.label);
  }).join(' · ');
  return value.example_links.length<=3
   ?'<p class="codeLinks">'+links+'</p>'
   :'<details class="fold codeLinks"><summary>Python examples</summary><p>'+links+'</p></details>';
 }
 function gallerySlot(page){
  const gallery=page.plot_gallery;
  if(!gallery)return '';
  if(gallery.role==='gallery')return `<atlas-plot-gallery id="${esc(gallery.anchor)}" role="region" aria-label="${esc(gallery.title)}" tabindex="-1"></atlas-plot-gallery>`;
  if(!galleryOwner)throw new Error('Missing Atlas plot gallery');
  return '<p class="galleryShortcut">'+link(galleryOwner,'Browse the Python plot gallery →',gallery.target)+'</p>';
 }
 const lessonGroups=new Map((catalog.chapters||[]).flatMap(chapter=>(chapter.lesson_groups||[]).map(group=>[group.id,group])));
 const project=catalog.applied_project;
 const steps=(project?.stages||[]).flatMap((stage,n)=>stage.examples.map(row=>{
  const page=byId.get(row.subject),example=page?.examples?.find(e=>e.id===row.example);
  if(!example)throw new Error(`Unknown project example ${row.subject}#${row.example}`);
  return {...row,page,example,stage:n+1,stageName:stage.title};
 }));
 const stepMap=new Map(steps.map((step,i)=>[step.subject+'\0'+step.example.id,i]));
 const stepLink=(step,label)=>exampleLink(step.page,step.example.id,label||step.example.title);
 const sampleUrl=path=>path.startsWith('sample_data/')?'/'+path:publicUrlForSourcePath(path)||path;
 const stageText=text=>esc(text).replaceAll('&lt;b&gt;','<b>').replaceAll('&lt;/b&gt;','</b>')
  .replaceAll('&lt;br&gt;','<br>').replaceAll('&amp;nbsp;','&nbsp;');
 function projectBlock(v){
  if(!project)return '';
  if(v.id===project.overview){
   const options=project.stages.map((stage,i)=>'<option value="'+i+'">'+esc((i+1)+'. '+stage.title)+'</option>').join('');
   const explorer=demoPages.find(page=>page.modes?.perspective);
   const panels=project.stages.map((stage,i)=>{
    const stageSteps=steps.filter(step=>step.stage===i+1);
    const subjectOrder=[];
    for(const step of stageSteps)if(!subjectOrder.includes(step.subject))subjectOrder.push(step.subject);
    const view=stage.dataset!==undefined&&explorer?'<p><a href="'+esc(publicPageUrl(explorer)+'?tool=perspective&dataset='+encodeURIComponent(stage.dataset))+'">'+esc(stage.view_label)+'</a></p>':'';
    return '<section class="projectStage" data-stage="'+i+'" tabindex="-1" id="stagePanel'+i+'"'+(i?' hidden':'')+'><span id="project-stage-'+i+'"></span><h3>'+esc(stage.question)+'</h3><p>'+stageText(stage.concept)+'</p><p>'+stageText(stage.calculation)+'</p><p>'+stageText(stage.interpretation)+'</p>'+view+'<details><summary>Calculations and code</summary>'+subjectOrder.map(subject=>{
     const page=byId.get(subject);
     return '<div class="projectSubject"><h4>'+link(page,page.name)+'</h4><ul>'+stageSteps.filter(step=>step.subject===subject).map(step=>'<li>'+stepLink(step)+'</li>').join('')+'</ul></div>';
    }).join('')+'</details></section>';
   }).join('');
   return '<details class="fold stageProject"><summary>Project · '+esc(project.title)+'</summary><div class="stageControls"><label>Stage <select data-project-stage>'+options+'</select></label><button type="button" data-project-previous>Previous</button><button type="button" data-project-next>Next</button></div>'+panels+'</details>';
  }
  return '';
 }
 function projectNav(v,e){
  const index=stepMap.get(v.id+'\0'+e.id);
  if(index===undefined)return '';
  const step=steps[index];
  return '<div class="journey stepNav" tabindex="-1" id="'+esc(e.id)+'"><strong>'+esc(project.title)+' · Stage '+step.stage+' of '+project.stages.length+' · '+esc(step.stageName)+'</strong><div>'+[
   index?stepLink(steps[index-1],'← Previous example'):'',
   link(byId.get(project.overview),'View complete lifecycle','stagePanel'+(step.stage-1)),
   index+1<steps.length?stepLink(steps[index+1],'Next example →'):stepLink(steps[0],'Restart the project')
  ].filter(Boolean).join(' · ')+'</div></div>';
 }
function resources(v,small=false){
 const link=(r,source='',label=r.name)=>'<li><a href="'+esc(r.url)+'"'+(r.language==='de'?' data-reference-language="de"':'')+' target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'+(r.language==='de'?' <span lang="de">[DE]</span>':'')+(source?' <span>('+esc(source)+')</span>':'')+(r.reason?'<p>'+esc(r.reason)+'</p>':'')+'</li>';
 const author=r=>Array.isArray(r.authors)?r.authors.join(', '):r.authors||r.author||r.instructor;
 const readingName=r=>author(r)&&r.book_title?[author(r),r.book_title,r.name].filter(Boolean).join(' · '):r.name;
 const books=free=>{
  const groups=new Map();
  for(const b of v.books||[]){
   if(Boolean(b.free)!==free)continue;
   const key=b.title+(b.url||'');
   if(!groups.has(key))groups.set(key,{b,sections:[]});
   groups.get(key).sections.push(esc(b.section)+(b.pages?' · '+(/[–-]/.test(b.pages)?'pp. ':'p. ')+esc(b.pages):''))
  }
  return [...groups.values()].map(({b,sections})=>{
   const title=esc(author(b)&&b.book_title?author(b)+' · '+b.book_title:author(b)&&!b.title.includes(author(b))?author(b)+' · '+b.title:b.title);
   const name=b.url?'<a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">'+title+'</a>':title;
   return '<li><cite>'+name+'</cite>'+(b.provider?' <span>('+esc(b.provider)+')</span>':'')+'<br>'+sections.join('<br>')+'</li>'
  })
 };
 const readings=[...(v.reading?[v.reading]:[]),...(v.readings||[])];
 const videos=[...(v.youtube||[]).map(r=>({...r,provider:'YouTube',free:true})),...(v.videos||[])];
 const legacyCourses=[v.datacamp,...(v.linkedin_learning||[])].filter(Boolean).map(r=>({...r,provider:r.url.includes('linkedin.com')?'LinkedIn Learning':'DataCamp',free:false}));
 const courses=[...(v.courses||[]),...legacyCourses];
 const courseLink=r=>link(r,r.provider,[author(r),r.course,r.name].filter(Boolean).filter((s,i,a)=>a.indexOf(s)===i).join(' · '));
 const cells=[
 ['Videos',videos.filter(r=>r.free!==false).map(r=>link(r,r.provider)),videos.filter(r=>r.free===false).map(r=>link(r,r.provider))],
 ['Readings',[...readings.filter(r=>r.free!==false).map(r=>link(r,r.provider,readingName(r))),...books(true),...(v.wiki?[link(v.wiki,'Wikipedia')]:[])],[...readings.filter(r=>r.free===false).map(r=>link(r,r.provider,readingName(r))),...books(false)]],
 ['Courses',courses.filter(r=>r.free===true).map(courseLink),courses.filter(r=>r.free!==true).map(courseLink)]
 ].filter(([,free,paid])=>free.length||paid.length);
 if(!cells.length)return '';
 const tag=small?'h3':'h2';
 return '<div class="resources"><'+tag+'>External resources</'+tag+'><div class="resgrid">'+cells.map(([label,free,paid])=>'<div class="rescell"><b>'+label+'</b><div class="resbody">'+(free.length?'<div class="rate free"><span>free</span><ul>'+free.join('')+'</ul></div>':'')+(paid.length?'<div class="rate paid"><span>paid</span><ul>'+paid.join('')+'</ul></div>':'')+'</div></div>').join('')+'</div></div>'
}
function documentation(e){
 // Catalogue documentation may contain SQL groups and separate downloadable files.
 if(e.language==='SQL'){
  const docs=e.docs||[];
  const groups=[...new Set(docs.map(r=>r.group).filter(group=>group&&group!=='Files'))];
  const rows=groups.map(group=>{
   const links=new Map(docs.filter(r=>r.group===group).map(r=>[r.url,r.label]));
   if(!links.size)return '';
   const label=group==='W3Schools'?'Tutorials':group;
   const items=[...links].map(([url,name])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name+(group==='W3Schools'?' (W3Schools)':''))+'</a>').join(' · ');
   return '<div class="sqlRow"><dt>'+label+'</dt><dd>'+items+'</dd></div>'
  }).join('');
  const files=new Map(docs.filter(r=>r.group==='Files').map(r=>[sampleUrl(r.url),r.label]));
  const fileLinks=[...files].map(([url,name])=>'<a download href="'+esc(url)+'">'+esc(name)+'</a>').join(' · ');
  return (rows?'<div class="inlineDocs sqlDocs"><b>External documentation:</b><dl>'+rows+'</dl></div>':'')+
   (fileLinks?'<div class="inlineDocs"><b>Example files:</b> '+fileLinks+'</div>':'')
 }
 const links=new Map();
 for(const r of e.docs||[]){
  if(!links.has(r.url))links.set(r.url,r.name)
 }
 if(!links.size)return '';
 return '<div class="inlineDocs"><b>External documentation:</b> '+[...links].map(([url,name])=>'<a '+(url.startsWith('sample_data/')?'download ':'target="_blank" rel="noopener noreferrer" ')+'href="'+esc(sampleUrl(url))+'">'+esc(name)+'</a>').join(' · ')+'</div>'
}
function fold(label,body,tech=''){
 if(!body)return '';
 const title=esc(label);
 return '<details class="fold" '+(tech?'data-tech="'+esc(tech)+'" ':'')+(wanted.has(tech)?'open':'')+'><summary>'+title+'</summary>'+body+'</details>'
}
function sanitizeDuckBody(body,topic){
 if(!body)return '';
 let value=String(body)
  .replace(/<\/?(?:script|iframe|object|embed)\b[^>]*>/gi,'')
  .replace(/\s(?:on[a-z]+|style)\s*=\s*(["']).*?\1/gi,'')
  .replace(/(?:href|src)\s*=\s*(["'])javascript:[\s\S]*?\1/gi,'');
 value=value.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi,(match,attributes,content)=>{
  const href=attributes.match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2]?.replaceAll('&amp;','&');
  if(!href)return match;
  const base=new URL(catalog.url||'https://www.data-science.lu/assets/data_atlas/atlas-content.json');
  const destination=new URL(href,base);
  const sameSite=destination.origin===base.origin||destination.origin==='https://www.data-science.lu';
  const page=pageForSourcePath(href)||(sameSite&&directoryPages.find(item=>
   destination.pathname===`/assets/data_atlas/${item.source_path}`||
   destination.pathname===item.public_path||destination.pathname===`${item.public_path}index.html`));
  return page&&!visiblePage(page)?content:match;
 });
 value=value.replace(/href=["']#([a-z0-9_-]+)["']/gi,(match,id)=>{
  if(new RegExp(`\\bid=["']${id}["']`,'i').test(body))return match;
  const page=byId.get(id);
  const example=topic?.examples?.find(item=>item.id===id||item.example_anchor===id);
  if(example)return match;
  const owner=sectionOwners.get(id)||furtherById.get(id)?.page||studyById.get(id)?.page||exampleOwners.get(id);
  return page?.share?.url_path ? `href="${esc(page.share.url_path)}"` :
   owner?.share?.url_path ? `href="${esc(owner.share.url_path)}#${esc(id)}"` : match;
 });
 const resolvePath=path=>{
  const raw=path.replaceAll('&amp;','&');
  if(/^(?:#|\/|[a-z][a-z0-9+.-]*:)/i.test(raw))return raw;
  const publicUrl=publicUrlForSourcePath(raw);
  if(publicUrl)return publicUrl;
  return raw.startsWith('sample_data/')?'/'+raw:assetUrl(raw).replace(/^https:\/\/www\.data-science\.lu(?=\/assets\/data_atlas\/)/,'');
 };
 value=value.replace(/\b(href|src|srcset)=(["'])([^"']+)\2/gi,(match,attribute,quote,path)=>{
  if(attribute.toLowerCase()==='srcset'){
   if(/^\s*data:/i.test(path))return match;
   path=path.split(',').map(candidate=>candidate.trim().replace(/^\S+/,resolvePath)).join(', ');
  }else path=resolvePath(path);
  return `${attribute}=${quote}${esc(path)}${quote}`;
 });
 return value;
}
function explorerMarkup(explorer){
 const config={...explorer,reference_languages:referenceLanguagesFor(catalog.reference_languages,explorer)};
 return `<atlas-explorer data-kind="${esc(explorer.kind)}" data-config="${esc(JSON.stringify(config))}"></atlas-explorer>`;
}
function implementationSections(v,i,excluded,examplesById,exampleIndices,boxesAt){
 const panel=(path,label)=>`<details class="fold atlasBenchmark" data-viewer="${esc(assetUrl(path).replace(/^https:\/\/www\.data-science\.lu(?=\/assets\/data_atlas\/)/,''))}"><summary>${esc(label)}</summary></details>`;
 const sections=v.implementation_sections||[];
 const body=sections.map((section,sectionIndex)=>{
  const integrated=v.integrated_article&&v.article_revision==='8.3';
  const anchor=section.anchor&&!(section.body||'').includes(`id="${section.anchor}"`)&&
   !(section.body||'').includes(`id='${section.anchor}'`)
   ?` id="${esc(section.anchor)}" tabindex="-1"`:'';
  const graphic=section.graphic?`<figure class="conceptFigure">${art(edition(section.graphic))}</figure>`:'';
  const explorer=section.explorer?explorerMarkup(section.explorer):'';
  let body=sanitizeDuckBody(section.body,v);
  if(integrated){
   body=body.replace(/<p\b[^>]*\bclass=["'][^"']*\bexampleGuide\b[^"']*["'][^>]*>[\s\S]*?<\/p>/gi,'');
  }
  if(integrated||/<span\s+data-atlas-box=/i.test(body)){
   body=body.replace(/<span\s+data-atlas-box=(["'])([^"']+)\1\s*>\s*<\/span>/gi,(_match,_quote,id)=>
    boxesAt.take('implementation',sectionIndex,id));
   if(boxesAt.has('implementation',sectionIndex))
    throw new Error(`Missing implementation example placeholder in ${v.id} section ${sectionIndex}`);
  }
  const sources=(section.source_files||[]).map(path=>({path,url:path.startsWith('sample_data/')?sampleUrl(path):assetUrl(path)}))
   .filter(file=>!body.includes(esc(file.url)))
   .map(file=>`<a href="${esc(file.url)}" download>${esc(file.path.split('/').at(-1))}</a>`).join(' · ');
  const examples=examplesForIds(v,i,(section.example_ids||[]).filter(id=>!excluded.has(id)),examplesById,exampleIndices);
  const heading=section.title?`<h2${anchor}>${esc(section.title)}</h2>`:anchor?`<span${anchor}></span>`:'';
  const content=`${heading}${graphic}${body}${sources?`<p>Source files: ${sources}</p>`:''}${sanitizeDuckBody(section.comparison,v)}${explorer}${exampleLinks(section)}`+
   (section.panel?panel(section.panel,section.label||section.title):'')+
   (section.additional_panels||[]).map(item=>panel(item.path,item.label)).join('')+examples;
  const classes='implementationUnit'+(integrated?' integratedUnit':'');
  return (boxesAt?.('implementation',sectionIndex)||'')+(section.collapsed
   ?`<details class="fold ${classes}"><summary>${section.label&&section.description?atlasExampleCaption(section.label,section.description):esc(section.title)}</summary>${content}</details>`
   :`<div class="${classes}">${content}</div>`);
 }).join('');
 return body+(boxesAt?.('implementation',sections.length)||'');
}
function duckChapter(v,i,excluded,examplesById,exampleIndices,boxesAt){
 // DuckDB sections, examples and benchmarks are all catalogue-controlled.
 const benchmark=v.duckdb_benchmark;
 const sections=v.duckdb_sections||[];
 const body=sections.map((part,sectionIndex)=>{
  const partBody=sanitizeDuckBody(part.body,v);
  const anchor=part.anchor?` id="${esc(part.anchor)}"`:'';
  const examples=examplesForIds(v,i,(part.example_ids||[]).filter(id=>!excluded.has(id)),examplesById,exampleIndices);
  return (boxesAt?.('duckdb',sectionIndex)||'')+`<div class="du-unit"${anchor}><h2>${esc(part.title)}</h2><div class="du-copy">${partBody}</div>${examples}</div>`;
 }).join('');
 const bench=benchmark?`<div class="du-unit"><h2>${esc(benchmark.title)}</h2><p>${esc(benchmark.description)}</p><p>${esc(benchmark.result)}</p><p>${esc(benchmark.method)}</p><details class="fold atlasBenchmark" id="${esc(benchmark.anchor||'benchmark')}" data-viewer="/assets/data_atlas/${esc(benchmark.path)}"><summary>${esc(benchmark.summary||benchmark.title)}</summary></details></div>`:'';
 return `<div class="du-chapter">${body}${boxesAt?.('duckdb',sections.length)||''}${bench}</div>`;
}
function browserAction(example){
 const action=example.browser_action;
 if(!action)return '';
 if(action.mode==='example'){
  const matches=all.flatMap(page=>(page.examples||[]).filter(item=>item.id===action.destination).map(item=>({page,item})));
  if(matches.length!==1)throw new Error(`Unknown or ambiguous browser example ${action.destination}`);
  return '<div class="atlasBrowserAction">'+exampleLink(matches[0].page,matches[0].item.example_anchor||matches[0].item.id,action.label)+'</div>';
 }
 if(!['link','embed'].includes(action.mode)||!/^(?:sample_data|Demo-Luxembourg-Population)\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.html(?:#[A-Za-z0-9_.-]+)?$/.test(action.destination)||action.destination.split('/').includes('..'))
  throw new Error(`Invalid browser action destination: ${action.destination}`);
 const href=action.destination.startsWith('sample_data/')?sampleUrl(action.destination):assetUrl(action.destination).replace(/^https:\/\/www\.data-science\.lu(?=\/assets\/data_atlas\/)/,'');
 const target='<a href="'+esc(href)+'" target="_blank" rel="noopener">'+esc(action.label)+'</a>';
 return action.mode==='embed'?'<details class="atlasBrowserAction atlasBrowserEmbed"><summary>'+esc(action.label)+'</summary>'+target+'</details>':'<div class="atlasBrowserAction">'+target+'</div>';
}
function exampleSnippet(v,i,e,k,multiple=false){
  if(e.saved_plot&&!/^sample_data\/population_plots\/[a-zA-Z0-9_-]+\.svg$/.test(e.saved_plot))
   throw new Error(`Invalid saved plot path for ${v.id}: ${e.saved_plot}`);
  const saved=e.saved_plot?'<div class="savedOutput"><img loading="lazy" src="'+esc(sampleUrl(e.saved_plot))+'" alt="'+esc(e.title)+'"></div>':
   e.saved_text?'<div class="savedOutput"><pre>'+esc(e.saved_text)+'</pre></div>':
   e.saved_rows?.length?'<div class="savedOutput"><b>Saved result</b><table><thead><tr>'+Object.keys(e.saved_rows[0]).map(key=>'<th scope="col">'+esc(key)+'</th>').join('')+'</tr></thead><tbody>'+e.saved_rows.map(row=>'<tr>'+Object.keys(row).map(key=>'<td>'+esc(row[key])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
  const id=e.example_anchor||(e.id&&!stepMap.has(v.id+'\0'+e.id)?e.id:'');
  const legacyAnchor=e.id&&e.id!==id&&!stepMap.has(v.id+'\0'+e.id)&&sectionOwners.get(e.id)!==v
   ?'<span id="'+esc(e.id)+'" tabindex="-1"></span>':'';
  const size=e.language==='Python'?catalog.browser_load_policy?.local_mb?.python:
   e.runner?.startsWith('duckdb-')?catalog.browser_load_policy?.local_mb?.duckdb:
   e.dialect==='SQLite'?catalog.browser_load_policy?.panel_mb?.['sqlite.html']:undefined;
  const rule=e.rule_table?'<div class="ruleTable" role="region" aria-label="'+esc(e.rule_table.caption)+'" tabindex="0"><table><caption>'+esc(e.rule_table.caption)+'</caption><thead><tr>'+e.rule_table.headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+e.rule_table.rows.map(row=>'<tr><th scope="row">'+esc(row[0])+'</th>'+row.slice(1).map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
  const methods=e.method_links?.length?'<div class="inlineMethods"><b>Methods</b> · '+e.method_links.map(m=>targetLink(m.subject,m.label)).join(' · ')+'</div>':'';
  const gallery=e.gallery&&galleryOwner?'<div class="plotBack">'+link(galleryOwner,'View this plot in the gallery →',galleryOwner.plot_gallery.anchor)
   .replace(' data-atlas-example','')
   .replace('<a ','<a data-gallery-key="'+esc(e.id)+'" ')
   .replace(/href="(\/[^"#]*)#/,`href="$1?plot=${encodeURIComponent(e.id)}#`)+'</div>':'';
  const git=e.runner==='isomorphic-git'&&e.git_lab;
  const localSource=git&&e.local_source?'<details class="atlasLocalSource"><summary>Local shell script</summary><pre><code>'+esc(e.local_source)+'</code></pre></details>':'';
  const registrationCheck=e.runner==='duckdb-register-csv'&&e.registration_check?'<div class="atlas-registration-check"><b>Read-only SQL check</b><pre><code>'+esc(e.registration_check)+'</code></pre></div>':'';
  const interpretation=e.interpretation?'<p class="interpretation"><b>Interpretation:</b> '+esc(e.interpretation)+'</p>':'';
  const interactive=e.interaction_markup&&e.interaction_id?'<div class="atlas-interaction-example" data-atlas-interaction-example="'+esc(e.interaction_id)+'">'+e.interaction_markup+'</div>':'';
  const result=saved||interpretation||interactive?'<div class="atlas-example-result atlas-example-output">'+interactive+saved+interpretation+'</div>':'';
  const codeTitle=multiple?esc(e.dialect||e.language):esc(e.title)+' · '+esc(e.dialect||e.language);
  return `${projectNav(v,e)}${legacyAnchor}<div class="snippet"${id?` id="${esc(id)}" tabindex="-1"`:''}${size?` data-runtime-size="${esc(size)}"`:''}${e.language==='Python'?` data-browser-runnable="${e.browser_runnable===true}" data-browser-blockers="${esc(JSON.stringify(e.browser_blockers||[]))}"${e.browser_reason?` data-browser-reason="${esc(e.browser_reason)}"`:''}`:''}><div class="codehead"><b>${codeTitle}</b><button class="copycode" type="button" aria-live="polite" data-page="${i}" data-code="${k}">Copy</button></div>${rule}${e.setup?.trim()?'<details class="inputs"><summary>Example setup · included when copied</summary><pre><code>'+formatted(e.setup,e.setuphtml)+'</code></pre></details>':''}<pre><code>${git?esc(e.git_lab.commands):formatted(e.code,e.highlighted)}</code></pre>${registrationCheck}${result}${localSource}${browserAction(e)}</div>${e.requirements?'<p class="interpretation">'+esc(e.requirements)+'</p>':''}${e.dialect_note?'<p class="dialect-note">'+esc(e.dialect_note)+'</p>':''}${documentation(e)}${methods}${gallery}${topicLinks(e.also_used_in,'Also used in')}`;
}
function normalizeProse(value){
 return String(value??'').normalize('NFC').toLocaleLowerCase().replace(/\s+/g,' ').trim().replace(/[.!?]+$/,'');
}
function exampleIndex(v){
 const examplesById=new Map((v.examples||[]).map(example=>[example.id,example]));
 const exampleIndices=new Map((v.examples||[]).map((example,index)=>[example.id,index]));
 if(examplesById.size!==exampleIndices.size||examplesById.size!==(v.examples||[]).length)
  throw new Error(`Duplicate example ID in ${v.id}`);
 return {examplesById,exampleIndices};
}
function examplesForIds(v,i,ids,examplesById,exampleIndices){
 if(!ids?.length)return '';
 return ids.map(id=>{
  const example=examplesById.get(id),k=exampleIndices.get(id);
  if(!example||k===undefined)throw new Error(`Missing example ${id} in ${v.id}`);
  const sampleLabel=ids.length>1?'<p class="exampleSampleLabel"><strong>'+esc(example.title)+'</strong></p>':'';
  const html=exampleSnippet(v,i,example,k,ids.length>1);
  const snippet=example.visibility==='project-or-direct'?'<div class="directSample" hidden>'+html+'</div>':html;
  return sampleLabel+snippet;
 }).join('');
}
function examples(v,i,excluded,examplesById,exampleIndices){
 if(!v.examples?.length)return '';
 return examplesForIds(v,i,(v.examples||[]).filter(example=>!excluded.has(example.id)).map(example=>example.id),examplesById,exampleIndices);
}
function exampleBoxes(v,i,workedCase,examplesById,exampleIndices,experimentMarkup){
 const boxes=v.example_boxes||[];
 const ids=new Set();
 const normal=[];
 const indexed={duckdb:new Map(),implementation:new Map()};
 let workedCount=0,simulationCount=0;
 const introWrapper=marker=>'<div class="projectExampleBox nonProjectExampleBox" '+marker+'>';
 const sectionKindFor=box=>{
  const targets=[];
  if(v.duckdb_sections?.length)targets.push({kind:'duckdb',length:v.duckdb_sections.length});
  if(v.implementation_sections?.length)targets.push({kind:'implementation',length:v.implementation_sections.length});
  if(targets.length!==1)throw new Error(`Ambiguous indexed example-box destination in ${v.id}`);
  const target=targets[0],index=box.section_index;
  if(!Number.isInteger(index)||index<0||index>=target.length)
   throw new Error(`Invalid example-box section index ${index} in ${v.id}`);
  return target;
 };
 const renderBox=(box,boxIndex)=>{
  const projectPage=box.project_id?byId.get(box.project_id):null;
  if(box.project_id&&!projectPage)throw new Error(`Unknown example project ${box.project_id} in ${v.id}`);
  if(projectPage&&(typeof projectPage.legend_label!=='string'||!projectPage.legend_label.trim()))
   throw new Error(`Missing ${box.project_id} legend_label referenced by ${v.id}`);
  const legend=projectPage?'<legend class="projectLegend">'+link(projectPage,projectPage.legend_label)+'</legend>':'';
  if(!Array.isArray(box.introduction)||!Array.isArray(box.groups))
   throw new Error(`Invalid schema 52 example box in ${v.id}`);
  if(box.introduction.some(text=>typeof text!=='string'))
   throw new Error(`Invalid example-box introduction in ${v.id}`);
  const sharedText=box.introduction;
  const introduction=sharedText.map(text=>'<p class="exampleLead">'+linkedProse(v,text)+'</p>').join('');
  const groups=box.groups.map((group,groupIndex)=>{
   const groupMarker=`data-example-group="${boxIndex}:${groupIndex}"`;
   if(group.kind==='implementation'){
    const section=catalog.sections.find(item=>item.id===group.section);
    if(!section?.technology)throw new Error(`Unknown example section ${group.section} in ${v.id}`);
    if(!Array.isArray(group.example_ids)||!group.example_ids.length)
     throw new Error(`Implementation group has no examples in ${v.id}`);
    for(const id of group.example_ids){
     if(ids.has(id))throw new Error(`Duplicate boxed example ${id} in ${v.id}`);
     ids.add(id);
    }
    const samples=examplesForIds(v,i,group.example_ids,examplesById,exampleIndices);
    return '<details class="fold exampleCode" '+groupMarker+' data-section="'+esc(group.section)+'" data-tech="'+esc(section.technology)+'"'+
     (wanted.has(section.technology)?' open':'')+'><summary>'+atlasExampleCaption(group.label,group.description,group.section)+'</summary>'+samples+'</details>';
   }
   if(group.kind==='worked_example'){
    if(!workedCase)throw new Error(`Missing worked-example body in ${v.id}`);
    workedCount++;
    return workedCase.render(group,sharedText,groupMarker);
   }
   if(group.kind==='simulation'){
    if(!experimentMarkup)throw new Error(`Missing simulation renderer in ${v.id}`);
    simulationCount++;
    const body=experimentMarkup(v);
    if(!body)throw new Error(`Simulation lab is empty in ${v.id}`);
    return '<details class="fold simulation" '+groupMarker+'><summary>'+atlasExampleCaption(group.label,group.description)+
     '</summary>'+body+'</details>';
   }
   throw new Error(`Unknown example group kind ${group.kind} in ${v.id}`);
  }).join('');
  const boxMarker=`data-example-box="${boxIndex}"`;
  return (projectPage?'<fieldset class="projectExampleBox" '+boxMarker+'>'+legend:introWrapper(boxMarker))+
   introduction+groups+(projectPage?'</fieldset>':'</div>');
 };
 for(const [boxIndex,box] of boxes.entries()){
  const markup=renderBox(box,boxIndex);
  if(Object.hasOwn(box,'section_index')){
   const target=sectionKindFor(box),slots=indexed[target.kind];
   if(!slots.has(box.section_index))slots.set(box.section_index,[]);
   slots.get(box.section_index).push({id:box.groups?.[0]?.example_ids?.[0],markup});
  }else normal.push(markup);
 }
 if(workedCase&&workedCount!==1)throw new Error(`Expected one worked-example group in ${v.id}, got ${workedCount}`);
 if(!workedCase&&workedCount)throw new Error(`Unexpected worked-example group in ${v.id}`);
 const wrap=items=>items.length?'<div class="projectSamples">'+items.join('')+'</div>':'';
 const at=(kind,index)=>wrap((indexed[kind].get(index)||[]).map(item=>item.markup));
 at.has=(kind,index)=>(indexed[kind].get(index)||[]).length>0;
 at.take=(kind,index,id)=>{
  const slots=indexed[kind].get(index)||[];
  const matches=slots.filter(item=>item.id===id);
  if(matches.length!==1)throw new Error(`Invalid example placeholder ${id} in ${v.id} section ${index}`);
  slots.splice(slots.indexOf(matches[0]),1);
  return wrap([matches[0].markup]);
 };
 return {html:wrap(normal),ids,indexed,hasSimulation:simulationCount>0,at};
}
function headline(v,tag='div'){
 const h=v.heading;
 const editorial=v.editorial;
 const day=Object.hasOwn(editorial||{},'sitemap_lastmod_on')
  ?editorial.sitemap_lastmod_on
  :editorial?.last_major_update_on;
 const date=day?'<small class="atlas-date">Last updated: <time datetime="'+esc(day)+'">'+esc(day.split('-').reverse().join('.'))+'</time></small>':'';
 return '<'+tag+' class="subject"><h1>'+esc(h.title)+'</h1>'+date+h.subtitles.map((line,i)=>{
  let text=esc(line);
  for(const a of h.links||[])if(a.line===i)text=text.replace(esc(a.label),link(byId.get(a.target),a.label));
  return '<p>'+text+'</p>'
 }).join('')+'</'+tag+'>'
}
function recap(c){
 const f=c.formula_summary;
 return '<details class="recap"><summary>'+esc(f.title)+' · '+esc(c.name)+'</summary><div class="recap-scroll" role="region" aria-label="'+esc(f.title+' · '+c.name)+'" tabindex="0"><table><thead><tr>'+f.columns.map(t=>'<th scope="col">'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+f.rows.map((r,i)=>'<tr id="formula-'+esc(c.id)+'-'+(i+1)+'"><th scope="row" data-label="'+esc(f.columns[0])+'">'+targetLink(r.subject,r.label)+'</th><td data-label="'+esc(f.columns[1])+'">'+esc(r.formula)+'</td><td data-label="'+esc(f.columns[2])+'">'+esc(r.meaning)+'</td></tr>').join('')+'</tbody></table></div></details>'
}
function linkedProse(v,text){
 const found=[];
 for(const ref of v.inline_links||[]){
  const target=byId.get(ref.target);
  const pos=text.indexOf(ref.text);
  if(!target||pos<0||target===v)continue;
  const passages=[...(v.lead||[]),v.explanation?.summary,...(v.explanation?.paragraphs||[]),
   ...(v.example_boxes||[]).flatMap(box=>box.introduction||[])];
  if(passages.find(t=>t?.includes(ref.text))!==text)continue;
  const example=ref.anchor&&(target.examples||[]).find(item=>item.example_anchor===ref.anchor||item.id===ref.anchor);
  if(ref.anchor&&!example&&furtherById.get(ref.anchor)?.page!==target&&studyById.get(ref.anchor)?.page!==target&&sectionOwners.get(ref.anchor)!==target)throw new Error('Invalid inline destination in '+v.id+': '+ref.target+'#'+ref.anchor);
  found.push({pos,end:pos+ref.text.length,html:example?exampleLink(target,example.example_anchor||example.id,ref.text):link(target,ref.text,ref.anchor)});
 }
 let html='',start=0;
 for(const part of found.sort((a,b)=>a.pos-b.pos)){
  if(part.pos<start)continue;
  html+=esc(text.slice(start,part.pos))+part.html;
  start=part.end;
 }
 return html+esc(text.slice(start));
}
// Schema 57 connected article revisions (SITEBUILDER v325): supplied HTML whose local fragments and
// [local-key|phrase] references resolve through connected_chapters.targets/routes in the context of their source.
const connectedIndex=catalog.connected_chapters||{};
const connectedIssues=[];
const siteTopicUrl=/^https:\/\/www\.data-science\.lu\/data-atlas\/([^/?#]+)\/(?:#([^"]*))?$/;
function connectedTarget(source,key){
 const target=connectedIndex.targets?.[key];
 const topicId=target?.topic||connectedIndex.routes?.[key]||(byId.has(key)?key:null);
 const page=topicId?byId.get(topicId):null;
 if(page){
  const anchor=target?.anchor||undefined;
  const snippet=anchor&&(page.connected?.snippets||[]).find(item=>item.id===anchor&&item.native_id);
  const example=snippet&&(page.examples||[]).find(item=>item.id===snippet.native_id);
  return example?{page,anchor:example.example_anchor||example.id,example:true}:{page,anchor};
 }
 // Fragments defined inside the source's own connected HTML, for example a recap's supplementary subjects.
 const own=[source.connected?.strip,...(source.connected?.paragraphs||[]),source.connected?.bridge].join('');
 if(new RegExp('\\bid="'+key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'"').test(own))return {page:source,anchor:key};
 return null;
}
function connectedLink(source,key,innerHtml,anchorOverride){
 const resolved=connectedTarget(source,key);
 if(!resolved){
  connectedIssues.push(source.id+': unresolved connected reference '+key);
  return '<span class="atlas-unresolved-link">'+innerHtml+'</span>';
 }
 const anchor=anchorOverride??resolved.anchor;
 const marker='\u0001';
 const html=resolved.example&&exampleLink?exampleLink(resolved.page,anchor,marker):link(resolved.page,marker,anchor);
 const parts=html.split(marker);
 return parts.length===2?parts[0]+innerHtml+parts[1]:html.replace(marker,innerHtml.replace(/<[^>]*>/g,''));
}
function connectedHtml(source,html){
 if(!html)return '';
 return String(html)
  .replace(/\[([\w-]+)\|([^\]]+)\]/g,(match,key,phrase)=>connectedLink(source,key,esc(phrase)))
  .replace(/<a\b([^>]*)\bhref="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/g,(match,before,href,after,inner)=>{
   if(href.startsWith('#'))return connectedLink(source,decodeURIComponent(href.slice(1)),inner);
   const site=href.match(siteTopicUrl);
   if(site&&byId.has(site[1]))return connectedLink(source,site[1],inner,site[2]?decodeURIComponent(site[2]):undefined);
   if(/^https?:\/\//.test(href)&&!/\btarget=/.test(before+after))return '<a'+before+'href="'+href+'"'+after+' target="_blank" rel="noopener noreferrer">'+inner+'</a>';
   return match;
  });
}
function connectedPassages(v){
 const c=v.connected;
 if(!c)return '';
 // The connected revision supplements the canonical opening; never render a passage twice.
 const plain=text=>normalizeProse(String(text||'').replace(/<[^>]*>/g,' ').replace(/\[[\w-]+\|([^\]]+)\]/g,'$1'));
 const canonical=new Set([...(v.lead||[]),v.explanation?.summary,...(v.explanation?.paragraphs||[])].filter(Boolean).map(plain));
 const paragraphs=(c.paragraphs||[]).filter(text=>!canonical.has(plain(text))).map(text=>{
  const html=connectedHtml(v,text);
  return /^\s*<(div|details|section|article|h\d|p|ul|ol|table)\b/i.test(html)?html:'<p>'+html+'</p>';
 }).join('');
 const bridge=c.bridge?'<p class="atlas-connected-bridge">'+connectedHtml(v,c.bridge)+'</p>':'';
 return paragraphs||bridge?'<div class="atlas-connected">'+paragraphs+bridge+'</div>':'';
}
function connectedStrip(v){
 return v.connected?.strip?connectedHtml(v,v.connected.strip):'';
}
function diagramChoices(v){
 if(!v.diagram_choices?.length)return '';
 return '<div class="diagramChoices">'+v.diagram_choices.map(choice=>{
  const page=byId.get(choice.target);
  if(!page)throw new Error('Invalid diagram destination in '+v.id);
  const title='<b>'+esc(choice.label)+'<span aria-hidden="true"> →</span></b>';
  const task=choice.task?'<strong>'+esc(choice.task)+'</strong>':'';
  return link(page,choice.label,choice.anchor).replace(/>[^<]*<\/a>$/,()=>'>'+title+task+esc(choice.question)+'</a>');
 }).join('')+'</div>';
}
function demoContext(v,placement){
 return (v.demo_context||[]).filter(row=>(row.placement||'prose')===placement).map(row=>{
  const parts=(row.links||[]).map(ref=>{
   const page=demosById.get(ref.page_id);
   const pos=row.text.indexOf(ref.text);
   if(!page||!ref.text||pos<0)throw new Error('Invalid contextual demo in '+v.id);
   return {pos,end:pos+ref.text.length,html:visiblePage(page)
    ?'<a href="'+esc(publicPageUrl(page)+(ref.settings||''))+'" target="_blank" rel="noopener">'+esc(ref.text)+'</a>':esc(ref.text)};
  });
  let html='',start=0;
  for(const part of parts.sort((a,b)=>a.pos-b.pos)){
   if(part.pos<start)throw new Error('Overlapping demo links in '+v.id);
   html+=esc(row.text.slice(start,part.pos))+part.html;
   start=part.end;
  }
  return '<p class="demoContext">'+html+esc(row.text.slice(start))+'</p>';
 }).join('');
}
function additionalDemoLinks(v){
 const entries=[v.population_demo,...(v.population_demo_links||[])].filter(Boolean);
 const seen=new Set((v.demo_context||[]).flatMap(row=>(row.links||[]).map(ref=>ref.page_id+'\0'+(ref.settings||''))));
 const links=[];
 for(const entry of entries){
  const key=entry.page_id+'\0'+(entry.settings||'');
  if(seen.has(key))continue;
  const page=directoryPagesById.get(entry.page_id);
  if(!page||!entry.label)throw new Error('Invalid population demo in '+v.id);
  seen.add(key);
  links.push('<a href="'+esc(publicPageUrl(page)+(entry.settings||''))+'" target="_blank" rel="noopener">'+esc(entry.label)+'</a>');
 }
 return links.length?'<p class="demoContext">'+links.join(' · ')+'</p>':'';
}
function explanation(v,omitSummary=false){
 const x=v.explanation;
 if(!x)return diagramChoices(v);
 const context=v.lesson_context?.embedded_in_svg?v.lesson_context:null;
 const embedded=new Set(context?[context.technical_objective,context.business_question,context.example_data].filter(Boolean):[]);
 const summary=(!x.summary||omitSummary||embedded.has(x.summary)?'':'<p class="concept-summary">'+linkedProse(v,x.summary)+'</p>')+notesFor(v,false,-1);
 const paragraphs=(x.paragraphs||[]).map((p,i)=>(embedded.has(p)?'':'<p>'+linkedProse(v,p)+'</p>')+notesFor(v,false,i));
 const choices=diagramChoices(v);
 if(choices&&v.choices_after===0&&paragraphs.length)paragraphs[0]+=choices;
 const body=summary+paragraphs.join('');
 return (body?'<div class="topic-explanation'+(v.project_sections?.length?' project-introduction':'')+'">'+body+'</div>':'')+(v.choices_after===0&&paragraphs.length?'':choices);
}
function notesFor(v,allNotes=false,after){
 const notes=v.notes||[];
 if(!notes.length)return '';
 const picked=notes.filter(note=>allNotes?note.placement==='claims':
  note.placement==='inline'&&(after===undefined||note.after===after));
 if(!picked.length)return '';
 const rows=picked.map(note=>{
  if(note.quote&&(note.sources?.length!==1||!note.text))throw new Error('A quotation needs one verified source.');
  const sources=(note.sources||[]).map(source=>'<small> [<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.label)+'</a>]</small>').join('');
  let text=note.quote
   ?(note.context?esc(note.context)+' ':'')+(note.presentation==='attributed_summary'?'':'<em class="verbatim">“'+esc(note.text)+'”</em>')
   :esc(note.text);
  for(const resource of note.resource_links||[])text=text.replace(esc(resource.text),()=>'<a href="'+esc(resource.url)+'" target="_blank" rel="noopener noreferrer">'+esc(resource.text)+'</a>');
  return '<div class="claimRow'+(note.role==='atlas'?' claimChoice':'')+(note.highlight?' caution':'')+'"><p>'+text+sources+'</p></div>';
 }).join('');
 return allNotes?'<details class="fold claims furtherCitations"><summary>Claims / Citations</summary><div class="atlasNotes">'+rows+'</div></details>':
  '<div class="atlasNotes">'+rows+'</div>';
}
function studyLink(id,short=false){
 const entry=studyById.get(id)||furtherById.get(id);
 if(!entry)throw new Error(`Unknown study topic ${id}`);
 return link(entry.page,(short&&entry.topic.menu_title)||entry.topic.title,id);
}
function lessonContext(v){
 // Lesson groups and analytical workflow tables are rendered from shared catalogue records.
 const groups=(v.group_links||[]).map(id=>{
  const group=lessonGroups.get(id);
  if(!group)throw new Error(`Unknown lesson group ${id}`);
  const further=(group.further_topics||[]).map(id=>studyLink(id)).join(' · ');
  return '<section id="'+esc(id)+'" tabindex="-1"><h2>'+esc(group.name)+'</h2><ol>'+[...group.lessons,...(group.context_links||[])].map(id=>{
   const page=byId.get(id);if(!page)throw new Error(`Unknown topic ${id}`);return '<li>'+link(page,page.menu_title||page.name)+'</li>';
  }).join('')+'</ol>'+(further?'<p class="studyLinks"><b>Further Reading:</b> '+further+'</p>':'')+'</section>';
 }).join('');
 const definitions=catalog.workflow_map?.stage_definitions||[];
 const table=(title,head,rows)=>'<div class="atlasWorkflow"><table><caption>'+esc(title)+'</caption><thead><tr>'+head.map(text=>'<th scope="col">'+esc(text)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((cell,i)=>i?'<td data-label="'+esc(head[i])+'">'+cell+'</td>':'<th scope="row">'+cell+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
 let workflow='';
 if(v.purposes?.length)workflow+=table(v.purposes_title||v.heading.title,(v.purposes_columns||['Purpose','What it helps you do']),v.purposes.map(row=>[link(byId.get(row.target),row.label),esc(row.text)]));
 if((v.workflow_rows?.length||v.id===catalog.workflow_map?.source)&&definitions.length){
  const stages=v.workflow_rows?.length?v.workflow_rows:definitions;
  workflow+='<ol class="visually-hidden workflow-description" aria-label="Analytical workflow">'+stages.map(row=>'<li>'+[row.label,row.method||row.activity,row.contributors,row.result].filter(Boolean).map(esc).join(' · ')+'</li>').join('')+'</ol>';
 }
 if(v.workflow_example?.length){
  const report=table(v.workflow_example_title||v.heading.title,v.workflow_example_columns||['Stage','Contributors','What the team produces'],v.workflow_example.map((row,i)=>[link(byId.get(row.target),typeof row.stage==='number'?definitions[row.stage-1]?.label:row.stage||definitions[i]?.label),esc(row.contributors),esc(row.deliverable)]));
  const c=v.supporting_case;
  workflow+=c?'<details class="fold supportingCase"><summary>Example · '+esc(c.name)+'</summary><figure class="caseFigure">'+art(edition(c))+'</figure>'+explanation(c)+'<details class="mapText"><summary>'+esc(v.workflow_example_details||'Responsibilities and results at each stage')+'</summary>'+report+'</details></details>':report;
 }
 return groups+workflow;
}
function followUp(v){
 const cards=(v.study_topics||[]).map(topic=>{
  const external=references(topic,true);
  return '<article id="'+esc(topic.id)+'" tabindex="-1"><h3>'+esc(topic.title)+'</h3><p>'+esc(topic.body)+'</p>'+toolSection(topic)+(external?'<details class="fold"><summary>External resources</summary>'+external+'</details>':'')+'</article>';
 }).join('');
 const links=(v.study_links||[]).map(id=>studyLink(id)).join(' · ');
 return (cards?'<section class="followUp"><h2>Further Reading</h2>'+cards+'</section>':'')+(links?'<p class="studyLinks"><b>Further study:</b> '+links+'</p>':'');
}
function references(v,direct=false){
 const body=resources(v,true).replace('<h3>External resources</h3>','');
 return direct?body:body?fold(catalog.sections.find(s=>s.id==='resources').label,body,'External resources'):''
}
function toolSection(v){
 const hasIntroductions=Object.keys(v.tool_introductions||{}).length||Object.keys(v.tools?.parent_introductions||{}).length;
 if(!v.tools?.items?.length&&!hasIntroductions)return '';
 const topic=v.tools?{...v,tools:{...v.tools,items:v.tools.items||[]}}:{...v,tools:{items:[]}};
 return fold(catalog.sections.find(s=>s.id==='tools').label,toolTable(catalog,all,topic,false,link),'Tools');
}
function assetUrl(path){
 const publicUrl=publicUrlForSourcePath(path);
 if(publicUrl)return publicUrl;
 const base=catalog.url||'/assets/data_atlas/atlas-content.json';
 return new URL(path,base).href;
}
function publicPageUrl(page){
 if(!/^\/(?:demos|studies)\/[a-z0-9_-]+\/?$/.test(page.public_path))throw new Error(`Invalid public page path: ${page.public_path}`);
 return page.public_path.replace(/\/?$/,'/');
}
function architecture(v){
 const a=v.architecture;
 if(!a)return '';
 const base=catalog.url||'/assets/data_atlas/atlas-content.json';
 const horizontal=a.path?new URL(a.path,base).href:'';
 const vertical=a.vertical?new URL(a.vertical,base).href:'';
 const table=a.rows?.length?'<div class="architectureTable"><table><tbody>'+a.rows.map(row=>'<tr>'+row.map((cell,index)=>{
  const tag=index===0?'th':'td';
  const attrs=index===0?' scope="row"':'';
  return '<'+tag+attrs+'>'+esc(cell)+'</'+tag+'>';
 }).join('')+'</tr>').join('')+'</tbody></table></div>':'';
 const image=horizontal||vertical?`<figure class="architectureFigure ${vertical?'architectureResponsive':''}">${horizontal&&vertical?'<picture><source media="(max-width:600px)" srcset="'+esc(vertical)+'"><img src="'+esc(horizontal)+'" alt="'+esc(a.title)+'"></picture>':'<img src="'+esc(horizontal||vertical)+'" alt="'+esc(a.title)+'">'}</figure>`:'';
 const example=a.example?`<p class="architectureExample"><a href="${esc(assetUrl(a.example))}">Open the example</a></p>`:'';
 return '<section class="architecture"><h2>'+esc(a.title)+'</h2><p class="architectureSummary">'+esc(a.summary)+'</p>'+image+table+example+'</section>';
}
function projectSections(v){
 if(!v.project_sections?.length)return '';
 const paragraph=p=>{
  const text=p.text||'';
  const refs=(p.links||[]).map(ref=>{
   const pos=text.indexOf(ref.label);
   if(pos<0||!ref.label)throw new Error(`Missing project link text in ${v.id}: ${ref.label}`);
   const url=new URL(ref.url);
   if(!['http:','https:'].includes(url.protocol))throw new Error(`Invalid project link in ${v.id}`);
   return {pos,end:pos+ref.label.length,label:ref.label,url:url.origin==='https://www.data-science.lu'?url.pathname+url.search+url.hash:url.href};
  }).sort((a,b)=>a.pos-b.pos);
  let html='',at=0;
  for(const ref of refs){
   if(ref.pos<at)throw new Error(`Overlapping project links in ${v.id}: ${ref.label}`);
   html+=esc(text.slice(at,ref.pos))+'<a href="'+esc(ref.url)+'">'+esc(ref.label)+'</a>';
   at=ref.end;
  }
  return '<p>'+html+esc(text.slice(at))+'</p>';
 };
 return v.project_sections.map(section=>'<section class="projectSection"><h2>'+esc(section.title)+'</h2>'+(section.paragraphs||[]).map(paragraph).join('')+'</section>').join('');
}
function projectResources(v){
 const asset=path=>{
  if(typeof path!=='string'||!path||path.startsWith('/')||path.split('/').some(part=>!part||part==='.'||part==='..'))
   throw new Error(`Invalid project asset in ${v.id}: ${path}`);
  return path.startsWith('sample_data/')?sampleUrl(path):assetUrl(path);
 };
 const dashboard=v.dashboard?'<p><a href="'+esc(asset(v.dashboard))+'" target="_blank" rel="noopener noreferrer">Open the dashboard</a></p>':'';
 const downloads=(v.downloads||[]).map(path=>{
  const html=/\.html?(?:[?#]|$)/i.test(path);
  return '<a href="'+esc(asset(path))+'"'+(html?' target="_blank" rel="noopener noreferrer"':' download')+'>'+esc(path.split('/').at(-1))+'</a>';
 }).join('');
 return dashboard+(downloads?'<section class="projectFiles"><h2>Data files</h2><div class="projectFileGrid">'+downloads+'</div></section>':'');
}
function projectFiles(v){
 const p=v.project_files;
 if(!p)return '';
 return '<section class="projectFiles"><h2>'+esc(p.title)+'</h2><div class="projectFileGrid">'+(p.files||[]).map(file=>{
  const url=assetUrl(file.path)+(file.fragment?'#'+encodeURIComponent(file.fragment):'');
  return '<a href="'+esc(url)+'">'+esc(file.name)+'</a>';
 }).join('')+'</div></section>';
}
function publishingAssetUrl(path, allowedFiles=[]){
 if(pageForSourcePath(path))return assetUrl(path);
 const allowed=path.startsWith('sample_data/');
 if(!allowed||!/^[/A-Za-z0-9._~-]+(?:\/[A-Za-z0-9._~-]+)*$/.test(path)||path.split('/').some(part=>!part||part==='.'||part==='..'))
  throw new Error('Invalid catalogue sample path: '+path);
 return path.startsWith('sample_data/')?'/'+path:'/assets/data_atlas/'+path;
}
function publishingDemo(v){
 const d=v.publishing_demo;
 if(!d)return '';
 for(const file of d.files||[]){publishingAssetUrl(file.path,d.files);for(const source of file.source_files||[])publishingAssetUrl(source,d.files);}
 if(d.groups)return d.groups.map(group=>{
  const demoPaths=[...new Set(demoPages.map(page=>page.source_path))];
  const files=(d.files||[]).filter(file=>file.path.startsWith(group.path_prefix)||
   demoPaths.includes(file.path));
  const links=files.map(file=>{
   const url=publishingAssetUrl(file.path,d.files)+(file.fragment?'#'+encodeURIComponent(file.fragment):'');
   return '<a href="'+esc(url)+'">'+esc(file.name)+'</a>'+ (file.source_files||[]).map(source=>'<a href="'+esc(publishingAssetUrl(source,d.files))+'">'+esc(source.split('/').at(-1))+'</a>').join('');
  });
  if(group.include_benchmark)links.push(link(byId.get(d.benchmark),'Benchmark topic'));
  const body='<p>'+esc(group.text)+'</p><div class="projectFileGrid">'+links.join('')+'</div>';
  return group.additional?'<details class="projectFiles extraExamples"><summary>'+esc(group.title)+'</summary>'+body+'</details>'
   :'<section class="projectFiles publishingDemo"><h2>'+esc(group.title)+'</h2>'+body+'</section>';
 }).join('');
 const text=d.text?'<p>'+esc(d.text)+'</p>':'';
 return '<section class="projectFiles publishingDemo"><h2>'+esc(d.title)+'</h2>'+text+'<div class="projectFileGrid">'+(d.files||[]).map(file=>{
  const url=assetUrl(file.path)+(file.fragment?'#'+encodeURIComponent(file.fragment):'');
  return '<a href="'+esc(url)+'">'+esc(file.name)+'</a>';
 }).join('')+'</div></section>';
}
function topicLinks(ids,label){
 if(!ids?.length)return '';
 const links=ids.map(id=>{
  const further=furtherById.get(id);
  if(further)return link(further.page,further.topic.title,id);
  const topic=byId.get(id);
  if(!topic)throw new Error(`Unknown related Atlas topic ${id}`);
  return link(topic);
 });
 return '<div class="studyLinks"><b>'+esc(label)+':</b> '+links.join(' · ')+'</div>';
}
function furtherCards(v){
 const groups=v.gap.group_order||[];
 for(const t of v.gap.topics)if(groups.length&&!groups.includes(t.group))throw new Error(`Unknown Further Reading group ${t.group} in ${v.id}`);
 return (groups.length?groups:['']).map(group=>{
  const items=v.gap.topics.filter(t=>!group||t.group===group);
  if(!items.length)return '';
  return (group?'<h2 class="studyGroup">'+esc(group)+'</h2>':'')+items.map(t=>{
   const lesson=byId.get(t.lesson_id);
   if(!lesson)throw new Error(`Unknown Further Reading lesson ${t.lesson_id} in ${v.id}`);
   const context=t.context_link;
   if(context&&!context.target)console.warn(`Missing context_link.target in ${v.id}#${t.id}`);
   const position=context?.inline&&context.target?t.body.lastIndexOf(context.label):-1;
   if(context?.inline&&context.target&&position<0)throw new Error(`Missing inline context label in ${t.id}`);
   const body=position<0?esc(t.body):esc(t.body.slice(0,position))+targetLink(context.target,context.label)+esc(t.body.slice(position+context.label.length));
   const external=references(t,true);
   return `<article id="${esc(t.id)}" tabindex="-1"><h3>${esc(t.title)}</h3><p>${body}</p>${context?.target&&!context.inline?'<p class="contextLink">'+targetLink(context.target,context.label)+'</p>':''}${notesFor(t)}${notesFor(t,true)}${toolSection(t)}${external?'<details class="fold"><summary>External resources</summary>'+external+'</details>':''}</article>`;
  }).join('');
 }).join('');
}
function supplements(v){
 const entries=(v.supplementary_examples||[]).map(id=>{
  const entry=furtherById.get(id);
  if(!entry)throw new Error(`Unknown supplementary example ${id} in ${v.id}`);
  const t=entry.topic;
  const applications=(t.applications||[]).map(a=>'<div><h4>'+esc(a.industry)+'</h4><p>'+esc(a.description)+'</p></div>').join('');
  let practice=esc(t.practice_prompt||'');
  if(t.practice_link){
   const position=(t.practice_prompt||'').indexOf(t.practice_link.phrase);
   if(position<0)throw new Error(`Missing practice link phrase in ${t.id}`);
   practice=esc(t.practice_prompt.slice(0,position))+targetLink(t.practice_link.target,t.practice_link.phrase)+esc(t.practice_prompt.slice(position+t.practice_link.phrase.length));
  }
  return '<section><h3>'+esc(t.title)+'</h3>'+(t.worked_example?'<p>'+esc(t.worked_example)+'</p>':'')+
   (practice?'<p>'+practice+'</p>':'')+exampleLinks(t)+(applications?'<div class="industryPair">'+applications+'</div>':'')+'</section>';
 });
 return entries.length?'<details class="fold supplement"><summary>Related examples</summary>'+entries.join('')+'</details>':'';
}
// Static example checks: chart_data is a labelled data table, model_check a closed disclosure linking its target topic.
function exampleChecks(v){
 const parts=[];
 if(v.chart_data){
  const d=v.chart_data;
  const head='<tr>'+d.columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr>';
  const rows=d.rows.map(r=>'<tr><th scope="row">'+esc(r[0])+'</th>'+r.slice(1).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('');
  parts.push('<table class="clinicData"><caption>'+esc(d.title)+'</caption><thead>'+head+'</thead><tbody>'+rows+'</tbody></table>');
 }
 if(v.model_check){
  const m=v.model_check;
  parts.push('<details class="exerciseOption"><summary>'+esc(m.title)+'</summary><p>'+esc(m.body)+' '+targetLink(m.target)+'</p></details>');
 }
 return parts.length?'<div class="exampleChecks">'+parts.join('')+'</div>':'';
}
function renderTopic(v,i){
 let className='',html;
 const {examplesById,exampleIndices}=exampleIndex(v);
 const lead=v.lead?.length?'<div class="lessonLead">'+v.lead.map(text=>'<p>'+linkedProse(v,text)+'</p>').join('')+'</div>':'';
 const worked=v.worked_example;
 const narrative=worked?.presentation==='narrative';
 const figure=worked?.path&&!narrative?'<figure class="exampleFigure">'+art(edition(worked))+'</figure>':'';
 const applied=v.id===project?.overview;
 const projectContent=applied?projectBlock(v):'';
 const exampleContext=demoContext(v,'example')+additionalDemoLinks(v);
 const workedCase=worked?{
  render(group,sharedText=[],groupMarker){
   const repeatedSummary=worked.explanation?.summary&&
    (normalizeProse(worked.explanation.summary)===normalizeProse(worked.description)||
     [...sharedText,group.description].some(text=>normalizeProse(text)===normalizeProse(worked.explanation.summary)));
   let explanationHtml='';
   if(narrative){
    if(!renderNarrative)throw new Error(`Narrative renderer is unavailable for ${v.id}`);
    explanationHtml=renderNarrative(worked,{omitSummary:Boolean(repeatedSummary)});
   }else explanationHtml=explanation(worked,Boolean(repeatedSummary));
   // Supplier legacy binding (interactions/legacy/bindings.json): clinic.mjs mounts into this empty element.
   const legacyClinic=v.clinic_actions?'<div class="exampleChecks" data-atlas-legacy="clinic.mjs"></div>':'';
   const body=figure+explanationHtml+exampleContext+legacyClinic+exampleChecks(v);
   return '<details class="fold workedExample" '+groupMarker+'><summary>'+workedSummary(group,v)+'</summary>'+body+'</details>';
  },
 }:null;
 const files=applied?'':projectFiles(v);
 const concept=(v.concept_intro?'<p>'+esc(v.concept_intro)+'</p>':'')+
  (v.concept_figure?.path?'<figure class="conceptFigure">'+art(edition(v.concept_figure))+'</figure>':'');
 const connected=connectedStrip(v)+connectedPassages(v);
 const intro=concept+explanation(v)+connected+demoContext(v,'prose')+(v.tool_overview_html?sanitizeDuckBody(v.tool_overview_html,v):'')+projectSections(v)+projectResources(v);
 const boxed=exampleBoxes(v,i,workedCase,examplesById,exampleIndices,experimentMarkup);
 const boxesAt=boxed.at;
 const remainingExperiment=boxed.hasSimulation||v.intro||v.gap?'':experimentMarkup(v);
 const relatedDemos=!worked&&exampleContext?'<details class="fold relatedDemos"><summary>Related demos</summary>'+exampleContext+'</details>':'';
 const practice=boxed.html+relatedDemos+((v.example_placement==='inline'||v.example_placement==='link')?'':supplements(v))+projectContent;
 if(v.intro){
  className='intro';
  const topics=v.g?all.filter(x=>x.g===v.g&&x!==v):all.filter(x=>x.c===v.c&&x.g&&x.id===x.g.landing);
  const distinct=v.path&&[v.explanation?.summary,...(v.explanation?.paragraphs||[])].includes(v.intro)?'':'<p>'+esc(v.intro)+'</p>';
  html=headline(v)+lead+(v.path?`<figure>${art(edition(v))}</figure>`+intro:connected)+lessonContext(v)+(benchmarkMarkup?.(v,(id,label)=>link(byId.get(id),label))||'')+implementationSections(v,i,boxed.ids,examplesById,exampleIndices,boxesAt)+practice+files+publishingDemo(v)+architecture(v)+distinct+(v.g?`<h2>${esc(v.exercise_title)}</h2><p>${esc(v.exercise)}</p><h2>Topics</h2><ol>${topics.map(x=>`<li>${link(x)}</li>`).join('')}</ol>`:`<h2>${esc(v.project_title)}</h2><div class="toolcards">${topics.map(x=>`<div class="guide"><h2>${link(x)}</h2>${esc(x.exercise)}</div>`).join('')}</div>`);
  if(v.c.other_tools&&!v.g)html+='<p>'+link(byId.get(v.c.other_tools.id))+'</p>';
  html+=notesFor(v,true)+toolSection(v)+references(v);
 }else if(v.gap){
  className='further';
  const cards=v.id===catalog.tool_directory.subject?'':furtherCards(v);
  if(v.chapter_end){
   html=presentation.ending(v,v.c,topic=>references(topic,true));
   const date=headline(v).match(/<small class="atlas-date">[\s\S]*?<\/small>/)?.[0]||'';
   if(date)html=html.replace('</h1>','</h1>'+date);
   if(connected)html=html.replace(/(<\/h1>(?:<small class="atlas-date">[\s\S]*?<\/small>)?)/,'$1'+connected);
  }else{
   html=v.id===catalog.tool_directory.subject?headline(v)+lessonContext(v)+notesFor(v,true)+toolTable(catalog,all,v,true,link)+references(v):'<details class="more" data-tech="Go further" open>'+headline(v,'summary')+'<div class="nextstudy">'+connected+lessonContext(v)+cards+notesFor(v,true)+references(v)+'</div></details>';
  }
  if(boxed.html)html+=practice;
 }else{
  html=headline(v)+lead+`<figure>${art(edition(v))}</figure>`+intro+lessonContext(v)+(benchmarkMarkup?.(v,(id,label)=>link(byId.get(id),label))||'')+exampleLinks(v)+(v.explorer?explorerMarkup(v.explorer):'')+(v.plot_gallery?.role==='shortcut'?gallerySlot(v):v.plot_gallery?.role==='gallery'?'<p class="galleryShortcut">'+link(v,v.plot_gallery.title,v.plot_gallery.anchor)+'</p>':'');
  if(v.tools_before_implementations)html+=toolSection(v);
  html+=implementationSections(v,i,boxed.ids,examplesById,exampleIndices,boxesAt);
  const sectionExamples=new Set([
   ...(v.implementation_sections||[]).flatMap(section=>section.example_ids||[]),
   ...(v.duckdb_sections||[]).flatMap(section=>section.example_ids||[]),
  ]);
  if(v.duckdb_sections) html+=practice+duckChapter(v,i,boxed.ids,examplesById,exampleIndices,boxesAt)+files+remainingExperiment+architecture(v)+notesFor(v,true)+toolSection(v)+topicLinks(v.further_links,'Further Reading')+references(v);
  else html+=practice+(v.plot_gallery?.role==='gallery'?gallerySlot(v):'')+files+remainingExperiment+architecture(v)+notesFor(v,true)+(v.tools_before_implementations?'':toolSection(v))+topicLinks(v.further_links,'Further Reading')+examples(v,i,new Set([...sectionExamples,...boxed.ids]),examplesById,exampleIndices)+references(v);
 }
 html+=v.chapter_end&&v.study_topics?presentation.ending(v,v.c,topic=>references(topic,true)):followUp(v);
 if(v.c?.formula_summary?.after_subject===v.id&&!all.some(page=>page.c===v.c&&page.chapter_end))html+=recap(v.c);
 return {className,html:renderReferenceAlternatives(html,catalog.reference_languages)};
}
return {renderTopic,resources,documentation,fold,examples,headline,recap,linkedProse,explanation,references,toolSection,furtherCards,connectedHtml,connectedIssues};
}
