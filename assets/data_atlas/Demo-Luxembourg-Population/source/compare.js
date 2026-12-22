const $=id=>document.getElementById(id), num=x=>x.toLocaleString('en-US'), sign=x=>x>0?'+':'', pct=x=>sign(x)+x.toFixed(2)+'%', delta=x=>sign(x)+num(x), tone=x=>x<0?'neg':'pos'
const years=Array.from({length:16},(_,i)=>2011+i)
function options(id,values,selected){
 const el=$(id);el.replaceChildren(...values.map(([k,label])=>new Option(label,k)))
 if(values.some(([k])=>k===selected))el.value=selected
}
let data, visible, sort='pop',dir=-1
function restore(){
 const q=new URLSearchParams(location.hash.slice(1))
 $('year').value=q.get('year')||'2026'
 $('cant').value=q.get('canton')||''
 $('rank').value=q.get('rank')||'change'
 draw(q.get('place')||'')
}
function selectPlace(k){
 $('cant').value=k?data.find(r=>r.code===k).canton:''
 draw(k)
}
function draw(code=$('place').value){
 const y=+$('year').value||2026,c=$('cant').value,mode=$('rank').value||'change'
 $('year').value=y;$('rank').value=mode;$('cant').value=c
 const peers=selectPeers(data,c)
 options('place',[['','All municipalities'],...peers.map(r=>[r.code,r.municipality])],code)
 code=$('place').value
 const rows=selectRows(peers,code), scope=code?rows[0].municipality:c?'Canton of '+c:'Luxembourg'
 history.replaceState(null,'','#'+new URLSearchParams({year:y,canton:c,place:code,rank:mode}))
 $('path').innerHTML=(c?'<button id="country">Luxembourg</button> / ':'')+(code?'<button id="back">Canton of '+c+'</button> / ':'')+scope
 if(c)$('country').onclick=()=>selectPlace('')
 if(code)$('back').onclick=()=>draw('')
 const m=measure(rows,y),national=measure(data,y),share=m.pop/national.pop*100
 const card=(title,val,sub,cls='')=>'<article><small>'+title+'</small><strong class="'+cls+'">'+val+'</strong><small>'+sub+'</small></article>'
 $('kpis').innerHTML=card('Residents · '+y,num(m.pop),num(m.prior)+' in '+(y-1))+card('Net change',delta(m.change),'Residents in one year',tone(m.change))+card('Annual growth',pct(m.growth),'National '+pct(national.growth),tone(m.change))+card('National share',share.toFixed(2)+'%',rows.length===1?'1 municipality':rows.length+' municipalities')
 const values=years.map(t=>total(rows,t)),top=Math.max(...values)
 const read=i=>$('readout').textContent=years[i]+' · '+num(values[i])+' residents'
 read(y-2011);$('trend').replaceChildren()
 years.forEach((t,i)=>{
  const b=document.createElement('button');b.title=t+' · '+num(values[i]);b.setAttribute('aria-label',b.title);b.className=y===t?'active':''
  b.innerHTML='<i style="height:'+100*values[i]/top+'%"></i>'
  b.onmouseenter=b.onfocus=()=>read(i);b.onmouseleave=b.onblur=()=>read(y-2011)
  if(i)b.onclick=()=>{$('year').value=t;draw()};else b.disabled=true
  $('trend').append(b)
 })
 const stats=comparePlaces(peers,y)
 visible=selectRows(stats,code)
 const up=visible.filter(r=>r.change>0).length,down=visible.filter(r=>r.change<0).length
 $('summary').textContent=code?scope+' changed by '+pct(100*(m.pop/values[0]-1))+' from 2011 to '+y+'. The canton changed by '+pct(measure(peers,y).growth)+' in the last year.':up+' municipalities gained residents, '+down+' lost residents and '+(rows.length-up-down)+' were unchanged from '+(y-1)+' to '+y+'.'
 const key=mode==='loss'?'change':mode
 const ranked=topTen(stats,mode)
 $('rankTitle').textContent=code?'Canton comparison':'Municipalities'
 $('hint').textContent='Top '+ranked.length+' in '+(c?'the canton of '+c:'the country')+' · Select a bar to drill down.'
 const max=Math.max(1e-8,...ranked.map(r=>Math.abs(r[key])))
 $('ranking').innerHTML=ranked.map(r=>'<button data-code="'+r.code+'" aria-pressed="'+(code===r.code)+'"><span>'+r.municipality+'</span><i><em class="'+(r[key]<0?'down':'')+'" style="width:'+Math.abs(r[key])*100/max+'%"></em></i><b>'+format(r,key)+'</b></button>').join('')||'No matching municipalities for this year.'
 $('detail').textContent='Municipality detail · '+visible.length;table()
}
function format(r,k){return k==='growth'?pct(r[k]):k==='change'?delta(r[k]):typeof r[k]==='number'?num(r[k]):r[k]}
function columns(){const y=+$('year').value;return {municipality:'Municipality',canton:'Canton',prior:y-1,pop:y,change:'Change',growth:'Growth (%)'}}
function table(){
 const cols=columns()
 visible.sort((a,b)=>dir*(typeof a[sort]==='string'?a[sort].localeCompare(b[sort]):a[sort]-b[sort]))
 $('head').innerHTML='<tr>'+Object.keys(cols).map(k=>'<th><button data-sort="'+k+'">'+cols[k]+(sort===k?(dir===1?' ↑':' ↓'):'')+'</button></th>').join('')+'</tr>'
 $('body').innerHTML=visible.map(r=>'<tr>'+Object.keys(cols).map(k=>'<td>'+(k==='municipality'?'<button data-code="'+r.code+'">'+r[k]+'</button>':format(r,k))+'</td>').join('')+'</tr>').join('')
}
document.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.code){selectPlace(b.dataset.code);window.scrollTo(0,0)}
 if(b.dataset.sort){const k=b.dataset.sort;dir=k===sort?-dir:typeof visible[0][k]==='string'?1:-1;sort=k;table()}
}
$('csv').onclick=()=>{
 const cols=columns(),lines=[Object.values(cols),...visible.map(r=>Object.keys(cols).map(k=>k==='growth'?r[k].toFixed(4):r[k]))]
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}))
 a.download='population-'+$('year').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('place').onchange=()=> $('place').value?selectPlace($('place').value):draw('')
$('year').onchange=$('rank').onchange=()=>draw()
$('cant').onchange=()=>draw('')
$('reset').onclick=()=>{sort='pop';dir=-1;history.replaceState(null,'','#');restore()}
async function start(){
 // The selected loader supplies exactly the same shape of data.
 data=await readSnapshot()
 $('status').textContent='REPORT_FORMAT'
 if(data.length!==100||total(data,2026)!==690959)throw Error('Unexpected release')
 data.sort((a,b)=>a.municipality.localeCompare(b.municipality))
 options('year',years.slice(1).reverse().map(t=>[String(t),t]))
 options('cant',[['','All cantons'],...[...new Set(data.map(r=>r.canton))].sort().map(t=>[t,t])])
 restore();window.onhashchange=restore;document.querySelector('main').hidden=false
}
start().catch(e=>{$('status').textContent='Could not load data. Use the offline HTML or serve the public folder over HTTP.';console.error(e)})
