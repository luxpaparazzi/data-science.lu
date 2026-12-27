const $=id=>document.getElementById(id);
for(let y=2026;y>=2011;y--)$('year').add(new Option(y,y));
for(const area of ['All',...Object.keys(checked[2026]).sort()])$('area').add(new Option(area,area));
function update(){
 document.body.cancelRun?.();$('run').disabled=false;
 const y=$('year').value,area=$('area').value,counts=checked[y];
 const expected=area==='All'?Object.values(counts).reduce((a,b)=>a+b,0):counts[area];
 $('expected').textContent=expected.toLocaleString('en-GB');
 $('value').textContent='Ready';$('state').textContent='Run the code to compare with the saved count.';
 return expected;
}
$('run').onclick=()=>{
 const expected=update();$('run').disabled=true;$('value').textContent='Running…';$('state').textContent='Starting a local Python worker.';
 atlasPython(document.body,{code:$('code').value,pkg:'',year:+$('year').value,area:$('area').value},({result,error})=>{
  $('run').disabled=false;
  if(error){$('value').textContent='Check the code';$('state').textContent=error.slice(-400);return}
  const n=Number(result);$('value').textContent=Number.isFinite(n)?n.toLocaleString('en-GB'):result.slice(0,200);
  $('state').textContent=n===expected?'The Python result matches the saved count.':'The result differs. Check what the final expression measures.';
 },'');
};
$('reset').onclick=()=>{$('year').value=2026;$('area').value='All';$('code').value=$('code').defaultValue;update()};
for(const id of ['code','year','area'])$(id).oninput=update;
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value);$('state').textContent='Copied.'}catch{$('code').select();document.execCommand('copy')}};
update();

// Code overlay
for(const field of document.querySelectorAll('textarea')){
 const wrap=document.createElement('div'),view=document.createElement('pre');
 wrap.className='sourceEdit';view.setAttribute('aria-hidden','true');
 field.before(wrap);wrap.append(view,field);
 const tokens=/--[^\n]*|\/\/[^\n]*|#[^\n]*|'(?:''|[^'\n])*'|"[^"\n]*"|\b(?:SELECT|FROM|JOIN|ON|AS|AND|GROUP|BY|WHERE|SUM|COUNT|import|with|as|from|if|else|open|int|sum|len|for|in|return)\b|\b\d+\b/gi;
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
 $('reset').addEventListener('click',paint);paint();
}
