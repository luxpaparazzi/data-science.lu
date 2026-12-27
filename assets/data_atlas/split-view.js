// Shared split control for a pair of existing panes. Never clone or reload a frame.
(()=>{
const css=`
.atlasSplit{min-width:0;max-width:100%;margin:.65rem 0;background:#f6fafb;color:#15394d;border:1px solid #d5e5e9;border-radius:8px;box-sizing:border-box}
.atlasSplit .splitControls{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:6px;padding:6px;background:#e8f3f5}
.atlasSplit .splitControls button{font:600 13px/1.35 system-ui;color:#16455b;background:white;border:1px solid #aecbd1;padding:6px 10px;border-radius:5px;cursor:pointer}
.atlasSplit .splitControls button:last-child{background:#154359;color:white}
.atlasSplit .splitControls button:focus-visible,.atlasSplit .splitGrip:focus-visible{outline:3px solid #d59010;outline-offset:-2px}
.atlasSplit .splitBody:not([hidden]){display:grid!important;grid-template-columns:minmax(0,var(--share,50fr)) 14px minmax(0,var(--rest,50fr))!important;gap:0!important;align-items:stretch!important;margin:0!important;padding:0!important;max-width:100%;min-width:0}
.atlasSplit .splitBody>.paneSide{min-width:0!important;min-height:0;max-width:100%;overflow:auto;box-sizing:border-box;padding:.6rem;grid-row:auto!important;grid-column:auto!important}
.atlasSplit .splitBody>.paneSide[hidden],.atlasSplit .splitBody>[hidden]{display:none!important}
.atlasSplit .splitGrip{cursor:col-resize;touch-action:none;background:linear-gradient(90deg,transparent 42%,#549397 42% 58%,transparent 58%);display:flex;align-items:center;justify-content:center;min-height:44px}
.atlasSplit .splitGrip:after{content:'';border-radius:8px;width:7px;height:40px;background:#16736e}
.atlasSplit[data-vertical] .splitBody:not([hidden]){grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,var(--share,50fr)) 20px minmax(0,var(--rest,50fr))!important;height:clamp(460px,78dvh,850px)!important}
.atlasSplit[data-vertical] .splitGrip{min-height:0;cursor:row-resize;background:linear-gradient(transparent 46%,#549397 46% 54%,transparent 54%)}
.atlasSplit[data-vertical] .splitGrip:after{width:44px;height:7px}
.atlasSplit[data-only] .splitBody:not([hidden]){grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto!important}
.atlasSplit[data-only=code] .paneOutput,.atlasSplit[data-only=result] .paneCode,.atlasSplit[data-only] .splitGrip{display:none!important}
.atlasSplit[data-full]{position:fixed!important;inset:0!important;margin:0!important;z-index:2147483645;width:100vw!important;height:100dvh!important;max-width:none!important;display:flex;flex-direction:column;overflow:auto;border:0;border-radius:0}
.atlasSplit[data-full] .splitBody:not([hidden]){flex:1;min-height:0;height:0!important}
.atlasSplit .paneOutput img{max-width:100%;height:auto}
.atlasSplit .paneSide pre{white-space:pre;overflow:auto}
.atlasSplit .splitBody>.snippet.withFigure{display:block!important}
.atlasSplit[data-full] textarea{max-height:80vh}
.atlasSplit[hidden]{display:none!important}
`;
const installed=new WeakSet();
function attach(body,left,right,host){
 if(!body||installed.has(body)||!left||!right)return;
 installed.add(body);
 const root=body.getRootNode();
 if(!root.querySelector('style[data-split-css]')){
  const localPolicy=document.querySelector('meta[http-equiv="Content-Security-Policy"]');
  const sheet=document.createElement(localPolicy?'link':'style');sheet.dataset.splitCss='';
  if(localPolicy){sheet.rel='stylesheet';sheet.href='../split-view.css'}else sheet.textContent=css;
  (root.head||root).append(sheet);
 }
 const shell=host||document.createElement('div');
 if(!host){body.before(shell);shell.append(body)}
 shell.classList.add('atlasSplit');body.classList.add('splitBody');
 const bar=document.createElement('div');bar.className='splitControls';
 const grip=document.createElement('div');grip.className='splitGrip';grip.tabIndex=0;
 grip.setAttribute('role','separator');grip.setAttribute('aria-label','Resize code and results');grip.setAttribute('aria-valuemin','12');grip.setAttribute('aria-valuemax','88');
 right.before(grip);left.classList.add('paneSide','paneCode');right.classList.add('paneSide','paneOutput');
 shell.prepend(bar);
 let ratio=50,drag=false,vertical=false;
 function resize(value){
  ratio=Math.min(88,Math.max(12,Math.round(value)));
  body.style.setProperty('--share',ratio+'fr');body.style.setProperty('--rest',(100-ratio)+'fr');
  grip.setAttribute('aria-valuenow',ratio);grip.setAttribute('aria-valuetext',ratio+'% code');
 }
 resize(50);
 new ResizeObserver(()=>{
  vertical=shell.clientWidth<700;shell.toggleAttribute('data-vertical',vertical);
  grip.setAttribute('aria-orientation',vertical?'horizontal':'vertical');
 }).observe(shell);
 grip.onpointerdown=e=>{if(e.button!==0)return;drag=true;grip.setPointerCapture(e.pointerId);grip.focus({preventScroll:true})};
 grip.onpointermove=e=>{if(!drag)return;const b=body.getBoundingClientRect();resize(100*(vertical?(e.clientY-b.top)/b.height:(e.clientX-b.left)/b.width))};
 grip.onlostpointercapture=grip.onpointercancel=grip.onpointerup=()=>{drag=false};
 grip.ondblclick=()=>resize(50);
 grip.onkeydown=e=>{const step={ArrowLeft:-3,ArrowUp:-3,ArrowRight:3,ArrowDown:3,Home:-100,End:100}[e.key];if(step){e.stopPropagation();e.preventDefault();resize(ratio+step)}};
 function button(label,act){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=act;bar.append(b);return b}
 function toggle(pane){
  if(shell.dataset.only)delete shell.dataset.only;
  else shell.dataset.only=pane==='code'?'result':'code';
  code.textContent=shell.dataset.only==='result'?'Show code':'Hide code';
  result.textContent=shell.dataset.only==='code'?'Show results':'Hide results';
  if(shell.dataset.only==='code')code.textContent='Show both';
  if(shell.dataset.only==='result')result.textContent='Show both';
  window.dispatchEvent(new Event('resize'));
 }
 const code=button('Hide code',()=>toggle('code')),result=button('Hide results',()=>toggle('result'));
 const full=button('Full screen',async()=>{
  if(shell.hasAttribute('data-full')){if(root.fullscreenElement===shell)await document.exitFullscreen();end();return}
  shell.dataset.full='';full.textContent='Exit full screen';
  try{await shell.requestFullscreen()}catch{if(shell.showPopover){shell.popover='manual';shell.showPopover()}}
  full.focus({preventScroll:true});
 });
 function end(){if(shell.matches(':popover-open'))shell.hidePopover();shell.removeAttribute('popover');delete shell.dataset.full;full.textContent='Full screen';full.focus({preventScroll:true})}
 shell.addEventListener('fullscreenchange',()=>{if(!root.fullscreenElement&&shell.hasAttribute('data-full'))end()});
 shell.addEventListener('keydown',e=>{if(e.key==='Escape'&&shell.hasAttribute('data-full')){e.stopPropagation();if(root.fullscreenElement===shell)document.exitFullscreen().catch(end);else end()}});
}
function scan(root){
 if(root===document){
   const sqlite=document.getElementById('results');
   if(sqlite&&document.getElementById('sql')&&document.querySelector('.sourceEdit')&&!sqlite.closest('.atlasSplit')){
     const pair=document.createElement('div'),code=document.createElement('div');
     const start=document.querySelector('.sourceEdit');start.before(pair);pair.append(code);
     while(pair.nextElementSibling&&pair.nextElementSibling!==sqlite)code.append(pair.nextElementSibling);
     pair.append(sqlite);attach(pair,code,sqlite);
   }
   const py=document.querySelector('[data-split-pair]');
   if(py&&py.nextElementSibling?.matches('.controls'))py.firstElementChild.append(py.nextElementSibling);
   const comparison=document.getElementById('jout')?.closest('.cols');
   if(comparison&&!comparison.closest('.atlasSplit')){
     const right=document.createElement('div'),code=document.createElement('div');
     for(const el of comparison.querySelectorAll('output')){
      const head=document.createElement('strong');head.textContent=el.id==='jout'?'JavaScript':'MicroPython';
      right.append(head,el);
     }
     while(comparison.firstChild)code.append(comparison.firstChild);
     if(comparison.nextElementSibling?.matches('.controls'))code.append(comparison.nextElementSibling);
     comparison.append(code,right);attach(comparison,code,right);
   }
 }
 for(const cell of root.querySelectorAll('.cell')){
  const output=cell.querySelector(':scope > output');
  if(!output||installed.has(cell))continue;
  const left=document.createElement('div');
  while(cell.firstChild&&cell.firstChild!==output)left.append(cell.firstChild);
  cell.prepend(left);attach(cell,left,output);
 }
 for(const el of root.querySelectorAll('.matchResult,.innerdemo,[data-split-pair]')){
  if(el.matches(".innerdemo")&&el.children.length===3&&el.lastElementChild.matches(".renderer"))el.children[1].append(el.lastElementChild);
  if(!installed.has(el)&&el.children.length===2)attach(el,el.firstElementChild,el.lastElementChild);
 }
}
window.atlasSplit={attach,scan};
addEventListener('DOMContentLoaded',()=>scan(document));
})();
