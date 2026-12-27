const $=id=>document.getElementById(id),qa=s=>[...document.querySelectorAll(s)],fmt=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),int=n=>n.toLocaleString('en-US'),esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function groups(id,cb,start=0){const bs=qa('#'+id+' button');bs.forEach((b,i)=>b.onclick=()=>{bs.forEach(z=>{z.classList.toggle('active',b===z);z.setAttribute('aria-pressed',String(b===z))});cb(i)});bs[start].click()}
let busy=false
function paint(i){
 const e=$('e'+i),pre=$('p'+i)
 pre.innerHTML=esc(e.value).replace(/("[^"\n]*"|'[^'\n]*'|#[^\n]*|\/\/[^\n]*|\b(?:with|import|from|as|assert|in|for|if|else|print|return|const|await|let|True|False|sum|int|len|open|list|readRows)\b|\b\d+(?:\.\d+)?\b)/g,m=>'<span class="'+(/^[#"']/ .test(m)?(m[0]==='#'?'comment':'str'):/^\d/.test(m)?'digit':m.startsWith('//')?'comment':'kw')+'">'+m+'</span>')+'\n'
 pre.scrollTop=e.scrollTop;pre.scrollLeft=e.scrollLeft
}
function edit(i,text){const e=$('e'+i);e.value=text;e.style.height='';e.rows=Math.min(18,text.split('\n').length);e.oninput()}
function stale(i){const o=$('o'+i);if(o&&o.dataset.ran==='yes'){o.textContent='Earlier output · rerun to update\n'+o.textContent;o.dataset.ran='old'}}
for(const i of []){
 let name=['Step 1 · Load data and set year','Step 2 · Calculate population','Python · pyproj and Shapely','JavaScript · Hyparquet',null,'Python · Pyodide'][i]
 $('c'+i).innerHTML='<div class="cell"><div class="toolbar"><strong>'+name+'</strong><button id="copy'+i+'">Copy</button><button id="reset'+i+'">Reset</button><button class="go run" id="run'+i+'">Run</button></div><div class="edit"><pre aria-hidden="true" id="p'+i+'"></pre><textarea aria-label="'+name+'" autocomplete="off" spellcheck="false" wrap="off" id="e'+i+'"></textarea></div><output id="o'+i+'">Ready to run</output></div>'
 const e=$('e'+i);e.oninput=()=>{paint(i);stale(i);if(!i)stale(1)}
 e.onscroll=()=>{const p=$('p'+i);p.scrollLeft=e.scrollLeft;p.scrollTop=e.scrollTop}
 $('copy'+i).onclick=async function(){try{await navigator.clipboard.writeText(e.value);this.textContent='Copied'}catch{e.select();this.textContent='Select & copy'}setTimeout(()=>this.textContent='Copy',1800)}
 $('reset'+i).onclick=()=>{edit(i,A.cells[i]);$('o'+i).textContent='Ready to run';$('o'+i).dataset.ran=''}
 $('run'+i).onclick=()=>run([i])
 e.onkeydown=ev=>{if(ev.shiftKey&&ev.key==='Enter'){ev.preventDefault();$('run'+i).click()}}
 edit(i,A.cells[i])
}
function lock(v){busy=v;qa('#area,#year,.run,#all,.rerun,#sync,#apply,[id^=reset]').forEach(b=>b.disabled=v);qa('textarea').forEach(e=>e.readOnly=v)}
async function run(ids){
 if(busy)return;lock(true)
 try{for(const i of ids){
 const o=$('o'+i),code=$('e'+i).value
 if(!i)stale(1)
 o.textContent=i===2?'Starting Python and loading local map libraries…':'Running…'
 try{
 let r
 if(i===3)r=await call(worker(true,code),{file:bytes(A.parquet[100]).buffer},true)
 else if(i===5)r=await call(worker(),{runtime:A.runtime,csv:A.csv,code:'year = '+$('year').value+'\narea = '+JSON.stringify($('area').value)+'\n'+code},true)
 else if(i===2){await prepare('geo');r=await call(worker(),{runtime:A.runtime,geo:A.geo,extra:A.extra,code},true)}
 o.textContent=i===5?'Python result · '+(Number.isFinite(+r)?int(+r):r):r||'Completed without output';o.dataset.ran='yes'
 }catch(err){o.textContent=err.message;break}
 }}finally{lock(false)}
}
function table(head,rows){return '<div class="scroll"><table class="metrics"><thead><tr>'+head.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function bars(labels,vals,unit){const max=Math.max(...vals,0.001);return '<div class="barchart">'+labels.map((l,i)=>'<div class="bar">'+l+'<div><span style="width:'+100*vals[i]/max+'%"></span></div><b>'+fmt(vals[i])+' '+unit+'</b></div>').join('')+'</div>'}
const tests={
 py:['Pyodide startup and repeated calculations','The timing test reads 1,600 records and sums the population of all 100 municipalities in 2026. It returns 690,959 residents. Starting a new Python worker took about 1.30 seconds in the saved run. Recalculating the total in the same worker took 1.60 ms.','Five new workers. Each phase reports its median. Startup includes unpacking the embedded worker, transferring the runtime and initialising Pyodide. Preparation writes the CSV to the virtual file system and runs step 1. The first calculation runs step 2 once. Repeats use the median of nine further executions per worker. Wall time includes messaging through receipt of the output. The browser may cache compiled WebAssembly. These timings cover the Python worker only. Launching the JupyterLite workspace is outside this test.'],
 geo:['Boundary detail and processing time','At 200 m the 100 municipal outlines retain 3,146 of 24,804 coordinate pairs. Fewer points make the outlines easier to draw, but even a small change in area can hide a substantial shift in a local border.','Five trials at each tolerance in one Python worker. Each trial starts with 100 projected geometries and ends after counting their coordinates. The original only counts points. The other rows include Shapely simplification with topology preservation per feature. Package loading, projection, file reading, SVG generation and drawing are excluded. Counts include closing points and interior rings.'],
 js:['JSON and Hyparquet performance','On the 100-row population file, parsing JSON took 0.10 ms. Reading two Parquet columns took 3.10 ms. At one million simulated rows the order reversed. JSON took 244.30 ms and Hyparquet took 119.80 ms for two columns. Decoding all six Parquet columns took 274.30 ms. Compare decoding with the later cost of filtering rows already held in memory.','Three trials per method, rotating the order and using fresh workers. The timer starts after the input buffer reaches the worker. JSON includes UTF-8 decoding and parsing. Hyparquet reads the complete buffer into row objects with all or two fields. The first scan sums residents or visits. Nine further scans change the filter on the cached objects. Each column reports the median across trials, using each trial’s median for repeats. Row counts, initial totals and all nine filter totals must agree across methods. File sizes are decimal bytes before HTTP compression. No network, worker startup, input generation, buffer transfer or rendering is timed. The timer may report 0.00 ms for a very short scan.']
}
const local={}
for(const [k,[title,lead,protocol]] of Object.entries(tests)){
 const root=$('b'+k);if(!root)continue
 root.innerHTML=(k==='py'?'<h3 class="sub">'+title+'</h3>':'<h2>'+title+'</h2>')+'<p>'+lead+'</p><details class="atlasBenchmark" data-viewer="'+k+'"><summary>Benchmark controls and measured results</summary><div class="pad">'+(k==='js'?'<label>Input &nbsp; <select id="volume"><option value="100">100 municipalities · actual</option><option value="100000">100,000 rows · simulated</option><option value="1000000">1,000,000 rows · simulated</option></select></label><p class="small" id="work"></p>':'')+'<div class="row"><button class="go rerun">Run on this device</button><button class="restore">Show saved results</button></div><h3 role="status" class="status"></h3><div class="results"></div><p class="small">'+protocol+'</p><p class="small">Saved on 26.12.2026 · Headless Chromium '+saved.version+' · Linux x86-64 · virtualised AMD EPYC 9V45. Inputs were already in memory. Each rerun uses the original code and data, independently of your edits.</p></div></details>'
 root.querySelector('.rerun').parentNode.insertAdjacentHTML('beforebegin',A.source[k])
 root.querySelector('.rerun').textContent={py:'Run population benchmark',geo:'Run boundary benchmark',js:'Run file comparison'}[k]
 root.querySelectorAll('.copySrc').forEach(b=>b.onclick=async()=>{
 const node=b.parentNode.nextElementSibling
 try{await navigator.clipboard.writeText(node.textContent);b.textContent='Copied'}catch{let r=document.createRange();r.selectNodeContents(node);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Selected'}
 setTimeout(()=>b.textContent='Copy',1500)})
 const el=s=>root.querySelector(s),key=()=>k==='js'?$('volume').value:k
 function render(){
 const id=key(),v=local[id]||saved[id];el('.status').textContent=local[id]?'This device · measured now':'Saved measurements · Chromium 131'
 let body
 if(k==='py')body=bars(['Start Pyodide','Read CSV and set year','First sum','Repeated sum'],v,'ms')
 if(k==='geo')body=bars(v.map(r=>r[0]===0?'Original':r[0]+' m'),v.map(r=>r[2]),'ms')+table(['Tolerance','Coordinate pairs','Reduction (%)','Median (ms)'],v.map(([t,c,ms])=>[t?t+' m':'Original',int(c),fmt(100*(1-c/v[0][1])),fmt(ms)]))
 if(k==='js'){
 const labs=['JSON · all','Hyparquet · all','Hyparquet · two']
 $('work').textContent=id==='100'?'The original 19-column Parquet file and a compact JSON equivalent. Sum y2026, then vary the municipality code cutoff from 1000 to 1800 in steps of 100. Initial sum verified at 690,959.':'Six generated integer fields per row. Sum visits for zones below 10, then vary the cutoff from 10 to 50 in steps of five. Initial sum verified at '+(id==='100000'?'220,056':'2,200,390')+'. The simulated Parquet uses Snappy and 100,000-row groups. Repeated values compress well. The largest rerun can use several hundred MB.'
 const small=id==='100'
 body='<b>Decoding time (ms)</b>'+bars(labs,v.map(r=>r[1]),'ms')+table(['Reader',small?'File (kB)':'File (MB)','Decode (ms)','First scan (ms)','Repeat (ms)'],v.map(([b,...r],i)=>[labs[i],fmt(b/(small?1e3:1e6)),...r.map(fmt)]))
 }
 el('.results').innerHTML=body
 }
 el('.restore').onclick=()=>{delete local[key()];render()}
 if(k==='js')$('volume').onchange=render
 el('.rerun').onclick=async()=>{
 if(busy)return;lock(true);const id=key(),status=t=>el('.status').textContent=t
 if(k==='js')$('volume').disabled=true;el('.restore').disabled=true
 try{status('Preparing local resources…');await prepare(k);local[id]=await(k==='py'?benchPy(status):k==='geo'?benchGeo(status):benchJs(+id,status));render()}
 catch(e){status('Test interrupted · '+e.message+' · Previous results retained.')}
 finally{lock(false);if(k==='js')$('volume').disabled=false;el('.restore').disabled=false}
 }
 render()
}
async function compareRuns(){
 const rows=A.csv.trim().split(/\r?\n/).slice(1).map(s=>s.split(',').slice(-2).map(Number))
 const expected=Array.from({length:160},(_,i)=>A.rows.reduce((s,r)=>s+r['y'+(2011+i%16)],0))
 const url=URL.createObjectURL(new Blob([A.warmjs],{type:'text/javascript'}))
 try {
  const js=await call(new Worker(url),rows,true)
  const py=JSON.parse(await call(worker(),{runtime:A.runtime,csv:JSON.stringify(rows),code:"import os\nos.rename('population.csv','pairs.json')\n"+A.warmpy},true))
  if(rows.length!==1600||[js,py].some(r=>String(r[1])!==String(expected)))throw Error('Totals differ')
  return [med(js[0]),med(py[0])]
 } finally {URL.revokeObjectURL(url)}
}

$('warmsource').innerHTML=A.source.warm
qa('#warmsource .copySrc').forEach(b=>b.onclick=async()=>{const node=b.parentNode.nextElementSibling;try{await navigator.clipboard.writeText(node.textContent);b.textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents(node);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Selected'}setTimeout(()=>b.textContent='Copy',1500)})
function showWarm(x,local=false){
 $('warmstatus').textContent=local?'This device · all totals verified':'Saved measurements · all totals verified'
 $('warmresults').innerHTML='<b>Time per scan (µs)</b>'+bars(['JavaScript','Python in Pyodide'],x,'µs')
}
showWarm(A.warm)
$('savedWarm').onclick=()=>showWarm(A.warm)
$('compare').onclick=async()=>{
 if(busy)return;lock(true);$('savedWarm').disabled=true;$('warmstatus').textContent='Starting workers and checking 16 years…'
 try{await prepare('py');showWarm(await compareRuns(),true)}catch(e){$('warmstatus').textContent=e.message+' · Previous measurements retained'}finally{lock(false);$('savedWarm').disabled=false}
}
