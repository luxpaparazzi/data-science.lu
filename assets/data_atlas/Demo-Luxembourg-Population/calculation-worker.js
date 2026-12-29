// Standalone reference. The host can resolve the same pinned runtime through its asset loader.
import {loadPyodide} from 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs';
self.onmessage=async ({data:{ds,inputs,code}})=>{
  try{
    const py=await loadPyodide();
    py.FS.mkdirTree('/report/data');py.FS.chdir('/report');
    for(const [name,value] of inputs)py.FS.writeFile('/report/'+name,value);
    await py.runPythonAsync(code);
    const result=py.runPython('import json\njson.dumps('+(ds?'report_tables()':'snapshot')+', allow_nan=False)');
    self.postMessage({result});
  }catch(e){self.postMessage({error:String(e.message||JSON.stringify(e,Object.getOwnPropertyNames(e))).trim().split('\n').slice(-2).join(' ').slice(-350)})}
};
