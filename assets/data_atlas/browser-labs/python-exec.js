function unpackBase64(s){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
 const raw=atob(s), bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
const reply=value=>parent.postMessage(value,'*');
let started=false;
addEventListener('message',async event=>{
 if(event.source!==parent||started||event.data?.type!=='atlas-python')return;
 const {code,pkg,year,area}=event.data;
 if(!['','pandas','polars'].includes(pkg))return;
 started=true;
 try{
  if(pkg)await new Promise((ok,fail)=>{
   const tag=document.createElement('script');
   tag.src=pkg+'-runtime.js';tag.onload=ok;tag.onerror=()=>fail(Error('The package file is missing.'));document.head.append(tag);
  });
  const url=URL.createObjectURL(new Blob([unpackBase64(workerCode)],{type:'text/javascript'}));
  const w=new Worker(url); URL.revokeObjectURL(url);
  w.onmessage=e=>{reply(e.data);w.terminate()};
  w.onerror=e=>{reply({error:e.message});w.terminate()};
  w.postMessage({runtime,pkg,year,area,code,csv:populationCSV});
 }catch(e){reply({error:String(e)})}
});
