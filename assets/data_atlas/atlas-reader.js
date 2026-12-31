loadAtlas((catalog, all) => {
const subjectMenu=document.querySelector('#atlasMenu nav');
for(const subject of catalog.site_atlas_menu){
 const link=document.createElement('a'); link.href='#'+subject.targets[0];link.textContent=subject.label;subjectMenu.append(link)
}
subjectMenu.addEventListener('click',()=>subjectMenu.parentElement.open=false);

const $=id=>document.getElementById(id),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const seriesByLesson=new Map(),studyById=new Map(),lessonGroups=new Map();
for(const chapter of catalog.chapters){
 for(const group of chapter.lesson_groups||[]){
  lessonGroups.set(group.id,group);
  for(const id of group.lessons)seriesByLesson.set(id,group);
 }
}
for(const v of all){
 for(const t of v.study_topics||[])studyById.set(t.id,{lesson:v,topic:t});
}
function studyLink(id,short=false){
 const t=studyById.get(id)?.topic||subjects.get(id);
 return t?'<a class="studyJump" href="#'+esc(id)+'">'+esc((short&&t.menu_title)||t.title)+'</a>':'';
}
function groupedMenu(rows,item,query){
 const rendered=new Set();
 return rows.map(v=>{
  const g=seriesByLesson.get(v.id);
  if(!g)return pageBranch(v,item);
  if(rendered.has(g.id))return '';
  rendered.add(g.id);
  const lessons=rows.filter(l=>seriesByLesson.get(l.id)===g);
  const heading=lessons.find(l=>l.id===g.heading_target);
  const topics=lessons.flatMap(l=>(l.study_topics||[]).map(t=>t.id));
  const jumps=[...new Set(topics)].map(id=>studyLink(id,true)).join('');
  const chosen=g.lessons.includes(current?.id)||g.further_topics?.includes(location.hash.slice(1));
  return '<details class="lessonGroup"'+(chosen||query||expanded?' open':'')+'><summary>'+(heading?item(heading,g.name):esc(g.name))+'</summary>'+
    lessons.filter(l=>l!==heading).map(l=>pageBranch(l,item)).join('')+
    (jumps?'<div class="studyGroup"><a href="#recap-time_series_analysis">Recap and new adventures</a>'+jumps+'</div>':'')+'</details>';
 }).join('');
}
function groupIntro(v){
 return (v.group_links||[]).map(id=>{
  const g=lessonGroups.get(id);
  return '<div class="seriesStart" data-lesson-group-id="'+esc(id)+'"><h2>'+esc(g.name)+'</h2><ol>'+
    [...g.lessons,...(g.context_links||[])].map(id=>{const p=byId.get(id);return '<li>'+link(p,p.menu_title||p.name)+'</li>'}).join('')+'</ol></div>';
 }).join('');
}
const presentation=AtlasPresentation.context(catalog);
function chapterEnd(v){
 return presentation.ending(v,v.c,t=>productAccess(t)+resources(t,true).replace('<h3>External resources</h3>',''));
}
function followUp(v){return v.study_topics?.length?chapterEnd(v):''}
function studyReferences(v){return '';
}

// The catalogue owns the single gallery host and every example it indexes.
const galleryOwner=all.find(p=>p.plot_gallery?.role==='gallery');
const galleryAnchor=galleryOwner.plot_gallery.anchor;
function gallerySlot(page){
 const g=page.plot_gallery;
 if(!g)return '';
 if(g.role==='shortcut')return '<p class="galleryShortcut"><a href="#'+esc(g.target)+'">Browse the Python plot gallery →</a></p>';
 return '<atlas-plot-gallery id="'+esc(g.anchor)+'" role="region" aria-label="'+esc(g.title)+'" tabindex="-1"></atlas-plot-gallery>';
}
let current,expanded=false,last=0;const link=(v,label)=>`<a href="#${v.id}">${esc(label??v.name)}</a>`;const indexed=new WeakMap();
function searchTerms(value){
 return value.toLowerCase().replace(/(visual|general|standard|optim|normal|harmon|special|categor|random|organ|summar|recogn|author|regular|priorit|material)is(ation|ations|e|es|ed|ing)\b/g,'$1iz$2').replace(/\bbox[ -]?plots?\b/g,'boxplot').replace(/\bmodelling\b/g,'modeling').replace(/\bneighbour/g,'neighbor').replace(/\bcolour/g,'color')
}
const clusterFor = new Map();
for(const cluster of catalog.tools_navigation){
 for(const child of cluster.children)clusterFor.set(child.id,cluster);
}
function sectionsOf(page){
 return [...(page.duckdb_sections||[]),...(page.implementation_sections||[])].filter(s=>s.anchor&&s.menu_title);
}
function sectionLink(section){
 return '<a href="#'+esc(section.anchor)+'">'+esc(section.menu_title)+'</a>';
}
function branch(label,body,open,cls=''){
 if(!body)return label;
 return '<details class="'+cls+'"'+(expanded||open?' open':'')+'><summary>'+label+'</summary>'+body+'</details>';
}
function pageBranch(page,item,label=page.menu_title||page.name){
 return branch(item(page,label),sectionsOf(page).map(sectionLink).join(''),current===page);
}
function groupMenu(group,children,item){
 const cluster=clusterFor.get(group.landing);
 if(cluster&&cluster.landing!==group.landing)return '';
 if(cluster){
  const nested=cluster.children.map(child=>{
   const page=byId.get(child.id);
   // Multi-page clusters list siblings explicitly. A child group such as SQL owns its other pages.
   if(child.id!==page.g.landing)return pageBranch(page,item,child.label);
   const other=children.filter(v=>v.g===page.g&&!clusterFor.has(v.id));
   const parts=sectionsOf(page).map(sectionLink).join('')+other.map(v=>pageBranch(v,item)).join('');
   return branch(item(page,child.label),parts,current===page||other.includes(current));
  }).join('');
  return branch(item(byId.get(cluster.landing),cluster.label,false),nested,clusterFor.get(current?.g?.landing)===cluster,'toolCluster');
 }
 const landing=byId.get(group.landing);
 const members=children.filter(v=>v.g===group&&(v!==landing||group.include_landing_in_list));
 const contents=members.map(v=>pageBranch(v,item)).join('');
 return branch(item(landing,group.name,!group.include_landing_in_list),contents,current?.g===group);
}
function trail(v){
 if(!v.c)return [link(v,v.name),esc(v.menu_title)].filter(Boolean).join(' / ');
 const path=[v.c.include_landing_in_list&&v.id===v.c.landing?esc(v.c.name):link(byId.get(v.c.landing),v.c.name)];
 const series=seriesByLesson.get(v.id);
 if(series&&series.heading_target!==v.id)path.push('<span>'+esc(series.name)+'</span>');
 const cluster=clusterFor.get(v.g?.landing);
 if(cluster){
  path.push(cluster.landing===v.id?esc(cluster.label):link(byId.get(cluster.landing),cluster.label));
  const child=cluster.children.find(k=>k.id===v.id);
  if(!child){
   const group=cluster.children.find(k=>k.id===v.g.landing);
   path.push(link(byId.get(group.id),group.label));
  }
  path.push(link(v,child?.label||v.menu_title||v.name));
 }else{
  if(v.g)path.push(link(byId.get(v.g.landing),v.g.name));
  if((v.id!==v.c.landing||v.c.include_landing_in_list)&&(v.id!==v.g?.landing||v.g?.include_landing_in_list))path.push(link(v,v.menu_title||v.name));
 }
 return path.join(' / ');
}
function tree(){let q=searchTerms($('search').value.trim());let match=v=>{
 if(!q)return true;
 if(!indexed.has(v))indexed.set(v,searchTerms(JSON.stringify([v.id===v.c?.landing?v.c.name:null,v.id===v.g?.landing?v.g.name:null,clusterFor.get(v.id)?.children.find(k=>k.id===v.id)?.label,clusterFor.get(v.id)?.landing===v.id?clusterFor.get(v.id).label:null,sectionsOf(v).map(s=>s.menu_title),v.seo.display_title,v.seo.title,v.seo.h1,v.search_aliases,v.example_boxes?.map(b=>[b.introduction,b.groups.map(g=>g.description)]),v.plot_gallery?.title,v.implementation_sections?.map(t=>t.title),v.duckdb_sections?.map(t=>t.title),v.diagram_choices?.map(t=>t.question),v.demo_context?.map(t=>t.text),v.name,v.menu_title,v.heading,v.diagram_terms,v.notes,v.study_topics,seriesByLesson.get(v.id)?.name,v.purposes,v.workflow_example,v.supporting_case,v.id===catalog.tool_directory.subject?catalog.tool_catalogue:null,toolItems(v).map(t=>[t.name,t.application]),v.intro,v.explanation,v.worked_example?.name,v.worked_example?.explanation,v.worked_example?.diagram_terms,v.gap?.topics?.map(t=>[t.title,t.body,t.worked_example,t.applications]),v.seo?.keywords,...(v.examples||[]).map(e=>e.example_anchor?[e.title,e.docs?.map(d=>d.name)]:e.title),...[v.readings,v.courses,v.videos,v.books,v.youtube,v.datacamp,v.linkedin_learning].flat().filter(Boolean).map(r=>r.title||r.name||'')])));
 return q==='ols'?/\bols\b|ordinary least squares/.test(indexed.get(v)):indexed.get(v).includes(q)
};const hits=q?[...subjects.values()].filter(t=>q==='ols'?/\bols\b|ordinary least squares/.test(searchTerms(t.title)):searchTerms(t.title).includes(q)).map(t=>'<a class="cardHit" href="#'+esc(t.id)+'"><small>'+esc(topicOwner.get(t.id)?.g?.name||topicOwner.get(t.id)?.c?.name)+' · Additional subjects</small>'+esc(t.title)+'</a>').join(''):'';
const galleryHit=q&&searchTerms(galleryOwner.plot_gallery.title).includes(q)?'<a class="cardHit" href="#'+galleryAnchor+'"><small>Data Visualization Principles</small>'+esc(galleryOwner.plot_gallery.title)+'</a>':'';
const item=(v,label=v.chapter_end&&v.gap?v.menu_title:v.name,active=true)=>`<a href="#${v.id}" ${active&&v===current?'aria-current="page"':''}>${esc(q?v.seo.display_title:label)}</a>`;
const heading=(label,id)=>'<div class="navCategory" role="heading" aria-level="1">'+item(all.find(p=>p.id===id),label,false)+'</div>';
if(q){
 // Only matching destinations belong in search. Parent labels are not additional results.
 const results=all.map(v=>{
  const sections=sectionsOf(v).filter(t=>searchTerms(t.menu_title+' '+t.title).includes(q));
  const result=match(v)?item(v):'';
  return (result&&v.c?.landing===v.id&&!v.c.groups&&!v.c.infographics.length&&!v.c.further?'<div class="singleChapter">'+result+'</div>':result)+sections.map(sectionLink).join('');
 }).join('');
 $('tree').innerHTML=galleryHit+hits+results;
 const seen=new Set();
 for(const a of $('tree').querySelectorAll('a')){
  if(seen.has(a.hash))a.remove();
  else seen.add(a.hash);
 }
 return;
}

$('tree').innerHTML=catalog.chapters.map((c,i)=>{
 const first=byId.get(c.landing);
 const children=all.filter(v=>v.c===c&&v!==first);
 let prefix='';
 if(c.navigation_group!==catalog.chapters[i-1]?.navigation_group){
  const overview=byId.get(c.navigation_group_overview);
  prefix=heading(c.navigation_group,overview?.id||c.landing);
  if(overview)prefix+='<div class="singleChapter">'+item(overview,overview.menu_title)+'</div>';
 }
 if(!children.length)return prefix+'<div class="singleChapter">'+item(first,c.name)+'</div>';
 const jump=first===galleryOwner?'<a class="galleryNav" href="#'+galleryAnchor+'">'+esc(galleryOwner.plot_gallery.title)+'</a>':'';
 const body=c.show_groups
  ? c.groups.map(g=>groupMenu(g,children,item)).join('')+children.filter(v=>!v.g).map(v=>pageBranch(v,item)).join('')
  : groupedMenu(c.include_landing_in_list?[first,...children]:children,item,'');
 return prefix+branch(item(first,c.name,!c.include_landing_in_list),jump+body,current?.c===c);
}).join('');
}
function external(name,url,provider){return `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a> (${esc(provider)})</li>`}
const loadArt = new IntersectionObserver(items=>{
 for(const item of items) if(item.isIntersecting){
  const node=item.target
  node.data=node.dataset.file
  loadArt.unobserve(node)
 }
},{rootMargin:'800px'})
function watchArt(){
 loadArt.disconnect()
 document.querySelectorAll('object.atlas[data-file]:not([data])').forEach(node=>loadArt.observe(node))
}
const pane=$('content'), pages=[], byId=new Map(all.map(v=>[v.id,v]));
const portrait=matchMedia('(orientation: portrait)');
function wantPortrait(){
 const mode=$('layout').value;
 return mode==='p'||(mode!=='l'&&(portrait.matches||pane.clientWidth<=pane.clientHeight||pane.clientWidth<=45*parseFloat(getComputedStyle(document.documentElement).fontSize)))
}
let usePortrait=wantPortrait();
pane.dataset.layout=usePortrait?'portrait':'original';
const edition=v=>usePortrait&&v.portrait?{...v.portrait,name:v.name,image_alt:v.portrait.image_alt||v.image_alt,diagram_topic:v.diagram_topic}:v;
function art(v){
 if(!v.wide?.length)return flatArt(v)
 function slice(start,end,w=0){
  const h=end-start
  if(h<.01)return ''
  const hotspots=(v.hotspots||[]).filter(q=>{const y=(q.top+q.height/2)*v.height/100;return y>=start&&y<end}).map(q=>({...q,top:(q.top*v.height/100-start)*100/h,height:q.height*v.height/h}))
  const content=flatArt({...v,hotspots}).replace('<object class="atlas" style="',`<object class="atlas" style="position:absolute;left:0;top:${-100*start/h}%;height:auto;`)
  return `${w?'<div class="panLabel">Scroll across the chart to see all values →</div>':''}<div ${w?'tabindex="0" role="region" aria-label="Scrollable chart"':''} style="overflow-x:auto;max-width:100%;overscroll-behavior-x:contain"><div style="position:relative;overflow:hidden;aspect-ratio:400 / ${h};min-width:${w/16}rem;width:100%">${content}</div></div>`
 }
 let html='',last=0
 for(const [y,h,w] of v.wide){html+=slice(last,y)+slice(y,y+h,w);last=y+h}
 return html+slice(last,v.height)
}
function flatArt(v){return `<object class="atlas" style="aspect-ratio:${v.width} / ${v.height}" type="image/svg+xml" data-file="${v.path}" tabindex="-1" role="img" aria-label="${esc(v.image_alt||v.name||v.path.split("/").pop())}"></object><div class="spots">${(v.section_hotspots||v.hotspots||[]).map(h=>`<a data-rect="${h.left} ${h.top} ${h.width} ${h.height}" href="#${v.diagram_topic?.[h.target]||h.target}" title="${esc(h.label||subjects.get(v.diagram_topic?.[h.target]||h.target)?.title||byId.get(h.target)?.name||h.target)}" aria-label="${esc(h.label||subjects.get(v.diagram_topic?.[h.target]||h.target)?.title||byId.get(h.target)?.name||h.target)}" style="left:${h.left}%;top:${h.top}%;width:${h.width}%;height:${h.height}%"></a>`).join('')}</div>`}
function downloads(v){
 for(const id of ['save','png']){
  $(id)?.removeAttribute('id');
  const link=pages[all.indexOf(v)]?.querySelector('[data-art-file="'+id+'"]');
  if(link)link.id=id;
 }
}
function imageFiles(v){return v?.pinterest?'<details class="shareImages"><summary>Share</summary><a href="'+esc(v.pinterest.image_path)+'" target="_blank" rel="noopener" data-no-prefetch>Open Pinterest PNG</a></details>':''}
function locationTag(v){
 return v.environment?'<small class="where '+v.environment+'">'+(v.environment==='local'?'Local':'Cloud')+'</small>':''
}
const authorText=r=>Array.isArray(r.authors)?r.authors.join(', '):r.authors||r.author||r.instructor;
function readingTitle(r){
 const author=authorText(r);
 if(!author||!r.book_title)return '';
 const title=author+' · '+r.book_title;
 return title+(r.name&&!title.includes(r.name)?' · '+r.name:'')
}
function resources(v,small=false){
 const benefit=r=>r.reason?'<small class="resourceBenefit">'+esc(r.reason)+'</small>':'';
 const link=(r,source='',label=r.name)=>'<li>'+locationTag(r)+'<a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'+(r.language==='de'?' <span lang="de" title="German">[DE]</span>':'')+(source?' <span>('+esc(source)+')</span>':'')+benefit(r)+'</li>';
 const readingLink=r=>{
  const label=readingTitle(r);
  return label?link(r,'',label):link(r,r.provider)
 };
 const books=free=>{
  const groups=new Map();
  for(const b of v.books||[]){
   if(Boolean(b.free)!==free)continue;
   if(!groups.has(b.title + (b.url || "")))groups.set(b.title + (b.url || ""),{b,sections:[]});
   groups.get(b.title + (b.url || "")).sections.push(esc(b.section)+(b.pages ? ' · '+(/[–-]/.test(b.pages)?'pp. ':'p. ')+esc(b.pages) : ''))
  }
  return [...groups.values()].map(({b,sections})=>{
   const author=authorText(b);
   const title=esc(author&&b.book_title?author+' · '+b.book_title:author&&!b.title.includes(author)?author+' · '+b.title:b.title);
   const name=b.url?'<a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">'+title+'</a>':title;
   return '<li><cite>'+name+'</cite>'+(b.provider?' <span>('+esc(b.provider)+')</span>':'')+'<br>'+sections.join('<br>')+benefit(b)+'</li>'
  })
 };
 const readings=[...(v.reading?[v.reading]:[]),...(v.readings||[])];
 const videos=[...(v.youtube||[]).map(r=>({...r,provider:r.channel?r.channel+' · YouTube':'YouTube',free:true})),...(v.videos||[])];
 const legacyCourses=[v.datacamp,...(v.linkedin_learning||[])].filter(Boolean).map(r=>({...r,provider:r.url.includes('linkedin.com')?'LinkedIn Learning':'DataCamp',free:false}));
 const courses=[...(v.courses||[]),...legacyCourses];
 const courseLink=r=>{
  const lesson=r.course&&r.name?.endsWith(' · '+r.course)?r.name.slice(0,-r.course.length-3):r.name;
  return link(r,r.provider,[...new Set([authorText(r),r.course,lesson].filter(Boolean))].join(' · '))
 };
 const cells=[
 ['Videos',videos.filter(r=>r.free!==false).map(r=>link(r,r.provider)),videos.filter(r=>r.free===false).map(r=>link(r,r.provider))],
 ['Readings',[...readings.filter(r=>r.free!==false).map(readingLink),...books(true),...(v.wiki?.name&&v.wiki?.url?[link(v.wiki,'Wikipedia')]:[])],[...readings.filter(r=>r.free===false).map(readingLink),...books(false)]],
 ['Courses',courses.filter(r=>r.free===true).map(courseLink),courses.filter(r=>r.free!==true).map(courseLink)]
 ].filter(([,free,paid])=>free.length||paid.length);
 if(!cells.length)return '';
 const tag=small?'h3':'h2';
 return '<div class="resources">'+((v.readings||[]).some(r=>r.environment==='cloud')?'<p class="cloudNote">Cloud guides are free to read. Running them may require an account and incur charges.</p>':'')+'<'+tag+'>External resources</'+tag+'><div class="resgrid">'+cells.map(([label,free,paid])=>'<div class="rescell"><b>'+label+'</b><div class="resbody">'+(free.length?'<div class="rate free"><span>free</span><ul>'+free.join('')+'</ul></div>':'')+(paid.length?'<div class="rate paid"><span>paid</span><ul>'+paid.join('')+'</ul></div>':'')+'</div></div>').join('')+'</div></div>'
}
function ruleTable(t){
 if(!t)return '';
 return '<div class="ruleTable" role="region" aria-label="'+esc(t.caption)+'" tabindex="0"><table><caption>'+esc(t.caption)+'</caption><thead><tr>'+t.headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+t.rows.map(row=>'<tr><th scope="row">'+esc(row[0])+'</th>'+row.slice(1).map(z=>'<td>'+esc(z)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function methodLinks(e){
 if(!e.method_links?.length)return '';
 return '<div class="inlineMethods"><b>Methods</b> · '+e.method_links.map(m=>'<a href="#'+esc(m.subject)+'">'+esc(m.label)+'</a>').join(' · ')+'</div>'
}
function documentation(e){
 if(e.language==='SQL'){
  const rows=['DuckDB','SQLite','SQL Server','MariaDB','PostgreSQL','W3Schools','Files'].map(group=>{
   const links=new Map(e.docs.filter(r=>r.group===group).map(r=>[r.url,r.label]));
   if(!links.size)return '';
   const label=group;
   const items=[...links].map(([url,name])=>'<a '+(url.startsWith('sample_data/')?'download ':'')+'target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name+(group==='W3Schools'?' (W3Schools)':''))+'</a>').join(' · ');
   return '<div class="sqlRow"><dt>'+label+'</dt><dd>'+items+'</dd></div>'
  }).join('');
  return '<div class="inlineDocs sqlDocs"><span class="minorLabel">Documentation:</span><dl>'+rows+'</dl></div>'
 }
 const links=new Map();
 for(const r of e.docs||[]){
  if(!links.has(r.url))links.set(r.url,r.name)
 }
 if(!links.size)return '';
 return '<div class="inlineDocs"><span class="minorLabel">Documentation:</span> '+[...links].map(([url,name])=>'<a '+(url.startsWith('sample_data/')?'download ':'')+'target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name)+'</a>').join(' · ')+'</div>'
}
const settings=catalog.display_preferences;
const prefKey='dataAtlas.openExamples';
let wanted=new Set(catalog.sections.find(s=>s.id==='tools').open_by_default?['Tools']:[]);
try{wanted=new Set(JSON.parse(localStorage.getItem(prefKey)||JSON.stringify([...wanted])).filter(t=>settings.includes(t)&&t!=='External resources'))}catch{}
$('choices').innerHTML=settings.map((t,i)=>'<label><input type="checkbox" value="'+i+'" '+(wanted.has(t)?'checked':'')+'> '+esc(t==='External resources'?'Resources':t)+'</label>').join('');
function caption(label,description){
 const code=!['Example','Numerical example','Visualisation','Simulation'].includes(label);
 const path=code?'M7 6l-5 6 5 6m10-12 5 6-5 6M14 4l-4 16':'M3 3v18h18M8 16v-4m5 4V5m5 11V9';
 return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="'+path+'"/></svg><span><strong>'+esc(label)+'</strong> · '+esc(description)+'</span>'
}
function fold(label,body,tech='',description=''){
 if(!body)return '';
 const title=description?caption(label,description):esc(label);
 return '<details class="fold" '+(tech?'data-tech="'+esc(tech)+'" ':'')+((wanted.has(tech))?'open':'')+'><summary>'+title+'</summary>'+body+'</details>'
}
function formatted(code, markup){
 if(!markup)return esc(code);
 const template=document.createElement('template');
 template.innerHTML=markup;
 return template.content.textContent.trimEnd()===code.trimEnd()?markup:esc(code);
}
const project=catalog.applied_project;
const routeItems=project.stages.flatMap((stage,n)=>stage.examples.map(row=>{
 const page=byId.get(row.subject),example=page.examples.find(e=>e.id===row.example);
 return {...row,page,title:example.title,stage:n+1,stageName:stage.title};
}));
const stepMap=new Map(routeItems.map((r,i)=>[r.example,i]));
const exampleLink=(r,label)=>'<a href="#'+r.example+'" title="'+esc(r.title)+'">'+esc(label||r.title)+'</a>';
function stageLessons(stage,index){
 const links=routeItems.filter(r=>r.stage===index+1).map(r=>'<li>'+exampleLink(r)+'</li>').join('');
 const format=x=>esc(x).replaceAll('&lt;b&gt;','<b>').replaceAll('&lt;/b&gt;','</b>').replaceAll('&lt;br&gt;','<br>').replaceAll('&amp;nbsp;',' ');
 return '<section class="projectStage" role="region" tabindex="0" aria-label="Project stage" id="stagePanel'+index+'"'+(index?' hidden':'')+'><h3>'+esc(stage.question)+'</h3><p>'+format(stage.concept)+'</p><p class="calculation">'+format(stage.calculation)+'</p><p>'+format(stage.interpretation)+'</p><p>Data explorer · <a target="_blank" rel="noopener" href="demos/self-service-bi/index.html?tool=perspective&amp;dataset='+stage.dataset+'">'+esc(stage.view_label)+'</a></p><details><summary>Calculations and code</summary><ol>'+links+'</ol></details></section>'
}
function projectBlock(v){
 if(v.id===project.overview){
  const n=project.stages.length;
  return '<div class="journey stageProject"><div class="projectGrid" id="projectStages" tabindex="-1" role="region" aria-label="'+esc(project.title)+' project stages">'+
   '<div class="compactStage"><label>Stage <select id="stageChoice">'+project.stages.map((s,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(s.title)+'</option>').join('')+'</select></label><button type="button" data-stage-move="-1" aria-disabled="true" aria-label="Previous stage">‹</button><button type="button" data-stage-move="1" aria-label="Next stage">›</button></div>'+
   '<span id="stagePosition" class="visually-hidden" aria-live="polite"></span>'+project.stages.map(stageLessons).join('')+'</div></div>';
 }
 return '';
}
let selectedStage=0,stageVisited=false;
pane.addEventListener('change',ev=>{if(ev.target.id==='stageChoice'){stageVisited=true;setProjectStage(+ev.target.value)}});
function setProjectStage(index,focus=false){
 const grid=$('projectStages'),n=project.stages.length;
 if(!grid||index<0||index>=n)return;
 selectedStage=index;
 $('stageChoice').value=String(index); grid.querySelectorAll('.projectStage').forEach((el,i)=>el.hidden=i!==index);
 grid.querySelectorAll('[data-stage-move]').forEach(btn=>{
  const to=index+Number(btn.dataset.stageMove);
  btn.setAttribute('aria-disabled',String(to<0||to>=n));
 });
 $('stagePosition').textContent=(index+1)+' / '+n+' · '+project.stages[index].title;
 if(focus)$('stageChoice').focus();
}
function returnToProject(){
 const grid=$('projectStages');
 if(!grid||location.hash!=='#'+project.overview)return;
 for(let el=grid.parentElement;el;el=el.parentElement)if(el.matches('details'))el.open=true;
 (grid.closest('.workedExample')||grid).scrollIntoView({block:'start'});
 $('stageChoice').focus({preventScroll:true});
}

pane.addEventListener('click',e=>{
 const btn=e.target.closest('[data-stage-move]');
 if(btn){
  if(btn.getAttribute('aria-disabled')==='true')return;
  stageVisited=true;
  setProjectStage(btn.hasAttribute('data-stage')?Number(btn.dataset.stage):selectedStage+Number(btn.dataset.stageMove));
  return;
 }
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return;
 const uid=a.hash.slice(1);
 if(a.closest('#projectStages'))stageVisited=true;
 if(stepMap.has(uid)){stageVisited=true;setProjectStage(routeItems[stepMap.get(uid)].stage-1)}
 if(uid!==project.overview||!a.closest('.journey'))return;
 const prev=a.closest('.stepNav')?.id;
 const source=routeItems[stepMap.get(prev)]||routeItems.find(r=>r.subject===a.closest('section[data-subject]')?.dataset.subject);
 if(source)setProjectStage(source.stage-1);
 stageVisited=true;requestAnimationFrame(returnToProject);
});
function restoreProjectStage(){
 if(stageVisited&&location.hash==='#'+project.overview)requestAnimationFrame(returnToProject);
}
window.addEventListener('popstate',restoreProjectStage);
window.addEventListener('hashchange',restoreProjectStage);
function projectNav(e){
 const i=stepMap.get(e.id);if(i===undefined)return '';
 const r=routeItems[i];
 return '<div class="journey stepNav" tabindex="-1" id="'+r.example+'"><strong>'+esc(project.title)+' · Stage '+r.stage+' of '+project.stages.length+' · '+esc(r.stageName)+'</strong><div>'+
 [i?exampleLink(routeItems[i-1],'← Previous example'):'',link(byId.get(project.overview),'View complete lifecycle'),i+1<routeItems.length?exampleLink(routeItems[i+1],'Next example →'):exampleLink(routeItems[0],'Restart the project')].filter(Boolean).join(' &nbsp; · &nbsp; ')+'</div></div>';
}
function showStep(id,push){
 const r=routeItems[stepMap.get(id)],target=$(id);
 if(!r||!target)return;
 if(push&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
 $('panel').classList.remove('show');
 setProjectStage(r.stage-1);
 stageVisited=true;
 reveal(target);
 active(all.indexOf(r.page));
 target.focus({preventScroll:true});
 pane.scrollTop+=target.getBoundingClientRect().top-pane.getBoundingClientRect().top-10;
}

// A benchmark is one disclosure. Do not mount its document before first use.
function benchmarkPanel(path,label,anchor=''){
 return '<details class="fold atlasBenchmark" data-viewer="'+esc(path)+'"'+(anchor?' id="'+esc(anchor)+'"':'')+'><summary>'+esc(label)+'</summary></details>';
}
function installBenchmarks(){
 for(const details of pane.querySelectorAll('details.atlasBenchmark')){
  details.addEventListener('toggle',()=>{
   if(!details.open||details.querySelector('iframe'))return;
   const cost=details.dataset.viewer.endsWith("/benchmark.html")?0:catalog.browser_load_policy.panel_mb[details.dataset.viewer.split('/').pop()];
   if(cost&&!details.dataset.allowed){
    if(details.querySelector('.loadDemo'))return;
    const button=document.createElement('button');button.className='loadDemo';
    button.textContent='Start interactive lab';button.dataset.hint='Download · '+cost.toFixed(2)+' MB';button.setAttribute('aria-label','Start interactive lab · '+cost.toFixed(2)+' MB');
    button.onclick=()=>{details.dataset.allowed=1;button.remove();details.dispatchEvent(new Event('toggle'))};
    details.append(button);return;
   }
   const frame=document.createElement('iframe');
   frame.title=details.querySelector('summary').textContent;
   let observer;
   frame.addEventListener('load',()=>{
    observer?.disconnect();
    const doc=frame.contentDocument;
    if(!doc?.body)return; // Local file origins may require the scrollable fallback.
    const fit=()=>{
     if(details.open&&frame.clientWidth&&doc.body.offsetHeight){
      const size=Math.ceil(doc.body.getBoundingClientRect().height)+3;
      if(Math.abs(frame.offsetHeight-size)>1)frame.style.height=size+'px';
     }
    };
    observer=new ResizeObserver(fit);
    observer.observe(doc.body);
    fit();
   });
   const url=new URL(details.dataset.viewer,document.baseURI);
   url.searchParams.set('embed','atlas');
   frame.src=url.href;
   details.append(frame);
  });
 }
}
function methodTargets(v){
 return new Set((v.implementation_links||[]).map(x=>{
  const page=catalog.demo_pages.find(d=>d.id===x.page_id);
  return page.source_path+x.settings;
 }));
}
function architectureBlock(v){
 const a=v.architecture;if(!a)return '';
 const source=methodTargets(v).has(a.example)?'':'<div class="bLinks"><a href="'+esc(a.example)+'" target="_blank" rel="noopener">See source and result</a></div>';
 return '<div class="benchCard"><h2>'+esc(a.title)+'</h2><p>'+esc(a.summary)+'</p><picture><source media="(max-width:680px)" srcset="'+esc(a.vertical)+'"><img loading="lazy" style="display:block;width:100%;max-width:950px;margin:auto" src="'+esc(a.path)+'" alt="'+esc(a.rows.map(r=>r.join(' → ')).join('. '))+'"></picture>'+source+'</div>';
}
function benchBlock(v){
 const b=v.benchmark, related=v.benchmark_link;
 const clinic=byId.get('parquet_dashboard_performance').benchmark.viewer;
 const showClinic=()=>benchmarkPanel(clinic,'Interactive benchmark — Three million simulated visits',v.benchmark?'clinic-performance':'');
 const action=(path,label,download=false)=>'<a '+(download?'download ':'')+'target="_blank" rel="noopener noreferrer" href="'+esc(path)+'">'+esc(label)+'</a>';
 const rowLinks=(...parts)=>'<div class="bLinks">'+parts.join('')+'</div>';
 if(v.project_files)return '';
 if(v.publishing_demo){
  const g=v.publishing_demo;
  function publishingFile(file) {
   const open = file.path===clinic?showClinic():action(file.path, file.name);
   if (!file.source_files?.length) return open;
   const sources = file.source_files.map(path => action(path, path.split('/').pop(), true));
   return open + '<details class="fileSources"><summary>Source files for ' +
    esc(file.name) + '</summary><p>The markup, styles and script work together to create the report.</p>' +
    rowLinks(...sources) + '</details>';
  }
  if(g.groups) return g.groups.map(group=>{
   const items=g.files.filter(f=>f.path.startsWith(group.path_prefix)).map(publishingFile);
   if(group.include_benchmark)items.push(link(byId.get(g.benchmark),'Performance benchmarks'));
   if(group.additional)return '<div class="benchCard"><h2>'+esc(group.title.split(' · ').at(-1))+'</h2><p>'+esc(group.text)+'</p>'+rowLinks(...items)+'</div>';
   return '<div class="benchCard"><h2>'+esc(group.title)+'</h2><p>'+esc(group.text)+'</p>'+rowLinks(...items)+'</div>';
  }).join('');
  return '<div class="benchCard"><h2>'+esc(g.title)+'</h2><p>'+esc(g.text)+'</p>'+rowLinks(...g.files.map(publishingFile),link(byId.get(g.benchmark),'Performance benchmarks'))+'</div>';
 }
 if(related)return '<div class="relatedBench">'+benchmarkPanel(related.viewer,related.summary).replace('</details>','<p>'+esc(related.explanation)+'</p></details>')+'</div>';
 if(!b)return '';
 const table=(rows,label)=>'<table class="benchTable" aria-label="'+esc(label)+'"><thead><tr>'+b.columns.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+esc(r[0])+'</th>'+r.slice(1).map((cell,j)=>{const a=cell.split(' / ');return '<td data-label="'+esc(b.columns[j+1])+'"><span class="bValue">'+esc(a[0])+(a[1]?' / <b>'+esc(a[1])+'</b>':'')+'</span></td>'}).join('')+'</tr>').join('')+'</tbody></table>';
 return '<p>Start with the <a href="#duckdb-performance">DuckDB-Wasm and JavaScript benchmark</a> to compare JavaScript and SQL. Try the larger simulated samples to see how the cost changes with scale.</p><div class="benchCard"><h2>'+esc(b.title)+'</h2><p>'+esc(b.intro)+'</p>'+
 showClinic()+'<details class="topicFiles"><summary>Benchmark method and measurements</summary><p>Use the original measurements to inspect individual runs. Browser and server results cover different execution environments.</p>'+action(b.browser_file,'Browser timings (CSV)',true)+' · '+action(b.server_file,'Server query timings (CSV)',true)+'</details>'+
 '<h3>Browser response · median milliseconds</h3><picture><source media="(max-width:760px)" srcset="'+esc(b.charts.portrait)+'"><img style="display:block;width:100%" src="'+esc(b.charts.browser)+'" alt="Uncached first view, CSV 350 ms, Parquet 66.7 ms. Cached answers take about 33 ms."></picture><details><summary>Exact browser timings</summary>'+table(b.browser_rows,'Time in milliseconds without / with cache')+'</details><h3>Stored size · decimal MB</h3><img style="width:100%;max-width:650px" src="'+esc(b.charts.storage)+'" alt="JSON Lines 172.85 MB, SQLite 105.12 MB, CSV 43.85 MB, sorted Parquet 9.35 MB, unsorted Parquet 8.21 MB, DuckDB 6.57 MB.">'+'<p class="bNote">'+esc(b.browser_note)+'</p><h3>Query and JSON encoding · median milliseconds</h3><p>Without result cache</p>'+table(b.query_rows,'Server query time without result cache, in milliseconds')+'<p class="bNote">'+esc(b.query_note)+'</p><aside>'+esc(b.takeaway)+'</aside><details><summary>Test method, cache and limitations</summary>'+[b.method,b.cache,b.version,b.limits].map(x=>'<p>'+esc(x)+'</p>').join('')+'</details></div>'
}
function sampleAction(e){
 const a=e.browser_action;
 if(!a)return '';
 if(a.mode==='example'){
  const target=all.flatMap(v=>v.examples||[]).find(x=>x.id===a.destination);
  return '<p><a href="#'+esc(target.example_anchor)+'">'+esc(a.label)+'</a></p>';
 }
 const href=esc(a.destination);
 if(e.git_lab)return '<details class="fold localShell"><summary>Local shell script</summary><pre><code>'+esc(e.local_source)+'</code></pre></details><details class="fold fixedPreview gitPreview"><summary>'+esc(a.label)+'</summary><p><a href="'+href+'" target="_blank" rel="noopener">Open full workspace in a new tab</a></p><iframe title="Git lab · '+esc(e.title)+'" width="100%" height="940" data-preview="'+href+'"></iframe></details>';
 if(a.mode==='embed')return '<details class="fold fixedPreview"><summary>'+esc(a.label)+'</summary><p><a href="'+href+'" target="_blank" rel="noopener">Open dashboard in a new tab</a></p><iframe title="Luxembourg municipal population" width="100%" height="740" data-preview="'+href+'"></iframe></details>';
 return '<p><a target="_blank" rel="noopener" href="'+href+'">'+esc(a.label)+'</a></p>';
}
function projectLink(id){
 const pulse=id==='project_healthcare'?'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d="M1 12h6l3-9 5 18 2-9h6" stroke="currentColor" fill="none" stroke-width="2"/></svg> ':'';
 return '<a href="#'+esc(id)+'">'+pulse+esc(byId.get(id).legend_label)+'</a>'
}
function examples(v,i,sectionIndex,slotId){
 const boxes=(v.example_boxes||[]).filter(box=>box.section_index===sectionIndex && (!slotId||box.groups[0].example_ids?.[0]===slotId));
 if(!boxes.length)return '';
 const entries=new Map((v.examples||[]).map((e,k)=>[e.id,{e,k}]));
 const seenDocs=new Set();
 function documented(e){
  if(e.inline_docs)return documentation(e);
  const first=(e.docs||[]).filter(d=>!seenDocs.has(d.url)&&!methodTargets(v).has(d.url));
  for(const d of first)seenDocs.add(d.url);
  return first.length?documentation({...e,docs:first}):''
 }
 const snippet = ({e, k}, multiple) => {
  const language = e.git_lab?'Git'+(e.git_lab.transfer==='simulated'?' · Simulated remote':''):esc(e.dialect || e.language);
  const allowRun = e.language === 'Python'
   ? ' data-browser-runnable="' + String(e.browser_runnable === true) + '" data-browser-blockers="'+esc(JSON.stringify(e.browser_blockers||[]))+'"' +
     (e.browser_reason ? ' data-browser-reason="' + esc(e.browser_reason) + '"' : '')
   : '';
  const paths=[...new Set((e.required_files||[]).map(f=>f.path))];
  const files=paths.length?'<div class="inputNames">Input files · '+paths.map(path=>'<code>'+esc(path.split('/').pop())+'</code>').join(', ')+'.</div>':'';
  const setup=e.setup?.trim()||files
   ? '<details class="inputs"><summary>Setup'+(e.setup?.trim()?' · included when copied':'')+'</summary>'+files+
     (e.setup?.trim()?'<pre><code>'+formatted(e.setup,e.setuphtml)+'</code></pre>':'')+'</details>'
   : '';
  // Keep the saved output separate from any live worker result.
  const plot = e.saved_plot
    ? `<div class="savedOutput"><img loading="lazy" src="${esc(e.saved_plot.endsWith("clustering-grid.svg")?"sample_data/population_plots/clustering-preview.png":e.saved_plot)}" alt="${esc(e.title)}"></div>`
    : '';
  return `${projectNav(e)}${multiple?'<p class="sampleName"><strong>'+esc(e.title)+'</strong></p>':''}<div class="snippetPair">
   <div ${e.example_anchor?'id="'+esc(e.example_anchor)+'" tabindex="-1" ':''}class="snippet${plot ? ' withFigure' : ''}"${allowRun}>
    <div class="codehead" data-page="${i}" data-code="${k}">
     <b>${language}</b>
     ${e.duckdb_demo?'<button type="button" class="runDuck" data-demo="'+esc(e.duckdb_demo)+'" data-hint="DuckDB · '+({csv:'13.54',parquet:'13.50',patients:'13.48',check:'13.56'}[e.duckdb_demo])+' MB">▶ Run</button>':''}
     ${e.runner==='duckdb-register-csv'?'<button type="button" class="runDuck" data-demo="csv" data-check="'+esc(e.registration_check)+'">Register CSV and check rows</button>':''}
     ${e.git_lab&&e.runner==='isomorphic-git'&&e.browser_runnable?'<button type="button" class="runGit">▶ Run</button>':''}
     ${e.language==="Python"&&e.browser_runnable?'<button type="button" class="runLocal">▶ Run</button>':''}
     <button type="button" class="editSnippet">Edit</button>
     <button type="button" class="resetSnippet" hidden>Reset example</button>
     <button type="button" class="copySnippet">Copy</button>
    </div>
    ${(e.id==="api-weather-live" || (e.inline_docs&&!e.browser_runnable&&e.browser_reason))?'<p class="exampleGuide"><b>Local execution only.</b> '+esc(e.browser_reason)+'</p>':""}
    ${ruleTable(e.rule_table)}
    ${setup}<pre><code>${formatted(e.code, e.highlighted)}</code></pre>
    ${(e.duckdb_demo||e.registration_check)?'<div class="liveDuck" aria-live="polite"></div>':''}
    <div class="snippetStatus" role="status" hidden></div>
    ${(e.git_lab||(e.language==="Python"&&e.browser_runnable))?'<output style="white-space:pre-wrap;display:block;overflow-wrap:anywhere" class="localResult"></output>':''}
   </div>
   <div class="resultPane">${plot}<div class="originalResult">
    ${e.saved_rows?duckResult(e.saved_rows,'Saved result').outerHTML:''}
    ${e.saved_text ? '<pre class="savedText">' + esc(e.saved_text) + '</pre>' : ''}
    ${e.interpretation ? '<p class="interpretation"><b>Interpretation</b> · ' + esc(e.interpretation) + '</p>' : ''}
   </div>
   </div></div>
   ${e.requirements ? '<p class="interpretation">' + esc(e.requirements) + '</p>' : ''}
   ${e.dialect_note ? '<p class="interpretation"><b>Dialect note</b> · ' + esc(e.dialect_note) + '</p>' : ''}
   ${sampleAction(e)}${documented(e)}${methodLinks(e)}
   ${e.gallery?'<div class="plotBack"><a href="#'+galleryAnchor+'" data-gallery-key="'+esc(e.id)+'">Plot gallery</a></div>':''}`;
 };
 return boxes.map(box=>{
  const intro=box.introduction.map(text=>'<p class="problemLead">'+esc(text)+'</p>').join('');
  const rows=box.groups.map(g=>{
   if(g.kind==='worked_example')return caseRow(v,g);
   if(g.kind==='simulation')return '<details class="fold simulation"><summary>'+caption(g.label,g.description)+'</summary></details>';
   const body=g.example_ids.map(id=>snippet(entries.get(id),g.example_ids.length>1)).join('');
   return fold(g.label,body,g.section==='plot'?'Plots':g.label,g.description)
     .replace('class="fold"','class="fold exampleCode" data-section="'+esc(g.section)+'"');
  }).join('');
  const body='<div class="problem">'+intro+rows+'</div>';
  return box.project_id?'<fieldset class="projectSamples"><legend>'+projectLink(box.project_id)+'</legend>'+body+'</fieldset>':'<div class="projectSamples">'+body+'</div>';
 }).join('')
}
function caseRow(v,g){
 const e=v.worked_example;
 const related=v.id===project.overview?projectBlock(v):demoContext(v,'example');
 const widgets=v.chart_data||v.clinic_actions||v.model_check?'<div class="exampleChecks"></div>':'';
 return '<details class="fold caseFold" data-case="'+esc(v.id)+'"><summary>'+caption(g.label,g.description)+'</summary>'+(g.label==='Visualisation'&&e.path?'<img loading="lazy" style="max-width:100%;height:auto" src="'+esc(e.path)+'" alt="'+esc(g.description)+'">':'')+presentation.narrative(e)+related+widgets+'</details>';
}
function headline(v){
 const h=v.heading;
 return '<div class="subject">'+imageFiles(v)+'<h1>'+esc(h.title)+'</h1>'+h.subtitles.map((line,i)=>{
  let text=esc(line);
  for(const a of h.links||[])if(a.line===i)text=text.replace(esc(a.label),link(byId.get(a.target),a.label));
  return '<p>'+text+'</p>'
 }).join('')+'</div>'
}
function diagramChoices(){return ''}
function demoContext(v,placement){
 return (v.demo_context||[]).filter(r=>r.placement===placement).map(row=>{
  const parts=(row.links||[]).map(ref=>{
   const page=(catalog.demo_pages||[]).find(p=>p?.id===ref.page_id);
   const pos=row.text.indexOf(ref.text);
   if(!page||!ref.text||pos<0)throw new Error('Invalid contextual demo in '+v.id);
   return {pos,end:pos+ref.text.length,html:'<a data-demo="'+esc(page.id)+'" href="'+esc(page.source_path+(ref.settings||''))+'" target="_blank" rel="noopener">'+esc(ref.text)+'</a>'};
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
function explanation(v){

 if(v.connected?.paragraphs?.length)return demoContext(v,'prose');
 const x=v.explanation;
 if(!x)return demoContext(v,'prose');
 const paragraphs=(x.paragraphs||[]).filter(p=>p&&p!==x.summary);
 const lead=x.summary&&!v.lead?.includes(x.summary)?'<p class="concept-summary">'+linkedProse(v,x.summary)+inlineEvidence(v,-1)+'</p>':'';
 const split=v.lead&&v.path&&paragraphs.length>=4;
 function paragraph(text,index){
  const prefix=split&&index<3?text.match(/^([^.!?]{2,58})\. /):null;
  const copy=linkedProse(v,text);
  if(prefix&&copy.startsWith(esc(prefix[0])))return '<p><strong>'+esc(prefix[1])+'</strong> '+copy.slice(esc(prefix[0]).length)+'</p>';
  return '<p>'+copy+'</p>'
 }
 const html=paragraphs.map((t,i)=>paragraph(t,i).slice(0,-4)+inlineEvidence(v,i)+'</p>');
 const cards=diagramChoices(v);
 if(v.id)html.push(demoContext(v,'prose'));
 if(v.choices_after===0&&html.length)html[0]+=cards;
 return '<div class="topic-explanation">'+lead+(split?'<div class="technicalColumns"><div>'+html.slice(0,3).join('')+'</div><div class="technicalDetail">'+html.slice(3).join('')+'</div></div>':html.join(''))+(v.choices_after===0&&html.length?'':cards)+'</div>';

}
function stackTable(v){
 const m=v.stack_comparison;if(!m)return '';
 const columns=m.columns.slice(1);
 const body=m.groups.map(group=>{
  const rows=group.rows.map(row=>{
   const cells=row.slice(1).map((value,index)=>'<td><span class="stackName" aria-hidden="true">'+esc(columns[index])+'</span><span>'+esc(value)+'</span></td>');
   return '<tr><th scope="row">'+esc(row[0])+'</th>'+cells.join('')+'</tr>';
  });
  return '<tbody><tr class="group"><th scope="rowgroup" colspan="'+m.columns.length+'">'+link(byId.get(group.target),group.title)+'</th></tr>'+rows.join('')+'</tbody>';
 }).join('');
 const intro=m.intro.replace(/^Read down .*?\./,'Follow a stack through the stages or compare the alternatives at each stage.').replace(/ Compare a row to see where/,' Check where');
 return '<div class="stackTable"><h2>'+esc(m.title)+'</h2><p>'+esc(intro)+'</p><div class="stackWrap"><table><thead><tr>'+m.columns.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead>'+body+'</table></div><ul>'+m.notes.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div>'
}

function experiment(v){
 const e=v.experiment;if(!e)return '';
 const select=(title,values,i)=>'<label>'+title+' <select>'+values.map((s,j)=>'<option '+(i===j?'selected':'')+'>'+esc(String(s))+'</option>').join('')+'</select></label> ';
 return '<div class="experiment" data-lab="'+v.id+'" style="background:#edf6f7;padding:16px;margin-block:16px"><h3>'+esc(e.title)+'</h3>'+(e.kind==='density'?select('Radius ε',e.radii,1)+select('Minimum samples',e.minimum,1):e.kind==='tree'?'<label>Cut height <input type="range" min="0" max="6" step=".1" value="3"></label>':select('Projection',Object.keys(e.views),0)+select('Flower number',Array.from({length:150},(_,i)=>i+1),74))+'<div aria-live="polite"></div></div>';
}
function drawLab(el){
 const e=byId.get(el.dataset.lab).experiment,[a,b]=el.querySelectorAll('select,input'),colors=['#03766a','#a44216','#5541ae'],dot=(x,y,c,r=5,f=c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="2" fill="'+f+'"/>',label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" font-size="18" text-anchor="middle" fill="#153953">'+t+'</text>';
 let art='',note='',h=260;
 if(e.kind==='density'){
 h=96;const [ids,cores]=e.runs[a.selectedIndex*e.minimum.length+b.selectedIndex];
 e.points.forEach((p,i)=>{const x=28+36*p,c=colors[ids[i]]||'#78828d';art+=dot(x,32,c,10,ids[i]<0||cores.includes(i)?c:'white')+label(x,75,p)});
 note=new Set(ids.filter(i=>i>=0)).size+' clusters · '+ids.filter(i=>i<0).length+' noise points. Filled colours mark core points, rings mark border points and grey marks noise. Each point counts itself.';
 }else if(e.kind==='tree'){
 const cut=+a.value,y=t=>220-32*t;
 art='<path d="M75 220V188H215V220 M385 220V156H525V220 M145 188V60H455V156" fill="none" stroke="#146061" stroke-width="4"/><path d="M44 '+y(cut)+'H565" stroke="#ab461a" stroke-dasharray="7 4" stroke-width="3"/>';
 [75,215,385,525].forEach((x,i)=>art+=label(x,245,'ABCD'[i]+' ('+e.positions[i]+')'));
 e.heights.forEach(t=>art+=label(23,y(t)+5,t));
 note='Cut at '+cut.toFixed(1)+' · '+(4-e.heights.filter(t=>t<=cut).length)+' groups. Include merges at or below the line. '+(cut<1?'A, B, C, D':cut<2?'AB, C, D':cut<5?'AB, CD':'ABCD');
 }else{
 const data=e.views[a.value],scale=[0,1].map(i=>{const values=data.map(p=>p[i]),min=Math.min(...values);return x=>(x-min)/(Math.max(...values)-min)});
 const unit=Math.min(...[0,1].map(i=>{const v=data.map(p=>p[i]);return (i?195:560)/(Math.max(...v)-Math.min(...v))}));
 const center=[0,1].map(i=>{const v=data.map(p=>p[i]);return (Math.max(...v)+Math.min(...v))/2});
 data.forEach(([x,y],i)=>art+=dot(300+(x-center[0])*unit,108-(y-center[1])*unit,colors[Math.floor(i/50)],3));
 e.species.forEach((s,i)=>art+=dot(56+i*190,240,colors[i])+label(123+i*190,246,s));
 const ix=b.selectedIndex,[sx,sy]=data[ix];
 const near=data.map(([x,y],i)=>[i,(x-sx)**2+(y-sy)**2]).filter(([i])=>i!==ix).sort((a,b)=>a[1]-b[1]).slice(0,3);
 for(const i of [ix,...near.map(pair=>pair[0])]){
   const [x,y]=data[i];art+=dot(300+(x-center[0])*unit,108-(y-center[1])*unit,i===ix?'#10293b':'#9b410b',i===ix?9:6,'none');
 }
 note='Flower '+(ix+1)+' (dark ring). Closest in this view (orange rings): '+near.map(pair=>pair[0]+1).join(', ')+'. Precomputed Iris projections. Colour shows species after fitting. Compare local neighbours across settings. Gaps between islands in t-SNE and UMAP can be misleading.';
 }
 el.querySelector('div').innerHTML='<svg style="width:100%;max-width:760px;display:block;margin:auto" viewBox="0 0 600 '+h+'" role="img" aria-label="'+esc(note)+'">'+art+'</svg>'+esc(note);
}

function toolItems(v){
 return (v.tools?.items||[]).map(item=>({...catalog.tool_catalogue[item.tool_id],application:item.application}))
}
const subjects=new Map(all.flatMap(a=>(a.gap?.topics||[]).map(t=>[t.id,t])));
function productLink(tool,self){
 const primary='<a class="toolProduct" href="'+esc(tool.url)+'" target="_blank" rel="noopener noreferrer">'+esc(tool.name)+'</a>';
 const related=(id,label,targets)=>id && id!==self && targets.has(id)
  ? '<br><small class="toolHint"><a class="atlasToolLink" href="#'+esc(id===tool.lesson_id&&tool.lesson_anchor?tool.lesson_anchor:id)+'" aria-label="'+esc(tool.name)+' – '+esc(label)+'">'+esc(label)+'</a></small>' : '';
 return '<div class="toolLinks">'+primary+related(tool.lesson_id,'Full topic',byId)+related(tool.overview_id,'Overview and resources',subjects)+'</div>'
}
function directoryReferences(){
 const seen=new Set(), links=[];
 const add=(name,url)=>{
  if(!url||seen.has(url))return;
  seen.add(url);
  links.push('<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a></li>');
 };
 for(const tool of Object.values(catalog.tool_catalogue)){
  for(const r of tool.readings||[])add(tool.name+' · '+(readingTitle(r)||r.name),r.url);
  add(tool.name+' · Reference',tool.reference_url);
 }
 return links.length?'<h4>Tool references</h4><ul>'+links.join('')+'</ul>':'';
}
function topicLinks(ids,label){
 return ids?.length?'<div class="studyLinks"><b>'+label+'</b> '+ids.map(id=>link(subjects.get(id),subjects.get(id).title)).join(' · ')+'</div>':''
}
function toolTable(v,full){
 const f=catalog.tool_directory, entries=full?Object.keys(catalog.tool_catalogue).map(tool_id=>({tool_id})):v.tools.items;
 const compare=!full && v.tools.comparison;
 const rawRows=entries.map(item=>{
  const id=item.tool_id,t=catalog.tool_catalogue[id],uses=all.flatMap(a=>[...((a.tools?.items?.some(o=>o.tool_id===id)||a.directory_tool_ids?.includes(id))?[a]:[]),...(a.gap?.topics||[]).filter(t=>t.directory_tool_ids?.includes(id)).map(t=>({...a,id:t.id,name:t.title}))]);
  return {t,id,item,pair:item.paired_with,uses,task:item.application,chapters:[...new Set(uses.map(a=>a.c?.id))]}
 });
 const rows=full?rawRows:rawRows.filter(r=>!rawRows.some(a=>a.pair===r.id)).map(r=>({...r,second:rawRows.find(a=>a.id===r.pair)}));
 const roles=t=>[t.provider,...(t.roles||[])].filter(Boolean).map(x=>'<small style="color:#056461;font-weight:700">'+esc(x)+'</small>').join('');
 const nameCell=t=>productLink(t,v.id)+roles(t)+(full&&t.features?.length?'<small>'+esc(t.features.join(' · '))+'</small>':'');
 const licenceCell=t=>'<b class="licenceTag">'+esc(t.group)+'</b><small>'+esc(t.licence)+'</small>';
 const paired=(t,q,render)=>[t,q.t].map(x=>'<div class="pairPart" data-plan="'+esc(x.group)+'" style="margin-bottom:.55em">'+render(x)+'</div>').join('');
 if(full)rows.sort((a,b)=>a.t.name.localeCompare(b.t.name,'en'));
 const select=(key,label,options)=>'<label>'+esc(label)+'<select data-field="'+key+'"><option value="">All</option>'+options.map(([id,n])=>'<option value="'+esc(id)+'">'+esc(n)+'</option>').join('')+'</select></label>';
 const providers=[...new Set(rawRows.map(r=>r.t.provider).filter(Boolean))].sort();
 const controls=(full?'<input type="search" aria-label="Find tool, role or feature" placeholder="Find tool, role or feature">':'')+select('licence',f.filters[0],catalog.tool_groups.filter(g=>rawRows.some(r=>(r.item.feature_group||r.t.group)===g)).map(g=>[g,g]))+(providers.length?select('provider',f.filters[2],providers.map(x=>[x,x])):'')+select('section',f.filters[1],catalog.chapters.filter(c=>rows.some(r=>r.chapters.includes(c.id))).map(c=>[c.id,c.name]));
 return '<div class="directory"><p>'+esc(full?f.intro:v.tools.intro)+'</p>'+(compare && v.tools.check?'<p class="toolCheck">'+esc(v.tools.check)+'</p>':'')+'<div class="toolFilters">'+controls+'<button type="button">Reset</button><output aria-live="polite">'+rows.length+' of '+rows.length+'</output></div><table><thead><tr>'+(full?f.columns:compare?['Tool',compare[0],compare[1],compare[2]||'Licence']:f.local_columns).map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(({t,uses,task,chapters,second,item})=>{
  if(compare){
   const cell=(label,content)=>'<td><b class="columnLabel">'+esc(label)+'</b>'+content+'</td>';
   const availability=item.availability?esc(item.availability):licenceCell(t);
   return '<tr data-provider="'+esc(t.provider||'')+'" data-licence="'+esc(item.feature_group||t.group)+'" data-section="'+esc(chapters.join(' '))+'"><th scope="row">'+productLink(t,v.id)+'</th>'+cell(compare[0],esc(task))+cell(compare[1],esc(item.choose_when))+cell(compare[2]||'Licence',availability)+'</tr>'
  }
  if(second)return '<tr data-licence="'+t.group+'|'+second.t.group+'" data-section="'+chapters.join(' ')+'"><th scope="row">'+paired(t,second,nameCell)+'</th><td>'+paired(t,second,x=>esc(x.introduction)+'<div class="toolExample">'+esc(x===t?task:second.task)+'</div>')+'</td><td>'+paired(t,second,x=>'<strong>'+esc(x.name)+'</strong><br>'+licenceCell(x))+'</td></tr>';
  const rel=t.open_source_link,peer=rel&&catalog.tool_catalogue[rel.tool_id];
  const note=peer?'<small>'+esc(rel.relationship)+' · <a href="'+esc(peer.url)+'" target="_blank" rel="noopener noreferrer">'+esc(peer.name)+'</a></small>':'';
  const more=full&&t.example?worked('<div class="toolExample">'+esc(t.example)+'</div>'):'';
  return '<tr data-provider="'+esc(t.provider||'')+'" data-licence="'+esc(t.group)+'" data-section="'+esc(chapters.join(' '))+'"><th scope="row">'+nameCell(t)+'</th><td>'+(full?esc(t.introduction)+more+(t.method_notes||[]).map(x=>'<p>'+esc(x)+'</p>').join(''):esc(task)+(item.task_detail?'<div class="toolExample">'+esc(item.task_detail)+'</div>':''))+note+'</td>'+(full?'<td>'+uses.filter(a=>a.id!==t.overview_id&&a.id!==t.lesson_id).map(a=>link(a)).join(' · ')+'</td>':'')+'<td><b class="licenceTag">'+esc(t.group)+'</b><small>'+esc(t.licence)+'</small></td></tr>'
 }).join('')+'</tbody></table><p hidden class="noTools">No matching tools. Try another combination or reset the filters.</p></div>'
}
function directory(v){return toolTable(v,true)+fold('External resources',directoryReferences(),'External resources')}
function toolSection(v){
 if(v.tool_introductions&&!v.tools)return fold('Tool overview',Object.entries(v.tool_introductions).map(([id,line])=>'<p><b>'+esc(catalog.tool_catalogue[id]?.name)+'</b> '+esc(line)+'</p>').join(''),'Tools');
 if(v.tools?.columns){
 const defs=Object.entries(v.tools.parent_introductions||{}).map(([id,line])=>'<p><b>'+esc(catalog.tool_catalogue[id]?.name)+'</b> '+esc(line)+'</p>').join('');
 const body=v.tools.items.map((t,i)=>{const tool=catalog.tool_catalogue[t.tool_id];return (t.group_title&&v.tools.items[i-1]?.group_title!==t.group_title?'<tr><th colspan="4">'+esc(t.group_title)+'</th></tr>':'')+'<tr><th><a href="'+esc(t.reference_url)+'">'+esc(t.display_name)+'</a>'+(t.display_name!==tool.name?'<br><small>'+esc(tool.name)+'</small>':'')+'</th><td>'+esc(t.application)+'</td>'+(v.tools.columns.length>3?'<td>'+esc(t.choose_when)+'</td>':'')+'<td>'+esc(tool.licence||tool.group)+'</td></tr>'}).join('');
 return fold('Tools','<p>'+esc(v.tools.intro)+'</p>'+defs+'<table><thead><tr>'+v.tools.columns.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>','Tools')
 }
 if(v.method_tools)return fold('Tools',v.method_tools.map(m=>'<p><a target="_blank" rel="noopener" href="'+esc(m.url)+'">'+esc(m.name)+'</a></p><pre><code>'+esc(m.code)+'</code></pre><p>'+esc(m.note)+'</p>').join(''),'Tools');
 return v.tools?.items.length?fold(catalog.sections.find(s=>s.id==='tools').label,toolTable(v,false),'Tools'):''}
function filterTools(e){
 const bar=e.target.closest('.toolFilters');
 if(!bar|| (e.type==='click'&&!e.target.matches('button')))return;
 const [lic,sec]=bar.querySelectorAll('[data-field=licence],[data-field=section]'),provider=bar.querySelector('[data-field=provider]');
 const term=bar.querySelector('input');if(e.type==='click'&&term)term.value='';
 if(e.type==='click')bar.querySelectorAll('select').forEach(x=>x.value='');
 const rows=bar.parentElement.querySelectorAll('tbody tr');let count=0;
 for(const row of rows){
  row.hidden=!!((term?.value&&!row.querySelector('th').textContent.toLowerCase().includes(term.value.toLowerCase().trim()))||(provider?.value&&provider.value!==row.dataset.provider)||(lic.value&&!row.dataset.licence.split('|').includes(lic.value))||(sec.value&&!row.dataset.section.split(' ').includes(sec.value)));
  row.querySelectorAll('.pairPart').forEach(x=>x.hidden=!!lic.value&&x.dataset.plan!==lic.value);
  if(!row.hidden)count++
 }
 bar.querySelector('output').textContent=count+' of '+rows.length;
 bar.parentElement.querySelector('.noTools').hidden=count>0;
}
pane.addEventListener('input',filterTools);pane.addEventListener('change',filterTools);pane.addEventListener('click',filterTools);
function productAccess(t){
 if(t.kind!=='tool_overview')return '';
 const item=t.product,tool=catalog.tool_catalogue[item.tool_id];
 const detail=!item.application?'':'<p>'+esc(item.application)+'</p>';
 const main=tool.lesson_anchor?' · <a href="#'+esc(tool.lesson_anchor)+'">Full topic</a>':tool.lesson_id?' · '+targetLink(tool.lesson_id,'Full topic'):'';
 return '<p class="productAccess">'+locationTag(item)+' <a href="'+esc(tool.url)+'" target="_blank" rel="noopener noreferrer">'+esc(tool.name)+' website</a> · '+esc(item.access)+main+'</p>'+detail;
}
function readingBody(t){
 const r=t.context_link;
 if(!r?.inline)return esc(t.body)+contextualLink(r);
 const start=t.body.lastIndexOf(r.label);
 return start<0?esc(t.body):esc(t.body.slice(0,start))+topicLink(r.target,r.label)+esc(t.body.slice(start+r.label.length));
}
function contextualLink(ref){
 if(ref&&all.some(v=>v.implementation_sections?.some(s=>s.anchor===ref.target))){
  return ' <span class="contextLink"><a href="#'+esc(ref.target)+'">'+esc(ref.label)+'</a></span>';
 }
 return ref?' <span class="contextLink">'+targetLink(ref.target,ref.label)+'</span>':'';
}
function references(v){
 return fold(catalog.sections.find(s=>s.id==='resources').label,resources(v,true).replace('<h3>External resources</h3>',''),'External resources')
}
$('choices').onchange=e=>{
 const tech=settings[Number(e.target.value)];
 if(!tech)return;
 const page=pages[all.indexOf(current)],offset=page?pane.scrollTop-page.offsetTop:0;
 if(e.target.checked)wanted.add(tech);else wanted.delete(tech);
 try{localStorage.setItem(prefKey,JSON.stringify([...wanted].filter(t=>t!=='External resources')))}catch{}
 pane.querySelectorAll('details[data-tech]').forEach(node=>{if(node.dataset.tech===tech){node.open=e.target.checked;if(node.open)reveal(node)}});
 if(page)pane.scrollTop=page.offsetTop+Math.min(offset,page.offsetHeight-1);
};

const topicOwner=new Map(all.flatMap(a=>(a.gap?.topics||[]).map(t=>[t.id,a])));
const toolRoutes=v=>new Set((v.tools?.items||[]).map(x=>catalog.tool_catalogue[x.tool_id]?.overview_id));
function targetLink(id,label){
 const p=byId.get(id)||subjects.get(id)||studyById.get(id)?.topic;
 return p?link(p,label||p.title||p.name):''
}
function linkedProse(v,text){
 const found=[];
 for(const ref of v.inline_links||[]){
  const target=byId.get(ref.target);
  const pos=text.indexOf(ref.text);
  if(!target||pos<0||(target===v&&!ref.anchor))continue;
  const passages=[...(v.lead||[]),v.explanation?.summary,...(v.explanation?.paragraphs||[])];
  if(passages.find(t=>t?.includes(ref.text))!==text)continue;
  found.push({pos,end:pos+ref.text.length,html:link(ref.anchor?{id:ref.anchor}:target,ref.text)});
 }
 let html='',start=0;
 for(const part of found.sort((a,b)=>a.pos-b.pos)){
  if(part.pos<start)continue;
  html+=esc(text.slice(start,part.pos))+part.html;
  start=part.end;
 }
 return html+esc(text.slice(start));
}
function topicLink(id,label){return targetLink(id,label)||esc(label)}
function evidence(n){
 if(!n.quote){
  let text=esc(n.text);
  for(const r of n.resource_links||[]){
   text=text.replace(esc(r.text),()=>'<a class="resourceLink" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.text)+'</a>');
  }
  return text;
 }
 if(n.sources?.length!==1||!n.text)throw new Error('A quotation needs one verified source.');
 const s=n.sources[0];
 return '<span class="quotation">'+(n.context?esc(n.context)+' ':'')+(n.presentation==='attributed_summary'?'':'<em class="verbatim">“'+esc(n.text)+'”</em>')+' <small class="sourceNote"><em>[<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a>]</em></small></span>';
}
function inlineEvidence(v,index){
 return (v.notes||[]).filter(n=>n.placement==='inline'&&n.after===index)
   .map(n=>' <span class="inlineEvidence'+(n.highlight?' caution':'')+'">'+evidence(n)+'</span>').join('')
}
function notesFor(v){
 const claims=(v.notes||[]).filter(n=>n.placement==='claims');
 if(!claims.length)return '';
 return '<details class="fold claims"><summary>Claims / Citations</summary><div><strong>'+esc(v.claims_heading)+'</strong>'+
 (v.claims_context?'<div class="claimsContext">'+esc(v.claims_context)+'</div>':'')+
 claims.map(n=>'<p>'+evidence(n)+'</p>').join('')+'</div></details>'
}

const asText=value=>esc(Array.isArray(value)?value.join(' · '):value);
function workflowTable(name,columns,rows,key){
 if(!rows.length)return '';
 const columnsHTML=columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('');
 const cells=rows.map(row=>'<tr><th scope="row">'+row[0]+'</th>'+row.slice(1).map((text,j)=>'<td><span aria-hidden="true">'+esc(columns[j+1])+' · </span>'+text+'</td>').join('')+'</tr>').join('');
 return '<div class="atlasWorkflow '+key+'"><table><caption>'+esc(name)+'</caption><thead><tr>'+columnsHTML+'</tr></thead><tbody>'+cells+'</tbody></table></div>'
}
function workflows(v){
 const defs=catalog.workflow_map?.stage_definitions||[];
 const full=v.id==='data_disciplines'||v.id==='data_analytics_lifecycle';
 let html='';
 if(v.purposes?.length)html+=workflowTable(v.id==='time_series_analysis'?'Contributions by discipline':'Four purposes of analytics',v.id==='time_series_analysis'?['Discipline','Contribution']:['Purpose','What it helps you do'],v.purposes.map(r=>[topicLink(r.target,r.label),asText(r.text)]),'purposes');
 if(full&&defs.length){
  const stages=v.workflow_rows?.length?v.workflow_rows:defs;
  html+='<ol class="visually-hidden workflow-description" aria-label="Analytical workflow">'+stages.map(row=>'<li>'+[row.label,row.method||row.activity,row.contributors,row.result].filter(Boolean).map(esc).join(' · ')+'</li>').join('')+'</ol>';
 }
 if(v.workflow_example?.length){
  const c=v.supporting_case;
  const report=workflowTable('Hospital returns by workflow stage',['Stage','Contributors','What the team produces'],v.workflow_example.map((r,i)=>{
  const stage=typeof r.stage==='number'?defs[r.stage-1]?.label:r.stage;
  return [topicLink(r.target,stage||defs[i]?.label),asText(r.contributors),asText(r.deliverable)]
 }),'hospitalCase');
  if(c){
   html+='<details class="fold hospitalWorkflow"><summary>Example · '+esc(c.name)+'</summary>'+
    '<figure class="caseFigure">'+art(edition(c))+'</figure>'+explanation(c)+
    '<details class="mapText"><summary>Responsibilities and results at each stage</summary>'+report+'</details></details>';
  }else html+=report;
 }
 return html;
}
function mainArt(v){
 const graphic=art(edition(v));
 if(v.id!==flow.source)return graphic;
 return '<div class="mapControls"><button type="button" class="mapZoom" aria-controls="discipline-map" aria-pressed="false">Enlarge diagram</button><span class="mapHint" hidden>Scroll across to see the full diagram.</span></div><div class="panMap" id="discipline-map" tabindex="0" role="region" aria-label="Data disciplines and analytical workflow"><div>'+graphic+'</div></div>';
}
pane.addEventListener('click',event=>{
 const button=event.target.closest('.mapZoom');if(!button)return;
 const map=button.closest('.opening').querySelector('.panMap');
 const active=map.classList.toggle('zoomed');
 button.setAttribute('aria-pressed',String(active));button.textContent=active?'Fit to width':'Enlarge diagram';
 button.nextElementSibling.hidden=!active;
 if(!active)map.scrollLeft=0;
});
function introDetail(v){
 const unique=new Set([v.intro,v.explanation?.summary,...(v.explanation?.paragraphs||[])].filter(Boolean));
 unique.delete(v.intro);
 return unique.size?'<div class="topic-explanation">'+[...unique].map(s=>'<p>'+linkedProse(v,s)+'</p>').join('')+'</div>':''
}
function lessonContext(v){return v.id==='time_series_analysis'?workflows(v)+groupIntro(v)+notesFor(v):groupIntro(v)+notesFor(v)+workflows(v)}
function seriesDetail(v){
 const table=v.reference_table;
 const reference=table?workflowTable(table.title,table.columns,table.rows.map(row=>row.map(esc)),'acfReference'):'';
 const c=v.ar_explorer||v.acf_explorer;
 if(!c)return reference;
 const kind=v.ar_explorer?'path':'acf';
 const controls=c.controls.map(r=>'<label>'+esc(r.label)+' <input type="range" min="'+r.min+'" max="'+r.max+'" step="'+r.step+'" value="'+c[r.field]+'"></label>').join('');
 return reference+'<div class="tsLab" role="group" aria-label="'+esc(c.title)+'" data-series-plot="'+kind+'" data-topic-id="'+esc(v.id)+'"><p>'+esc(c.introduction)+'</p><div class="tsInputs">'+controls+'<button type="button">Reset</button></div><div class="tsPlot"></div><output></output></div>';
}
function activateSeriesLab(el){
 const topic=byId.get(el.dataset.topicId),cfg=topic.ar_explorer||topic.acf_explorer;
 const [phi,amount]=el.querySelectorAll('input'),sample=el.dataset.seriesPlot==='acf';
 function draw(){
  const p=+phi.value,n=+amount.value;
  let seed=cfg.seed;
  function uniform(){seed=seed*16807%2147483647;return seed/2147483647}
  function shock(){return Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform())}
  const out=el.querySelector('output');
  let s='',desc='';
  if(!sample){
   const {initial,horizon}=cfg,means=[initial],path=[initial];
   for(let h=1;h<=horizon;h++){means.push(means[h-1]*p);path.push(path[h-1]*p+n*shock())}
   const bound=Math.max(Math.abs(initial),1,Math.ceil(Math.max(...path.map(Math.abs))/5)*5);
   const points=a=>a.map((y,i)=>(56+620/horizon*i)+','+(133-97*y/bound)).join(' ');
   s='<path d="M56 36V230 M56 133H676" stroke="#7191a6"/>';
   for(const v of [-bound,0,bound])s+='<text x="46" text-anchor="end" y="'+(139-97*v/bound)+'">'+v+'</text>';
   for(let h=0;h<=horizon;h+=5)s+='<text x="'+(56+620/horizon*h)+'" y="252" text-anchor="middle">'+h+'</text>';
   if(n)s+='<polyline stroke="#ad4926" stroke-width="3" fill="none" points="'+points(path)+'"/>';
   s+='<polyline stroke="#155984" stroke-width="4" fill="none" points="'+points(means)+'"/><text x="56" y="21" fill="#155984">Conditional mean</text><text x="420" y="21" fill="#ad4926">'+(n?'Simulated path':'No random shocks')+'</text><text x="365" y="275" text-anchor="middle">Horizon in steps</text>';
   desc='φ = '+p.toFixed(2)+' · SD = '+n.toFixed(2)+' · At step '+horizon+' the mean is '+means[horizon].toFixed(2)+' and this path reaches '+path[horizon].toFixed(2)+'.';
  }else{
   let x=0,values=[];
   for(let i=0;i<n+cfg.burn_in;i++){x=p*x+shock();if(i>=cfg.burn_in)values.push(x)}
   const mean=values.reduce((a,b)=>a+b)/n,centered=values.map(v=>v-mean);
   const ac=[1],pa=[1],sum=centered.reduce((a,b)=>a+b*b,0);
   let coefs=[],variance=1;
   // Biased sample autocovariances and the Levinson-Durbin recursion.
   for(let k=1;k<=cfg.max_lag;k++){
    let cross=0;
    for(let i=k;i<n;i++)cross+=centered[i]*centered[i-k];
    ac.push(cross/sum);
    const last=(ac[k]-coefs.reduce((total,c,j)=>total+c*ac[k-1-j],0))/variance;
    pa.push(last);
    coefs=coefs.map((c,j)=>c-last*coefs[k-2-j]).concat(last);
    variance*=1-last*last;
   }
   const limit=1.96/Math.sqrt(n);
   [ac,pa].forEach((a,j)=>{
    const left=44+j*350,color=j?'#007569':'#215b91';
    s+='<text x="'+left+'" y="24" fill="'+color+'">'+(j?'PACF':'ACF')+'</text>';
    for(const level of [-1,-limit,0,limit,1]){
     const y=137-level*96;
     s+='<path d="M'+left+' '+y+'h300" stroke="'+(Math.abs(level)===limit?'#ad4926':'#91abba')+'" '+(Math.abs(level)===limit?'stroke-dasharray="6 3"':'')+'/>';
     if(Number.isInteger(level))s+='<text x="'+(left-6)+'" y="'+(y+6)+'" text-anchor="end">'+level+'</text>'
    }
    for(let k=1;k<=cfg.max_lag;k++){
     const x=left+300/cfg.max_lag*k-13,y=137-96*a[k];
     s+='<path d="M'+x+' 137V'+y+'" stroke="'+color+'" stroke-width="4"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="'+color+'"/><text text-anchor="middle" x="'+x+'" y="254">'+k+'</text>'
    }
   });
   desc='φ = '+p.toFixed(2)+' · n = '+n+' · White-noise limits ±'+limit.toFixed(3)+' · Lag 2 ACF (sample / population) '+ac[2].toFixed(3)+' / '+(p*p).toFixed(3)+' · Lag 2 PACF (sample / population) '+pa[2].toFixed(3)+' / 0'+'.';
   s+='<text x="360" y="276" text-anchor="middle">Lag</text>';
  }
  el.querySelector('.tsPlot').innerHTML='<svg role="img" aria-label="'+esc(desc)+'" viewBox="0 0 720 284" font-size="17" fill="#12354c">'+s+'</svg>';
  out.textContent=desc
 }
 el.oninput=draw;
 el.querySelector('button').onclick=()=>{phi.value=phi.defaultValue;amount.value=amount.defaultValue;draw()};
 draw()
}

function explorer(v){
 const x=v.explorer;
 if(!x)return '';
 return '<atlas-explorer data-kind="'+esc(x.kind)+'" data-config="'+esc(JSON.stringify(x))+'"></atlas-explorer>';
}
function exampleLinks(v){
 if(!v.example_links?.length)return '';
 const links=v.example_links.map(r=>'<a href="#'+esc(r.anchor)+'">'+esc(r.label)+'</a>');
 return links.length<4?'<p class="quietCode">Python '+(links.length===1?'example':'examples')+' · '+links.join(' · ')+'</p>':'<details class="fold quietCode"><summary>Python examples ('+links.length+')</summary><ul>'+links.map(x=>'<li>'+x+'</li>').join('')+'</ul></details>'
}
function projectGuide(v){
 if(!v.project_sections)return '';
 const flow=v.project_sections.map(s=>'<h2>'+esc(s.title)+'</h2>'+s.paragraphs.map(p=>{
  let body=esc(p.text);
  for(const a of p.links){
   let href=a.url;
   if(href.startsWith('https://www.data-science.lu/data-atlas/'))href=href.includes('#')?'#'+href.split('#')[1]:'#'+href.split('/data-atlas/')[1].split('/')[0];
   body=body.replace(esc(a.label),'<a href="'+esc(href)+'">'+esc(a.label)+'</a>')
  }
  return '<p>'+body+'</p>'
 }).join('')).join('');
 const demo=v.dashboard?'<p><a href="'+v.dashboard+'" target="_blank">Open Luxembourg Weather Analytics</a></p><details class="fold" ontoggle="if(this.open&&!this.firstElementChild.nextElementSibling.src)this.firstElementChild.nextElementSibling.src=this.firstElementChild.nextElementSibling.dataset.path"><summary>Explore weather observations</summary><iframe width="100%" height="760" title="Luxembourg Weather" data-path="'+v.dashboard+'"></iframe></details>':'';
 const downloads=fold('Data files · '+v.downloads.length,v.downloads.map(path=>'<p><a download href="'+esc(path)+'">'+esc(path)+'</a></p>').join(''));
 return flow+demo+downloads

}
function afterGraphic(v){
 return (v.concept_intro?'<p>'+esc(v.concept_intro)+'</p>':'')+seriesDetail(v)+explanation(v)+projectGuide(v)+(v.concept_figure?'<figure class="conceptFigure">'+art(edition(v.concept_figure))+'</figure>':'')+explorer(v)+exampleLinks(v)+lessonContext(v);
}
function directoryJump(){
 return '<button type="button" class="toFilter" data-back-filter>↑ Back to filters</button>'
}
function reveal(element){
 if(element?.closest('.get52[hidden]')){const f=document.querySelector('#method52'); f.value='';f.dispatchEvent(new Event('change'))}
 for(let a=element?.parentElement;a&&a!==pane;a=a.parentElement)if(a.matches('details,.directSample')){a.hidden=false;if(a.matches('details'))a.open=true;}
}
function jumpTo(element,top=true){
 if(!element)return;
 reveal(element);
 if(element.tabIndex<0)element.tabIndex=-1;
 element.focus({preventScroll:true});
 if(top)element.scrollIntoView({block:'start'})
}
// Both the overview and the compact navigator use the same nine stage definitions.
const flow=catalog.workflow_map,stages=flow.stage_definitions;
function installFlow(){
 all.forEach((v,i)=>{
  const pg=pages[i];
  if(!v.worked_example?.figure_sections&&!v.figure_sections)return;
  let row=pg.querySelector('.quickAccess');
  if(!row){
   row=document.createElement('div');row.className='quickAccess';
   pg.querySelector('.subject').after(row);
  }
  const diagram=v.worked_example?.figure_sections?v.worked_example:v;
  if(diagram.figure_sections){
   const select=document.createElement('select');select.setAttribute('aria-label',diagram===v?'Jump within the diagram':'Jump within the example diagram');
   select.add(new Option(diagram===v?'In diagram…':'In example…',''));
   for(const pos of diagram.figure_sections)select.add(new Option(pos.label,pos.label));
   select.onchange=()=>{
    if(!select.value)return;
    const pos=diagram.figure_sections[select.selectedIndex-1],f=pg.querySelector(diagram===v?'figure':'.exampleFigure');
    if(!f)return;reveal(f);
    const y=pos[usePortrait&&diagram.portrait?'portrait':'landscape']/edition(diagram).height;
    f.tabIndex=-1;f.focus({preventScroll:true});
    pane.scrollTop+=f.getBoundingClientRect().top-pane.getBoundingClientRect().top+y*f.clientHeight-5;select.selectedIndex=0;
   };
   row.prepend(select)
  }
 })
}
function quickAccess(){
 for(const [i,v] of all.entries()){
  const page=pages[i],heading=page.querySelector('h1'),fig=page.querySelector('figure');
  if(heading)heading.tabIndex=-1;
  if(v.reading_hint&&v.id!=='tools-overview')page.querySelector('.subject')?.insertAdjacentHTML('afterend','<div class="readingHint">'+esc(v.reading_hint)+'</div>');
  if(fig&&v.path){
   const parts=[['Project','.journey .projectGrid'],['Code','.exampleCode'],['Plot gallery','atlas-plot-gallery'],['Related',':scope > .connections']];
   const actions=parts.map(([name,selector])=>[name,page.querySelector(selector)]).filter(x=>x[1]);
   if(actions.length){
    const row=document.createElement('div');row.className='quickAccess';
    actions.forEach(([label,target])=>{
     const btn=document.createElement('button');btn.type='button';btn.textContent=label;
     btn.onclick=()=>{if(label==='Plot gallery'){openGallery(undefined,true);return}
      if(label==='Project'){stageVisited=true;go(i);returnToProject();return}
      reveal(target);
      if(target.matches('details'))target.open=true;
      
      jumpTo(target.matches('details')?target.querySelector('summary'):target)
     };row.append(btn)
    });fig.before(row)
   }
  }
  if(v.id===catalog.tool_directory.subject){
    const d=page.querySelector('.directory'), input=d.querySelector('input');
    const btn=document.createElement('button');btn.className='toFilter';btn.type='button';btn.innerText='↑ Filters';btn.onclick=()=>jumpTo(input);
    d.prepend(btn);input.setAttribute('placeholder','Find tool, role or feature');
  }
  if(v.intro&&v.path){
   const list=page.querySelector(':scope > ol');
   if(list){const label=list.previousElementSibling;const d=document.createElement('details');d.className='topicIndex';
    d.innerHTML='<summary>All topics in this path ('+list.children.length+')</summary>';list.before(d);d.append(list);if(label?.tagName==='H2')label.remove()}
  }
 }
}
function resizeHotspots(box){
 // The opening map has many adjacent labels. Preserve its authored percentage rectangles.
 // The diagram also has a text link list and an enlarged view for touch users.
 if(box.closest('figure.opening'))return;
 const width=box.clientWidth,height=box.clientHeight;
 if(!width||!height)return;
 const rects=Array.from(box.children,a=>{
  const [x,y,w,h]=a.dataset.rect.split(' ').map(Number);
  const W=w*width/100,H=h*height/100;
  const cx=x*width/100+W/2,cy=y*height/100+H/2;
  const ww=Math.min(width,Math.max(W,25)),hh=Math.min(height,Math.max(H,25));
  return {a,x:Math.max(0,Math.min(width-ww,cx-ww/2)),y:Math.max(0,Math.min(height-hh,cy-hh/2)),w:ww,h:hh,cx,cy}
 });
 // Separate neighbouring hit areas along their nearest shared edge.
 for(let round=0;round<12;round++){
  let hit=false;
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
   let l=rects[i],r=rects[j];
   let dx=Math.min(l.x+l.w,r.x+r.w)-Math.max(l.x,r.x),dy=Math.min(l.y+l.h,r.y+r.h)-Math.max(l.y,r.y);
   if(dx<.02||dy<.02)continue;
   const hor=(dx<dy&&Math.abs(l.cx-r.cx)>=24)||Math.abs(l.cy-r.cy)<24;
   const k=hor?'x':'y',size=hor?'w':'h',max=hor?width:height,mid=hor?'cx':'cy';
   if(l[mid]>r[mid])[l,r]=[r,l];
   const cut=Math.min(max-24,Math.max(24,(l[k]+l[size]+r[k])/2));
   const hi=r[k]+r[size];
   l[size]=Math.max(24,cut-l[k]);l[k]=Math.max(0,cut-l[size]);
   r[k]=cut;r[size]=Math.max(24,hi-cut);hit=true
  }
  if(!hit)break
 }
 for(const r of rects)Object.assign(r.a.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})
}
const areaObserver=new ResizeObserver(rows=>{for(const r of rows)resizeHotspots(r.target)});
function bindAreas(){areaObserver.disconnect();pane.querySelectorAll('.spots').forEach(box=>{areaObserver.observe(box);resizeHotspots(box)})}

function comparison(v){
 if(!v.technology_choice)return '';
 return '<h2>'+esc(v.name)+' and other approaches</h2><table class="technologyCompare"><thead><tr><th style="width:21%">Comparison</th><th>'+esc(v.name)+'</th><th>Other approach</th></tr></thead><tbody>'+v.technology_choice.map(row=>'<tr>'+row.map((x,i)=>'<td '+(i?'data-tool="'+esc(i===1?v.name:row[0])+'" ':'')+'style="vertical-align:top;padding:.45em;border-bottom:1px solid #c7dce0">'+(i?esc(x):'<strong>'+esc(x)+'</strong>')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(v.library_guide?'<details><summary style="cursor:pointer;padding:12px 0;font-weight:bold">Python libraries by task</summary>'+v.library_guide.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':'');
}
function worked(body,label='Example',name='',options=''){
 if(!body)return '';
 const title=name?' <span class="exampleTitle">'+esc(name)+'</span>':'';
 const count=options==='projectExample'?'<small>'+project.stages.length+' stages · '+routeItems.length+' examples</small>':'';
 const tag=title?'h2':'div';
 return '<div class="workedExample '+options+'"><'+tag+' class="exampleLabel">'+esc(label)+title+count+'</'+tag+'><div class="exampleBody">'+body+'</div></div>'
}
function supplements(v){
 const topics=(v.supplementary_examples||[]).map(id=>subjects.get(id)).filter(Boolean);
 if(!topics.length)return '';
 const body=topics.map(t=>'<section data-example-for="'+esc(t.id)+'"><h3>'+esc(t.title)+'</h3>'+topicExample(t)+exampleLinks(t)+(t.worked_lesson&&t.worked_lesson!==v.id?targetLink(t.worked_lesson):'')+'</section>').join('');
 const title=topics.length===1?topics[0].title:v.name;
 return '<details class="fold supplement"><summary>Example · '+esc(title)+'</summary>'+body+'</details>';
}
function topicExample(t){
 if(t.practice_prompt){
  const ref=t.practice_link, start=ref?t.practice_prompt.indexOf(ref.phrase):-1;
  const body=start<0?esc(t.practice_prompt):esc(t.practice_prompt.slice(0,start))+
   '<span class="contextLink">'+topicLink(ref.target,ref.phrase)+'</span>'+esc(t.practice_prompt.slice(start+ref.phrase.length));
  return '<p>'+body+'</p>';
 }
 const intro=t.worked_example?'<p>'+esc(t.worked_example)+'</p>':'';
 const plot=t.mini_plot?'<div class="examplePlot"></div>':'';
 const applications=t.applications?.length?'<div class="industryPair">'+t.applications.map(x=>'<div><h4>'+esc(x.industry)+'</h4><p>'+esc(x.description)+'</p></div>').join('')+'</div>':'';
 return intro+plot+applications
}
function duckSections(v,i){
 const b=v.duckdb_benchmark;
 const body=v.duckdb_sections.map((part,n)=>{
   const codes=examples(v,i,n);

   const g=part.graphic;
   const picture=g?`<figure class="du-graphic"><picture><source media="(max-width:680px)" srcset="${esc(g.portrait.path)}"><img width="${g.width}" height="${g.height}" loading="lazy" src="${esc(g.path)}" alt="${esc(g.image_alt)}"></picture></figure>`:'';
   const conceptLinks='';
   return '<div class="du-unit"><h2'+(part.anchor?' id="'+esc(part.anchor)+'" tabindex="-1"':'')+'>'+esc(part.title)+'</h2>'+picture+'<div class="du-copy">'+part.body+'</div>'+explorer(part)+conceptLinks+codes+'</div>';
 }).join('');
 return '<div class="du-chapter">'+body+'<div class="du-unit"><p>'+[b.description,b.result,b.method].map(esc).join('</p><p>')+'</p>'+benchmarkPanel(b.path,'Interactive benchmark — DuckDB-Wasm vs JavaScript','duckdb-benchmark')+'</div></div>'+projectBlock(v);
}
function installApiComparison(){
const tasks=[...document.querySelectorAll('[data-subject="home_assistant"] .haChapter table')].find(t=>t.rows[0]?.cells[1]?.textContent.trim()==='Home Assistant operation');
if(tasks){
 tasks.classList.add('sensorTasks');
 for(const row of [...tasks.rows].slice(1))for(const cell of [...row.cells].slice(1)){
  const label=document.createElement('strong');
  label.className='taskLabel';label.setAttribute('aria-hidden','true');
  label.textContent=tasks.rows[0].cells[cell.cellIndex].textContent;
  cell.prepend(label)
 }
}
const panel=document.querySelector('#apiCompare:not(.integratedUnit *)');
if(!panel)return;
const select=panel.querySelector('select');
const overview=document.createElement('div');
overview.className='methodOverview';
overview.innerHTML=[
 ['REST polling','The client requests a snapshot.','An update between requests can disappear. Read history to recover it.'],
 ['WebSocket','An open connection carries events.','After reconnecting, check the gap against retained history.'],
 ['MQTT','A broker forwards messages to subscribers.','A retained value gives the latest state. This clean session has no backlog.'],
 ['Webhook','The provider sends an HTTP request.','Here a failed request is retried at 08:05. Use event time and remove duplicates.']
].map(([title,trigger,gap])=>'<div><strong>'+title+'</strong><span>'+trigger+'</span><span>'+gap+'</span></div>').join('');
panel.querySelector('h3').after(overview);
const lost=panel.querySelector('input');
const historyButton=panel.querySelector('.recover');
const systems={
 rest:['Client asks for the latest state at 06:00 and 08:00.','GET → server → latest state','Polling misses the short ON state even when the network is healthy.'],
 events:['A client subscribes once. The service sends changes while connected.','Service → connected client','An event sent during the outage may be lost. Reconnect, then check retained history.'],
 topics:['A device publishes to a broker. The subscriber uses a clean session without queued messages.','Publisher → broker → subscriber','A new subscription can receive a retained latest value. That alone cannot restore the missed transition.'],
 webhook:['A provider POSTs to a registered URL. This simulated provider retries failed deliveries once at 08:05.','Provider → HTTP receiver → inbox','A retry may arrive late. Sort by event time after deduplicating by delivery ID.']
};
function renderComparison(recover=false){
 const key=select.value, missed=key==='rest'||lost.checked;
 const [intro,direction,reason]=systems[key];
 panel.querySelector("picture source").srcset="tools-graphs/web-api/"+key+"_narrow.svg";
 panel.querySelector("picture img").src="tools-graphs/web-api/"+key+"_wide.svg";
 panel.querySelector("picture img").alt=direction;
 const late=key==='webhook'&&lost.checked;
 historyButton.hidden=late||!missed||recover;
 panel.querySelector('.mode').textContent=direction;
 panel.querySelector('.what').textContent=intro;
 panel.querySelector('.middle').textContent=late?'ON · late at 08:05':!missed?'ON':recover?'ON · recovered':'Missed';
 panel.querySelector('.middle').className='middle'+(missed&&!late&&!recover?' warn':'');
 panel.querySelector('.why').textContent=recover?'An independent history endpoint returned the 07:00 update. The two existing records were left unchanged.':(!missed?'All three updates arrived. Enable the outage to compare recovery.':reason);
}
select.onchange=lost.onchange=()=>renderComparison();
historyButton.onclick=()=>renderComparison(true);
panel.querySelector('.reset').onclick=()=>{select.value='rest';lost.checked=false;renderComparison()};
renderComparison();

}
// Review documents are confined to the offline reader. The site uses the same placement IDs.
const interactionMap = new Map(catalog.interaction_placements.map(p => [p.id, p]));
function offlineInteractions(body) {
 return body.replace(/<span data-atlas-interaction="([^"]+)"><\/span>/g, (_, id) => {
  const item = interactionMap.get(id);
  if (!item) throw new Error('Unresolved Atlas interaction ' + id);
  const title = esc(item.label);
  return '<details class="fold fixedPreview" data-interaction="'+esc(id)+'"><summary>'+title+'</summary>'+
   '<iframe width="100%" height="760" title="'+title+'" data-preview="'+esc(item.preview)+'"></iframe></details>';
 });
}
function implementations(v,i){
 if(v.integrated_article)return v.implementation_sections.map((s,n)=>'<div class="implementationUnit integratedUnit">'+(s.title?'<h2 id="'+esc(s.anchor)+'" tabindex="-1">'+esc(s.title)+'</h2>':s.anchor?'<span id="'+esc(s.anchor)+'"></span>':'')+offlineInteractions(s.body).replace(/<span data-atlas-box="([^"]+)"><\/span>/g,(_,id)=>examples(v,i,n,id))+'</div>').join('');
 return (v.implementation_sections||[]).map((s,n)=>s.collapsed?'<details class="fold caseFold"><summary>'+caption(s.label,s.description)+'</summary><div class="implementationUnit">'+offlineInteractions(s.body)+'</div></details>':'<div class="implementationUnit"><h2'+(s.anchor?' id="'+esc(s.anchor)+'" tabindex="-1"':'')+'>'+esc(s.title)+'</h2>'+(s.graphic?'<figure class="conceptFigure">'+art(edition(s.graphic))+'</figure>':'')+offlineInteractions(s.body)+(s.comparison||'')+exampleLinks(s)+explorer(s)+(s.panel?benchmarkPanel(s.panel,s.label):'')+(s.additional_panels||[]).map(q=>benchmarkPanel(q.path,q.label)).join('')+examples(v,i,n)+'</div>').join('');
}
function lessonExample(v,i,exercise=''){
 if(v.duckdb_sections)return duckSections(v,i);
 const demos=v.worked_example?'':demoContext(v,'example');
 const extras=worked(exercise+
  (v.id==='tools-overview'&&v.reading_hint?'<p>'+esc(v.reading_hint)+'</p>':'')+
  architectureBlock(v)+benchBlock(v)+stackTable(v),'Example','','');
 return demos+extras+experiment(v)+examples(v,i)
}
function languageLinks(container){
 const labels={de:'Deutsch',lb:'Lëtzebuergesch',fr:'Français'};
 const index=catalog.reference_languages||{};
 for(const a of container.querySelectorAll('a[href^="https://"]:not([hreflang])')){
  const url=a.getAttribute('href'), links=index[url];
  if(!links||a.nextElementSibling?.classList.contains('referenceLanguages')||a.closest('pre,code'))continue;
  const span=document.createElement('span');span.className='referenceLanguages';
  for(const [lang,name] of Object.entries(labels)){
   if(!links[lang]||!links[lang].startsWith('https://'))continue;
   const b=document.createElement('a');
   b.href=links[lang];b.hreflang=lang;b.target='_blank';b.rel='noopener noreferrer';
   b.textContent='['+lang.toUpperCase()+']';
   const scope=url.includes('#')?' · linked document, section may differ':url.includes('datacamp.com/')?' · course page only':'';
   b.title=name+scope;b.setAttribute('aria-label',name+' · '+a.textContent.trim()+scope);
   span.append(' ',b);
  }
  if(span.childElementCount)a.after(span);
 }
}
// Reader-only projection of the connected chapter records.
function connectedBody(v){
 const source=v.connected;
 const mount=document.createElement('div');
 mount.className='connectedUnit';
 const paragraph=t=>/^<(h2|details|p[ >]|ul|div)/.test(t)?t:'<p>'+t+'</p>';
 const blocks=(source.paragraphs||[]).map(paragraph);
 if(source.bridge)blocks.push(paragraph(source.bridge));
 let body=blocks.join('').replace(/\[([^|\]]+)\|([^\]]+)\]/g,(_match,key,label)=>'<a href="'+(key.startsWith('https:')?'':'#')+esc(key)+'">'+esc(label)+'</a>');
 const special=['mcp','responsive_svg','frameworks'].includes(source.key);
 if(special)body=(v.explanation?.paragraphs||[]).map(t=>paragraph(esc(t))).join('');
 if(source.key==='frameworks')body='';
 mount.innerHTML=(source.strip||'')+body;
 const routes=catalog.connected_chapters.routes;
 const file=catalog.connected_chapters.preview;
 for(const a of mount.querySelectorAll('a[href^="#"]')){
  const fragment=a.hash.slice(1);
  a.href=routes[fragment]?'#'+routes[fragment]:file+'#'+fragment;
 }
 for(const a of mount.querySelectorAll('a[href^="https:"]')){
  a.target='_blank';a.rel='noopener';a.append(' ↗')
 }
 const jump=document.createElement('a');
 jump.href=file+'#'+source.key;
 jump.className='connectedOpen';
 jump.textContent=source.name+' · interactive preview';
 mount.append(jump);
 return mount.outerHTML
}
for(const [i,v] of all.entries()){
 const page=document.createElement('section');pages.push(page);page.setAttribute('aria-label',v.name);page.dataset.subject=v.id;
 if(v.connected&&(v.editorial.first_seen_release==='v325'||v.id==='smart_home_iot_recap')){
  const source=v.connected;
  const figure=source.comparison||'<figure class="conceptFigure">'+mainArt(v)+'</figure>';
  const reading=['readings','books','youtube','courses'].some(k=>v[k]?.length)?references(v):'';
  page.innerHTML=headline(v)+figure+connectedBody(v)+lessonExample(v,i)+reading;
  pane.append(page);continue
 }
 if(v.intro){
  page.className='intro';
  const topics=v.g?all.filter(x=>x.g===v.g&&x!==v):all.filter(x=>x.c===v.c&&x.g&&x.id===x.g.landing);
  const task=v.tool_overview_html?'':v.g?(v.exercise?'<p class="exerciseText">'+(v.worked_example?'<strong>'+(v.id==='publishing-overview'?'Luxembourg Population · ':'Application · ')+'</strong>':'')+esc(v.exercise)+'</p>':''):
   '<h2 class="exampleTitle">'+esc(v.project_title||'Examples')+'</h2><div class="toolcards">'+topics.filter(x=>x.exercise).map(x=>'<div class="guide"><h2>'+link(x)+'</h2>'+esc(x.exercise)+'</div>').join('')+'</div>';
  const list=v.tool_overview_html|| (v.g?'<h2>Topics</h2><ol>'+topics.map(x=>'<li>'+link(x)+'</li>').join('')+'</ol>':
   '<div class="branches">'+topics.map(x=>link(x)).join('')+'</div>');
  page.innerHTML=headline(v)+(v.path?'<figure class="conceptFigure">'+art(edition(v))+'</figure>':'')+'<p class="introCopy">'+linkedProse(v,v.intro)+'</p>'+introDetail(v)+demoContext(v,'prose')+diagramChoices(v)+lessonContext(v)+comparison(v)+list+implementations(v,i)+lessonExample(v,i,task);
  if(v.c.other_tools&&!v.g)page.innerHTML+='<p>'+link(byId.get(v.c.other_tools.id))+'</p>';
  page.innerHTML+=toolSection(v)+references(v);pane.append(page);continue
 }
 if(v.gap){
 page.className='further';
 page.innerHTML=v.id==='other-tools'?headline(v)+directory(v):imageFiles(v)+chapterEnd(v);
 page.innerHTML+=supplements(v)+examples(v,i);

 pane.append(page);continue
 }
 page.innerHTML=headline(v)+(v.lead?'<div class="lessonLead">'+v.lead.map(t=>'<p>'+linkedProse(v,t)+'</p>').join('')+'</div>':'')+'<figure class="conceptFigure'+(v.id===flow.source?' opening':'')+'">'+mainArt(v)+'</figure>'+
  (v.article_revision?explanation(v):afterGraphic(v))+(v.plot_gallery?.role==='shortcut'?gallerySlot(v):'')+(v.tools_before_implementations?toolSection(v):'')+implementations(v,i)+lessonExample(v,i)+(v.plot_gallery?.role==='gallery'?gallerySlot(v):'')+(v.tools_before_implementations?'':toolSection(v))+references(v);
 if(v.connected){
   const f=page.querySelector('figure.conceptFigure');
   if(f){
    const src=v.connected;
    if(src.comparison)f.insertAdjacentHTML('beforebegin',src.comparison);
    const section=document.createElement('div');section.innerHTML=connectedBody(v);
    if(!v.integrated_article&&v.explanation&&src.paragraphs?.length){
     for(const el of page.querySelectorAll('.concept-summary,.conceptParagraphs'))el.remove()
    }
    f.after(section.firstElementChild);
   }
 }
 page.innerHTML+=supplements(v)+followUp(v);
 

 pane.append(page)
}
// The integrated articles also supply inline references as address controls.
for(const ref of pane.querySelectorAll('span.ref610[data-address^="https://"]')){
 if(!catalog.reference_languages?.[ref.dataset.address]||ref.closest('a,button,pre,code'))continue;
 const primary=document.createElement('a');
 primary.href=ref.dataset.address;primary.className=ref.className;
 primary.target='_blank';primary.rel='noopener noreferrer';
 primary.append(...ref.childNodes);ref.replaceWith(primary);
}
languageLinks(pane);
for(const el of pane.querySelectorAll('atlas-explorer'))if(el.shadowRoot)languageLinks(el.shadowRoot);
pane.addEventListener('atlas-reference-update',event=>languageLinks(event.composedPath()[0]));

;(()=>{
const $=q=>document.querySelector('.integratedUnit '+q), all=q=>[...document.querySelectorAll('.integratedUnit '+q)];
function filter52(){let n=0;all('.get52').forEach(t=>{t.hidden=!!$('#method52').value&&!t.dataset.route.split(' ').includes($('#method52').value);if(!t.hidden)n++});$('#count52').textContent=n+' of '+all('.get52').length}
$('#method52').onchange=filter52;filter52()
const temps=byId.get('raspberry_pi').temperature_series;
function rec(){let v=+$('#tol').value,i=temps.findIndex((t,k)=>k>=15&&Math.abs(Math.round(t*100)-Math.round(temps[9]*100))<=Math.round(v*100));$('#rt').textContent=v.toFixed(1)+' °C · '+(i<0?'not observed':(i-15)+' min, at 09:'+i+' UTC')}
$('#tol').oninput=rec;rec();
function meter(){let gap=$('#gap').checked;$('#cost').textContent=gap?'3.56 kWh · exact cost unknown · €0.8544 to €1.2104':'1.46 + 2.10 = 3.56 kWh · €0.3504 + €0.7140 = €1.0644';const board=$('[data-visual71="ha7-4"]'), labels={
 boundary:gap?'Reading missing':'1,212.59 kWh',
 first:gap?'Unknown × €0.24':'1.46 kWh × €0.24',
 second:gap?'Unknown × €0.34':'2.10 kWh × €0.34',
 sum:gap?'3.56 kWh over two hours · hourly split unknown':'3.56 kWh over two hours · €1.0644 before rounding'
};
 for (let el of board.querySelectorAll('[data-cost83]')){
   const mobile=el.closest('.small83'),key=el.dataset.cost83;
   el.textContent=(mobile&&key==='sum')?(gap?'Possible range · €0.8544 to €1.2104':'€0.3504 + €0.7140 = €1.0644'):labels[key]
 }
 for(let graph of board.querySelectorAll('svg[role=img]')){
   const txt=gap?'3.56 kWh over two hours. The exact cost is unknown because the reading at the tariff change is missing.':'1.46 kWh at €0.24 and 2.10 kWh at €0.34 per kWh. The total is €1.0644 before rounding.';
   graph.setAttribute('aria-label',txt);graph.querySelector('desc').textContent=txt;
 }
}
$('#gap').onchange=meter;meter();

const routes5=all('.path5')
function choose5(j){routes5.forEach((v,i)=>{v.hidden=i!==j;$('#routebuttons').children[i].setAttribute('aria-pressed',j===i)})}
routes5.forEach((v,j)=>{let b=document.createElement('button');b.textContent=v.dataset.name;b.onclick=()=>choose5(j);$('#routebuttons').append(b)})
choose5(0)

const {verdict612,routes62,tips612,proof62}=byId.get('smart_home_platforms').compatibility_matrix;
function match5(){
 const d=$('#prod5').selectedIndex,p=$('#platform5').selectedIndex,i=d*6+p;
 $('#pair61').textContent=$('#prod5').options[d].text+' → '+$('#platform5').options[p].text;
 $('#verdict5').textContent=verdict612[i];
 $('#path5').textContent=routes62[i];
 $('#history5').textContent='For your server · '+tips612[i];
 $('#sources62').innerHTML='Check the device and integration requirements<br>'+proof62[i];
 all('.c62').forEach(t=>t.setAttribute('aria-pressed',String(+t.dataset.i===i)));
}
all('.c62').forEach(t=>t.onclick=()=>{let i=+t.dataset.i;$('#prod5').selectedIndex=Math.floor(i/6);$('#platform5').selectedIndex=i%6;match5();const panel=$('#check63');panel.open=true;panel.querySelector('summary').focus({preventScroll:true});panel.scrollIntoView({block:'start'})});
$('#prod5').onchange=match5;$('#platform5').onchange=match5;match5();;

(()=>{const panel=document.getElementById("apiCompare"),m=document.getElementById("apiMethod612"),gap=document.getElementById("apiGap612");
const methods=byId.get('web_api_data_import').transport_comparison;
function render(){const [how,why]=methods[m.selectedIndex];panel.querySelector(".mode").textContent=how;panel.querySelector(".middle").textContent=gap.checked?"Missing":"ON";panel.querySelector(".why").textContent=gap.checked?why:"All three reports reach the receiver in this simulation."}
m.onchange=gap.onchange=render;render()})();
;
(()=>{const box=document.querySelector('#calc613');function update(){const [a,b,h,r]=[...box.querySelectorAll('input')].map(e=>e.valueAsNumber);box.querySelector('output').textContent=![a,b,h,r].every(Number.isFinite)||Math.min(a,b,r)<0||h<=0?'Enter non-negative values and a positive duration.':b<a?'Counter decreased. Check for a reset or another plug.':((b-a)/1000).toFixed(3)+' kWh · '+((b-a)/h).toFixed(1)+' W average · €'+((b-a)*r/1000).toFixed(3)}box.oninput=update;update()})();
})();
for(const page of pages){
 const disclosure=page.querySelector('details.simulation');
 if(disclosure){
  const lab=page.querySelector('.experiment,.tsLab');
  lab.querySelector('h2,h3')?.remove();
  disclosure.append(lab);
 }
 if(page.dataset.subject==='data_disciplines'){
  const lead=page.querySelector('[data-case]')?.parentElement.querySelector('.problemLead');
  if(lead)lead.innerHTML=lead.innerHTML.replace('10% to 12%','<strong>10% to 12%</strong>');
 }
}
for(const pair of pane.querySelectorAll('.snippetPair')){
 const box=pair.firstElementChild,right=pair.lastElementChild;
 for(const out of box.querySelectorAll('.localResult,.liveDuck'))right.prepend(out);
 if(right.textContent.trim()||right.querySelector('img,output,.liveDuck,table')){
  atlasSplit.attach(pair,box,right);
  const bar=pair.parentElement.querySelector('.splitControls'),head=box.querySelector('.codehead');
  if(bar&&head&&!head.querySelector(".runDuck")){bar.prepend(head);bar.closest('.atlasSplit').classList.add('sampleEditor');AtlasPresentation.installGroups(head,all[head.dataset.page].examples[head.dataset.code])}
 }
}
// Normalise independent chapter panels only. Nested source and result controls stay with their owner.
pages.forEach((page,index)=>{
 const v=all[index];
 page.querySelectorAll('.artLinks,figcaption:has(a[download])').forEach(x=>x.remove());
 for(const e of page.querySelectorAll('.topicFiles a[download],.fileSources a[download]')){
  const path=e.getAttribute('href'), j=catalog.data_views[path]?.[0];
  if(j!=null){e.removeAttribute('download');e.href='demos/self-service-bi/index.html?tool=perspective&dataset='+j;e.textContent=catalog.data_view_names[j]}
  else if(catalog.source_previews[path]){const source=document.createElement('details');source.innerHTML='<summary>'+esc(path.split('/').pop())+'</summary><pre>'+esc(catalog.source_previews[path])+'</pre>';e.replaceWith(source)}
 }
 for(const e of page.querySelectorAll('a[download]'))e.replaceWith(document.createTextNode(e.textContent));
 for(const el of page.querySelectorAll('details')){
  const label=el.querySelector(':scope>summary')?.textContent.trim()||'';
  for(const h of el.querySelectorAll('h1,h2,h3,h4'))if(h.closest('details')===el&&h.textContent.trim()&&label.endsWith(h.textContent.trim())){
   if(h.id&&!el.id)el.id=h.id;
   h.remove()
  }
 }
 AtlasPresentation.orderPanels(page,catalog);
 const parts=[...page.children].filter(x=>x.matches('details.fold'));
 const rank=x=>AtlasPresentation.rank(x,catalog);
 if(v.operation_notes){
  const at=parts.find(x=>x.matches('.exampleCode')&&(!v.operation_section||x.dataset.demoRole===v.operation_section))||page.querySelector('.topic-explanation')||page;
  const note=document.createElement('div');note.className='operationNote';
  note.innerHTML=v.operation_notes.map(t=>'<p>'+esc(t)+'</p>').join('');
  if(at.matches('details'))at.querySelector('summary').after(note);else at.append(note);
 }
 const files=new Set();
 for(const h of page.querySelectorAll('.codehead[data-page][data-code]')){
  for(const file of all[+h.dataset.page].examples[+h.dataset.code].required_files||[])files.add(file.path)
 }
 const views=new Set([...files].flatMap(f=>catalog.data_views[f]||[]));
 const refs=[...views].map(j=>'<a target="_blank" rel="noopener" href="demos/self-service-bi/index.html?tool=perspective&amp;dataset='+j+'">'+esc(catalog.data_view_names[j])+'</a>');
 const sources=[...files].filter(f=>catalog.source_previews[f]).map(f=>'<details><summary>'+esc(f.split('/').pop())+'</summary><pre>'+esc(catalog.source_previews[f])+'</pre></details>');
 const code=parts.find(x=>x.matches('.exampleCode'))||page.querySelector('.exampleCode');
 if(code&&(refs.length||sources.length))code.insertAdjacentHTML('beforeend',(refs.length?'<p>Data explorer · '+refs.join(' · ')+'</p>':'')+sources.join(''));
 const end=page.querySelector(':scope>.followUp');
 for(const nav of page.querySelectorAll('.stepNav')){
  const line=document.createElement('details');line.className='stageNav';
  const sm=document.createElement('summary');sm.textContent=nav.firstElementChild.textContent;
  line.append(sm,nav.lastElementChild);nav.replaceChildren(line);
 }
 for(const el of parts.sort((a,b)=>rank(a)-rank(b)))page.insertBefore(el,end);
 if(v.chapter_end&&v.study_topics)page.append(end);
});
// Use the same event as the static introduction. An archive date alone
// cannot establish when a lesson first became publicly available.
for (const [index, lesson] of all.entries()) {
  const e = lesson.editorial;
  if (!e) continue;
  const day = Object.hasOwn(e,'sitemap_lastmod_on')?e.sitemap_lastmod_on:e.last_major_update_on;
  if (!day) continue;
  const line = document.createElement('small');
  line.className = 'atlas-date';
  const time = document.createElement('time');
  time.dateTime = day;
  time.textContent = day.split('-').reverse().join('.');
  line.append('Last updated: ', time);
  pages[index].querySelector('.subject h1').after(line);
}

pane.querySelectorAll('.tsLab').forEach(activateSeriesLab);
quickAccess();installFlow();installBenchmarks();bindAreas();

function addAtlasExercises(){
 const el=(tag,cls='',text='')=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x};
 const option=title=>{const d=el('details','exerciseOption');d.append(el('summary','',title));return d};
 function table(d){
  const t=el('table','clinicData');t.append(el('caption','',d.title));
  for(const [j,row] of [d.columns,...d.rows].entries()){
   const tr=t.insertRow();row.forEach((v,k)=>{const a=el((!j||!k)?'th':'td','',''+v);if(!j||!k)a.scope=j?'row':'col';tr.append(a)})
  }return t
 }
 function clinic(d){
  const frame=el('div','clinicCheck'),answer=el('output'),grid=table({...d,title:'January–May · clinic totals'});
  frame.append(el('b','',d.title),el('br'));
  const actions=['Highlight B','Filter to B','Reset'].map((l,i)=>{const b=el('button','',l);b.type='button';b.addEventListener('click',()=>refresh(i));frame.append(b);return b});
  frame.append(grid,answer);answer.setAttribute('aria-live','polite');
  function refresh(mode){
   const keep=d.rows.filter(r=>mode!==1||r[0]==='B'),count=keep.reduce((n,r)=>n+r[1],0),minutes=keep.reduce((n,r)=>n+r[2],0);
   d.rows.forEach((r,i)=>{const tr=grid.rows[i+1];tr.hidden=!keep.includes(r);tr.classList.toggle('selected',mode!==2&&r[0]==='B');tr.cells[0].textContent=r[0]+(mode!==2&&r[0]==='B'?' ✓':'')});
   actions.slice(0,2).forEach((a,i)=>a.setAttribute('aria-pressed',String(i===mode)));
   answer.textContent=['B highlighted · all visits','Only B','All clinics'][mode]+' · '+count+' visits · '+(minutes/count).toFixed(1)+' min mean wait';
  }refresh(2);return frame
 }
 function smallPlot(d){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 420 150');svg.setAttribute('class','miniPlot');svg.setAttribute('role','img');svg.setAttribute('aria-label',d.title);
  for(const [kind,x,y,a,b,c,k] of d.marks){
   const tag={label:'text',line:'line',path:'path',dot:'circle',rect:'rect'}[kind];if(!tag)continue;
   const node=document.createElementNS(ns,tag);
   const attrs={label:{x,y,fill:b,'font-family':'Arial, sans-serif','font-size':16,'font-weight':600,'text-anchor':'middle'},line:{x1:x,y1:y,x2:a,y2:b,'stroke-width':c,stroke:k},dot:{cx:x,cy:y,r:a,fill:b},rect:{x,y,width:a,height:b,fill:c},path:{d:x,stroke:y,fill:a,'stroke-width':b}}[kind];
   for(const [attr,v] of Object.entries(attrs))node.setAttribute(attr,v);if(kind==='label')node.textContent=a;svg.append(node)
  }return svg
 }
 for(const [i,v] of all.entries()){
  const p=pages[i],intro=p.querySelector('.exampleChecks');
  if(v.chart_data&&intro)intro.append(table(v.chart_data));
  if(v.clinic_actions&&intro)intro.append(clinic(v.clinic_actions));
  if(v.model_check&&intro){
   const d=option(v.model_check.title),copy=el('p','',v.model_check.body+' ');
   copy.insertAdjacentHTML('beforeend',link(byId.get(v.model_check.target)));d.append(copy);intro.append(d)
  }
  if(v.benchmark_link){
   const block=p.querySelector('.relatedBench'),ref=p.querySelector('.stackTable');
   if(block&&ref)ref.after(block);
  }
  for(const t of v.gap?.topics||[]){
   if(t.mini_plot)document.querySelector('[data-example-for="'+t.id+'"] .examplePlot')?.append(smallPlot(t.mini_plot));
  }
 }
}
addAtlasExercises();
installApiComparison();
installSnippetEditors(pane, all);
installDuckLab(pane);
pane.addEventListener('toggle',event=>{
 const preview=event.target;
 if(!preview.matches('details.fixedPreview'))return;
 if(!preview.open){if(preview.matches('.gitPreview'))preview.querySelector('iframe').removeAttribute('src');return}
 const frame=preview.querySelector('iframe[data-preview]');
 if(!frame.hasAttribute('src'))frame.src=frame.dataset.preview;
},true);
pane.querySelectorAll('[data-lab]').forEach(el=>{drawLab(el);el.addEventListener('input',()=>drawLab(el))});
watchArt();
function active(i){
 let v=all[i];if(v===current)return;current=v;
 document.title=v.seo?.title||v.name+' · The Data Atlas';
 document.querySelector('meta[name="description"]').setAttribute('content',v.seo?.description||v.intro||'Explore '+v.name+' in the Data Atlas.');
 $('crumb').innerHTML=trail(v);
 downloads(v);
 $('position').textContent=(i+1)+' / '+all.length;

 tree();let node=$('tree').querySelector('[aria-current]');
 if(node&&$('panel').offsetWidth)node.scrollIntoView({block:'nearest'});
}
function go(i,push=true){
 const v=all[i];
 
 if(push&&location.hash!=='#'+v.id)history.pushState(null,'','#'+v.id);
 $('panel').classList.remove('show');active(i);pane.scrollTop=pages[i].offsetTop;jumpTo(pages[i].querySelector('h1'),false)
}
function openStudy(id,push){
 const study=studyById.get(id),card=document.getElementById(id);
 if(!study||!card)return false;
 if(push&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
 go(all.indexOf(study.lesson),false);
 reveal(card);card.focus({preventScroll:true});
 pane.scrollTop+=card.getBoundingClientRect().top-pane.getBoundingClientRect().top-48;
 rememberPosition();return true
}
const benchmarkOwners=new Map([['duckdb-benchmark','duckdb'],['clinic-performance','parquet_dashboard_performance']]);
function openBenchmark(id,push){
 const target=$(id);
 if(push&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
 go(all.findIndex(v=>v.id===benchmarkOwners.get(id)),false);
 reveal(target);
 target.open=true;
 jumpTo(target.querySelector('summary'),false);
 pane.scrollTop+=target.getBoundingClientRect().top-pane.getBoundingClientRect().top-10;
 rememberPosition();
}
const exampleOwners=new Map();
for(const owner of all) for(const entry of owner.examples||[]){
 if(entry.example_anchor)exampleOwners.set(entry.example_anchor,owner);
}
function openExample(id,push){
 const target=$(id);
 if(!target)return;
 if(push&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
 go(all.indexOf(exampleOwners.get(id)),false);
 reveal(target);
 pane.querySelectorAll('.jumpSelected').forEach(el=>el.remove());
 const box=target.closest('.projectSamples')||target;
 const summary=box!==target && target.closest('details.exampleCode')?.querySelector('summary');
 jumpTo(summary||target,false);
 pane.scrollTop+=box.getBoundingClientRect().top-pane.getBoundingClientRect().top-12;
 if(summary){
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
     summary.animate([{backgroundColor:'#abdcd3'},{backgroundColor:'transparent'}],{duration:900});
   if(target.getBoundingClientRect().top>pane.getBoundingClientRect().bottom-64){
     const link=document.createElement('a');
     link.className='jumpSelected';link.href='#'+id;link.textContent='Jump to selected sample';
     link.onclick=ev=>{ev.preventDefault();jumpTo(target);rememberPosition()};
     summary.after(link);
   }
 }
 rememberPosition()
}
const galleryHost=$(galleryAnchor);
const gallery=mountAtlasPlotGallery(galleryHost,all,{
 onExample:x=>openExample(x.anchor,true)
});
function openGallery(key,push){
 if(push&&(location.hash!=='#'+galleryAnchor||history.state?.galleryKey!==key)){
  history.pushState({galleryKey:key},'','#'+galleryAnchor);
 }
 go(all.indexOf(galleryOwner),false);
 jumpTo(galleryHost);
 gallery.reveal(key);
 rememberPosition();
}
const apiOwners=new Map();
for(const owner of all){
 for(const section of owner.implementation_sections||[]){
  if(section.anchor)apiOwners.set(section.anchor,owner);
  for(const anchor of section.subanchors||[])apiOwners.set(anchor,owner);
 }
}
function openApiSection(id,push){
 const heading=document.getElementById(id);
 if(!heading)return;
 if(push&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
 go(all.indexOf(apiOwners.get(id)),false);
 reveal(heading);
 heading.focus({preventScroll:true});
 pane.scrollTop+=heading.getBoundingClientRect().top-pane.getBoundingClientRect().top-12;
 rememberPosition()
}
const duckAnchors=new Set(byId.get('duckdb').duckdb_sections.map(t=>t.anchor).filter(Boolean));
function openDuckSection(id,push){
 const heading=$(id);
 if(!heading)return;
 if(push&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
 go(all.findIndex(v=>v.id==='duckdb'),false);
 tree();
 heading.focus({preventScroll:true});
 pane.scrollTop+=heading.getBoundingClientRect().top-pane.getBoundingClientRect().top-12;
 rememberPosition()
}
// A late layout change above a fragment must not replace its history entry.
let readingAnchor='';
function releaseReadingAnchor(){readingAnchor=''}
for(const event of ['wheel','touchmove'])pane.addEventListener(event,releaseReadingAnchor,{passive:true});
pane.addEventListener('pointerdown',e=>{if(e.target===pane)releaseReadingAnchor()});
document.addEventListener('keydown',e=>{if(['Tab','PageUp','PageDown','ArrowUp','ArrowDown','Home','End',' '].includes(e.key))releaseReadingAnchor()});
function route(){let step=location.hash.slice(1);
 gallery.close();
 if(/^stagePanel[0-7]$/.test(step)){go(all.findIndex(v=>v.id===project.overview),false);setProjectStage(+step.slice(-1));let block=$('projectStages');for(let p=block;p;p=p.parentElement)if(p.matches('details'))p.open=true;block.scrollIntoView();return}
 if(step===galleryAnchor)return openGallery(history.state?.galleryKey,false);
 readingAnchor='';
 const replacement=catalog.further_aliases?.[step];
 if(typeof replacement==='string'){step=replacement;history.replaceState(null,'','#'+step)}
 if(benchmarkOwners.has(step))return openBenchmark(step,false);
 if(exampleOwners.has(step))return openExample(step,false);
 if(apiOwners.has(step))return openApiSection(step,false);
 if(duckAnchors.has(step))return openDuckSection(step,false);
 if(openStudy(step,false))return;
 const topic=document.getElementById(step);
 if(topic?.matches('.recap tr,.atlasEnding')){
  const index=pages.indexOf(topic.closest('[data-subject]'));
  if(index>=0)go(index,false);
  reveal(topic);jumpTo(topic);return
 }
 if(topic?.matches('.nextstudy article')){
  const index=all.findIndex(v=>v.gap?.topics?.some(t=>t.id===step));
  if(index>=0){
   readingAnchor=step;
   go(index,false);jumpTo(topic);topic.tabIndex=-1;topic.focus({preventScroll:true});tree();rememberPosition();return
  }
 }
if(stepMap.has(step))return showStep(step,false);const alias=catalog.page_aliases?.[location.hash.slice(1)];if(alias)history.replaceState(null,'','#'+alias);go(Math.max(0,all.findIndex(v=>v.id===location.hash.slice(1))),false)}
history.scrollRestoration='manual';
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(a.hash==='#'+galleryAnchor){e.preventDefault();openGallery(a.dataset.galleryKey,true);return}
 if(benchmarkOwners.has(a.hash.slice(1))){e.preventDefault();openBenchmark(a.hash.slice(1),true);return}
 if(exampleOwners.has(a.hash.slice(1))){e.preventDefault();openExample(a.hash.slice(1),true);return}
 if(apiOwners.has(a.hash.slice(1))){e.preventDefault();openApiSection(a.hash.slice(1),true);return}
 if(duckAnchors.has(a.hash.slice(1))){e.preventDefault();openDuckSection(a.hash.slice(1),true);return}
 if(studyById.has(a.hash.slice(1))){e.preventDefault();openStudy(a.hash.slice(1),true);return}
 if(subjects.has(a.hash.slice(1))){e.preventDefault();if(location.hash!==a.hash)history.pushState(null,"",a.hash);route();return}
 if(stepMap.has(a.hash.slice(1))){e.preventDefault();showStep(a.hash.slice(1),true);return}
 const i=all.findIndex(v=>v.id===a.hash.slice(1));if(i>=0){e.preventDefault();go(i);if(current.c)tree()}
});
let viewWidth=pane.clientWidth,lastPosition=null;
function rememberPosition(){
 if(!current)return;
 const page=pages[all.indexOf(current)],top=pane.getBoundingClientRect().top;
 const target=[...page.querySelectorAll('atlas-plot-gallery,.conceptFigure,.exampleFigure,.workedExample>.exampleLabel,.stageProject,.exampleCode,.stepNav,.connections,.directory,.topic-explanation,.nextstudy article,.snippet,.atlasNotes,.atlasWorkflow,.followUp,.studyCard,.furtherCitations')].filter(el=>el.offsetHeight&&el.getBoundingClientRect().top<=top+10).at(-1)||page;
 lastPosition={page,target,relative:top-target.getBoundingClientRect().top,oldSize:target.offsetHeight};
}
pane.onscroll=()=>{
 if(viewWidth!==pane.clientWidth){syncLayout();return}
 const y=pane.scrollTop+Math.min(24,pane.clientHeight*.1);
 let i=pages.length-1;while(i>0&&pages[i].offsetTop>y)i--;
 if(all[i]!==current){
  if(readingAnchor&&location.hash==='#'+readingAnchor&&topicOwner.get(readingAnchor)===current){
   const anchor=$(readingAnchor);
   if(anchor&&anchor.offsetHeight){anchor.scrollIntoView({block:'start'});return}
  }
  active(i);history.replaceState(null,'','#'+current.id)
 }
 rememberPosition();
};
function move(d){go((all.indexOf(current)+d+all.length)%all.length)}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('menu').onclick=()=>{if($('panel').classList.toggle('show'))$('search').focus()};$('search').oninput=tree;
$('toggle').onclick=()=>{expanded=!expanded;document.querySelectorAll('#tree details').forEach(x=>x.open=expanded)};
function vertical(d,step){
 pane.scrollBy(0,d*step)
}
document.addEventListener('keydown',e=>{
 if(e.target===galleryHost||e.target.matches('atlas-tool-block'))return;
 if(e.target.closest('.panMap.zoomed')&&['ArrowLeft','ArrowRight'].includes(e.key))return;
 if(e.key==='Escape'&&$('panel').classList.contains('show')){e.preventDefault();$('panel').classList.remove('show');$('menu').focus();return}
 if(e.target.closest('input,textarea,select,summary,button,[contenteditable]')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Escape')$('panel').classList.remove('show');
 const d=['ArrowDown','ArrowRight','PageDown'].includes(e.key)?1:['ArrowUp','ArrowLeft','PageUp'].includes(e.key)?-1:0;
 if(!d)return;e.preventDefault();
 if(['ArrowRight','ArrowLeft'].includes(e.key))move(d);else vertical(d,e.key.startsWith('Page')?pane.clientHeight*.9:70)
});
function rotateLayout(){
 pane.dataset.layout=usePortrait?'portrait':'original';
 pages.forEach((p,i)=>{
  const v=all[i],e=v.worked_example;
  const primary=p.querySelector('.conceptFigure');
  if(v.portrait&&primary)primary.innerHTML=mainArt(v);
  for(const section of v.implementation_sections||[]){
   if(!section.anchor||!section.graphic?.portrait)continue;
   const graphic=document.getElementById(section.anchor)?.parentElement.querySelector('.conceptFigure');
   if(graphic)graphic.innerHTML=art(edition(section.graphic));
  }
  if(e?.path&&e.portrait&&p.querySelector('.exampleFigure'))p.querySelector('.exampleFigure').innerHTML=art(edition(e));
  const supporting=p.querySelector('.caseFigure');
  if(v.supporting_case?.portrait&&supporting)supporting.innerHTML=art(edition(v.supporting_case));
 });watchArt();bindAreas();
 downloads(current);
 }
function syncLayout(){
 const next=wantPortrait(),width=pane.clientWidth;
 if(!current||!width||next===usePortrait&&width===viewWidth)return;
 const page=pages[all.indexOf(current)];
 const {target,relative,oldSize}=lastPosition?.page===page?lastPosition:{target:page,relative:0,oldSize:1};
 viewWidth=width;
 if(next!==usePortrait){usePortrait=next;rotateLayout()}
 const height=target.offsetHeight;
 const delta=relative>=oldSize?relative+height-oldSize:relative*height/Math.max(1,oldSize);
 pane.scrollTop+=target.getBoundingClientRect().top-pane.getBoundingClientRect().top+delta;
 rememberPosition()
}
$('layout').onchange=syncLayout;
window.addEventListener('resize',syncLayout);
if(window.ResizeObserver)new ResizeObserver(syncLayout).observe(pane);
onhashchange=route;
onpopstate=route;

// An explorer above a deep link can grow when its local stylesheet loads.
// Measure the destination after layout settles, without replaying a user move.
function waitForStyle(link){
 return new Promise(resolve=>{
  link.addEventListener('load',resolve,{once:true});
  link.addEventListener('error',resolve,{once:true});
 });
}
const pendingStyles=location.hash ? [...pane.querySelectorAll('atlas-explorer')]
 .map(el=>el.shadowRoot?.querySelector('link[rel=stylesheet]'))
 .filter(link=>link&&!link.sheet) : [];
const galleryStyle=galleryHost.shadowRoot.querySelector('link[rel=stylesheet]');
if(location.hash&&galleryStyle&&!galleryStyle.sheet)pendingStyles.push(galleryStyle);
Promise.all(pendingStyles.map(waitForStyle)).then(()=>{
 if(!current)route();
 rememberPosition();
});

});
