"""Editorial contrast screen. Run with Python Playwright and Chromium.
Compare visible SVG text with the median sampled background after hiding text.
The 4.5:1 review threshold applies even to large type. Inspect complex fills,
thin strokes, icons, arrows and final raster exports separately.
"""
import os
checked=labels=failures=0
scan=r"""async s=>{
const doc=new DOMParser().parseFromString(s,'image/svg+xml'),v=document.importNode(doc.documentElement,true);document.body.replaceChildren(v);
const vb=v.viewBox.baseVal,w=vb.width||v.width.baseVal.value||1200,h=vb.height||v.height.baseVal.value||700;
v.setAttribute('width',w);v.setAttribute('height',h);
const scale=Math.min(1,2400/w,3200/h),c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);
const g=c.getContext('2d',{willReadFrequently:true});
const all=[...v.querySelectorAll('text,tspan')].filter(e=>e.textContent.trim()&&!e.querySelector('tspan')&&!e.closest('defs,clipPath,symbol'));
const tests=all.map(e=>{let st=getComputedStyle(e),b=e.getBoundingClientRect(),op=+st.fillOpacity;for(let p=e;p&&p!==v;p=p.parentElement)op*=+getComputedStyle(p).opacity;
return [e.textContent.trim().slice(0,90),b.x,b.y,b.width,b.height,st.fill,op,parseFloat(st.fontSize),st.fontWeight,st.visibility]});
const st=document.createElementNS(v.namespaceURI,'style');st.textContent='text,tspan{visibility:hidden!important}';v.append(st);
const im=new Image();im.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(v)],{type:'image/svg+xml'}));await im.decode();g.fillStyle='#f4f8fa';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(im.src)
const px=g.getImageData(0,0,c.width,c.height).data;
st.remove();const im2=new Image();im2.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(v)],{type:'image/svg+xml'}));await im2.decode();g.fillStyle='#f4f8fa';g.fillRect(0,0,c.width,c.height);g.drawImage(im2,0,0,c.width,c.height);URL.revokeObjectURL(im2.src);
const painted=g.getImageData(0,0,c.width,c.height).data;
function read(x,y){let i=4*(Math.floor(y*c.height/h)*c.width+Math.floor(x*c.width/w));return [px[i],px[i+1],px[i+2]]}
function lum(rgb){return rgb.map(k=>k/255).map(t=>t<=.04045?t/12.92:((t+.055)/1.055)**2.4).reduce((a,t,i)=>a+t*[.2126,.7152,.0722][i],.05)}
function hex(rgb){return rgb.map(t=>Math.round(t).toString(16).padStart(2,'0')).join('')}
let bad=[],count=0;
for(let [t,x,y,a,b,fill,op,size,weight,vis]of tests){
 if(!(a>0&&b>0&&op>0&&fill.startsWith('rgb')&&vis==='visible'))continue;
 let rgb=fill.match(/[\d.]+/g).map(Number);op*=rgb[3]??1;rgb=rgb.slice(0,3);
 let colors=[];for(let i=1;i<=11;i++)for(let j of [.33,.5,.67]){let u=x+a*i/12,r=y+b*j;if(u>=0&&u<w&&r>=0&&r<h)colors.push(read(u,r))}
 if(!colors.length)continue;count++;
 let bg=colors.sort((u,r)=>lum(u)-lum(r))[Math.floor(colors.length/2)],fg=rgb.map((v,i)=>op*v+(1-op)*bg[i]),q=lum(fg)/lum(bg);q=Math.max(q,1/q);
 if(q<4.5){
let hit=0;for(let j=Math.max(0,Math.floor(y*c.height/h));j<Math.min(c.height,(y+b)*c.height/h);j++)for(let i=Math.max(0,Math.floor(x*c.width/w));i<Math.min(c.width,(x+a)*c.width/w);i++){
const pos=4*(j*c.width+i);if(fg.every((v,n)=>Math.abs(painted[pos+n]-v)<15)&&fg.some((v,n)=>Math.abs(px[pos+n]-painted[pos+n])>3))hit++}
if(hit<2)continue;
bad.push([t,hex(fg),hex(bg),+q.toFixed(3),size,+weight,Math.round(x),Math.round(y)])}
}
return [count,bad]
}
"""
from pathlib import Path
import json,re,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
css=(root/'infograph.css').read_text()
files=sorted(root.rglob('*.svg'),key=lambda f:('portrait' in f.parts, 'sharing-artwork'in f.parts,'worked-examples'in f.parts,'sharable-infographs'in f.parts,str(f)))
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 page=b.new_page()
 page.set_content('<style>body{margin:0}</style>')
 for n,f in enumerate(files):
  k=str(f.relative_to(root))
  if k.split('/')[0] in ['sample_data','quality-checks','Demo-Luxembourg-Population','studies'] or k.startswith('data-science-lu-'):continue
  s=f.read_text()
  if 'infograph.css' in s[:200]:s=re.sub(r'(<svg\b[^>]*>)',lambda m:m[1]+'<style>'+css+'</style>',s,count=1)
  try:
   result=page.evaluate(scan,s)
   checked+=1
   labels+=result[0]
   if result[1]:
    failures+=1
    print(json.dumps([k,result[1]]),flush=True)
  except Exception as e:
   failures+=1
   print(k,str(e)[:160],file=sys.stderr)
 b.close()

print(f'{checked} SVGs, {labels} text samples, {failures} files requiring review')
if failures or not checked or not labels:sys.exit(1)
