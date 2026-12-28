// The file reader and website generator can use the same catalogue order.
// Keep the original data-code index when a disclosure changes the visual order.
globalThis.groupAtlasExamples = function groupAtlasExamples(catalog, page) {
  const project = catalog.applied_project;
  const steps = project.stages.flatMap(stage => stage.examples);
  const position = new Map(steps.map((step, index) => [step.example, index]));
  const entries = (page.examples || []).map((e, k) => ({
    e,
    k,
    projectStep: position.has(e.id)
      || (e.demo_role === 'walkthrough' && e.demo_name === project.title),
  }));
  const sections = catalog.sections.filter(section => section.technology);
  const groups = [...catalog.example_groups];
  for (const section of sections) {
    if (!groups.some(group => group.section === section.id)) {
      groups.push({section: section.id, project: null, label: section.label});
    }
  }

  const result = [];
  const seen = new Set();
  for (const {section, project, label} of groups) {
    const list = entries.filter(row =>
      row.e.section === section && (project === null || row.projectStep === project)
    );
    if (!list.length) continue;
    const technology = sections.find(item => item.id === section)?.technology;
    if (!technology) throw new Error('Unknown technology for ' + section);
    const order = row => position.get(row.e.id) ?? steps.length;
    list.sort((a, b) => order(a) - order(b));
    for (const row of list) {
      if (seen.has(row.k)) throw new Error('Duplicate example in ' + page.id);
      seen.add(row.k);
    }
    result.push({section, project, label, technology, list});
  }
  if (seen.size !== entries.length) throw new Error('Missing example in ' + page.id);
  return result;
};

// Shared by the file reader and the Quarto static/interactive renderers.
// Use the original IDs in all routes. Only the displayed headings change.
globalThis.AtlasPresentation=(()=>{
 const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 function context(catalog, path=(id)=>'#'+id, demo=(item)=>item.demo_path) {
  const demos=new Map([catalog.applied_project.demo_page,...catalog.demo_pages].map(v=>[v.id,v]));
  const anchor=(url,text,external=false)=>'<a href="'+escape(url)+'"'+(external?' target="_blank" rel="noopener"':'')+'>'+escape(text)+'</a>';
  const render=parts=>parts.map(t=>{
   if(typeof t==='string')return escape(t);
   if(t.literal)return '<code>'+escape(t.literal)+'</code>';
   if(t.topic)return anchor(path(t.topic),t.text);
   return anchor(demo(demos.get(t.demo_id))+t.settings,t.text,true);
  }).join('');
  function ending(v,chapter,resources){
   const end=v.chapter_end,f=chapter.formula_summary,items=v.study_topics||v.gap.topics;
   const formula=end.formula_numbers.map(number=>{
    const row=f.rows[number-1];
    return '<tr id="formula-'+escape(chapter.id)+'-'+number+'"><th scope="row">'+anchor(path(row.subject),row.label)+'</th><td>'+escape(row.formula)+'</td><td>'+escape(row.meaning)+'</td></tr>';
   }).join('');
   const recap=formula?'<details class="recap"><summary>Formula recap</summary><div class="formulaScroll" tabindex="0"><table><thead><tr>'+f.columns.map(t=>'<th scope="col">'+escape(t)+'</th>').join('')+'</tr></thead><tbody>'+formula+'</tbody></table></div></details>':'';
   const groups=v.gap?.group_order||[...new Set(items.map(t=>t.group||''))];
   const subjects=groups.map(label=>{
    const cards=items.filter(t=>!label||t.group===label);
    if(!cards.length)return '';
    return '<h3 class="studyGroup" data-group="'+escape(label)+'">'+escape(label||'Concepts')+'</h3>'+cards.map(t=>
     '<article id="'+escape(t.id)+'" class="recapTopic'+(v.study_topics?' studyCard':'')+'" tabindex="-1"><h4>'+escape(t.title)+'</h4><p>'+(t.body_parts?render(t.body_parts):escape(t.body))+'</p><details class="fold" data-tech="External resources"><summary>External resources</summary>'+resources(t)+'</details></article>'
    ).join('');
   }).join('');
   const heading=v.study_topics?'h2':'h1';
   return '<section id="'+escape(end.anchor)+'" class="more atlasEnding'+(v.study_topics?' followUp':'')+'"><header class="subject"><'+heading+'>'+escape(end.title)+'</'+heading+'></header>'+
   '<h2>Chapter recap</h2><p>'+render(end.recap)+'</p>'+recap+
   '<h2>Explore other Atlas chapters and Demos</h2>'+end.explore.map(p=>'<p>'+render(p)+'</p>').join('')+
   '<h2>Subjects not currently covered in the DataAtlas</h2><div class="nextstudy">'+subjects+'</div></section>';
  }
  function narrative(e){
   const fields=[e.explanation.summary,...e.explanation.paragraphs];
   const used=new Set();
   return '<div class="topic-explanation atlasCase">'+fields.map((p,i)=>{
    const refs=(e.inline_links||[]).filter(r=>!used.has(r)&&p.includes(r.text)).sort((a,b)=>p.indexOf(a.text)-p.indexOf(b.text));
    let out='',at=0;
    for(const r of refs){
     const n=p.indexOf(r.text,at);if(n<0)continue;
     used.add(r);out+=escape(p.slice(at,n))+anchor(path(r.target),r.text);at=n+r.text.length;
    }
    const c=e.comparison;
    const plot=c&&i+1===c.after?'<figure class="caseRates"><figcaption>'+escape(c.caption)+'</figcaption>'+c.rows.map(([label,count,n])=>'<div><span>'+escape(label)+'</span><span class="rateTrack"><span style="width:'+100*count/n+'%"></span></span><b>'+count+' of '+n+'</b></div>').join('')+'</figure>':'';
    return '<p>'+out+escape(p.slice(at))+'</p>'+plot;
   }).join('')+'</div>';
  }
  return {ending,narrative,render};
 }
 function rank(panel,catalog){
  if(panel.matches('.claims'))return 0;
  if(panel.matches('.exampleCode')){
   const index=catalog.example_groups.findIndex(g=>g.label===panel.querySelector('summary')?.textContent.trim());
   return 2+(index<0?catalog.example_groups.length:index);
  }
  return panel.dataset.tech==='Tools'?100:panel.dataset.tech==='External resources'?101:1;
 }
 // Merge repeated groups only within one lesson. Original example anchors move with their code.
 function orderPanels(page,catalog){
  const first=new Map();
  for(const panel of [...page.querySelectorAll('details.exampleCode')]){
   if(panel.closest('.du-unit'))panel.classList.add('duckExamples');
   const key=panel.querySelector('summary').textContent.trim();
   if(!first.has(key)){first.set(key,panel);page.append(panel);continue}
   const group=first.get(key);
   if(panel.id){const anchor=page.ownerDocument.createElement('span');anchor.id=panel.id;group.append(anchor)}
   panel.querySelector(':scope>summary').remove();
   group.append(...panel.childNodes);panel.remove();
  }
  const panels=[...page.children].filter(x=>x.matches('details.fold'));
  const last=page.querySelector(':scope>.followUp');
  for(const item of panels.sort((a,b)=>rank(a,catalog)-rank(b,catalog)))page.insertBefore(item,last);
 }
 function installGroups(header,source){
  if(!source.risk_groups||header.querySelector('.riskGroups'))return;
  const root=header.closest('.atlasSplit')||header.closest('.snippet');
  const box=root.querySelector('.snippet')||root;
  const editor=box.querySelector('textarea.atlas-code-editor');
  const result=root.querySelector('.savedOutput'),code=box.querySelector(':scope>pre>code,pre.atlas-editor-highlight code');
  if(!result||!code)return;
  const doc=header.ownerDocument,original=code.innerHTML,initialSource=editor?.value,originalResult=result.innerHTML;
  const interpretation=root.querySelector('.interpretation'),initial=interpretation?.innerHTML;
  const options=doc.createElement('select');
  options.className='riskGroups';options.setAttribute('aria-label','Number of risk groups');
  options.innerHTML=[2,4,5].map(q=>'<option value="'+q+'">'+q+' groups</option>').join('');
  options.value='4';
  const reset=header.querySelector('.resetSnippet,.atlas-reset-example');
  function choose(n){
   options.value=String(n);
   const item=source.risk_groups[n];
   box.selectedCode=item.code;
   if(editor){
    editor.value=n===4?initialSource:item.code;
    editor.dispatchEvent(new editor.ownerDocument.defaultView.Event('input',{bubbles:true}));
   }
   if(n===4){if(!editor)code.innerHTML=original;result.innerHTML=originalResult;if(interpretation)interpretation.innerHTML=initial;return}
   if(!editor)code.textContent=item.code;
   const width=410/n, bar=Math.min(width*.32,40),max=Math.max(20,...item.values.flat());
   const columns=item.values.map(([pred,obs],i)=>{
    const x=55+(i+.5)*width;
    return [pred,obs].map((v,j)=>{
     const h=161*v/max,xx=x+(j?2:-bar-2);
     return '<rect x="'+xx+'" y="'+(232-h)+'" width="'+bar+'" height="'+h+'" fill="'+(j?'#bd641f':'#146583')+'"/><text x="'+(xx+bar/2)+'" y="'+(225-h)+'">'+Number(v.toFixed(1))+'%</text>'
    }).join('')+'<text x="'+x+'" y="253">'+item.labels[i]+'</text>'
   }).join('');
   result.innerHTML='<svg viewBox="0 0 510 285" role="img" aria-label="Predicted and observed declines by risk group" text-anchor="middle" font-size="12" fill="#163a4e"><text x="169" y="24" fill="#146583">■ Predicted</text><text x="331" y="24" fill="#a9541a">■ Observed</text><path d="M55 232H465" stroke="#688592"/>'+columns+'<text x="260" y="278">Predicted risk group</text></svg>';
   const low=item.values[0][1],high=item.values[n-1][1];
   if(interpretation)interpretation.textContent='In the highest-risk group, '+Math.round(high/n)+' of '+100/n+' municipalities lost residents ('+high+'%). In the lowest group, '+Math.round(low/n)+' did ('+low+'%). The chart uses saved Python results.';
  }
  header.querySelector('b').after(options);
  editor?.addEventListener('input',event=>{if(event.isTrusted){options.disabled=true;if(interpretation)interpretation.textContent='The text describes the saved example. Reset to restore it.'}});
  options.onchange=()=>{choose(+options.value);if(reset)reset.hidden=options.value==='4'};
  header.addEventListener('click',e=>{
   if(e.target.matches('.editSnippet'))options.disabled=true;
   if(e.target===reset){options.disabled=false;choose(4)}
  });
 }
 return {context,rank,orderPanels,installGroups};
})();
