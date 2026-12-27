const y=document.querySelector('select');
for(let i=2026;i>=2011;i--)y.add(new Option(i,i));
function draw(){
 const values=Object.entries(checked[y.value]);
 document.querySelector('#bars').innerHTML=values.slice(0,5).map(([name,n])=>'<div class="bar"><span>'+name+'</span><div><i style="width:'+100*n/220000+'%"></i></div><b>'+n.toLocaleString('en-GB')+'</b></div>').join('');
 document.querySelector('#caption').textContent=values[0][0]+' leads '+values[1][0]+' by '+(values[0][1]-values[1][1]).toLocaleString('en-GB')+' residents.';
}
y.onchange=draw;document.querySelector('button').onclick=()=>{y.value=2026;draw()};draw();
