
const dataAsset={},pending={}
function loadPart(f){
 return pending[f]??=new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='assets/'+f+'.js'
  s.onload=resolve
  s.onerror=()=>{delete pending[f];reject(Error('Could not load '+f))}
  document.head.appendChild(s)
 })
}
const keys={g:'graphic-walker',p:'perspective',h:'huey'}
const hosted=location.protocol!=='file:' && location.pathname.startsWith('/demos/') && !['localhost','127.0.0.1','[::1]'].includes(location.hostname)
if(hosted)for(const a of document.querySelectorAll('footer a'))a.href='/data-atlas/'+a.hash.slice(1)+'/'

async function raw(key){if(!dataAsset[key])await loadPart(key);const a=decode(dataAsset[key]);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')))}
const cache={}
function lib(f){return cache[f]??=(async()=>URL.createObjectURL(new Blob([await (await raw(f)).arrayBuffer()],{type:['server','viewer','wasm'].includes(f)?'application/wasm':'text/javascript'})))()}
let generation=0
async function launch(k,d){
 const id=++generation
 const files={p:['ps','client','viewer','server'],g:['gw'],h:['duck','worker']}[k]
 const frame=document.createElement('iframe')
 frame.title=({p:'Perspective',g:'Graphic Walker',h:'Huey'})[k]+' interactive report'
 let prev=document.querySelector('#box iframe')
 try{prev?.contentWindow?.dispose?.()}catch{}
 document.querySelector('#box').replaceChildren(frame)
 const text=await (await raw(k)).text()
 if(id!==generation)return
 frame.srcdoc='<!doctype html>'+text.replace(/^<!doctype html>/i,'')+`<script type="module">
 window.blobs={};const workers=new Set(),urls=new Set();let closed=false
 class ManagedWorker extends parent.Worker{constructor(...a){super(...a);workers.add(this);if(closed)this.terminate()}terminate(){workers.delete(this);super.terminate()}}
 window.Worker=ManagedWorker
 URL.createObjectURL=b=>{const s=parent.URL.createObjectURL(b);urls.add(s);return s}
 URL.revokeObjectURL=s=>{urls.delete(s);parent.URL.revokeObjectURL(s)}
 window.dispose=()=>{closed=true;for(const w of workers)w.terminate();for(const u of urls)URL.revokeObjectURL(u)}
 window.addEventListener('pagehide',window.dispose)
 try{
 for(const f of ${JSON.stringify(files)})blobs[f]=await parent.lib(f)
 ${k=='h'?'':'await import(blobs.'+files[0]+')'}
 if(!closed){window.out=await window.start(structuredClone(parent.active));if(!closed)parent.success(window.out)}
 }catch(e){if(!closed){console.error(e.stack);parent.failure(e.message)}}
 <\/script>`
}
function decode(s){let b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}

const $=s=>document.getElementById(s)
let tables=[],index=0,mode='g',timer,report=false
const names={g:'Graphic Walker',p:'Perspective',h:'Huey'}
const fmt=n=>n.toLocaleString('en-GB')
function show(id){$(id).showModal()}
function browse(t){
 report=t;$('heading').textContent=t?'Engine checks · 420 comparisons':'Choose a dataset'
 $('search').value='';$('chooser').value='';$('listing').scrollTop=0
 $('how').innerHTML=t?'<p>Each tool grouped each table and summed the starter measure. All groups matched Python for each of the 140 tables. Each row shows Graphic Walker / Perspective / Huey. Select any row to open it.</p><p class="muted">Offline Chromium 131 · Linux · 26.12.2026 · absolute tolerance 0.000001. These checks cover computation. They do not measure speed or test every interface feature.</p>':''
 $('quick').hidden=t;$('quick').style.display=t?'none':'flex';render();show('library');$('search').focus()
}
function render(){
 let term=$('search').value.toLowerCase(), n=0;$('listing').replaceChildren()
 tables.forEach((d,i)=>{
 if(($('chooser').value&&d.group!==$('chooser').value)||!([d.title,d.source,d.group,...Object.keys(d.rows[0])].join(' ').toLowerCase().includes(term)))return
 const b=document.createElement('button');b.className=i===index?'current':''
 b.innerHTML='<div><b></b><small></small></div><span></span><span class="pass"></span>'
 b.querySelector('b').textContent=d.title+' · '+d.origin;b.querySelector('small').textContent=report?d.x+' · sum of '+d.y+' · '+Object.keys(d.ref).length+' groups':d.group+' · '+d.source
 b.children[1].textContent=fmt(d.rows.length)+' rows';b.children[2].textContent=report?d.checks.map(v=>v>0?'✓':'×').join(' / '):'Open →'
 b.onclick=()=>{$('library').close();openData(i)};$('listing').appendChild(b);n++
 });$('found').textContent=n+' of '+tables.length+' tables'
}
function rows(){
 const d=tables[index];$('tblTitle').textContent=d.title+' · '+d.origin
 $('summary').textContent=d.source
 $('notes').textContent=[d.note,'Opening view · '+d.x+' × sum of '+d.y].join(' ')
 let t=document.createElement('table'),h=t.createTHead().insertRow()
 for(let k in d.rows[0]){let th=document.createElement('th');th.textContent=k;h.append(th)}
 let body=t.createTBody()
 for(let row of d.rows.slice(0,100)){let r=body.insertRow();for(let key of Object.keys(d.rows[0])){let td=r.insertCell();td.textContent=row[key]??'—';if(d.nums.includes(key))td.className='num'}}
 $('grid').replaceChildren(t);$('rowlimit').textContent='Showing '+Math.min(d.rows.length,100)+' of '+fmt(d.rows.length)+' rows. The editor uses the complete table.';show('records')
}
function failure(e){clearTimeout(timer);$('wait').hidden=false;$('state').textContent='Check failed';$('wait').textContent=String(e)+' · Try Reset or open this HTML in a recent Chrome or Edge browser.'}
function success(out){
 const d=active
 let pairs=mode=='p'?out.filter(r=>r.__ROW_PATH__.length).map(r=>[r.__ROW_PATH__[0],r[d.y]]):out.map(r=>[mode=='h'?r.grp:r[d.x],r.amount])
 if(pairs.length!==Object.keys(d.ref).length||pairs.some(([k,v])=>!(Math.abs((v??0)-d.ref[k])<=1e-6)))return failure('Unexpected grouped result')
 clearTimeout(timer);$('state').textContent='✓ Opening check · '+pairs.length+' groups';$('wait').hidden=true
}
function openData(i,empty=false){
 if(!tables.length)return
 $('topic').href=(hosted?'/data-atlas/self_service_bi/':'../../index.html')+'#bi-'+keys[mode]
 $('topic').textContent=names[mode]+' guide'
 try{const u=new URL(location.href);u.searchParams.set('tool',keys[mode]);u.searchParams.set('dataset',i);history.replaceState(null,'',u)}catch{}
 index=i;const d=tables[i];window.active={...d,empty}
 document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===mode)))
 $('name').textContent=d.title+' · '+d.origin;$('size').textContent=fmt(d.rows.length)+' rows'
 $('hint').textContent=({g:'Drag fields to the axes or change the chart type.',p:'Group and split fields in the settings panel. Switch the grid to a chart.',h:'Use the attribute list to add fields to Rows, Columns and Cells.'})[mode]+' '+(empty?'Start with the available fields.':'Opening view · '+d.x+' × sum of '+d.y)
 $('meta').textContent=d.origin+' · '+(d.note||d.group+' · '+Object.keys(d.rows[0]).length+' fields')
 $('state').textContent='Loading…';$('wait').hidden=false;$('wait').textContent='Opening '+names[mode]+'…'
 clearTimeout(timer);timer=setTimeout(()=>failure('The editor did not start in 45 seconds'),45000);launch(mode,d).catch(e=>failure(e.message))
}
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{mode=b.dataset.k;openData(index)})
$('search').oninput=$('chooser').onchange=render
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('focus')})
;(async()=>{
 tables=JSON.parse(await (await raw('tables')).text());$('lic').textContent=await (await raw('lic')).text()
 for(const topic of [...new Set(tables.map(d=>d.group))].sort())$('chooser').add(new Option(topic,topic))
 for(const [i,t] of [[0,'Population'],[19,'Clinics'],[3,'Sales'],[4,'Wearables'],[26,'Energy'],[32,'Readmissions']]){
 let b=document.createElement('button');b.textContent=t;b.onclick=()=>{$('library').close();openData(i)};$('quick').append(b)}
 const q=new URLSearchParams(location.search)
 mode=Object.keys(keys).find(k=>keys[k]===q.get('tool'))||'g'
 const initial=Number(q.get('dataset'))
 openData(Number.isInteger(initial)&&tables[initial]?initial:0)
})().catch(e=>failure(e.message))
