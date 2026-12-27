function atlasPython(owner,params,finish,prefix='browser-labs/'){
 owner.cancelRun?.();
 const frame=document.createElement('iframe');
 frame.hidden=true;frame.title='Local Python execution';
 frame.src=prefix+'python-exec.html';
 function cancel(){
  clearTimeout(timer);removeEventListener('message',receive);frame.remove();owner.cancelRun=null;
 }
 function receive(e){
  if(e.source!==frame.contentWindow||!e.data||(!('result' in Object(e.data))&&!('error' in Object(e.data))))return;
  cancel();finish(e.data);
 }
 owner.cancelRun=cancel;
 const timer=setTimeout(()=>{cancel();finish({error:'Time limit reached. Check the code or reset the example.'})},60000);
 addEventListener('message',receive);
 frame.onload=()=>frame.contentWindow.postMessage({type:'atlas-python',...params},'*');
 owner.appendChild(frame);
}
