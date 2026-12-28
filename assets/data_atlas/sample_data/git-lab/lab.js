'use strict'
const el=id=>document.getElementById(id),edit=el('commands'),select=el('exercise')
let item,worker,session,done=[],busy=false,localScripts
const input=()=>edit.value.split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'))
const hint=t=>el('status').textContent=t
function load(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.onload=ok;s.onerror=no;s.src=src;document.head.append(s)})}
function dispose(){worker?.terminate();worker=null;session=null;done=[]}
async function request(data){
 if(location.protocol==='file:'&&!document.getElementById('offline-engine')){
  localScripts??=load('isomorphic-git.min.js').then(()=>load('engine.js'))
  await localScripts
  if(data.init)session=await labSession(data.init,data.diverged)
  const output=data.cmd?await session.run(data.cmd):''
  return {output,state:await session.snapshot()}
 }
 if(!worker){
  const offline=el('offline-engine')
  if(offline){const url=URL.createObjectURL(new Blob([offline.textContent],{type:'text/javascript'}));worker=new Worker(url);URL.revokeObjectURL(url)}
  else worker=new Worker('worker.js')
 }
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{dispose();reject(Error('Timed out. Reset to try again.'))},10000)
  worker.onerror=()=>{clearTimeout(timer);dispose();reject(Error('Worker unavailable. Open the lab in a new tab or check the local assets.'))}
  worker.onmessage=({data})=>{clearTimeout(timer);if(data.error)reject(Error(data.error));else resolve(data)}
  worker.postMessage(data)
 })
}
function draw(state){
 el('branch').textContent=state.branch+(state.conflict?' · conflict':'')
 const body=el('rows');body.replaceChildren()
 for(const row of state.files){
  const tr=body.insertRow()
  row.forEach((v,i)=>{const td=tr.insertCell();td.textContent=v?.trim()??'—';if(i===1&&v!==row[2])td.className='changed';if(i===2&&v!==row[3])td.className='staged'})
 }
 if(!state.files.length){const td=body.insertRow().insertCell();td.colSpan=4;td.textContent='No files yet.'}
 el('peers').hidden=!state.peers?.length
 el('peers').textContent='Simulated peer · '+(state.peers||[]).join(' · ')
 const host=el('graph');host.replaceChildren()
 if(!state.nodes.length){host.textContent='No commits yet.';return}
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 function shape(name,attrs,label){
  const node=document.createElementNS(svg.namespaceURI,name)
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
  if(label)node.textContent=label
  svg.append(node);return node
 }
 const lanes=[],points=new Map()
 state.nodes.forEach((node,i)=>{
  let j=lanes.indexOf(node.id)
  if(j<0){j=lanes.indexOf(null);if(j<0)j=lanes.length}
  lanes[j]=null
  node.parents.forEach((p,k)=>{if(!lanes.includes(p)){if(k===0)lanes[j]=p;else lanes.push(p)}})
  points.set(node.id,[14+j*19,17+i*34])
 })
 const start=20+19*lanes.length
 for(const node of state.nodes){
  const [x,y]=points.get(node.id)
  for(const parent of node.parents){
   if(!points.has(parent))continue
   const [u,v]=points.get(parent)
   shape('path',{d:'M'+x+' '+y+' C'+x+' '+(y+18)+' '+u+' '+(v-18)+' '+u+' '+v,fill:'none',stroke:'#6595a2','stroke-width':2})
  }
 }
 for(const node of state.nodes){
  const [cx,cy]=points.get(node.id)
  const labels=Object.entries(state.refs).filter(([,id])=>id===node.id).map(([name])=>name===state.branch?'HEAD → '+name:name)
  shape('circle',{cx,cy,r:5,fill:labels.length?'#00756a':'#345870'})
  shape('text',{x:start,y:cy+4,'font-size':13,fill:'#17364b'},node.id.slice(0,7)+'   '+node.message+(labels.length?'   ·   '+labels.join(' / '):''))
 }
 host.append(svg);svg.setAttribute('height',state.nodes.length*34);svg.setAttribute('width',Math.ceil(svg.getBBox().width+35))
}
function update(){
 const cmds=input(),finished=done.length===cmds.length&&done.length>0
 el('meaning').hidden=!finished||edit.value!==item.commands||el('history').selectedIndex===1
 el('next').textContent=finished?'Sequence complete. Run all to replay.':('Next  '+(cmds[done.length]||'Add a command'))
 el('step').disabled=busy||finished||!cmds.length
}
async function execute(mode){
 if(busy)return
 busy=true
 const controls=[...document.querySelectorAll('button,select')]
 controls.forEach(x=>x.disabled=true);edit.readOnly=true
 const lines=input()
 try{
  if(lines.length>32)throw Error('Use up to 32 commands per exercise.')
  if(mode!=='step'||(!session&&!worker)){
   dispose();el('result').textContent='';hint('Preparing files…')
   draw((await request({init:item.number,diverged:el('history').selectedIndex===1})).state)
  }
  if(mode!=='init')while(done.length<lines.length){
   const cmd=lines[done.length],{output,state}=await request({cmd})
   done.push(cmd);draw(state)
   el('result').textContent+='$ '+cmd+'\n'+output+'\n\n'
   el('result').scrollTop=el('result').scrollHeight
   if(mode==='step'||output.startsWith('Fast-forward refused'))break
  }
  hint(done.length+' / '+lines.length+' commands')
 }catch(e){hint('Stopped · '+e.message);dispose();el('next').textContent='Correct the command and replay.'}
 finally{busy=false;edit.readOnly=false;controls.forEach(x=>x.disabled=false);update()}
}
function change(){
 item=exercises[select.selectedIndex]
 el('heading').textContent=item.title;el('guide').textContent=item.guide
 el('variant').hidden=item.number!==12;el('history').selectedIndex=0
 el('transfer').hidden=item.transfer!=='simulated'
 el('source').textContent=item.source;el('meaning').textContent=item.meaning
 edit.value=item.commands;execute('init')
}
for(const t of exercises)select.add(new Option(String(t.number).padStart(2,'0')+' · '+t.title,t.id))
select.value=exercises.find(t=>t.id===location.hash.slice(1))?.id||exercises[0].id
select.onchange=()=>{location.hash=select.value;change()}
window.onhashchange=()=>{if(exercises.some(t=>t.id===location.hash.slice(1))&&select.value!==location.hash.slice(1)){select.value=location.hash.slice(1);change()}}
el('reset').onclick=change
el('run').onclick=()=>execute('all')
el('step').onclick=()=>execute('step')
el('history').onchange=()=>execute('init')
edit.oninput=()=>{
 const lines=input()
 if(done.some((s,i)=>s!==lines[i])){dispose();el('result').textContent='';hint('Earlier command changed. Restarting on next run.');draw({branch:'Reset pending',files:[],nodes:[]})}
 else hint('Edited · '+done.length+' steps retained')
 update()
}
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(edit.value);hint('Copied commands')}catch{edit.focus();edit.select();hint('Selected · use Ctrl+C or ⌘C')}}
change()
