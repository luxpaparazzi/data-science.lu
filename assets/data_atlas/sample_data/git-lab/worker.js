importScripts('isomorphic-git.min.js','engine.js')
let session
self.onmessage=async({data})=>{
 try{
  if(data.init)session=await labSession(data.init,data.diverged)
  const output=data.cmd?await session.run(data.cmd):''
  self.postMessage({output,state:await session.snapshot()})
 }catch(e){self.postMessage({error:e.message})}
}
