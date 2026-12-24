// Shared display for independently prepared Python, JSON, Parquet and SQL data.
(async()=>{
 const $=id=>document.getElementById(id);
 const data=JSON.parse($('density-data').textContent),{ds,mode,rows,analysis:A,paths}=data;
 const saved=mode==='analyse', liveSQL=mode==='explore';
 // Packaged reports resolve lessons beside the demo folder, even with a wrapper <base>.
 // Preserve the public canonical route (including the anchor for a Further Reading topic).
 const publicAtlas = ['www.data-science.lu','data-science.lu'].includes(location.hostname);
 const atlasLink = (key, fragment='') => publicAtlas
   ? 'https://www.data-science.lu/data-atlas/' + key + '/' + fragment
   : new URL((ds ? '../../' : '../') + 'index.html' + (fragment || '#' + key), document.baseURI).href;
 function routeLessons(scope) {
   for (const a of scope.querySelectorAll('a[href^="https://www.data-science.lu/data-atlas/"]')) {
     const lesson = a.pathname.split('/')[2];
     if (!lesson || !/^[a-z0-9_-]+$/i.test(lesson)) continue;
     a.href = atlasLink(lesson, a.hash);
     a.target = '_blank';
     a.rel = 'noopener';
   }
 }
 routeLessons(document);
 const measureLessons = {
   rate:['measure_additivity','Growth rates'],
   gain:['time_intelligence','Yearly change'],
   pop:['geographical_visualization','Mapping counts'],
   density:['measure_additivity','Ratios of totals'],
   delta:['time_intelligence','Yearly change'],
   error:['model_evaluation','Forecast errors'],
   risk:['classification_thresholds_roc','Alert thresholds'],
   group:['clustering','Clustering']
 };
 const host=document.createElement('div'), root=host.attachShadow({mode:'open'});
 host.id='density-comparison';
 const anchor=saved?document.querySelector(ds?'main h3':'main .cell'):ds?document.querySelector('.pick'):liveSQL?$('engine'):mode==='present'?document.querySelector('body header'):document.querySelector('.filters');
 anchor.insertAdjacentElement(!ds && (liveSQL || mode==='present') ? 'afterend' : 'beforebegin',host);
 // Keep complete source notes and instructions close to the data.
 // The demo already names the active method and shows its implementation guide.
 const framed = window.self !== window.top;
 function foldBefore(node, label, content) {
   const box=document.createElement('details'), summary=document.createElement('summary');
   box.className='reportNotes';
   summary.textContent=label;
   summary.style.cssText='color:#00625e;font:600 13px/1.35 "Segoe UI",Arial,sans-serif;cursor:pointer;padding:5px 0';
   box.append(summary);
   node.before(box);
   for(const item of content)box.append(item);
 }
 function visualLabel(node){
   if(node)node.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0;padding:0';
 }
 if(saved){
   const notes=[];
   for(let p=host.previousElementSibling;p && p.matches('p');p=p.previousElementSibling)notes.unshift(p);
   if(notes.length)foldBefore(host,'Notebook setup, sources and workflow',notes);
   if(framed)visualLabel(document.querySelector(ds?'main>h1':'#title-block-header'));
 }else if(ds){
   if(framed)visualLabel(document.querySelector('.eyebrow'));
 }else if(mode==='present'){
   if(framed){
     const intro=document.querySelector('body header');
     // Keep the 2026 reference check visible beside the interactive results.
     for(const el of intro.querySelectorAll('h1,small,p:first-of-type'))visualLabel(el);
   }
 }else if(liveSQL){
   if(framed)visualLabel(document.querySelector('header .wrap>div'));
   const reason=$('reason'),cost=$('costNote');
   if(reason && cost && location.protocol!=='file:'){
     foldBefore(reason,'How SQL uses Parquet and preserves filters',[reason,cost]);
   }
 }else if(framed){
   visualLabel(document.querySelector('header h1'));
   visualLabel(document.querySelector('header b'));
 }
 const operation = {
   analyse: ds ? 'Feature evaluation and forecast errors' : 'Validation of growth and density indicators',
   present: ds ? 'Published model errors and density profiles' : 'Interactive growth and density rankings',
   'compare-js': ds ? 'Scoring JSON predictions' : 'Aggregating JSON records',
   'compare-parquet': ds ? 'Scoring decoded Parquet predictions' : 'Aggregating decoded Parquet rows',
   explore: ds ? 'Forecast error and density checks' : 'Population and density query results'
 }[mode];
 const q=s=>root.querySelector(s), opt=(v,l)=>`<option value="${v}">${l}</option>`;
 const measures={rate:'Growth %',gain:'Net change',pop:'Residents',density:'Residents / km²',delta:'Density change'};
 if(ds)Object.assign(measures,{error:'Forecast miss (pp)',risk:'Decline probability',group:'Density profiles'});
 const modelOptions=Object.entries(data.models||{}).map(([v,l])=>opt(v,l)).join('');
 root.innerHTML=`<style>
 :host{display:block;color:#173c50;font:14px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;container-type:inline-size;margin:10px auto;max-width:1230px}
 *{box-sizing:border-box}article{border:1px solid #c9dade;border-radius:8px;background:white;padding:11px}
 header,.tools,.space{display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap}
 header{font-weight:680;font-size:15px}small,label{font-size:12px;color:#425f72}
 .tools{justify-content:flex-start;margin:8px 0}label{flex:1;min-width:100px}
 select,button{cursor:pointer;background:white;color:#114459;border:1px solid #adc8ce;padding:5px;border-radius:5px;font:inherit;max-width:100%}
 select{display:block;font-size:13px;width:100%;margin-top:2px}button:hover,button[aria-pressed=true]{background:#e4f6f1}
 h3,p{margin:4px 0}h3{font-size:15px}a,summary,strong{color:#00695e}summary{cursor:pointer;font-weight:650}
 .stats,.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
 .stats{background:#12384c;color:#cfe5ea;border-radius:6px;padding:9px 12px;font-size:12px}
 .stats b{display:block;color:white;font-size:18px}
 .grid{grid-template-columns:1fr 1.24fr 1fr;margin:9px 0;gap:12px}
 .grid>div{min-width:0}svg{display:block;width:100%;height:auto}
 #shape{height:238px}path[data-id]{cursor:pointer;stroke:white;stroke-width:1.2}
 path[data-id]:hover{stroke:#153447;stroke-width:3}
 #legend{display:flex;gap:3px;text-align:center;font-size:10px;margin:6px 0}
 #legend span{flex:1;border-top:6px solid;padding-top:3px}
 #focus{font-size:13px}#rank button.pick{display:flex;justify-content:space-between;align-items:center;gap:6px;border:0;border-radius:1px;text-align:left;width:100%;padding:6px 2px 8px;position:relative;font-size:13px}
 .pick:after{content:'';position:absolute;bottom:1px;left:0;width:var(--w);height:3px;background:var(--c)}
 .pick b{white-space:nowrap}table{border-collapse:collapse;font:13px system-ui;width:100%;white-space:nowrap}td,th{padding:5px;text-align:right;border-bottom:1px solid #dce8ea}
 th{position:sticky;top:0;background:#eaf3f5}td:first-child,th:first-child{text-align:left}
 details{border-top:1px solid #d2e1e4;padding:7px 0 2px;margin-top:5px}pre,.scroll{overflow:auto;max-height:310px}
 .note{background:#eef7f6;padding:8px;border-left:3px solid #007769;margin:6px 0}
 #trend svg{max-height:115px}#flip{font-size:12px}#engineNote{font-weight:500}
 @container(max-width:650px){.grid{grid-template-columns:1fr 1.2fr}.ranking{grid-column:1/-1}#rank{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}}
 @container(max-width:525px){.grid{grid-template-columns:100%}.profile{grid-row:1}.stats{grid-template-columns:1fr 1fr}.tools label{flex:1 1 43%}#rank{display:block}.grid{gap:7px}.stats b{font-size:16px}article{padding:8px}}
 @container(min-width:651px) and (max-width:870px){
 .grid{grid-template-columns:1fr 1.28fr 1fr;gap:7px}.stats b{font-size:16px}
 td,th{padding:4px 2px;font-size:12px}#rank button.pick{font-size:12px}#shape{height:207px}
 }
 @container(max-width:525px){
 .tools select{min-height:42px;font-size:16px;padding:4px}
 .tools label:first-child,.tools label:last-child{flex-basis:100%}
 .tools label:nth-child(2){flex:1 1 32%;min-width:76px}
 .tools label:nth-child(3){flex:2 1 58%;min-width:115px}
 #shape{height:316px}summary,#flip,#rank button.pick{min-height:42px;padding-block:10px}
 #compare td,#compare th{font-size:12px;padding:5px 2px}
 #focus{font-size:14px}.stats{padding:8px}.stats b{white-space:nowrap}#legend{font-size:12px}
 #all button{min-height:40px}#all td:first-child,#all th:first-child{position:sticky;left:0;background:#eff6f7;max-width:124px;white-space:normal}
 #all th:first-child{z-index:2}#all button{white-space:normal;text-align:left}
 }

 :host{font-family:"Segoe UI","Liberation Sans",Arial,sans-serif;margin:3px auto}
 article{padding:5px 8px;border-radius:4px}
 header{gap:2px 8px;font-size:14px;line-height:1.26}
 .tools{margin:3px 0 6px}
 .tools label{min-width:0}
 .tools select{min-height:30px;font:14px/1.2 "Segoe UI","Liberation Sans",Arial,sans-serif;padding:3px 4px}
 .stats{padding:6px 10px;gap:4px 8px}
 .stats b{font-size:17px}
 .grid{margin:6px 0}
 h3{margin:3px 0;font-size:14px}
 #shape{height:225px}
 #rank button.pick{min-height:30px;padding:4px 2px 6px}
 #measureLesson{white-space:nowrap}
 @container(max-width:525px){
   article{padding:4px 6px}
   header{font-size:14px;gap:0 6px}
   .tools{display:grid;grid-template-columns: minmax(0,1.3fr) minmax(75px,.7fr);gap:4px 6px}
   .tools label,.tools label:nth-child(2),.tools label:nth-child(3){min-width:0}
   .tools label:nth-child(3):last-child{grid-column:1/-1}
   .tools select{min-height:38px;font-size:16px;margin-top:1px}
   .tools:has(#model){grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
   #shape{height:278px}
   .stats{padding:5px 7px;line-height:1.3}
   .stats b{font-size:16px}
   #rank button.pick{min-height:40px}
   #compare td,#compare th{padding:4px 2px}
 }
 @container(max-width:345px){
   .tools:has(#model) select{font-size:14px;padding-inline:1px}
   .stats{font-size:11.5px}
 }
 @container(max-width:325px){
   .tools:has(#model){grid-template-columns:minmax(0,1.3fr) minmax(75px,.7fr)}
   .tools:has(#model) label:nth-child(n+3){grid-column:1/-1}
   .tools:has(#model) select{font-size:16px;padding-inline:3px}
 }
 </style><article>
 <header>${operation}<small id="engineNote"></small><a id="measureLesson" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;min-height:24px;font-size:13px;font-weight:600;text-underline-offset:3px"></a></header>
 <div class="tools"><label>Municipality<select id="city">${[...rows].sort((a,b)=>a.municipality.localeCompare(b.municipality)).map(x=>opt(x.code,x.municipality)).join('')}</select></label>
 <label>1 January<select id="yr">${Array.from({length:ds?3:15},(_,i)=>opt(2026-i,2026-i)).join('')}</select></label>
 <label>Map and ranking<select id="measure">${Object.entries(measures).map(([k,v])=>opt(k,v)).join('')}</select></label>
 ${ds?'<label>Forecast method<select id="model">'+modelOptions+'</select></label>':''}</div>
 <div id="k" class="stats"></div>
 <div class="grid"><div><h3 id="mapTitle"></h3><svg id="shape" viewBox="0 0 428 610" role="img"></svg><div id="legend"></div><small id="mapNote"></small></div>
 <div class="profile"><div id="focus" aria-live="polite"></div><div class="scroll" id="compare"></div><div id="trend"></div><small id="caption"></small></div>
 <div class="ranking"><div class="space"><h3 id="listTitle"></h3><button id="flip">Lowest first</button></div><div id="rank"></div></div></div>
 <div id="extra"></div><details><summary>All 100 municipalities · selected year</summary><div id="all" class="scroll"></div></details>
 <details><summary>Annual history · 2011–26</summary><div id="history" class="scroll"></div></details>
 <details><summary>Density calculation and 1,600 validation checks</summary><p>Divide DF_X021 counts by DF_X010 area. Sum areas before calculating canton and country ratios. Combine Grosbous with Wahl and Bous with Waldbredimus. Compare with DF_X020 only after calculation. Maximum absolute difference is below 0.000001 residents/km².</p><div id="audit" class="scroll"></div>
 <a href="https://www.data-science.lu/data-atlas/measure_additivity/" target="_blank" rel="noopener">Data Atlas · Additivity</a></details>
 <details><summary>Calculation source and data</summary><p id="method"></p><pre id="source"></pre>
 <a target="_blank" rel="noopener" href="https://lustat.statec.lu/rest/data/LU1,DF_X010,1.0/.?format=csvfilewithlabels">Area CSV</a> · <a target="_blank" rel="noopener" href="https://lustat.statec.lu/rest/data/LU1,DF_X020,1.1/A.?format=csvfile">Validation CSV</a></details></article>`;
 const city=q('#city'), yr=q('#yr'), measure=q('#measure'), model=q('#model');
 const byCode=new Map(rows.map(r=>[r.code,r]));
 city.value='0302';if(ds){model.value='average';measure.value='error'}
 let low=false,engine={analyse:'Python · saved notebook',present:'Quarto · Python', 'compare-js':'JavaScript · JSON','compare-parquet':'Hyparquet',explore:'JavaScript · SQL optional'}[mode];
 const num=(n,k=2)=>n.toLocaleString('en-GB',{minimumFractionDigits:k,maximumFractionDigits:k}), sign=(n,k=2)=>(n>0?'+':'')+num(n,k);
 const table=(h,body)=>'<table><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const total=(a,k)=>a.reduce((s,r)=>s+r[k],0);
 const calc=(r,y)=>r['y'+y]/r.area;
 const pop=(r,y)=>r['y'+y], gain=(r,y)=>pop(r,y)-pop(r,y-1), rate=(r,y)=>100*gain(r,y)/pop(r,y-1);
 const den=(r,y)=>r.d?.[y-2011]??calc(r,y);
 const stats=a=>a.map(([name,v])=>`<div>${name}<b>${v}</b></div>`).join('');
 const sql=data.sql;
 function loadFacts(facts,precomputed){
   if(facts.length!==1600)throw Error('Incorrect number of observations');
   for(const f of facts){
     f.yr=Number(f.yr);f.residents=Number(f.residents);const r=byCode.get(f.code),i=f.yr-2011;
     const d=precomputed?f.density:f.residents/f.area;
     if(!Number.isFinite(d)||!r||f.residents!==pop(r,f.yr)||Math.abs(d-r.check[i])>=1e-6)throw Error('Inconsistent population data');
     (r.d??=[])[i]=d;
     if(ds&&f.yr>=2024&&f.average!=null)for(const m of Object.keys(data.models))data.predictions[f.yr][r.code][m]=f[m];
   }
 }
 if(mode==='compare-parquet'){
   const bytes=Uint8Array.from(atob(data.parquet),ch=>ch.charCodeAt(0));
   loadFacts(await window.readRows({file:bytes.buffer}),false);
   if(ds){const [,predictions]=await readResults();for(const f of predictions)if(Number(f.year)>=2024)for(const m of Object.keys(data.models))data.predictions[f.year][f.code][m]=f[m];}
 }
 if(liveSQL)window.checkDensitySQL=async query=>{
   if(query){const facts=await query(sql);loadFacts(facts,true);engine='DuckDB · 1,600 checked'}
   else {for(const r of rows)delete r.d;engine='JavaScript · SQL optional'}
   render();
 };
 const trend=(a,b)=>{
   const mn=Math.min(...a,...b,0),mx=Math.max(...a,...b,1),x=i=>8+274*i/(a.length-1),y=v=>8+74*(mx-v)/(mx-mn);
   return '<svg viewBox="0 0 290 106" role="img" aria-label="Local trend in teal and national comparison in blue">'+
    '<path d="M8 '+y(0)+'H282" stroke="#bfd3da"/>'+[b,a].map((v,i)=>`<polyline points="${v.map((n,j)=>x(j)+','+y(n)).join(' ')}" fill="none" stroke="${i?'#007769':'#447fa6'}" stroke-width="2.6" stroke-dasharray="${i?'none':'5 3'}"/>`).join('')+
    `<g font-size="12" fill="#466375"><text x="5" y="101">${2027-a.length}</text><text x="251" y="101">2026</text></g></svg>`;
 };
 let last='';
 function render(){
  const p=byCode.get(city.value),y=+yr.value,m=measure.value,k=model?.value;
  const key=[p.code,y,m,k,low,engine].join('|');if(last===key)return;last=key;
  if(parent!==window)parent.postMessage({type:'comparison-state',settings:{lens:m,direction:low?'low':'high',focusPlace:p.code,focusYear:String(y),focusModel:k||''}},location.protocol==='file:'?'*':location.origin);
  q('#engineNote').textContent=engine;
  const [lesson,label]=measureLessons[m], ref=q('#measureLesson');
  ref.href=atlasLink(lesson);
  ref.textContent='Atlas · '+label+' ↗';
  ref.title='Data Atlas · '+label+' (opens in a new tab)';
  const canton=rows.filter(r=>r.canton===p.canton);
  const pred=r=>data.predictions[y][r.code][k],err=r=>rate(r,y)-pred(r);
  const get={rate:r=>rate(r,y),gain:r=>gain(r,y),density:r=>den(r,y),pop:r=>pop(r,y),delta:r=>den(r,y)-den(r,y-1),
   error:r=>Math.abs(err(r)),risk:r=>100*data.risk[y][r.code],group:r=>A.local[r.code].group+1}[m];
  const format=v=>m==='rate'?sign(v)+'%':m==='gain'?sign(v,0):m==='pop'?num(v,0):m==='risk'?num(v,1)+'%':m==='group'?'Group '+v:m==='delta'?sign(v):num(v);
  const ordered=[...rows].sort((a,b)=>(low?1:-1)*(get(a)-get(b))||a.code.localeCompare(b.code));
  const totals=(a,t)=>total(a,'y'+t),growth=a=>100*(totals(a,y)/totals(a,y-1)-1),density=a=>totals(a,y)/total(a,'area');
  const mae=ds?rows.reduce((s,r)=>s+Math.abs(err(r)),0)/100:0;
  q('#k').innerHTML=stats(ds?[[y+' MAE · pp',num(mae,3)],['2024–26 MAE · pp',num(data.scores[k],3)],['Test MAE · people/km²',num(A.errors[k].perkm,3)],['Declines · '+y,rows.filter(r=>gain(r,y)<0).length+' / 100']]:
   [['Country · '+y,num(totals(rows,y),0)],['Annual change',sign(totals(rows,y)-totals(rows,y-1),0)],['Growth',sign(growth(rows))+'%'],['Residents / km²',num(density(rows))]]);
  q('#focus').innerHTML=`<h3>${p.municipality} · ${y}</h3><p>${num(pop(p,y),0)} residents · ${sign(gain(p,y),0)} in a year<br>${p.canton} canton · ${fmtArea(p.area)} km²</p>`;
  function fmtArea(v){return num(v)}
  q('#compare').innerHTML=table(['Measure','Local','Canton','Country'],[['Growth',...[[p],canton,rows].map(a=>sign(growth(a))+'%')],['Per km²',...[[p],canton,rows].map(a=>num(density(a)))]]);
  const yrs=Array.from({length:16},(_,i)=>2011+i);
  if(ds){
   const forecast=den(p,y-1)*(1+pred(p)/100);
   q('#trend').innerHTML=`<p class="note">${data.models[k]}<br>Forecast <strong>${sign(pred(p))}%</strong> · Actual ${sign(rate(p,y))}%<br>Actual − forecast ${sign(err(p))} pp<br>${num(forecast)} forecast vs ${num(den(p,y))} actual per km²</p>`;
   q('#caption').textContent='Decline probability '+num(data.risk[y][p.code]*100,1)+'% · Density group '+(A.local[p.code].group+1);
  }else{
   const useD=['density','delta'].includes(m),useG=m==='gain';
   const series=a=>yrs.slice(useG?1:0).map(t=>useD?totals(a,t)/total(a,'area'):useG?(totals(a,t)-totals(a,t-1))/a.length:100*(totals(a,t)/totals(a,2011)-1));
   q('#trend').innerHTML=trend(series([p]),series(rows));
   q('#caption').textContent=(useD?'Residents per km²':useG?'Annual gain per municipality':'Growth since 2011 (%)')+' · teal local, dashed national';
  }
  const cuts={rate:[0,1,2,3],gain:[0,50,100,250],density:[75,150,300,600],pop:[2000,4000,8000,16000],delta:[0,1,3,6],risk:[5,10,15,20],error:[.5,1,1.5,2],group:[2,3]}[m];
  const palette=m==='group'?['#159589','#d28a3e','#645ba2']:['gain','rate','delta'].includes(m)?['#e69354','#cee7e6','#7bc8bb','#279987','#00595a']:['#dcebf4','#a8d7e5','#5ba8bf','#257397','#113e69'];
  const color=r=>palette[cuts.filter(c=>get(r)>=c).length];
  q('#mapTitle').textContent=measures[m]+' · '+y;
  q('#shape').setAttribute('aria-label',measures[m]+' across 100 municipalities');
  q('#shape').innerHTML=[...rows.filter(r=>r!==p),p].map(r=>`<path data-id="${r.code}" fill="${color(r)}" fill-rule="evenodd" style="${r===p?'stroke:#172738;stroke-width:4':''}" d="${paths[r.code]}"><title>${r.municipality} · ${format(get(r))}</title></path>`).join('');
  q('#legend').innerHTML=palette.map((c,i)=>`<span style="border-color:${c}">${m==='group'?'Group '+(i+1):i?'≥'+cuts[i-1]:'&lt;'+cuts[0]}</span>`).join('');
  q('#mapNote').textContent=p.municipality+' · '+format(get(p))+(m==='group'?'':' · Rank '+(1+rows.filter(r=>get(r)>get(p)).length)+'/100');
  q('#listTitle').textContent=m==='group'?'Group members':low?'Lowest values':'Highest values';
  q('#flip').hidden=m==='group';
  q('#flip').textContent=low?'Highest first':'Lowest first';
  const top=(m==='group'?ordered.filter(r=>get(r)===get(p)):ordered).slice(0,7),peak=Math.max(...top.map(r=>Math.abs(get(r))),1e-8);
  q('#rank').innerHTML=top.map(r=>`<button class="pick" data-id="${r.code}" aria-pressed="${p===r}" style="--w:${100*Math.abs(get(r))/peak}%;--c:${get(r)<0?'#bd682b':'#00796c'}"><span>${r.municipality}</span><b>${format(get(r))}</b></button>`).join('');
  q('#all').innerHTML=table(['Municipality','Residents','Gain','Growth','Per km²','Δ per km²',...(ds?['Forecast','Miss (pp)','Decline risk','Group']:[])],ordered.map(r=>[`<button data-id="${r.code}">${r.municipality}</button>`,num(pop(r,y),0),sign(gain(r,y),0),sign(rate(r,y))+'%',num(den(r,y)),sign(den(r,y)-den(r,y-1)),...(ds?[sign(pred(r))+'%',num(Math.abs(err(r))),num(100*data.risk[y][r.code],1)+'%',A.local[r.code].group+1]:[])]));
  q('#history').innerHTML=table(['Year','Residents','Growth','Per km²','Country / km²'],yrs.reverse().map(t=>[t,num(pop(p,t),0),t===2011?'—':sign(rate(p,t))+'%',num(den(p,t)),num(totals(rows,t)/total(rows,'area'))]));
  q('#audit').innerHTML=table(['Place','km²','Calculated','DF_X020','Since 2011'],ordered.map(r=>[r.municipality,num(r.area),num(den(r,y)),num(r.check[y-2011]),sign(den(r,y)-den(r,2011))]));
  q('#source').textContent=liveSQL?sql:mode.startsWith('compare')?calc.toString()+'\n'+loadFacts.toString():data.python;
  q('#method').textContent=engine+' · '+(liveSQL?'SQL runs after activation. JSON is used before activation.':'Source for the density calculation.');
  if(ds)ml(y,k,p);
  else q('#extra').innerHTML=`<small>${rows.filter(r=>gain(r,y)>0).length} grew · ${rows.filter(r=>gain(r,y)<0).length} fell · ${rows.filter(r=>gain(r,y)===0).length} unchanged. Density uses total population divided by total area.</small>`;
  routeLessons(root);
 }
 function ml(y,k,p){
   const f=A.features, e=A.errors[k], a=A.years[y],h=A.halves;
   const node=q('#extra'),open=[...node.querySelectorAll('details')].map(d=>d.open);
   node.innerHTML=`<div class="note"><strong>Feature evaluation · Population density</strong> Across 300 forecasts, adding prior density reduced linear regression error from ${num(f.test.base.mae,3)} to ${num(f.test.density.mae,3)} percentage points. The three-year average still led at ${num(data.scores.average,3)}. The extra feature increased error in 2024.</div>
   <details><summary>Seven growth forecasts and the density test</summary>
   <div class="scroll">${table(['Method','Test MAE (pp)','MAE / km²'],Object.keys(data.models).sort((a,b)=>data.scores[a]-data.scores[b]).map(m=>[data.models[m],num(data.scores[m],3),num(A.errors[m].perkm,3)]))}</div>
   <p>Each model uses preceding growth rates. The additional comparison holds the three lags fixed and adds log density from the previous 1 January. Train through 2021 for validation, then through 2023 for testing. Lower mean absolute error (MAE) is better. <a target="_blank" rel="noopener" href="https://www.data-science.lu/data-atlas/model_evaluation/">Atlas · Model evaluation</a></p>
   <div class="scroll">${table(['Linear regression','2022–23','2024','2025','2026','2024–26'],['base','density'].map(m=>[m==='base'?'Rates only':'Rates + density',num(f.validation[m].mae,3),...[2024,2025,2026].map(t=>num(f.test[m].byyear[t],3)),num(f.test[m].mae,3)]))}</div>
   <p>Errors in percentage points (pp) weight each municipality equally. Multiplying the rate error by prior density and dividing by 100 converts it to people per km².</p></details>
   <details><summary>Density, growth and forecast errors</summary>
   <p>For ${y}, previous density and subsequent growth have Pearson r = ${num(a.r,3)} and Spearman ρ = ${num(a.rank,3)}. Regressing growth on log₂ density gives ${sign(a.slope)} pp per doubling. These associations do not establish cause. <a target="_blank" rel="noopener" href="https://www.data-science.lu/data-atlas/covariance_correlation/">Atlas · Correlation</a></p>
   <p>Split municipalities once at the 2011 median density. Each half has 50 places. Growth is the mean of individual 2011–26 changes. Declines and errors cover 150 observations per half in 2024–26.</p>
   <div class="scroll">${table(['2011 half','Growth','Median density 2011 → 2026','Declines',data.models[k]+' MAE'],['lower','upper'].map(t=>[t,num(h[t].mean,1)+'%',num(h[t].start,1)+' → '+num(h[t].end,1),h[t].declines+' / 150',num(e[t],3)+' pp']))}</div>
   <p>The lower half grew faster in percentage terms while the gap in median residents per km² widened. Correlation between prior density and absolute forecast error for ${data.models[k]} is ${num(e.correlation,3)}.</p></details>
   <details><summary>Density profiles and decline alerts</summary>
   <p>${p.municipality} belongs to group ${A.local[p.code].group+1}. K-means uses standardised log density in 2023, mean growth and growth volatility over 2012–23. Groups are ordered by median density. The growth-only profiles below use different inputs.</p>
   <div class="scroll">${table(['Group','Places','Median / km²','Mean growth','Volatility (pp)','2024–26 growth'],A.clusters.map((c,i)=>[i+1,c.n,num(c.median,1),num(c.growth)+'%',num(c.sd),num(c.future)+'%']))}</div>
   <p>Adding previous density to the logistic model changed test AUC from ${num(f.test.base.auc,3)} to ${num(f.test.density.auc,3)} and Brier score from ${num(f.test.base.brier,3)} to ${num(f.test.density.brier,3)}. Higher AUC and lower Brier are better. Discrimination remains weak. The original 15% alert rule caught 6 of 45 declines with 16 false alarms. Map probabilities use that original model.</p>
   <a target="_blank" rel="noopener" href="https://www.data-science.lu/data-atlas/clustering/">Atlas · Clustering</a> · <a target="_blank" rel="noopener" href="https://www.data-science.lu/data-atlas/classification_thresholds_roc/">Alert thresholds</a></details>`;
   node.querySelectorAll('details').forEach((d,i)=>d.open=!!open[i]);
 }
 const town=$('town')||$('place'),date=ds?$('period'):$('year'),scope=$('region')||$('canton')||$('cant');
 function sync(){
  if(!saved){
   if(town?.value&&byCode.has(town.value))city.value=town.value;
   else if(scope?.value&&byCode.get(city.value).canton!==scope.value)city.value=rows.find(r=>r.canton===scope.value)?.code||city.value;
   if(date?.value)yr.value=date.value==='test'?'2026':date.value;
   const selected=document.querySelector('#scores [aria-pressed=true]')?.dataset.key;
   if(ds&&selected)model.value=selected;
  }
  render();
 }
 function choose(updateYear=true){
  if(!saved&&town?.options.length){
   if(scope&&scope.value&&scope.value!==byCode.get(city.value).canton){
    scope.value='';scope.dispatchEvent(new Event('change'));
   }
   if(updateYear&&date)date.value=yr.value;
   town.value=city.value;
   town.dispatchEvent(new Event(ds?'input':'change'));
  }
  render();
 }
 root.addEventListener('change',ev=>{
   if(ev.target===measure){low=false;render()}
   else if(ev.target===model){if(!saved)document.querySelector('#scores [data-key="'+model.value+'"]')?.click();render()}
   else choose();
 });
 root.addEventListener('click',ev=>{
   const hit=ev.target.closest('[data-id]');
   if(hit){city.value=hit.dataset.id;choose()}
   if(ev.target===q('#flip')){low=!low;render()}
 });
 if(!saved){
   const observer=new MutationObserver(sync);
   for(const id of ['scores','place','town','kpi','kpis','detail','cluster','summary'])if($(id))observer.observe($(id),{childList:true,subtree:true});
   for(const event of ['change','input','click'])document.addEventListener(event,()=>requestAnimationFrame(sync));
 }
 if(parent!==window){
   // Merge only validated fields while the underlying report builds its controls.
   let pending={}, waiting;
   function restore(){
     if(!saved && town && !town.options.length){
       if(!waiting){
         waiting=new MutationObserver(restore);
         waiting.observe(town,{childList:true,subtree:true});
       }
       return;
     }
     waiting?.disconnect();
     waiting=null;
     const s=pending;
     pending={};
     if(s.lens)measure.value=s.lens;
     if(s.direction)low=s.direction==='low';
     if(s.focusModel){
       model.value=s.focusModel;
       if(!saved)document.querySelector('#scores [data-key="'+model.value+'"]')?.click();
     }
     if(s.focusYear)yr.value=s.focusYear;
     if(s.focusPlace){
       city.value=s.focusPlace;
       choose(!!s.focusYear);
     }else{
       // A year alone must leave the report's geographic scope intact.
       if(s.focusYear&&!saved&&date){
         date.value=yr.value;
         date.dispatchEvent(new Event(ds?'input':'change'));
       }
       render();
     }
   }
   addEventListener('message',e=>{
     if(e.source!==parent||e.data?.type!=='comparison-init'||(location.protocol!=='file:'&&e.origin!==location.origin))return;
     const s=e.data.settings;
     if(!s||typeof s!=='object')return;
     if(typeof s.lens==='string'&&Object.hasOwn(measures,s.lens))pending.lens=s.lens;
     if(s.direction==='low'||s.direction==='high')pending.direction=s.direction;
     if(byCode.has(s.focusPlace))pending.focusPlace=s.focusPlace;
     if([...yr.options].some(o=>o.value===s.focusYear))pending.focusYear=s.focusYear;
     if(ds&&typeof s.focusModel==='string'&&Object.hasOwn(data.models,s.focusModel))pending.focusModel=s.focusModel;
     if(Object.keys(pending).length)restore();
   });
   parent.postMessage({type:'comparison-ready'},location.protocol==='file:'?'*':location.origin);
 }
 sync();
})().catch(err=>{console.error(err);document.getElementById('density-comparison')?.insertAdjacentText('beforebegin','Comparison unavailable. Check the local data files.')});
