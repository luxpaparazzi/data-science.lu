async () => {
 const data=await (await fetch('/input.bin')).arrayBuffer(), stride=144000
 const request=r=>new Promise((yes,no)=>{r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)})
 const open=indexedDB.open('training',1)
 open.onupgradeneeded=()=>['samples','versions'].forEach(s=>open.result.createObjectStore(s))
 const db=await request(open)
 const result={mode:'IndexedDB'}
 async function time(name,fn){let t=performance.now();let v=await fn();result[name]=performance.now()-t;return v}
 function tx(write,fn){
   const tr=db.transaction(['samples','versions'],write?'readwrite':'readonly')
   const done=new Promise((yes,no)=>{tr.oncomplete=()=>yes();tr.onabort=()=>no(tr.error)})
   const val=fn(tr.objectStore('samples'),tr.objectStore('versions'))
   return Promise.all([done,val]).then(r=>r[1])
 }
 const get=i=>data.slice((i-1)*stride,i*stride)
 await time('load',()=>tx(true,(s,v)=>{for(let i=1;i<=1095;i++){s.put(get(i),i);v.put(1,i)}}))
 console.log('stored');await window.size()
 const check=()=>tx(false,(s,v)=>Promise.all(Array.from({length:30},(_,j)=>request(v.get(1066+j)))).then(a=>a.map((v,j)=>v===(j===29?2:1)?0:j+1066).filter(Boolean)))
 if(String(await time('detect',check))!=='1095')throw Error('versions')
 const read=i=>tx(false,s=>request(s.get(i)))
 const sample=await time('fetch',()=>read(548))
 if(!new Uint8Array(sample).every((n,j)=>n===new Uint8Array(data)[547*stride+j]))throw Error('detail')
 const count=b=>{let a=new Int16Array(b),n=0;for(let i=6;i<a.length;i+=20)n+=a[i]>=145;return n}
 const scan=()=>tx(false,s=>new Promise((yes,no)=>{
  const c=s.openCursor(),a=[]
  c.onsuccess=()=>{let x=c.result;if(!x)return yes(a);if(x.key!==a.length+1||x.value.byteLength!==stride)return no(Error('record'));a.push(count(x.value));x.continue()}
 }))
 const vals=await time('scan',scan)
 if(vals.length!==1095||!vals.every((n,i)=>n===count(get(i+1))))throw Error('counts')
 result.seconds=vals.reduce((a,b)=>a+b)
 const extra=get(1),fix=get(1095),d=new DataView(extra),h=new Int16Array(fix)
 for(let j=0;j<stride;j+=40){d.setBigInt64(j,d.getBigInt64(j,true)+94608000n,true);d.setInt32(j+8,1096,true);h[j/2+6]+=5}
 await time('add',()=>tx(true,(s,v)=>{s.add(extra,1096);v.add(1,1096)}))
 if((await read(1096)).byteLength!==stride)throw Error('addition')
 await time('edit',()=>tx(true,(s,v)=>{s.put(fix,1095);v.put(2,1095)}))
 if((await check()).length||count(await read(1095))!==count(fix))throw Error('edit')
 await time('delete',()=>tx(true,(s,v)=>{s.delete(1096);v.delete(1096)}))
 vals[1094]=count(fix)
 if(await read(1096)||String(await scan())!==String(vals))throw Error('deletion')
 db.close()
 return result
}
