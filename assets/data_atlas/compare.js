loadAtlas((catalog,all)=>{
const $=id=>document.getElementById(id),narrow=matchMedia('(max-width:1050px)');
const data=all.filter(v=>v.open_graph?.image_path||v.path);
if(catalog.applied_project?.demo_page)data.push({...catalog.applied_project.demo_page,c:{id:'demo',name:'Demo'}});
for(const page of catalog.demo_pages||[])data.push({...page,c:{id:'demo',name:'Demo'}});
for(const page of catalog.study_pages||[])data.push({...page,c:{id:'studies',name:'Studies'}});
let flags=new Set(),list=data,v,share=false;
try{flags=new Set(JSON.parse(localStorage.getItem('atlasReview16')||'[]').filter(id=>data.some(t=>t.id===id)))}catch{}
const panel=open=>{$('panel').hidden=!open;$('menu').setAttribute('aria-expanded',open)};
panel(!narrow.matches);narrow.onchange=()=>panel(!narrow.matches);
$('menu').onclick=()=>panel($('panel').hidden);$('close').onclick=()=>panel(false);
function group(parent,key,title){
 let node=[...parent.children].find(el=>el.dataset.branch===key);
 if(!node){node=document.createElement('details');node.dataset.branch=key;const label=document.createElement('summary');label.textContent=title;node.append(label);parent.append(node)}
 return node;
}
function tree(){
 const root=$('tree'),q=$('search').value.toLowerCase().trim();
 const open=new Set([...root.querySelectorAll('details[open]')].map(t=>t.dataset.branch));
 root.replaceChildren();
 for(const t of list){
  if(![t.c?.name,t.g?.name,t.name,t.id].join(' ').toLowerCase().includes(q))continue;
  let parent=group(root,t.c?.id||'root',t.c?.name||'Overview');
  if(t.g)parent=group(parent,t.g.id||t.g.landing_page.id,t.g.name);
  const el=document.createElement('button');el.textContent=(flags.has(t.id)?'★ ':'')+t.name;
  if(t===v){el.className='selected';el.setAttribute('aria-current','page')}
  el.onclick=()=>{$('search').value='';show(t.id);if(narrow.matches)panel(false)};
  parent.append(el);
  for(;parent!==root;parent=parent.parentElement)if(t===v||q||open.has(parent.dataset.branch))parent.open=true;
 }
 if(!root.childElementCount)root.textContent='No matching topics';
 if(!q&&!$('panel').hidden)root.querySelector('.selected')?.scrollIntoView({block:'nearest'});
}
$('search').oninput=tree;
for(const key of ['expand','collapse'])$(key).onclick=()=>document.querySelectorAll('nav details').forEach(el=>el.open=key==='expand');
function card(label,path,cls='',layout=null){
 if(!path)return;
 const s=document.createElement('section'),h=document.createElement('h2'),name=document.createElement('strong'),dim=document.createElement('small'),frame=document.createElement('div'),img=layout?document.createElement('object'):new Image();
 name.textContent=label;h.append(name,dim);
 for(const action of (location.protocol==='file:'?['Open']:['Open','Save'])){
  const a=document.createElement('a');a.textContent=action;a.href=path;a.setAttribute('aria-label',action+' '+label);
  if(action==='Save')a.download=path.split('/').pop();else{a.target='_blank';a.rel='noopener'}
  h.append(a);
 }
 if(label==='Standalone SVG' && v.png_path){
  const link=document.createElement('a');link.href=v.png_path;
  link.textContent=location.protocol==='file:'?'Open PNG':'Save PNG';
  if(location.protocol==='file:'){link.target='_blank';link.rel='noopener'}else link.download=v.png_path.split('/').pop();
  h.append(link);
 }
 frame.className='view';img.alt=(label==='Pinterest PNG'?v.pinterest?.image_alt:label==='Social PNG'?v.open_graph?.image_alt:null)||v.name+' · '+label;img.className=cls;
 if(layout){
  img.type='image/svg+xml';img.setAttribute('aria-label',img.alt);img.data=path;
  img.style.aspectRatio=layout.width+' / '+layout.height;
  dim.textContent=layout.width+' × '+layout.height;
 }else{
 img.onload=()=>dim.textContent=img.naturalWidth+' × '+img.naturalHeight;
 img.onerror=()=>dim.textContent='Unavailable';
 img.src=path;}frame.append(img);s.append(h,frame);$('cards').append(s);
}
function show(id,push=true){
 list=data.filter(t=>!$('only').checked||flags.has(t.id));
 if(!list.length){$('only').checked=false;list=data}
 v=list.find(t=>t.id===id)||list[0];
 $('subject').replaceChildren(...list.map(t=>new Option((flags.has(t.id)?'★ ':'')+[t.c?.name,t.g?.name,t.name].filter((s,i,a)=>s&&a.indexOf(s)===i).join(' › '),t.id)));
 $('subject').value=v.id;$('counter').textContent=(list.indexOf(v)+1)+' / '+list.length;
 $('back').href=v.demo_path||'index.html#'+v.id;$('name').textContent=v.heading?.title||v.name;
 $('subtitle').textContent=(v.heading?.subtitles||[]).join(' · ');
 const available=!!(v.path&&v.portrait?.path),shared=share||!available;
 $('layouts').disabled=!available;$('layouts').setAttribute('aria-pressed',!shared);$('shared').setAttribute('aria-pressed',shared);
 $('cards').classList.toggle('compact',!available);$('cards').classList.toggle('share',shared);$('cards').replaceChildren();
 if(!shared){
  card('Concept · Landscape',v.path,'wide',v);card('Concept · Portrait',v.portrait.path,'tall',v.portrait);
  const w=v.worked_example;
  if(w?.path&&w.portrait?.path){
    card('Example · Landscape',w.path,'wide',w);
    card('Example · Portrait',w.portrait.path,'tall',w.portrait);
  }
 }
 else{
  card('Standalone SVG',v.share_path);card('Pinterest PNG',v.pinterest?.image_path,'tall');card('Social PNG',v.open_graph?.image_path);
 }
 $('workspace').scrollTop=0;
 $('flag').setAttribute('aria-pressed',flags.has(v.id));$('flag').textContent=flags.has(v.id)?'Remove flag':'Flag for review';
 $('count').textContent=flags.size+' flagged';tree();
 const hash='#'+v.id+(share?'?images=1':'');
 if(push&&location.hash!==hash)history.pushState(null,'',hash);
}
function route(){
 const [id,mode]=location.hash.slice(1).split('?');share=mode==='images=1';
 if(!flags.has(id))$('only').checked=false;
 show(id,false);
}
function move(d){show(list[(list.indexOf(v)+d+list.length)%list.length].id)}
$('flag').onclick=()=>{if(flags.has(v.id))flags.delete(v.id);else flags.add(v.id);try{localStorage.setItem('atlasReview16',JSON.stringify([...flags]))}catch{}show(v.id)};
$('only').onchange=()=>show(v.id);
function mode(read){
 const n=(id,f)=>$(id).checkValidity()&&+$(id).value||f;
 document.body.style.setProperty('--w',n('size',7)*5/n('line',5)+'cm');
 document.body.classList.toggle('read',read);$('read').setAttribute('aria-pressed',read);$('fit').setAttribute('aria-pressed',!read);
 document.querySelectorAll('.view').forEach(p=>p.scrollTop=p.scrollLeft=0);
}
$('fit').onclick=()=>mode(false);$('read').onclick=$('size').onchange=$('line').onchange=()=>mode(true);
$('layouts').onclick=()=>{share=false;show(v.id)};$('shared').onclick=()=>{share=true;show(v.id)};
$('subject').onchange=e=>show(e.target.value);$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
document.onkeydown=e=>{if(e.key==='Escape')panel(false);if(e.target.matches('select,input')||e.altKey||e.ctrlKey)return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)};
window.onhashchange=route;route();
});
