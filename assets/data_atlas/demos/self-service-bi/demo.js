// The local asset scripts fill this registry. Everything else is scoped to the demo.
const dataAsset = Object.create(null)
;(() => {
'use strict'
const root=document.getElementById('atlas-bi-demo')
const assetRoot=new URL('assets/',document.currentScript.src)
const pending={}
function loadPart(f){
 return pending[f]??=new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src=new URL(f+'.js',assetRoot).href
  s.onload=resolve
  s.onerror=()=>{delete pending[f];reject(Error('Could not load '+f))}
  document.head.appendChild(s)
 })
}
const keys={g:'graphic-walker',p:'perspective',h:'huey'}
const hosted=location.protocol!=='file:' && !document.body.classList.contains('bi-offline')
const atlasGuide=hosted?'/data-atlas/self_service_bi/':'../../index.html'
if(hosted)for(const link of root.querySelectorAll('[data-guide]'))link.href='/data-atlas/'+link.dataset.guide+'/'
async function raw(key){if(!dataAsset[key])await loadPart(key);const a=decode(dataAsset[key]);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')))}
const cache={}
function lib(f){return cache[f]??=(async()=>URL.createObjectURL(new Blob([await (await raw(f)).arrayBuffer()],{type:['server','viewer','wasm'].includes(f)?'application/wasm':'text/javascript'})))()}
const sizes={"h": 13.57, "p": 7.51, "g": 1.86},accepted=new Set()
let generation=0
async function launch(k,d){
 const id=++generation
 const files={p:['ps','client','viewer','server'],g:['gw'],h:['duck','worker']}[k]
 const frame=document.createElement('iframe')
 frame.title=({p:'Perspective',g:'Graphic Walker',h:'Huey'})[k]+' interactive report'
 const prev=root.querySelector('#box iframe')
 try{prev?.contentWindow?.dispose?.()}catch{}
 root.querySelector('#box').replaceChildren(frame)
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
 for(const f of ${JSON.stringify(files)})blobs[f]=await parent.atlasBI.lib(f)
 ${k=='h'?'':'await import(blobs.'+files[0]+')'}
 const app=parent.atlasBI
 if(!closed&&app.isActive(window)){
   window.out=await window.start(structuredClone(app.active))
   if(!closed&&app.isActive(window)){
     if(typeof datasourcesUi!=='undefined')app.attachHueySources(document,datasourcesUi)
     app.success(window.out)
   }
 }
 }catch(e){if(!closed&&parent.atlasBI.isActive(window)){console.error(e.stack);parent.atlasBI.failure(e.message)}}
 <\/script>`
}
function decode(s){let b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}

function isActive(child){return root.querySelector('#box iframe')?.contentWindow===child}
const $=s=>root.querySelector('#'+s)
let active
// Only the embedded editor needs this interface.
window.atlasBI={raw,lib,success,failure,isActive,attachHueySources,get active(){return active}}
let tables=[],index=0,mode='g',timer,report=false
const names={g:'Graphic Walker',p:'Perspective',h:'Huey'}
const fmt=n=>n.toLocaleString('en-GB')
function show(id){$(id).showModal()}
function browse(t){
 report=t;$('heading').textContent=t?'Engine checks · 420 comparisons':'Choose a table'
 $('biSearch').value='';$('chooser').value='';$('listing').scrollTop=0
 $('how').innerHTML=t?'<p>Each tool grouped each table and summed the starter measure. All groups matched Python for each of the 140 tables. Each row shows Graphic Walker / Perspective / Huey. Select any row to open it.</p><p class="muted">Offline Chromium 158 · Linux · 27.12.2026 · absolute tolerance 0.000001. These checks cover computation. They do not measure speed or test every interface feature.</p>':''
 $('quick').hidden=t;$('quick').style.display=t?'none':'flex';render();show('library');$('biSearch').focus()
}
function render(){
 let term=$('biSearch').value.toLowerCase(), n=0;$('listing').replaceChildren()
 tables.forEach((d,i)=>{
 if(($('chooser').value&&d.group!==$('chooser').value)||!([d.title,d.origin,d.source,d.group,...Object.keys(d.rows[0])].join(' ').toLowerCase().includes(term)))return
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
 if(pairs.length!==Object.keys(d.ref).length||new Set(pairs.map(r=>String(r[0]))).size!==pairs.length||pairs.some(([k,v])=>!(Math.abs((v??0)-d.ref[k])<=1e-6)))return failure('Unexpected grouped result')
 clearTimeout(timer);$('state').textContent='✓ Opening check · '+pairs.length+(pairs.length===1?' group':' groups');$('wait').hidden=true
}
function openData(i,empty=false){
 if(!tables.length||!tables[i])return
 $('topic').href=atlasGuide+'#bi-'+keys[mode]
 $('topic').title='Read the '+names[mode]+' guide in the Data Atlas'
 $('topic').textContent=({g:'Graphic Walker · JavaScript',p:'Perspective · WebAssembly',h:'Huey · DuckDB-Wasm'})[mode]
 try{const u=new URL(location.href);u.searchParams.set('tool',keys[mode]);u.searchParams.set('dataset',i);history.replaceState(history.state,'',u)}catch{}
 index=i;const d=tables[i];active={...d,empty}
 root.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===mode)))
 $('activeEditor').textContent=$('topic').textContent+' · '+d.title+' · '+d.origin
 $('name').textContent=d.title+' · '+d.origin;$('size').textContent=fmt(d.rows.length)+' rows'
 const exercise={
  g:'Drag a category to X and a measure to Y. Try a different chart type.',
  p:'Open the settings to change the grouping. Expand a subtotal to inspect the rows.',
  h:'Choose another table in Datasources or use Attributes to add fields to the pivot.'
 }
 const intro=empty?'Start with an empty layout.':'Opening view · sum of '+d.y+' by '+d.x+'.'
 $('hint').textContent=intro+' '+exercise[mode]
 const origin=$('origin')
 origin.hidden=!(d.note||/fictional/i.test(d.origin))
 origin.textContent=[d.origin==='Fictional data'?'This demo uses fictional data.':/fictional/i.test(d.origin)?'The timings were measured with fictional inputs.':'',d.note].filter(Boolean).join(' ')
 $('meta').textContent='Switching editors keeps the table and resets the layout. Changing the table also resets the layout.'
 if(!accepted.has(mode)){
  ++generation;clearTimeout(timer)
  try{$('box').querySelector('iframe')?.contentWindow?.dispose?.()}catch{}
  $('box').replaceChildren()
  $('state').textContent='Editor ready to load'
  const gate=document.createElement('div'),b=document.createElement('button'),note=document.createElement('p')
  b.type='button';b.textContent='Load full demo ('+sizes[mode].toFixed(2)+' MB)'
  b.onclick=()=>{accepted.add(mode);openData(index,empty)}
  gate.className='enginePreview'
  const title=document.createElement('strong'),sample=document.createElement('table')
  title.textContent=names[mode]+' · '+d.title
  note.textContent='Preview of grouped totals from the prepared table'
  const head=sample.createTHead().insertRow()
  for(const name of [d.x,'Sum of '+d.y]){
   const th=document.createElement('th');th.textContent=name;th.scope='col';head.append(th)
  }
  const body=sample.createTBody()
  for(const [key,value] of Object.entries(d.ref).slice(0,3)){
    const row=body.insertRow();row.insertCell().textContent=key;row.insertCell().textContent=fmt(value)
  }
  const size=document.createElement('small')
  size.textContent='Editor files before network compression'
  gate.append(title,note,sample,b,size);$('wait').replaceChildren(gate);$('wait').hidden=false
  return
 }
 $('state').textContent='Loading…';$('wait').hidden=false;$('wait').textContent='Opening '+names[mode]+'…'
 clearTimeout(timer);timer=setTimeout(()=>failure('The editor did not start in 45 seconds'),45000);launch(mode,d).catch(e=>failure(e.message))
}
root.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(mode!==b.dataset.k){mode=b.dataset.k;openData(index)}})
$('biSearch').oninput=$('chooser').onchange=render
const expand=root.querySelector('[data-bi-action="expand"]')
function focusEditor(on){
 root.classList.toggle('focus',on)
 expand.setAttribute('aria-expanded',String(on))
 ;(on?$('back'):expand).focus()
}
const actions={
 help:()=>show('help'), rows, pick:()=>browse(false), checks:()=>browse(true),
 reset:()=>openData(index), clear:()=>openData(index,true),
 expand:()=>focusEditor(true), back:()=>focusEditor(false),
 close:b=>b.closest('dialog').close()
}
for(const button of root.querySelectorAll('[data-bi-action]')){
 button.addEventListener('click',()=>actions[button.dataset.biAction](button))
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&root.classList.contains('focus'))focusEditor(false)
})
const readyControls=root.querySelectorAll('[data-k],[data-bi-action="rows"],[data-bi-action="pick"],[data-bi-action="checks"]')
readyControls.forEach(b=>b.disabled=true)
;(async()=>{
 tables=JSON.parse(await (await raw('tables')).text());$('lic').textContent=await (await raw('lic')).text()
 readyControls.forEach(b=>b.disabled=false)
 for(const topic of [...new Set(tables.map(d=>d.group))].sort())$('chooser').add(new Option(topic,topic))
 for(const [i,t] of [[0,'Population'],[19,'Clinics'],[3,'Sales'],[4,'Wearables'],[26,'Energy'],[32,'Readmissions']]){
 let b=document.createElement('button');b.textContent=t;b.onclick=()=>{$('library').close();openData(i)};$('quick').append(b)}
 const q=new URLSearchParams(location.search)
 mode=Object.keys(keys).find(k=>keys[k]===q.get('tool'))||'g'
 const initial=/^\d+$/.test(q.get('dataset'))?Number(q.get('dataset')):0
 openData(Number.isInteger(initial)&&tables[initial]?initial:0)
})().catch(e=>failure(e.message))
// Attach a chooser for the 140 Atlas tables to Huey's existing Datasources tab.
// Only the chosen table is materialised in the current DuckDB-Wasm session.
function attachHueySources(doc, ui) {
 const tree = ui.getDom()
 const panel = doc.createElement('section')
 panel.id = 'atlasSources'
 panel.setAttribute('aria-label', 'Data Atlas tables')
 const style = doc.createElement('style')
 style.textContent = `
 #datasourcesUi:has(> #atlasSources){display:block; padding:0; height:auto}
 #datasourcesUi + details{padding:9px 12px;color:#143a4e;background:white;font:13px/1.45 system-ui,sans-serif}
 #datasourcesUi + details summary{cursor:pointer;color:#00665d;font-weight:650;margin-bottom:6px}
 #datasourcesUi + details menu{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0;padding:0}
 #datasourcesUi + details menu label{cursor:pointer;padding:4px 7px;border-radius:4px;border:1px solid #aebfc8}
 #datasourcesUi + details menu label:hover{background:#e2f5ee}
 #atlasSources{font:14px/1.35 system-ui,sans-serif; padding:10px; color:#16354b;background:#fff}
 #atlasSources *{box-sizing:border-box}
 #atlasSources b,#atlasSources small{display:block;color:inherit;font:inherit}
 #atlasSources b{font-weight:680}
 #atlasSources small{font-size:12px}
 #atlasSources input,#atlasSources select,#atlasSources button{
  display:block;position:static;width:100%;height:auto;max-width:100%;
  margin:6px 0;padding:7px;border-radius:4px;text-align:left;white-space:normal;
  font:inherit;line-height:1.35;color:#153a50;background:white;border:1px solid #aebfc8}
 #atlasSources button{cursor:pointer;overflow-wrap:anywhere;border-color:#dbe5e8}
 #atlasSources button:hover, #atlasSources button[aria-current="true"]{background:#dff4ef;border-color:#00766b;color:#005c53}
 #atlasSources :focus-visible{outline:2px solid #127398;outline-offset:1px}
 #atlasSources [hidden]{display:none}
 #atlasSources .options{overflow:auto;max-height:clamp(170px,48vh,560px);padding:0 3px}
 #atlasSources .options button::before,#atlasSources .options button::after{content:none}
 `
 doc.head.appendChild(style)
 panel.innerHTML = '<b>Atlas tables · Huey + DuckDB-Wasm</b><small></small><input type="search" aria-label="Search Atlas tables" placeholder="Find a table or field"><select aria-label="Filter by topic"></select><small role="status"></small><div class="options"></div>'
 const search=panel.querySelector('input'), select=panel.querySelector('select')
 const list=panel.querySelector('.options'), count=panel.querySelector('[role=status]')
 const loaded=tables[index]
 panel.querySelector('small').textContent='Loaded · '+loaded.title+'. Select another table to start a new pivot.'
 for(const group of ['',...new Set(tables.map(t=>t.group))].sort()){
  const opt=doc.createElement('option')
  opt.value=group;opt.textContent=group||'All topics';select.append(opt)
 }
 const entries=tables.map((t,i)=>{
  const button=doc.createElement('button')
  button.type='button';button.dataset.atlasIndex=i
  button.innerHTML='<b></b><small></small>'
  button.firstChild.textContent=t.title
  button.lastChild.textContent=t.origin+' · '+fmt(t.rows.length)+' rows'
  button.title=t.source
  if(i===index)button.setAttribute('aria-current','true')
  button.onclick=e=>{
   e.stopPropagation()
   if(mode!=='h'||doc.defaultView!==root.querySelector('#box iframe')?.contentWindow)return
   if(i===index)doc.getElementById('attributesTab').click()
   else openData(i)
  }
  if(i===index)list.prepend(button);else list.append(button)
  return {button,group:t.group,terms:[t.title,t.origin,t.group,t.source,...Object.keys(t.rows[0])].join(' ').toLowerCase()}
 })
 function filter(){
  let n=0
  const term=search.value.toLowerCase().trim()
  for (const {button,group,terms} of entries){
   button.hidden=!!((select.value&&select.value!==group)||!terms.includes(term))
   if(!button.hidden)n++
  }
  count.textContent=n+' of '+entries.length+' tables · only the selected table is in DuckDB'
  list.scrollTop=0
 }
 search.oninput=select.onchange=filter;filter()
 // Huey rebuilds this tree when files are added or removed.
 const mount=()=>tree.appendChild(panel)
 ui.addEventListener('change',mount)
 mount()
 if(!active.empty)doc.getElementById('datasourcesTab').click()
 const drop=tree.parentElement.querySelector('div:has(> menu > label[for=uploader])')
 if(drop){
  const extra=doc.createElement('details'), label=doc.createElement('summary')
  label.textContent='Other sources';extra.append(label,drop);tree.after(extra)
 }
}
})()
