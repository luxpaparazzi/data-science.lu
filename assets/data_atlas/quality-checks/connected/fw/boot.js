(()=>{
const host=document.getElementById('fwMount'),root=host.attachShadow({mode:'open'});
root.innerHTML='<link rel="alternate" data-split-css><style>'+bundle.style+'</style>'+bundle.markup;
const a=bundle.data;
function fixTop(){
 const h=document.querySelector('#frameworks>.subject');
 host.style.setProperty('--pin',getComputedStyle(h).position==='sticky'?h.offsetHeight+'px':'0px');
}
new ResizeObserver(fixTop).observe(document.querySelector('#frameworks>.subject'));fixTop();
function reveal(node){
 for(let p=node;p&&p!==root;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 const top=node.closest('#pairs')?$('lab').querySelector('.controls'):null;
 if($('lab').classList.contains('expanded')){node.scrollIntoView({block:'start'});return}
 const bar=top&&getComputedStyle(top).position==='sticky'?top.offsetHeight:0;
 const main=document.getElementById('content');
 main.scrollTop+=node.getBoundingClientRect().top-main.getBoundingClientRect().top-parseFloat(host.style.getPropertyValue('--pin'))-bar-12;
}
__SOURCE__
root.querySelectorAll('a[href^="http"]').forEach(x=>{x.target='_blank';x.rel='noopener';if(!x.textContent.includes('↗'))x.classList.add('online')});
root.addEventListener('click',ev=>{
 const a=ev.target.closest('a');if(!a||ev.defaultPrevented)return;
 const path=a.getAttribute('href');if(!path.startsWith('#'))return;
 ev.preventDefault();ev.stopPropagation();
 const k=path.slice(1);go($(k)?'fw-'+k:k);
});
window.fwJump=k=>{
 const match=k.match(/^fw-(\d+)-(\w+)$/);
 if(match){openExample(+match[1],match[2]);return}
 const node=$(k.slice(3));if(node)reveal(node);
};
})();
