// Private standalone HTTP reader. Starts only on an explicit Run.
self.onmessage=async({data})=>{
 try{
  const indexURL='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
  importScripts(indexURL+'pyodide.js');
  const py=await loadPyodide({indexURL});
  await py.loadPackage(data.packages);
  for(const {path} of data.files){
   if(!/^sample_data\/[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..'))throw Error('Invalid sample path');
   const r=await fetch('../'+path);
   if(!r.ok)throw Error('Missing input '+path);
   const absolute=py.FS.cwd()+'/'+path;
   py.FS.mkdirTree(absolute.slice(0,absolute.lastIndexOf('/')));
   py.FS.writeFile(absolute,new Uint8Array(await r.arrayBuffer()));
  }
  const lines=[];
  py.setStdout({batched:line=>lines.push(line)});
  await py.runPythonAsync(data.code);
  self.postMessage({result:lines.join('\n')||'Completed.'});
 }catch(error){self.postMessage({error:error.message||String(error)})}
};
