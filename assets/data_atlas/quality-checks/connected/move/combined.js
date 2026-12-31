const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q)), by=id=>document.getElementById(id);
const view=by('content'), tree=by('tree'), panel=by('panel'), dialog=by('directory');
let current='overview', switching=false, lastY=0, dirBooks=false;
function escapeText(v){return String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function norm(s){return String(s).toLowerCase().replace(/[^a-z0-9]/g,'')}
function layout(){view.classList.toggle('narrow',by('orientation').value==='Portrait'||(by('orientation').value==='Auto'&&(view.clientWidth<720||view.clientHeight>view.clientWidth||innerHeight>innerWidth)))}
function setPanel(on){panel.classList.toggle('show',on);by('menu').setAttribute('aria-expanded',on);if(on)positionMenu(true)}
function positionMenu(force=false){
 const l=tree.querySelector('[aria-current=page]');if(!l||!tree.clientWidth)return;
 const t=tree.getBoundingClientRect(),a=l.getBoundingClientRect();
 if(current==='overview')tree.scrollTop=0;
 else if(force||a.top<t.top||a.bottom>t.bottom)tree.scrollTop+=a.top-t.top-tree.clientHeight*.36
}
function articleName(k){return topics[k][0]}
function sync(k,force=false){
 current=k;const i=order.indexOf(k),g=groups.find(g=>g.ids.includes(k)),head=groups.find(f=>f.family===g.family);
 const part=(id,n)=>'<a href="#'+id+'">'+escapeText(n)+'</a>';
 const fam=part(head.ids[0],g.family),root=(g.short||g.ids.length>1&&g.ids[0]!==k)?part(g.ids[0],g.short||g.label)+' / ':'';
 by('crumb').innerHTML='<span class="ancestor">'+fam+' / '+root+'</span>'+part(k,articleName(k));
 by('crumb').scrollLeft=innerWidth<560?0:by('crumb').scrollWidth;
 by('position').textContent=(i+1)+' / '+order.length;
 by('prev').disabled=i===0;by('next').disabled=i===order.length-1;
 by('prev').title=i>0?articleName(order[i-1]):'First page';by('next').title=i+1<order.length?articleName(order[i+1]):'Last page';
 document.title=articleName(k)+' · '+g.family+' · Data-Science.lu';
 tree.querySelectorAll('[aria-current]').forEach(a=>a.removeAttribute('aria-current'));
 const l=tree.querySelector('a[data-nav-id="'+k+'"]');
 if(l){l.setAttribute('aria-current','page');for(let p=l.parentNode;p&&p!==tree;p=p.parentNode)if(p.tagName==='DETAILS')p.open=true}
 $$('#quarto-header .nav-item > a:first-child').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+(['generative_overview','responsive_svg'].includes(k)?'overview':head.ids[0])));
 positionMenu(force)
}
function closeTools(){
 by('pvbox').hidden=true;by('pvbtn').setAttribute('aria-expanded','false');by('prototype-search-panel').hidden=true;
 by('prototype-search-toggle').setAttribute('aria-expanded','false');
 setPanel(false);$('.navbar-collapse').classList.remove('show');$('.navbar-toggler').setAttribute('aria-expanded','false');
}
function go(k,write=true){
 if(k==='books'){showIndex(true);return}
 let el=k.startsWith('fw-')?by('frameworks'):by(k);if(!el||!el.closest('[data-atlas-topic]')){k='overview';el=by(k)}
 const page=el.closest('[data-atlas-topic]'),key=page.id;
 switching=true;
 if(write&&location.hash!=='#'+k)history.pushState(null,'','#'+k);
 if(dialog.open)dialog.close();
 closeTools();
 if(el.closest('.get52[hidden]')){by('method52').value='';by('method52').dispatchEvent(new Event('change'))}
 if(el.closest('[data-meter-case]')){const m=$('#ha-meter select');m.value=el.closest('[data-meter-case]').dataset.meterCase;m.dispatchEvent(new Event('change'))}
 if(el.closest('.path5[hidden]')){const i=$$('.path5').indexOf(el.closest('.path5'));$('#routebuttons').children[i].click()}
 for(let p=el;p&&p!==view;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 layout();sync(key,true);
 function locate(){
 const subj=page.querySelector(':scope>.subject');
 const offset=page===el?5:(el.matches('.svgPair')?by('svg-compare').querySelector('.controls').offsetHeight+12:0)+(getComputedStyle(subj).position==='sticky'?subj.offsetHeight+12:10);
 view.scrollTop+=el.getBoundingClientRect().top-view.getBoundingClientRect().top-offset;
 lastY=view.scrollTop;
 }
 locate();(el.matches('details')?el.querySelector('summary'):el)?.focus({preventScroll:true});
 requestAnimationFrame(()=>{if(key===current){locate();if(k.startsWith('fw-'))window.fwJump(k)}switching=false;positionMenu()})
}
function step(n){const k=order[order.indexOf(current)+n];if(k)go(k)}
by('prev').onclick=()=>step(-1);by('next').onclick=()=>step(1);
by('menu').onclick=()=>setPanel(true);$('.atlas-close').onclick=()=>setPanel(false);
by('toggle').onclick=()=>{const v=!tree.querySelector('details:not([open])');tree.querySelectorAll('details').forEach(t=>t.open=!v)};
document.addEventListener('click',ev=>{
 const a=ev.target.closest('a'),dest=a?.getAttribute('href');
 if(dest?.startsWith('#')&&dest.length>1){ev.preventDefault();go(a.dataset.fwTarget||dest.slice(1));return}
 if(!ev.target.closest('.pv')){by('pvbox').hidden=true;by('pvbtn').setAttribute('aria-expanded','false')}
 if(!ev.target.closest('article>header .bar')){by('prototype-search-panel').hidden=true;by('prototype-search-toggle').setAttribute('aria-expanded','false')}
 if(panel.classList.contains('show')&&!ev.target.closest('#panel,#menu'))setPanel(false);
});
window.addEventListener('popstate',()=>go(location.hash.slice(1)||entryPage,false));
history.scrollRestoration='manual';
view.addEventListener('scroll',()=>{
 if(switching||lastY===view.scrollTop)return;
 lastY=view.scrollTop;const top=view.getBoundingClientRect().top+42;
 const id=order.filter(k=>by(k).getBoundingClientRect().top<=top).at(-1)||'overview';
 if(id!==current){sync(id);history.replaceState(null,'','#'+id)}
},{passive:true});
document.addEventListener('keydown',ev=>{
 if($('dialog[open]')||ev.target.id==='fwMount')return;
 if(ev.key==='Escape')closeTools();
 if(ev.target.closest('input,textarea,select,button,.atlasSplit,summary,[contenteditable]')||ev.altKey||ev.metaKey||ev.ctrlKey)return;
 if(ev.key==='ArrowRight'&&!by('next').disabled){ev.preventDefault();step(1)}
 if(ev.key==='ArrowLeft'&&!by('prev').disabled){ev.preventDefault();step(-1)}
});
function toggle(button,pop){
 const b=by(button),p=by(pop);p.hidden=!p.hidden;b.setAttribute('aria-expanded',!p.hidden);return !p.hidden
}
by('pvbtn').onclick=()=>toggle('pvbtn','pvbox');
by('prototype-search-toggle').onclick=()=>{if(toggle('prototype-search-toggle','prototype-search-panel')){by('prototype-search').focus();search()}};
function search(){
 const q=norm(by('prototype-search').value);
 const ids=order.filter(k=>norm([k,...topics[k]].join(' ')).includes(q));
 const hits=q?exampleIndex.filter(x=>norm(x.title).includes(q)):[];
 by('prototype-search-status').innerHTML=((q&&norm('Distributed Systems').includes(q)?'<a href="#books">Distributed Systems · book references</a>':'')+ids.map(k=>'<a href="#'+k+'">'+escapeText(articleName(k))+'</a>').join('')+hits.map(x=>'<a href="#'+x.id+'">'+x.lang+' · '+escapeText(x.title)+'</a>').join(''))||'No results in the preview.'
}
by('prototype-search').oninput=search;
by('prototype-search').onkeydown=ev=>{if(ev.key==='Enter')$('#prototype-search-status a')?.click()};
by('orientation').onchange=()=>{layout();go(current,false)};
$$('#choices input').forEach(q=>q.onchange=()=>{
 const y=by(current).getBoundingClientRect().top;if(q.value==='External resources')by('fwMount').shadowRoot.querySelectorAll('details').forEach(t=>{if(t.querySelector('summary')?.textContent.includes('External resources'))t.open=q.checked});
 $$(q.value==='Tools'?'details.toolList':q.value==='External resources'?'details.resources':'details:is(.ex,.mcpLocal)[data-lang="'+q.value+'"]').forEach(t=>t.open=q.checked);
 view.scrollTop+=by(current).getBoundingClientRect().top-y
});
function renderList(){
 const q=norm(by('lookup').value),scope=by('scope').value;
 const all=dirBooks?books:exampleIndex.filter(x=>
 (scope==='all'||scope==='fw'&&x.owner==='frameworks'||scope==='svg'&&x.owner==='responsive_svg'||scope==='mcp'&&x.owner==='mcp'||scope==='web'&&x.origin==='Web & API Data Import'||scope==='run'&&x.owner!=='frameworks'&&!x.local&&x.id!=='svg-export'||scope==='local'&&x.local||scope==='embedded'&&x.origin.endsWith('embedded'))&&norm(x.title+' '+articleName(x.owner)+' '+x.lang+' '+x.owner).includes(q));
 by('dirHint').textContent=dirBooks?'Maarten van Steen & Andrew S. Tanenbaum · Fourth edition. Each link opens the relevant page’s Resources.':all.length+' of '+exampleIndex.length+' examples';
 let html='';
 for(const k of order){
 const rows=all.filter(x=>x.owner===k);if(!rows.length)continue;
 html+='<h3>'+escapeText(articleName(k))+'</h3>';
 for(const x of rows)html+='<a href="#'+x.id+'"><span>'+escapeText(x.title)+'</span>'+(dirBooks?'':'<small>'+x.lang+' · '+(x.owner==='frameworks'?'Preview':x.id==='svg-export'?'Captured':x.local?'Local':'Offline')+'</small>')+'</a>'
 }
 by('resultsList').innerHTML=html||'No results.';by('resultsList').scrollTop=0
}
function showIndex(isBook){
 closeTools();dirBooks=isBook;by('dirTitle').textContent=isBook?'Distributed Systems':'Example index';
 $('.filters').hidden=isBook;by('scope').value='all';by('lookup').value='';renderList();dialog.showModal();if(!isBook)by('lookup').focus()
}
by('lookup').oninput=renderList;by('scope').onchange=renderList;
$$('.openIndex').forEach(b=>b.onclick=()=>showIndex(false));
$$('.dismiss').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&e.offsetX<0)d.close()}));
$$('[data-file]').forEach(b=>b.onclick=()=>{
 const path=b.dataset.file,raw=atob(inputs[path]);by('fileTitle').textContent=path;
 by('fileView').textContent=raw.startsWith('SQLite format')?'SQLite database · '+raw.length.toLocaleString('en-GB')+' bytes. The SQL example queries the bundled database.':new TextDecoder().decode(Uint8Array.from(raw.slice(0,12000),x=>x.charCodeAt(0)))+(raw.length>12000?'\n… first 12 KB shown':'');
 by('fileDialog').showModal()
});
function fixProofs(){
 $$('#sources62 [data-address]').forEach(t=>{if(!t.dataset.address?.startsWith('http'))return;const a=document.createElement('a');a.textContent=t.textContent.split('↗')[0].trim();a.append(document.querySelector('.extIcon').cloneNode(true));a.setAttribute('aria-label',a.textContent+' (opens online)');a.href=t.dataset.address;a.target='_blank';a.rel='noopener';t.replaceWith(a)})
}
function sourceFor(item,code){
 const body=item.sqlrunner?item.sqlrunner.replace('__SQL_SOURCE__',()=>JSON.stringify(code)):((item.setup||'')+'\n\n'+code);
 if(!item.files?.length)return body;
 let prep='import base64\nfrom pathlib import Path\n';
 for(const file of item.files){
 const p='Path('+JSON.stringify(file)+')';
 prep+=p+'.parent.mkdir(parents=True, exist_ok=True)\n'+p+'.write_bytes(base64.b64decode('+JSON.stringify(inputs[file])+'))\n';
 }
 return prep+body
}
function prepare(t){
 const controls=t.querySelector('.splitControls'),tpl=t.querySelector('template');
 controls.prepend(tpl.content.cloneNode(true));
 const get=q=>t.querySelector(q),src=get('.source'),edit=get('textarea'),out=get('.out'),status=get('.status'),why=get('.interp'),item=examples[t.dataset.key];
 edit.value=item.code;
 const code=()=>((item.setup?item.setup+'\n\n':'')+edit.value);
 const setEdit=on=>{edit.hidden=!on;src.hidden=on;if(get('.edit'))get('.edit').textContent=on?'View':'Edit';if(on)edit.focus();else if(edit.value!==item.code)src.textContent=edit.value};
 const initial=src.innerHTML;
 get('.copySource').onclick=async ev=>{
 const b=ev.currentTarget;let ok=false;
 try{await navigator.clipboard.writeText(code());ok=true}catch{const temp=document.createElement('textarea');temp.value=code();document.body.append(temp);temp.select();ok=document.execCommand('copy');temp.remove()}
 b.textContent=ok?'Copied':'Copy unavailable';setTimeout(()=>b.textContent='Copy',1500)
 };
 get('.reset').onclick=()=>{edit.value=item.code;setEdit(false);src.innerHTML=initial;out.textContent=item.output;status.textContent=item.local?'Sample output':'Recorded output';why.hidden=false;get('.splitGrip').dispatchEvent(new MouseEvent('dblclick'));if(t.querySelector('[data-only]'))controls.querySelector('button:nth-last-child(3)').click()};
 if(!get('.run'))return;
 get('.edit').onclick=()=>{setEdit(edit.hidden);if(edit.hidden&&edit.value===item.code)src.innerHTML=initial};
 get('.run').onclick=async ev=>{
 const run=ev.currentTarget;run.disabled=true;get('.reset').disabled=true;const lang=item.language||'Python';status.textContent='Running '+lang+'…';
 try{const answer=await window.runExample(sourceFor(item,edit.value));out.textContent=answer||'(no output)';why.hidden=answer!==item.output;status.textContent='Output · '+lang}
 catch(e){status.textContent=lang+' error';out.textContent=e.message;why.hidden=true}
 finally{run.disabled=false;get('.reset').disabled=false}
 }
}
addEventListener('DOMContentLoaded',()=>{
 $$('.example[data-key]').forEach(prepare);
 go(location.hash.slice(1)||entryPage,false);
 new ResizeObserver(()=>{const old=view.classList.contains('narrow');layout();if(view.classList.contains('narrow')!==old)go(current,false)}).observe(view);
});
