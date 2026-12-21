export function createAtlasRenderParts({catalog, all, wanted, link, formatted, toolTable, art, edition, experimentMarkup}) {
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const byId=new Map(all.map(v=>[v.id,v]));
 const techOf=(v,e)=>['Shell','Text','TOML'].includes(e.language)?(v.g?.name==='Git'?'Git':'Python'):e.language;
function resources(v,small=false){
 const link=(r,source='',label=r.name)=>'<li><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'+(source?' <span>('+esc(source)+')</span>':'')+'</li>';
 const books=free=>{
  const groups=new Map();
  for(const b of v.books||[]){
   if(Boolean(b.free)!==free)continue;
   if(!groups.has(b.title))groups.set(b.title,{b,sections:[]});
   groups.get(b.title).sections.push('§ '+esc(b.section)+' · '+(/[–-]/.test(b.pages)?'pp. ':'p. ')+esc(b.pages))
  }
  return [...groups.values()].map(({b,sections})=>{
   const title=esc(b.title);
   const name=b.url?'<a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">'+title+'</a>':title;
   return '<li><cite>'+name+'</cite>'+(b.provider?' <span>('+esc(b.provider)+')</span>':'')+'<br>'+sections.join('<br>')+'</li>'
  })
 };
 const readings=[...(v.reading?[v.reading]:[]),...(v.readings||[])];
 const videos=[...(v.youtube||[]).map(r=>({...r,provider:'YouTube',free:true})),...(v.videos||[])];
 const legacyCourses=[v.datacamp,...(v.linkedin_learning||[])].filter(Boolean).map(r=>({...r,provider:r.url.includes('linkedin.com')?'LinkedIn Learning':'DataCamp',free:false}));
 const courses=[...(v.courses||[]),...legacyCourses];
 const courseLink=r=>link(r,r.provider,[r.course,r.name].filter(Boolean).filter((s,i,a)=>a.indexOf(s)===i).join(' · '));
 const cells=[
 ['Videos',videos.filter(r=>r.free!==false).map(r=>link(r,r.provider)),videos.filter(r=>r.free===false).map(r=>link(r,r.provider))],
 ['Readings',[...readings.filter(r=>r.free!==false).map(r=>link(r,r.provider)),...books(true),...(v.wiki?[link(v.wiki,'Wikipedia')]:[])],[...readings.filter(r=>r.free===false).map(r=>link(r,r.provider)),...books(false)]],
 ['Courses',courses.filter(r=>r.free===true).map(courseLink),courses.filter(r=>r.free!==true).map(courseLink)]
 ].filter(([,free,paid])=>free.length||paid.length);
 if(!cells.length)return '';
 const tag=small?'h3':'h2';
 return '<div class="resources"><'+tag+'>External resources</'+tag+'><div class="resgrid">'+cells.map(([label,free,paid])=>'<div class="rescell"><b>'+label+'</b><div class="resbody">'+(free.length?'<div class="rate free"><span>free</span><ul>'+free.join('')+'</ul></div>':'')+(paid.length?'<div class="rate paid"><span>paid</span><ul>'+paid.join('')+'</ul></div>':'')+'</div></div>').join('')+'</div></div>'
}
function documentation(e){
 if(e.language==='SQL'){
  const docs=e.docs||[];
  const rows=['SQLite','SQL Server','MariaDB','PostgreSQL','W3Schools'].map(group=>{
   const links=new Map(docs.filter(r=>r.group===group).map(r=>[r.url,r.label]));
   if(!links.size)return '';
   const label=group==='W3Schools'?'Tutorials':group;
   const items=[...links].map(([url,name])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name+(group==='W3Schools'?' (W3Schools)':''))+'</a>').join(' · ');
   return '<div class="sqlRow"><dt>'+label+'</dt><dd>'+items+'</dd></div>'
  }).join('');
  const files=new Map(docs.filter(r=>r.group==='Files').map(r=>[new URL(r.url,new URL('../../',catalog.url)).href,r.label]));
  const fileLinks=[...files].map(([url,name])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name)+'</a>').join(' · ');
  return (rows?'<div class="inlineDocs sqlDocs"><b>External documentation:</b><dl>'+rows+'</dl></div>':'')+
   (fileLinks?'<div class="inlineDocs"><b>Example files:</b> '+fileLinks+'</div>':'')
 }
 const links=new Map();
 for(const r of e.docs||[]){
  if(!links.has(r.url))links.set(r.url,r.name)
 }
 if(!links.size)return '';
 return '<div class="inlineDocs"><b>External documentation:</b> '+[...links].map(([url,name])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name)+'</a>').join(' · ')+'</div>'
}
function fold(label,body,tech=''){
 if(!body)return '';
 const title=esc(label);
 return '<details class="fold" '+(tech?'data-tech="'+esc(tech)+'" ':'')+(wanted.has(tech)?'open':'')+'><summary>'+title+'</summary>'+body+'</details>'
}
function examples(v,i){
 return catalog.sections.filter(s=>s.technology).map(s=>fold(s.label,v.examples.map((e,k)=>e.section!==s.id?'':`<div class="snippet"${e.language==='Python'?` data-browser-runnable="${e.browser_runnable===true}"${e.browser_reason?` data-browser-reason="${esc(e.browser_reason)}"`:''}`:''}><div class="codehead"><b>${esc(e.title)} · ${esc(e.dialect||e.language)}</b><button class="copycode" type="button" aria-live="polite" data-page="${i}" data-code="${k}">Copy</button></div>${e.setup?.trim()?'<details class="inputs"><summary>Example setup · included when copied</summary><pre><code>'+formatted(e.setup,e.setuphtml)+'</code></pre></details>':''}<pre><code>${formatted(e.code,e.highlighted)}</code></pre></div>${e.interpretation?'<p class="interpretation"><b>Interpretation:</b> '+esc(e.interpretation)+'</p>':''}${e.dialect_note?'<p class="dialect-note">'+esc(e.dialect_note)+'</p>':''}${documentation(e)}`).join(''),s.technology)).join('')
}
function headline(v,tag='div',title=v.heading.title){
 const h=v.heading;
 return '<'+tag+' class="subject"><h1>'+esc(title)+'</h1>'+h.subtitles.map((line,i)=>{
  let text=esc(line);
  for(const a of h.links||[])if(a.line===i)text=text.replace(esc(a.label),link(byId.get(a.target),a.label));
  return '<p>'+text+'</p>'
 }).join('')+'</'+tag+'>'
}
function recap(c){
 const f=c.formula_summary;
 return '<div class="recap"><h2>'+esc(f.title)+' · '+esc(c.name)+'</h2><div class="recap-scroll" role="region" aria-label="'+esc(f.title+' · '+c.name)+'" tabindex="0"><table><thead><tr>'+f.columns.map(t=>'<th scope="col">'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+f.rows.map(r=>'<tr><th scope="row">'+link(byId.get(r.subject),r.label)+'</th><td>'+esc(r.formula)+'</td><td>'+esc(r.meaning)+'</td></tr>').join('')+'</tbody></table></div></div>'
}
function explanation(v){
 const x=v.explanation;
 if(!x)return '';
 return '<div class="topic-explanation"><p class="concept-summary">'+esc(x.summary)+'</p>'+x.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>';
}
function references(v,direct=false){
 const body=resources(v,true).replace('<h3>External resources</h3>','');
 return direct?body:fold(catalog.sections.find(s=>s.id==='resources').label,body,'External resources')
}
function toolSection(v){
 return v.tools?.items.length?fold(catalog.sections.find(s=>s.id==='tools').label,toolTable(catalog,all,v,false,link),'Tools'):''
}
function furtherCards(v){
 return v.gap.topics.map(t=>{
  const prior=byId.get(t.builds_on);
  if(!prior)throw new Error(`Unknown Go Further prerequisite ${t.builds_on} in ${v.id}`);
  return `<article><h2>${esc(t.title)}</h2><small>Builds on ${link(prior)}</small><p>${esc(t.body)}</p>${references(t,true)}</article>`
 }).join('')
}
function renderTopic(v,i,directHeading=false){
 let className='',html;
 const title=directHeading?v.seo.h1:v.heading.title;
 if(v.intro){
  className='intro';
  const topics=v.g?all.filter(x=>x.g===v.g&&x!==v):all.filter(x=>x.c===v.c&&x.g&&x.id===x.g.landing);
  html=headline(v,'div',title)+(v.path?`<figure>${art(edition(v))}</figure>`+explanation(v):'')+`<p>${esc(v.intro)}</p>`+(v.g?`<h2>${esc(v.exercise_title)}</h2><p>${esc(v.exercise)}</p><h2>Topics</h2><ol>${topics.map(x=>`<li>${link(x)}</li>`).join('')}</ol>`:`<h2>${esc(v.project_title)}</h2><div class="toolcards">${topics.map(x=>`<div class="guide"><h2>${link(x)}</h2>${esc(x.exercise)}</div>`).join('')}</div>`);
  if(v.c.other_tools&&!v.g)html+='<p>'+link(byId.get(v.c.other_tools.id))+'</p>';
  html+=toolSection(v)+references(v);
 }else if(v.gap){
  className='further';
  const cards=v.id===catalog.tool_directory.subject?'':furtherCards(v);
  html=v.id===catalog.tool_directory.subject?headline(v,'div',title)+toolTable(catalog,all,v,true,link):'<details class="more" data-tech="Go further" open>'+headline(v,'summary',directHeading?title:title+' · '+(v.g||v.c).name)+'<div class="nextstudy">'+cards+'</div></details>';
 }else{
  html=headline(v,'div',title)+`<figure>${art(edition(v))}</figure>
 ${v.related.length?'<div class="connections"><span class="minorLabel">related:</span>'+v.related.map(id=>link(byId.get(id))).join('')+'</div>':''}`+explanation(v)+experimentMarkup(v)+toolSection(v)+examples(v,i)+references(v);
 }
 if(!v.intro&&v.c?.formula_summary?.after_subject===v.id)html+=recap(v.c);
 return {className,html};
}
return {renderTopic,resources,documentation,fold,examples,headline,recap,explanation,references,toolSection,furtherCards};
}
