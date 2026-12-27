function bytes(s){if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);const v=atob(s),b=new Uint8Array(v.length);for(let i=0;i<v.length;i++)b[i]=v.charCodeAt(i);return b}
function worker(js=false,code=''){
 const source=js?new TextDecoder().decode(bytes(A.js)).replace('/*INSERT*/',()=>code):bytes(A.py);
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'})),w=new Worker(url); URL.revokeObjectURL(url);return w
}
function call(w,d,kill=false){
 return new Promise((ok,no)=>{
  const finish=(r,e)=>{clearTimeout(timer);w.cancel=null;if(kill||e)w.terminate();e?no(Error(e)):ok(r)}
  w.cancel=()=>finish(null,'Execution stopped');
  const timer=setTimeout(()=>finish(null,'Time limit reached. Reset and try again.'),90000)
  w.onerror=e=>finish(null,e.message||'Worker failed to load');w.onmessage=e=>finish(e.data.result,e.data.error);w.postMessage(d)
 })
}
function med(a){return a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]}
async function benchPy(status){
 const results=[]
 for(let i=0;i<5;i++){
 status('Starting Python · '+(i+1)+' / 5')
 const t=performance.now(),w=worker();try{
 await call(w,{runtime:A.runtime,code:''})
 const t1=performance.now()
 await call(w,{csv:A.csv,code:A.cells[0]})
 const t2=performance.now()
 const run=async()=>{const t=performance.now(),val=await call(w,{code:A.cells[1]});if(!val.includes('690,959'))throw Error(val);return performance.now()-t}
 const first=await run(),repeat=[];for(let j=0;j<9;j++)repeat.push(await run())
 results.push([t1-t,t2-t1,first,med(repeat)])
 }finally{w.terminate()}
 }
 return results[0].map((_,i)=>med(results.map(x=>x[i])))
}
async function benchGeo(status){
 status('Loading geometry packages…');let w=worker()
 try{
 await call(w,{runtime:A.runtime,geo:A.geo,extra:A.extra,code:A.cells[2]})
 status('Simplifying 100 geometries…')
 const res=await call(w,{code:A.cells[4]})
 return res.trim().split('\n').map(s=>s.split(' ').map(Number))
 }finally{w.terminate()}
}
async function benchJs(n,status){
 const file=bytes(A.parquet[n]).buffer;
 const json=new TextEncoder().encode(JSON.stringify(n===100?A.rows:Array.from({length:n},(_,i)=>{let h=Math.imul(i+1,2654435761);h=Math.imul(h^(h>>>16),2246822519)>>>0;return {zone:h%100,visits:1+(h>>>8)%43,day:Math.floor(i/2880)%365,hour:Math.floor(i/120)%24,unit:(h>>>18)%7,wait:(h>>>24)%91}}))).buffer;
 let trials=[[],[],[]],check;
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const method=(i+j)%3;status('Testing '+n.toLocaleString('en-US')+' rows · '+(3*i+j+1)+' / 9')
  const r=await call(worker(true),{bench:true,n,method,json:method===0?json:null,file:method?file:null},true)
  if(check&&String(check)!==String(r.check))throw Error('Different filter results');check=r.check;trials[method].push(r)
 }
 return trials.map(rows=>['size','read','first','again'].map(k=>med(rows.map(r=>r[k]))))
}
