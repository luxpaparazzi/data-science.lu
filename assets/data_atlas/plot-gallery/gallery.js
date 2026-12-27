/* Shared reference component for the Atlas reader and the standalone preview.
 * Supply the catalogue pages in their original order. Each card refers to one
 * owning example. Neither opening a figure nor viewing Python executes it. */
(() => {
'use strict';
const base = new URL('../',document.currentScript.src || document.baseURI);
const escape = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
 .replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon = k => '<svg aria-hidden="true"><use href="#i-'+k+'"/></svg>';
const clean = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .replace(/[-_–—]/g,' ').replace(/\(\)/g,'');
const first = ['clustering-grid','normal-pdf-interval','lu-matplotlib-seaborn-5',
 'descent-rates','lu-geographical-visualization-3','boxplot-facets','visits-wait-hover',
 'roc-threshold-metrics','pair-grid','token-temperature','histogram-density'];

function buildIndex(pages,asset) {
 const plots=[];
 for(const page of pages)for(const e of page.examples||[]){
  if(e.section!=='plot')continue;
  const g=e.gallery;
  const x={n:plots.length+1,key:e.id,anchor:e.example_anchor,title:e.title,
   img:asset(g.thumbnail),chapter:page.blog_category,topic:page.heading.title,
   url:page.share.url,chart:g.type,types:[g.type,...g.also],
   lib:e.required_packages.includes('plotly')?'Plotly':e.required_packages.includes('seaborn')?'Seaborn':'Matplotlib',
   tags:g.keywords,code:e.code,pretty:e.highlighted,setup:e.setup,prelude:e.setuphtml,
   path:e.saved_plot,docs:e.docs,packages:e.required_packages,
   files:(e.required_files||[]).map(f=>f.path),guide:e.guide,notes:e.interpretation||''};
  const text=[x.title,x.key,x.topic,x.chapter,x.types.join(' '),x.lib,x.tags,x.packages.join(' '),
   x.files.join(' '),x.code,x.setup,x.guide,x.notes,x.docs.map(d=>d.name).join(' '),
   x.lib==='Plotly'?'interactive':'static'].join(' ');
  x.search=clean(text);
  x.compact=x.search.replace(/\s/g,'');
  plots.push(x);
 }
 return plots;
}

function loadScript(src){
 return new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  tag.src=src;tag.onload=resolve;tag.onerror=()=>reject(Error('Missing local asset '+src));
  document.head.append(tag);
 });
}
let chartAssets;
function loadCharts(asset){
 if(!chartAssets)chartAssets=Promise.all([
  window.Plotly || loadScript(asset('browser-labs/plotly-basic.min.js')),
  window.atlasPlotData || loadScript(asset('plot-gallery/interactive.js'))
 ]).catch(error=>{chartAssets=null;throw error});
 return chartAssets;
}

window.mountAtlasPlotGallery=function mountAtlasPlotGallery(host,pages,options={}){
 if(host.gallery)return host.gallery;
 const standalone=!!options.standalone, asset=options.asset || (path=>new URL(path,base).href);
 const g=pages.find(page=>page.plot_gallery?.role==='gallery').plot_gallery;
 const plots=buildIndex(pages,asset);
 const root=host.attachShadow({mode:'open'});
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)],esc=escape;
 if(standalone)host.setAttribute('data-standalone','');
 if(options.style){
  const css=document.createElement('style');css.textContent=options.style;root.append(css);
 }else{
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';sheet.href=asset('plot-gallery/gallery.css');root.append(sheet);
 }
 root.append(document.getElementById('atlas-plot-template').content.cloneNode(true));
 $('#gallery-title').textContent=g.title;
 $('#gallery-intro').textContent=g.intro;
 const q=$('#query'),cardArea=$('#results'),detail=$('#detail'),big=$('#zoom'),body=$('#body');
 const selects=['chart','chapter','lib'],byKey=new Map(plots.map(x=>[x.key,x]));
 const priority=new Set(first.map(id=>byKey.get(id)).filter(Boolean));
 const ranked=[...new Set([...priority,...plots])];
 let mode='grid',scope='all',visible=[],current=null,serial=0,chartURL='',factor=1,
     page=0,returnFocus,view='figure';
 const cfg=n=>plots[n-1];
 const pageSize=()=>standalone?plots.length:(mode==='grid'?6:12);
 for(const key of selects){
  const s=$('#'+key);
  const values=plots.flatMap(x=>key==='chart'?x.types:x[key]);
  for(const v of [...new Set(values)].sort())s.add(new Option(v,v));
  s.onchange=()=>render();
 }
 function searchMatches(x,t){
  if(/^#\d+$/.test(t))return Number(t.slice(1))===x.n;
  if(t==='roc')return /\broc\b/.test(x.search);
  return x.search.includes(t)||(t.length>=5&&x.compact.includes(t));
 }
 function accepts(x,k){
  return k==='all'||(k==='recent'&&options.recent?.has(x.key))||(k==='plotly'&&x.lib==='Plotly')||(k==='static'&&x.lib!=='Plotly');
 }
 function card(x){
  const live=x.lib==='Plotly',label=esc(x.title);
  const thumb=mode==='grid'?'<span class="thumb"><img src="'+esc(x.img)+'" alt="" loading="lazy"></span>':'';
  return '<div class="card" data-id="'+x.n+'">'+
   '<button class="open" aria-haspopup="dialog" aria-label="View figure · '+label+'">'+thumb+
   '<span class="meta"><span class="kind">'+esc(x.chart)+'<span class="lib'+(live?' live':'')+'">'+
   (live?icon('live'):'')+x.lib+'</span><span class="no">#'+String(x.n).padStart(2,'0')+'</span></span>'+
   '<span class="name">'+label+(mode==='grid'?icon('arrow'):'')+'</span><span class="sub">'+esc(x.topic)+'</span></span></button>'+
   '<button class="source-btn" aria-haspopup="dialog" aria-label="View source code · '+label+'">'+icon('code')+'View source code</button></div>';
 }
 function render(requested=0){
  const terms=clean(q.value).trim().split(/\s+/).filter(Boolean);
  const matches=(mode==='list'?plots:ranked).filter(x=>
   (!$('#lib').value||x.lib===$('#lib').value)&&(!$('#chapter').value||x.chapter===$('#chapter').value)&&
   (!$('#chart').value||x.types.includes($('#chart').value))&&terms.every(t=>searchMatches(x,t)));
  visible=matches.filter(x=>accepts(x,scope)).map(x=>x.n);
  for(const b of all('#scope button')){
   b.setAttribute('aria-pressed',String(scope===b.dataset.scope));
   b.querySelector('span').textContent=matches.filter(x=>accepts(x,b.dataset.scope)).length;
  }
  for(const b of all('[data-view]'))b.setAttribute('aria-pressed',String(mode===b.dataset.view));
  $('#match').textContent=visible.length+(visible.length===1?' plot':' plots');
  $('#clear').hidden=!(terms.length||selects.some(k=>$('#'+k).value)||scope!=='all');
  $('#empty').hidden=visible.length>0;
  const size=pageSize(),last=Math.max(0,Math.ceil(visible.length/size)-1);
  page=Math.min(last,Math.max(0,requested));
  const start=page*size,end=Math.min(start+size,visible.length);
  cardArea.className=mode;
  cardArea.innerHTML=visible.slice(start,end).map(n=>card(cfg(n))).join('');
  $('.pagination').hidden=last===0;
  $('#earlier').disabled=page===0;$('#later').disabled=page===last;
  $('#range').textContent=(start+1)+'–'+end+' of '+visible.length;
 }
 function reset(){
  q.value='';for(const k of selects)$('#'+k).value='';scope='all';render();
 }
 function pageAt(index){
  render(index);
  const button=$('.open');
  button?.focus({preventScroll:true});
  $('.viewbar').scrollIntoView({block:'start'});
 }
 function reveal(key){
  const x=byKey.get(key);
  if(!x)return;
  if(!visible.includes(x.n))reset();
  const target=Math.floor(visible.indexOf(x.n)/pageSize());
  if(page!==target)render(target);
  const card=$('[data-id="'+x.n+'"]');
  card.querySelector('.open').focus({preventScroll:true});
  card.scrollIntoView({block:'center'});
 }
 q.oninput=()=>render();$('#clear').onclick=reset;$('#again').onclick=reset;
 $('#heat').onclick=()=>{reset();q.value='heatmap';render()};
 $('#earlier').onclick=()=>pageAt(page-1);$('#later').onclick=()=>pageAt(page+1);
 for(const b of all('[data-view]'))b.onclick=()=>{mode=b.dataset.view;render()};
 for(const b of all('[data-scope]'))b.onclick=()=>{scope=b.dataset.scope;render()};
function cleanup(){
 if(window.Plotly&&$('#liveplot')?.data)Plotly.purge($('#liveplot'))
}
async function showPlot(x,turn,allowed=false){
 const dest=$('#visual');
 if(!allowed&&(x.key==='clustering-grid'||(x.lib==='Plotly'&&!window.atlasPlotData))){
  const preview=document.createElement('img'),btn=document.createElement('button');
  preview.src=x.img;preview.alt=x.title;preview.style.cssText='max-width:100%;display:block;margin:auto';
  btn.textContent=x.key==='clustering-grid'?'Load full figure (3.20 MB)':'Load full demo (1.25 MB)';
  btn.onclick=async()=>{if(serial!==turn)return;btn.disabled=true;try{await showPlot(x,turn,true)}catch(e){if(serial===turn){btn.disabled=false;dest.replaceChildren(preview,btn,' Unable to load. Retry.')}}};
  dest.replaceChildren(preview,btn);return;
 }
 if(x.lib!=='Plotly'){
   const resolved=options.figure?await options.figure(x):asset(x.path);
   if(turn!==serial)return;
   chartURL=resolved;
   dest.innerHTML='<button data-enlarge aria-label="Enlarge figure"><img alt="'+esc(x.title)+'" src="'+chartURL+'"></button>';
   const image=dest.querySelector('img');
   image.onerror=()=>{if(turn===serial){image.onerror=null;image.src=x.img;chartURL=x.img}};
   $('#enlarge').disabled=false;
 }else{
   await (options.loadCharts?options.loadCharts():loadCharts(asset));
   const settings=window.atlasPlotData[x.key];
   if(turn!==serial)return;
   dest.innerHTML='<div id="liveplot"></div>';
   const panel=$('#liveplot');
   const layout=structuredClone(settings.layout);
   layout.height=window.innerWidth<590?358:445;layout.autosize=true;delete layout.width;
   layout.margin={l:60,r:22,b:settings.frames?102:62,t:34};layout.font={size:12};
   if(layout.sliders?.[0]&&window.innerWidth<590){layout.sliders[0].len=.9;layout.sliders[0].x=.08;layout.sliders[0].pad={t:58,b:0};layout.margin.b=138;layout.height=405}
   if(layout.sliders?.[0]&&panel.clientWidth<500&&x.key==='token-temperature'){
    layout.sliders[0].pad.t=88;layout.updatemenus[0].pad.t=97;
    layout.margin.b=166;layout.height=440;
   }
   for(const menu of layout.updatemenus||[])for(const b of menu.buttons)b.execute=false;
   await Plotly.newPlot(panel,structuredClone(settings.data),layout,{responsive:true,displaylogo:false,displayModeBar:false,scrollZoom:false});
   // Plotly normally inserts its default CSS into the document, outside our shadow root.
   if(!$('#plotly-rules')){
    const styles=document.createElement('style');styles.id='plotly-rules';
    for(const node of document.querySelectorAll('style[id^="plotly.js-style"]')){
     if(node.sheet)styles.textContent+=Array.from(node.sheet.cssRules,r=>r.cssText).join('\n');
    }
    root.append(styles);
   }
   if(turn===serial&&settings.frames){
    await Plotly.addFrames(panel,structuredClone(settings.frames));
    if(turn!==serial)return;
    panel.on('plotly_buttonclicked',e=>{
     if(e.button.method!=='animate')return;
     // Stopping a running animation cancels its pending frames.
     Plotly.animate(panel,...e.button.args).catch(err=>{if(err&&turn===serial)console.warn(err)});
    });
   }
 }
}
function writeCode(x){
 return '<div class="code" id="source"><details><summary>Setup <span>· included when copied</span></summary><pre tabindex="0"><code>'+x.prelude+'</code></pre></details><pre tabindex="0"><code>'+x.pretty+'</code></pre></div>'
}
 function fileLink(file,label){
  if(options.fileLink)return options.fileLink(file,label);
  return '<a href="'+esc(asset(file))+'" target="_blank" rel="noopener">'+esc(label)+'</a>';
 }
 function exampleLink(x){
  const href=options.exampleURL?options.exampleURL(x):'#'+x.anchor;
  const target=standalone?' target="_blank" rel="noopener"':'';
  return '<a data-example href="'+esc(href)+'"'+target+'>Open example in '+esc(x.topic)+icon('external')+'</a>';
 }
 function figureMarkup(x){
  const live=x.lib==='Plotly';
  const tools=live?'<span class="lib live">'+icon('live')+'Interactive Plotly</span>':
   '<button id="enlarge" data-enlarge disabled>'+icon('zoom')+'Enlarge</button>'+(options.svg?options.svg(x):'');
  const credit=x.key==='clustering-grid'?'<div class="resources">Inspired by the <a target="_blank" rel="noopener" href="https://scikit-learn.org/stable/auto_examples/cluster/plot_cluster_comparison.html">scikit-learn clustering comparison</a>. Data-Science.lu generated the points and fitted the models.'+
   (options.artwork?options.artwork():'')+'</div>':'';
  return '<div><div class="toolhead"><h3>Figure</h3><div class="toolbar">'+tools+'</div></div>'+
   '<div id="visual" class="chartview'+(live?' interactive':'')+'"><div class="load">Loading figure…</div></div>'+
   credit+(x.notes?'<p class="notes">'+esc(x.notes)+'</p>':'')+'</div>';
 }
 function sourceMarkup(x){
  const docs=x.docs.map(d=>'<a href="'+esc(d.url)+'" target="_blank" rel="noopener">'+esc(d.name)+'</a>');
  const inputs=x.files.map(path=>fileLink(path,path));
  return '<div><div class="toolhead"><h3>Python source</h3><div class="toolbar">'+
   '<button id="copy">'+icon('copy')+'Copy code</button>'+(options.script?options.script(x):'')+'</div></div>'+
   writeCode(x)+'<div class="resources"><b>Documentation</b><br>'+docs.join(' · ')+'</div>'+
   (inputs.length?'<div class="resources"><b>Input files</b><br>'+inputs.join(' · ')+'</div>':'')+
   '<div class="resources"><b>Packages</b>　'+esc(x.packages.join(', '))+'</div></div>';
 }
 function show(n,requested='figure'){
  const x=cfg(n);if(!x)return;
  const turn=++serial;
  if(!detail.open){returnFocus=root.activeElement;detail.showModal()}
  cleanup();current=x;chartURL='';view=requested;
  const idx=visible.indexOf(n),source=view==='source';
  $('#plot-position').textContent=(idx+1)+' / '+visible.length;
  $('#plot-prev').disabled=idx<=0;$('#plot-next').disabled=idx<0||idx===visible.length-1;
  for(const b of all('[data-show]'))b.setAttribute('aria-pressed',String(view===b.dataset.show));
  detail.classList.toggle('source-only',source);
  const common='<div class="eyebrow"><span>#'+String(n).padStart(2,'0')+' · '+esc(x.chapter)+'</span>'+
   exampleLink(x)+'</div><h2 id="heading">'+esc(x.title)+'</h2><p class="lead">'+esc(x.guide)+'</p>';
  body.innerHTML=common+'<div class="split">'+(source?'':figureMarkup(x))+sourceMarkup(x)+'</div>';
  body.scrollTop=0;
  if(source)return;
  showPlot(x,turn).catch(error=>{
   if(turn!==serial)return;
   $('#visual').innerHTML='<p class="load">The interactive view is unavailable. Showing the saved preview.</p><img src="'+esc(x.img)+'" alt="'+esc(x.title)+'">';
   console.warn(error.message);
  });
 }
async function copyCode(){
 const btn=$('#copy'),source=current.setup.trimEnd()+'\n\n'+current.code.trimEnd()+'\n';let ok=false;
 try{await navigator.clipboard.writeText(source);ok=true}catch{}
 if(!ok){
  const area=document.createElement('textarea');area.value=source;area.setAttribute('aria-label','Complete Python script');area.style.cssText='position:fixed;left:0;top:0;opacity:0;';body.append(area);area.focus();area.select();
  try{ok=document.execCommand('copy')}catch{}
  if(ok){area.remove();btn.focus()}else{area.style.cssText='width:100%;height:130px';$('#source').prepend(area);area.focus();area.select()}
 }
 btn.textContent=ok?'Copied':'Select & copy';setTimeout(()=>{if(btn.isConnected)btn.innerHTML=icon('copy')+'Copy code'},2000)
}
function scaleImage(z){
 factor=Math.max(1,Math.min(6,z));const box=$('#canvas'),img=box.firstElementChild;
 if(!img?.naturalWidth)return;
 const width=Math.min(box.clientWidth-16,(box.clientHeight-14)*img.naturalWidth/img.naturalHeight);
 const px=(box.scrollLeft+box.clientWidth/2)/Math.max(1,box.scrollWidth),py=(box.scrollTop+box.clientHeight/2)/Math.max(1,box.scrollHeight);
 img.style.width=Math.floor(width*factor)+'px';$('#zcount').textContent=Math.round(100*factor)+'%';
 box.scrollLeft=px*box.scrollWidth-box.clientWidth/2;box.scrollTop=py*box.scrollHeight-box.clientHeight/2;
 $('#minus').disabled=factor<=1;$('#plus').disabled=factor>=6
}
function enlarge(){
 if(!chartURL)return;
 big.showModal();const img=new Image();img.alt=current.title;img.onload=()=>scaleImage(1);
 $('#canvas').replaceChildren(img);img.src=chartURL;
 img.onclick=()=>scaleImage(factor>1?1:2.5);
}
$('#minus').onclick=()=>scaleImage(factor/1.5);$('#plus').onclick=()=>scaleImage(factor*1.5);$('#fit').onclick=()=>scaleImage(1);
$('#zclose').onclick=()=>big.close();
window.addEventListener('resize',()=>{if(big.open)scaleImage(factor)});
 function choose(n,requested){
  const x=cfg(n);if(!x)return;
  if(!visible.includes(n))reset();
  if(options.onView)options.onView(x,requested,detail.open);
  show(n,requested);
 }
 function closePlot(){
  if(big.open)big.close();
  if(!detail.open)return;
  serial++;cleanup();detail.close();current=null;body.replaceChildren();
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
 }
 function dismiss(){
  closePlot();if(options.onDismiss)options.onDismiss();
 }
 cardArea.addEventListener('click',e=>{
  const el=e.target.closest('[data-id]');
  if(el)choose(Number(el.dataset.id),e.target.closest('.source-btn')?'source':'figure');
 });
 const cluster=byKey.get('clustering-grid');
 $('#jump').hidden=!cluster;
 $('#jump').onclick=()=>choose(cluster.n,'figure');
 $('#close').onclick=dismiss;
 detail.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 for(const el of [big,detail])el.addEventListener('click',e=>{
  if(e.target!==el)return;
  const r=el.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){
   if(el===big)big.close();else dismiss();
  }
 });
 body.addEventListener('click',e=>{
  const a=e.target.closest('[data-example]');
  if(a&&options.onExample&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   e.preventDefault();const x=current;closePlot();options.onExample(x);return;
  }
  const btn=e.target.closest('button');
  if(!btn)return;
  if(btn.dataset.file&&options.saveFile)options.saveFile(btn);
  else if(btn.hasAttribute('data-enlarge'))enlarge();
  else if(btn.id==='copy')copyCode();
 });
 $('#plot-prev').onclick=()=>choose(visible[visible.indexOf(current.n)-1],view);
 $('#plot-next').onclick=()=>choose(visible[visible.indexOf(current.n)+1],view);
 for(const b of all('[data-show]'))b.onclick=()=>{
  if(view!==b.dataset.show)choose(current.n,b.dataset.show);
 };
 root.addEventListener('keydown',e=>{
  if(!detail.open||big.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.target.closest('#liveplot,textarea,pre,input,select'))return;
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();e.stopPropagation();
   $(e.key==='ArrowRight'?'#plot-next':'#plot-prev').click();
  }
 });
 render();
 host.gallery={reveal,close:closePlot,open(key,requested='figure'){
  const x=byKey.get(key);if(!x)return;
  if(!visible.includes(x.n))reset();
  if(!detail.open||current!==x||view!==requested)show(x.n,requested);
 }};
 return host.gallery;
};
})();
