(()=>{
const base=new URL('.',document.currentScript.src);
const sources=window.AtlasChartSources=Object.create(null);
function explore(){
const data={"Capellen":[["Dippach",4667,4721],["Garnich",2311,2421],["Habscht",5260,5337],["Käerjeng",11269,11343],["Kehlen",7148,7449],["Koerich",2783,2814],["Kopstal",4626,4740],["Mamer",11368,11583],["Steinfort",6081,6154]],"Clervaux":[["Clervaux",6289,6327],["Wincrange",5002,5038],["Parc Hosingen",4305,4407],["Troisvierges",3654,3708],["Weiswampach",2623,2699]],"Diekirch":[["Bettendorf",3116,3051],["Bourscheid",1761,1784],["Diekirch",7336,7398],["Erpeldange-sur-Sûre",2596,2662],["Ettelbruck",10149,10212],["Feulen",2435,2431],["Mertzig",2415,2435],["Reisdorf",1445,1422],["Schieren",2123,2172],["Vallée de l'Ernz",2864,2963]],"Echternach":[["Beaufort",3124,3102],["Bech",1379,1370],["Berdorf",2235,2293],["Consdorf",2108,2093],["Echternach",5936,6031],["Rosport-Mompach",3755,3795],["Waldbillig",1972,1999]],"Esch":[["Bettembourg",11628,11651],["Differdange",30789,31421],["Dudelange",22203,22379],["Esch-sur-Alzette",37922,38275],["Frisange",5078,5039],["Kayl",9969,9989],["Leudelange",2788,2765],["Mondercange",7292,7312],["Pétange",21086,21290],["Reckange-sur-Mess",2855,2957],["Roeser",7054,7184],["Rumelange",5753,5767],["Sanem",19085,19611],["Schifflange",11589,11674]],"Grevenmacher":[["Betzdorf",4071,4127],["Biwer",1911,1902],["Flaxweiler",2281,2268],["Grevenmacher",5274,5297],["Junglinster",9031,9139],["Manternach",2332,2340],["Mertert",5557,5685],["Wormeldange",3255,3249]],"Luxembourg":[["Bertrange",9097,9489],["Contern",4716,5006],["Hesperange",17146,17264],["Luxembourg",136161,137678],["Niederanven",6990,7161],["Sandweiler",3874,3872],["Schuttrange",4466,4500],["Steinsel",6018,6186],["Strassen",10637,10831],["Walferdange",8937,9256],["Weiler-la-Tour",2519,2523]],"Mersch":[["Colmar-Berg",2480,2471],["Bissen",3535,3564],["Helperknapp",5289,5326],["Fischbach",1306,1344],["Heffingen",1560,1597],["Larochette",2229,2241],["Lintgen",3483,3484],["Lorentzweiler",4691,4760],["Mersch",10654,10888],["Nommern",1509,1516]],"Redange":[["Beckerich",2879,2913],["Préizerdaul",1834,1802],["Ell",1644,1668],["Rambrouch",5004,5064],["Redange/Attert",3125,3149],["Saeul",1025,1081],["Useldange",2148,2181],["Vichten",1431,1453],["Groussbus-Wal",2352,2390]],"Remich":[["Dalheim",2388,2377],["Lenningen",2145,2114],["Mondorf-les-Bains",5432,5524],["Remich",4149,4156],["Schengen",5215,5265],["Stadtbredimus",2009,2023],["Bous-Waldbredimus",3270,3368]],"Vianden":[["Tandel",2346,2374],["Putscheid",1177,1191],["Vianden",2221,2243]],"Wiltz":[["Boulaide",1572,1579],["Esch-sur-Sûre",3279,3373],["Goesdorf",1667,1682],["Kiischpelt",1257,1309],["Lac de la Haute-Sûre",2325,2320],["Wiltz",8310,8538],["Winseler",1534,1590]]};
const $=id=>Array.from(document.querySelectorAll('atlas-tool-block[data-mode=bi]'),e=>e.shadowRoot?.getElementById(id)).find(Boolean);
const fmt=n=>n.toLocaleString('en-GB');
const codes=Object.keys(data);
const selected=()=>$('canton').value;
const rows=()=> data[selected()];
const total=(c,y=2)=>data[c].reduce((s,r)=>s+r[y],0);
const amount=(c)=>counting?data[c].length:total(c);
const countLabel=(n)=>fmt(n)+(n===1?' municipality':' municipalities');
let counting=false,collapsed=false,swapped=false;
codes.forEach(c=>$('canton').add(new Option(c,c)));
function drawBars(){
 const c=selected(),max=Math.max(...codes.map(amount));
 $('sum').setAttribute('aria-pressed',String(!counting));$('count').setAttribute('aria-pressed',String(counting));
 $('gtext').innerHTML='For '+c+', <b>Sum</b> gives '+fmt(total(c))+' residents. <b>Count</b> gives '+rows().length+' because each municipality contributes one record.';
 $('bars').innerHTML=codes.map(k=>'<div class="barrow '+(c===k?'sel':'')+'"><span>'+k+'</span><div><i style="width:'+100*amount(k)/max+'%"></i></div><span>'+fmt(amount(k))+'</span></div>').join('');
 $('barlegend').textContent=(counting?'Municipalities per canton':'Residents per canton')+' · '+c+' highlighted · Bars start at zero';
}
function drawGrid(){
 const c=selected(),a=rows();
 $('subtotal').textContent=c;$('subtotalnum').textContent=fmt(total(c));
 $('ptext').innerHTML='Expand <b>'+c+'</b> to see its '+countLabel(a.length)+'. The subtotal of '+fmt(total(c))+' residents is the sum of those rows.';
 $('toggle').setAttribute('aria-expanded',String(!collapsed));
 $('municipal').hidden=collapsed;
 $('municipal').innerHTML=a.map(r=>'<div class="mtrow"><span>'+r[0]+'</span><span>'+fmt(r[2])+'</span></div>').join('');
 $('plegend').textContent=collapsed?'Expand the canton to see each municipality.':'Select the canton total to collapse its '+a.length+' rows.';
}
function drawPivot(){
 const c=selected(),b=c==='Mersch'?'Capellen':'Mersch';
 const d=total(c)-total(c,1);
 const cols=swapped?['Canton','2025','2026']:['Year',c,b];
 const body=swapped?[[c,total(c,1),total(c)],[b,total(b,1),total(b)]]:[['2025',total(c,1),total(b,1)],['2026',total(c),total(b)]];
 $('pivot').innerHTML='<table class="pivot" aria-label="Residents by year and canton"><thead><tr>'+cols.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+body.map((a,i)=>'<tr><th scope="row">'+a[0]+'</th>'+a.slice(1).map((v,j)=>'<td class="'+((swapped?i:j)===0?'focus':'')+'">'+fmt(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 $('change').textContent=c+' · '+(d>0?'+':d<0?'−':'')+fmt(Math.abs(d))+' residents from 2025 to 2026';
 $('htext').innerHTML='Read the two highlighted cells for <b>'+c+'</b>. The population '+(d>0?'rose':d<0?'fell':'was unchanged')+' from '+fmt(total(c,1))+' in 2025 to '+fmt(total(c))+' in 2026.';
}
function draw(){
 const c=selected();
 $('selection').textContent=countLabel(rows().length)+' · '+fmt(total(c))+' residents in 2026';
 drawBars();drawGrid();drawPivot();
}
$('sum').onclick=()=>{counting=false;drawBars()};
$('count').onclick=()=>{counting=true;drawBars()};
$('toggle').onclick=()=>{collapsed=!collapsed;drawGrid()};
$('rotate').onclick=()=>{swapped=!swapped;drawPivot()};
$('canton').onchange=()=>{collapsed=false;draw()};
function reset(){counting=swapped=collapsed=false;$('canton').value='Capellen';draw()}
$('reset').onclick=reset;
reset();

}
function charts(root,k,example,records){
const byId=id=>root.getElementById(id);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function colour(text,language='js'){
 const token=/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|\b(const|return|if|else|throw|new|function|do|while|for|let|var|null|undefined|true|false|in|of|import|from|as|def|None|True|False|and|or|not|async|await)\b|(\b\d+(?:\.\d+)?\b)/g;
 let last=0, result='';
 for(const m of text.matchAll(token)){
  const name=m[1]?'string':m[2]?'comment':m[3]?'word':'num';
  result+=esc(text.slice(last,m.index))+'<span class="'+name+'">'+esc(m[0])+'</span>';
  last=m.index+m[0].length;
 }
 return result+esc(text.slice(last));
}
async function clipboard(button,text){
 const previous=button.dataset.orig||button.textContent;
 button.dataset.orig=previous;
 try{
  try {await navigator.clipboard.writeText(text)}
  catch(e){
   const t=document.createElement('textarea');t.value=text;
   t.style='position:fixed;left:0;top:0;opacity:0';
   document.body.append(t);t.select();const copied=document.execCommand('copy');t.remove();
   button.focus({preventScroll:true});if(!copied)throw e;
  }
  button.textContent='Copied';
 }catch(e){button.textContent='Select the code to copy'}
 clearTimeout(button.delay);
 button.delay=setTimeout(()=>{button.textContent=previous},1800);
}
for (const b of root.querySelectorAll('button.copy')) b.onclick=()=>clipboard(b,byId(b.dataset.id).innerText);
for (const c of root.querySelectorAll('code.highlight')) c.innerHTML=colour(c.textContent);
function highlight(t){
 const under=t.previousElementSibling;
 const sync=()=>{under.scrollTop=t.scrollTop;under.scrollLeft=t.scrollLeft};
 const update=()=>{under.innerHTML=colour(t.value)+'\n';sync()};
 t.oninput=update;t.onscroll=sync;
 t.onkeydown=e=>{
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){
   e.preventDefault();t.closest('.codepanel').querySelector('.run').click()
  }
 };
 update();return update;
}
const endScript='<'+'/script>';
const sandboxPolicy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' blob:; style-src \'unsafe-inline\'; img-src data: blob:; worker-src blob:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">';
function script(s){return '<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n'+endScript}
const encode=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const openDoc='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
function renderDocument(example,model){
 const helpers=`
  const reportFailure = s => parent.postMessage({kind:"renderFailure",reason:String(s).slice(0,350)},'*');
  window.addEventListener("error",event=>{event.preventDefault();reportFailure(event.message)});
  window.addEventListener("unhandledrejection",event=>{event.preventDefault();reportFailure(event.reason?.message||'Cannot display these values.')});
 `;
 const measure=`
  function resizeChart(){parent.postMessage({kind:'chartSize',height:Math.ceil(document.body.getBoundingClientRect().height)+2},'*')}
  new ResizeObserver(resizeChart).observe(document.body);
  resizeChart();
  addEventListener("load",resizeChart);`;
 return openDoc+sandboxPolicy+'<title>'+example.name+' interactive chart</title><style>'+example.css+'</style></head><body>'+
  example.html+script(helpers)+script(example.lib)+script('const model='+encode(model)+';\n'+example.render)+script(measure)+'</body></html>';
}
// Each run receives an independent worker inside a frame with no network access.
const workerHost = openDoc+sandboxPolicy+'</head><body>'+script(`
window.onmessage=event=>{
 if(event.source!==parent)return;
 const {workerCode,records}=event.data;
 const source=URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'}));
 const w=new Worker(source);
 function finish(message){w.terminate();URL.revokeObjectURL(source);parent.postMessage(message,'*')}
 w.onerror=e=>{e.preventDefault();finish({error:e.message||'Check the syntax of your JavaScript.'})};
 w.onmessage=e=>finish(e.data);
 w.postMessage(records);
};`)+'</body></html>';
function mount(k,example){
 const box=byId(k+'-demo');
 const get=selector=>box.querySelector(selector);
 const launch=get('.launch');launch.open=true;const viz=get('.viz'),panel=get('.codepanel'),status=get('.status');
 const button=get('.run'),setup=get('.editorSetup'),code=get('.editorMain'),result=get('.runInfo');
 const write=(text,err=false)=>{status.textContent=text;status.toggleAttribute('data-err',err);};
 setup.value=example.setup;code.value=example.code;
 const colourSetup=highlight(setup),colourCode=highlight(code);
 const contents=()=>setup.value+'\n\n'+code.value;
 let current=null,pending=null,runner=null,workerTimer,renderTimer,kind='',complete='',begun=false;
 function stop(){
  clearTimeout(workerTimer);clearTimeout(renderTimer);
  runner?.remove();runner=null;pending?.remove();pending=null;button.disabled=false;
 }
 function failure(reason){
  stop();
  write(String(reason).slice(0,350)+(current?' The previous chart is still displayed.':''),true);
  if(!current){viz.classList.remove('waiting');viz.textContent='Unable to display this chart. '+String(reason).slice(0,230)}
 }
 function display(data,state){
  kind=state;
  if(!current){viz.classList.add('waiting');viz.textContent=''}
  pending=document.createElement('iframe');pending.className='candidate';
  pending.title=example.name+' · '+example.title;
  pending.setAttribute('sandbox','allow-scripts');
  pending.setAttribute('scrolling','no');
  try{pending.srcdoc=renderDocument(example,data)}catch(e){return failure(e.message)}
  viz.append(pending);renderTimer=setTimeout(()=>failure('The drawing took too long.'),8000);
 }
 function show(){
  if(!begun&&launch.open){begun=true;display(example.initial,'original')}
 }
 function edited(){
  if(pending&&kind==='original'){write('Changes ready. Run to update the chart.');return}
  if(runner||pending)stop();
  write(contents()!==complete?'Changes ready. Run to update the chart.':'These settings match the displayed chart.');
 }
 for(const t of [setup,code])t.addEventListener('input',edited);
 launch.addEventListener('toggle',show);
 window.addEventListener('message',e=>{
  if(!e.source||!e.data||typeof e.data!=='object')return;
  if(runner&&e.source===runner.contentWindow){
   runner.remove();runner=null;clearTimeout(workerTimer);
   if(e.data.error||!e.data.model||typeof e.data.model!=='object')return failure(e.data.error||'Return the chart data object.');
   display(e.data.model,contents()===example.setup+'\n\n'+example.code?'rerun':'edited');return;
  }
  const candidate=pending&&e.source===pending.contentWindow;
  if(!candidate&&(!current||e.source!==current.contentWindow))return;
  if(e.data.kind==='renderFailure')return failure(e.data.reason);
  if(e.data.kind!=='chartSize')return;
  const h=Number(e.data.height);
  if(!(h>10&&h<10000))return;
  const target=candidate?pending:current;
  target.style.height=h+'px';
  if(candidate){
   clearTimeout(renderTimer);current?.remove();current=target;pending=null;
   current.className='liveFrame';current.id='view-'+k;viz.classList.remove('waiting');
   button.disabled=false;complete=kind==='original'?example.setup+'\n\n'+example.code:contents();
   result.textContent=kind==='edited'?'Edited result':'Original result';
   write(contents()!==complete?'Changes ready. Run to update the chart.':kind==='edited'||kind==='rerun'?'Chart updated.':kind==='reset'?'Original code, controls and chart restored.':'Ready · Ctrl or ⌘ + Enter to run.');
  }
 });
 get('.copyall').onclick=ev=>clipboard(ev.currentTarget,contents());
 button.onclick=()=>{
  stop();launch.open=true;begun=true;button.disabled=true;write('Running JavaScript…');
  const workerCode=(k==='d3'?example.lib+'\n':'')+
   'self.onmessage = ({data:records})=>{try {const model=(function(records){\n"use strict";\n'+contents()+
   '\n})(records);self.postMessage({model})} catch(e){self.postMessage({error:String(e.message||e)})}}';
  const frame=document.createElement('iframe');
  frame.setAttribute('sandbox','allow-scripts');frame.hidden=true;frame.title='Isolated JavaScript calculation';
  frame.onload=()=>{if(frame===runner)frame.contentWindow.postMessage({workerCode,records},'*')};
  runner=frame;frame.srcdoc=workerHost;panel.append(frame);
  workerTimer=setTimeout(()=>failure('Calculation stopped after four seconds.'),4000);
 };
 get('.reset').onclick=()=>{
  stop();setup.value=example.setup;code.value=example.code;
  for(const t of [setup,code]){t.scrollTop=0;t.scrollLeft=0}
  colourSetup();colourCode();begun=true;launch.open=true;
  write('Restoring the original result…');display(example.initial,'reset')
 };
 for(const name of ['render','html','css']){
  const el=byId(k+'-'+name);
  if(name==='render')el.innerHTML=colour(example[name]);else el.textContent=example[name];
 }
 show();
}
if(example)mount(k,example);
const chooser=root.querySelector('.taskChoice');
if(chooser)chooser.onchange=()=>root.querySelectorAll('.task').forEach(t=>t.hidden=t.id!=='task'+chooser.value);
root.querySelectorAll("[data-task]").forEach(b=>b.onclick=()=>{
 root.querySelectorAll("[data-task]").forEach(t=>t.setAttribute("aria-pressed",String(t===b)));
 root.querySelectorAll(".task").forEach(t=>t.hidden=t.id!=="task"+b.dataset.task)
});

}
const lazy=new IntersectionObserver(entries=>{
 for(const {target:el,isIntersecting} of entries)if(isIntersecting){
  lazy.unobserve(el);
  const k=el.dataset.mode,load=()=>charts(el.shadowRoot,k,...sources[k]);
  if(sources[k])load();
  else{
   const script=document.createElement('script');
   script.src=new URL('chart-data/'+k+'.js',base);
   script.onload=load;
   script.onerror=()=>el.shadowRoot.querySelector('.status').textContent='Unable to load the local library. Check the browser-labs folder.';
   document.head.append(script)
  }
 }
},{rootMargin:'450px'});
let timer;
customElements.define('atlas-tool-block',class extends HTMLElement{
 connectedCallback(){queueMicrotask(()=>{
 if(!this.isConnected||this.shadowRoot)return;
 const root=this.attachShadow({mode:'open'}),k=this.dataset.mode;
 root.append(...this.childNodes);
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';sheet.href=new URL(k==='bi'?'visual-exploration.css':'charts.css',base);
 root.prepend(sheet);
 for(const a of root.querySelectorAll('a[href]')){
  const h=a.getAttribute('href');
  if(/^https?:/.test(h)){a.target='_blank';a.rel='noopener'}
  if(document.getElementById('tree'))continue;
  if(h.startsWith('demos/'))a.href='/'+h.replace('index.html','');
  if(/^#[a-z_0-9]+$/.test(h)&&!document.getElementById(h.slice(1)))a.href='/data-atlas/'+h.slice(1)+'/';
 }
 if(k!=='plot')window.atlasSplit?.scan(root);
 if(k==='bi'){clearTimeout(timer);timer=setTimeout(explore,0)}
 else if(k==='plot'){
  const demo=root.querySelector('.innerdemo'),gate=document.createElement('div');
  gate.style.cssText='padding:20px;background:#eee9f7;border-radius:10px';
  const btn=document.createElement('button');btn.type='button';btn.className='primary';
  const image=document.createElement('img')
  image.src=new URL('plot-saved.png',base).href
  image.alt='Saved Plotly result for all cantons in 2026'
  image.style.cssText='max-width:100%;height:auto;display:block;margin:auto'
  const caption=document.createElement('p');caption.textContent='Saved chart · 2026 · All cantons'
  gate.append(caption,image)
  btn.textContent='Start Plotly (1.50 MB)';
  gate.append(btn,'  Load Plotly.js and the local data to edit the chart and select points.');demo.before(gate);demo.hidden=true;
  btn.onclick=()=>{btn.disabled=true;demo.hidden=false;
   const done=new MutationObserver(()=>{if(demo.querySelector('.viz iframe:not(.candidate)')){done.disconnect();gate.remove()}})
   done.observe(demo,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});window.atlasSplit?.scan(root);lazy.observe(this)};
 }else if(['d3','chart'].includes(k))lazy.observe(this);
 else charts(root,k)
 })}
});
})();
