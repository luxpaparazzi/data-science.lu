const el=id=>document.getElementById(id);
let jobs=[],generation=0;
function clearResults(){
 generation++;
 for(const j of jobs){j.w.terminate();clearTimeout(j.timer);j.resolve(null)}
 jobs=[];
 el('go').disabled=false;
 document.querySelectorAll('output').forEach(n=>n.textContent='');
 el('status').textContent='Ready to run';
}
function task(source,input){
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 const w=new Worker(url); URL.revokeObjectURL(url);
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Time limit reached. Check the code.')),12000);
  jobs.push({w,timer,resolve});
  w.onerror=e=>reject(Error(e.message));
  w.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.result);
  w.postMessage(input);
 });
}
const sql=!!el('sql');
if(!sql){
 for(let y=2026;y>=2011;y--)el('year2').add(new Option(y,y));
 for(const n of [...new Set(rows.map(r=>r[1]))].sort())el('area').add(new Option(n,n));
}
document.querySelectorAll('textarea,select').forEach(node=>node.oninput=clearResults);
el('reset').onclick=()=>{
 clearResults();
 document.querySelectorAll('textarea').forEach(n=>n.value=n.defaultValue);
 document.querySelectorAll('select').forEach(n=>n.selectedIndex=0);
};
document.querySelectorAll('[data-copy]').forEach(n=>n.onclick=async()=>{
 const field=el(n.dataset.copy);
 try{await navigator.clipboard.writeText(field.value);n.textContent='Copied'}
 catch{field.select();n.textContent=document.execCommand('copy')?'Copied':'Selected · press Ctrl+C'}
 setTimeout(()=>n.textContent='Copy',1500);
});
el('go').onclick=async()=>{
 clearResults();const id=generation;
 el('go').disabled=true;el('status').textContent='Running locally…';
 try{
 if(sql){
 const answer=await task(sqlSource,{db,query:el('sql').value});
 if(id!==generation)return;
 el('results').textContent=answer;
 el('status').textContent='SQLite · disposable copy · first five rows of the last result';
 }else{
 const data=rows.filter(r=>r[0]===+el('year2').value&&(!el('area').value||r[1]===el('area').value)).map(r=>r[2]);
 const [a,b]=await Promise.all([task(el('js').value+'\nonmessage=e=>postMessage({result:total(e.data)})',data),task(pySource,{code:el('py').value,data})]);
 if(id!==generation)return;
 if(!Number.isFinite(a)||!Number.isFinite(b))throw Error('Return a number from each function.');
 el('jout').textContent=a.toLocaleString('en-US');el('pout').textContent=b.toLocaleString('en-US');
 el('status').textContent=(a===b?'Results agree':'Results differ')+' · '+data.length+' municipal records';
 }
 }catch(e){if(id===generation)el('status').textContent=e.message}
 finally{if(id===generation){for(const j of jobs){clearTimeout(j.timer);j.w.terminate()}jobs=[];el('go').disabled=false}}
};
// Display colour independently of the plain text used for Copy and Run.
for(const field of document.querySelectorAll('textarea')){
 const wrap=document.createElement('div'),view=document.createElement('pre');
 wrap.className='sourceEdit';view.setAttribute('aria-hidden','true');
 field.before(wrap);wrap.append(view,field);
 const tokens=/--[^\n]*|\/\/[^\n]*|#[^\n]*|'(?:''|[^'\n])*'|"[^"\n]*"|\b(?:SELECT|FROM|JOIN|ON|AS|AND|GROUP|BY|WHERE|SUM|COUNT|function|def|let|const|for|in|of|return)\b|\b\d+\b/gi;
 function paint(){
  const s=field.value;view.replaceChildren();let start=0;
  for(const match of s.matchAll(tokens)){
   view.append(s.slice(start,match.index));
   const span=document.createElement('span'),word=match[0];
   span.className=/^(--|\/\/|#)/.test(word)?'comment':/^['"0-9]/.test(word)?'literal':'keyword';
   span.textContent=word;view.append(span);start=match.index+word.length;
  }
  view.append(s.slice(start)+'\n');sync();
 }
 function sync(){view.scrollTop=field.scrollTop;view.scrollLeft=field.scrollLeft}
 field.addEventListener('input',paint);field.addEventListener('scroll',sync);
 el('reset').addEventListener('click',paint);paint();
}
