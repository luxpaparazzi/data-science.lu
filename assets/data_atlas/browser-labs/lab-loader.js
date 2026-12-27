
const pending=new Map()
function loadLabScript(path){
 if(!pending.has(path))pending.set(path,new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src=path;s.onload=resolve;s.onerror=()=>{pending.delete(path);reject(Error('Could not load '+path+'. Please retry.'))}
  document.head.append(s)
 }))
 return pending.get(path)
}
async function prepare(kind){
 if(kind==='js')return
 await Promise.all(['python-core.js','atlas-python-worker.js',...(kind==='geo'?['geo-packages.js']:[])].map(loadLabScript))
 A.runtime=window.runtime;A.py=window.labPython;A.extra=window.geoPackages
}
