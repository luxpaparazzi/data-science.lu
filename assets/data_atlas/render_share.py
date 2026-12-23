"""Rebuild both social formats from infographics.json. Install Playwright and its Chromium browser.
Optional CHROMIUM executable path. Pass topic IDs as arguments for a partial render."""
from pathlib import Path
import json,sys,base64,os
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
def topics(x):
 if isinstance(x,list):
  for y in x:yield from topics(y)
 elif isinstance(x,dict):
  if 'share' in x:yield x
  else:
   for y in x.values():yield from topics(y)
draw=r"""async ([lesson,pin])=>{
const cv=document.createElement('canvas'), c=cv.getContext('2d'), W=cv.width=pin?1000:1200,H=cv.height=pin?1500:630;
const ink='#102f47',body='#234357',cols=['#205c98','#006f69','#654699'],pales=['#eaf3fc','#e4f6f1','#f2edfc'],audit=[];
function rect(x,y,w,h,fill,r=0){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function dot(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function path(pts,col,width=4){c.beginPath();for(let [x,y] of pts)c.lineTo(x,y);c.lineJoin=c.lineCap='round';c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function text(str,x,y,w,h,max,min,weight,col,align='center',lines=1){
 for(let f=max;f>=min;--f){
  c.font=weight+' '+f+'px "DejaVu Sans",sans-serif';
  let arr=[''],len=s=>c.measureText(s).width;
  for(let wd of str.split(/ +/)){
   let s=(arr.at(-1)+' '+wd).trim();
   if(len(s)>w)arr.push(wd);else arr[arr.length-1]=s;
  }
  if(arr.length>lines||arr.some(a=>len(a)>w)||arr.length*f*1.24>h)continue;
  if(arr.length>1){
   for(let j=arr.length-1;j>0;j--){
    let a=arr[j-1].split(' '),b=a.pop()+' '+arr[j];
    if(len(b)<len(arr[j-1])&&a.length){arr[j]=b;arr[j-1]=a.join(' ')}
   }
  }
  c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';
  arr.forEach((a,i)=>c.fillText(a,align==='center'?x+w/2:x,y+h/2+(i-(arr.length-1)/2)*f*1.24+f*.02));
  audit.push([str,f,arr.length]);return
 }
 throw Error('Text overflow '+str)
}
function graph(tag,x,y,z,col){
 c.save();c.translate(x-130*z,y-50*z);c.scale(z,z);
 let line=pts=>path(pts,col,5),curve=fn=>line(Array.from({length:101},(_,i)=>[12+2.36*i,91-81*fn(i/100)])),pt=(x,y,j=0)=>dot(x,y,6,j?cols[1]:cols[0]);
 if(['@tree','@merge'].includes(tag)){
  if(tag==='@tree'){path([[130,12],[130,34],[54,34],[54,83]],col);path([[130,34],[205,34],[205,83]],col);dot(130,12,10,col);for(let x of [54,205])rect(x-34,62,68,31,'white',5);text('Yes',20,62,68,31,20,15,700,cols[1]);text('No',171,62,68,31,20,15,700,col)}
  else{path([[38,74],[38,44],[121,44],[121,74]],col);path([[80,44],[80,11],[214,11],[214,74]],col);['A','B','C'].forEach((a,i)=>text(a,[20,103,196][i],73,36,26,19,18,700,ink))}
 }else if(tag==='@network'){
  for(let x of [36,130])for(let a of [17,50,83])for(let b of x===36?[17,50,83]:[32,68])path([[x,a],[x+94,b]],'#91aabb',2);
  for(let x of [36,130,224])for(let y of x===224?[32,68]:[17,50,83])dot(x,y,10,col)
 }else if(tag==='@grid'){
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){c.globalAlpha=i===j?1:.22;rect(64+i*45,3+32*j,42,29,col,3)}c.globalAlpha=1
 }else if(tag==='@knn'||tag==='@clusters'){
  for(let [x,y,j] of [[15,75,0],[44,88,0],[45,52,0],[65,74,0],[180,22,1],[202,37,1],[228,19,1],[230,51,1],[193,57,1]])pt(x,y,j);
  if(tag==='@knn'){pt(104,35);pt(111,77);pt(146,49,1);c.setLineDash([6,5]);c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.arc(122,55,40,0,6.29);c.stroke();text('?',107,39,29,30,22,20,700,ink)}
  else{for(let [x,y] of [[103,9],[135,30],[120,44],[96,35]])dot(x,y,6,cols[2])}
 }else if(tag==='@interval'||tag==='@wide'){
  let a=tag==='@wide'?14:65;path([[7,50],[253,50]],'#bdd0d9',2);line([[a,50],[260-a,50]]);for(let x of [a,260-a])line([[x,33],[x,67]]);dot(130,50,12,col)
 }else if(tag==='@shade'){
  for(let i=0;i<5;i++){c.globalAlpha=.16+i*.21;rect(8+i*50,22,47,56,col,4)}
 }else{
 path([[12,7],[12,92],[250,92]],'#8da5b6',2);
 if(tag==='@bars')[42,73,53,80].forEach((v,i)=>rect(29+i*56,91-v,36,v,col,3));
 else if(tag==='@trend')line([[14,77],[48,67],[85,70],[123,39],[161,51],[211,25],[245,14]]);
 else if(tag==='@bell')curve(t=>Math.exp(-((t-.5)**2)/.052));
 else if(tag==='@skew')curve(t=>16.2*t*Math.exp(-6*t));
 else if(tag==='@peaks')curve(t=>Math.exp(-((t-.26)**2)/.019)+Math.exp(-((t-.74)**2)/.019));
 else if(tag==='@roc'){path([[12,92],[248,10]],'#96afbd',2);curve(t=>t**.28)}
 else if(tag==='@sigmoid')curve(t=>1/(1+Math.exp(-11*(t-.5))));
 else if(['@dots','@axis','@noise','@fan','@curve'].includes(tag)){
 if(tag==='@axis')line([[23,86],[235,12]]);
 if(['@noise','@curve','@fan'].includes(tag))path([[12,50],[249,50]],'#829daa',2);
 for(let i=0;i<20;i++){let t=i/19,d=Math.sin(i*9.17)*.7+Math.sin(i*4.6)*.3;dot(22+215*t,tag==='@noise'?51+d*26:tag==='@fan'?51+(6+33*t)*d:tag==='@curve'?73-225*(t-.5)**2+d*8:79-59*t+d*13,4.7,col)}
 }else throw Error(tag)
 }
 c.restore()
}
const titleHeight=pin?112:76;
rect(0,0,W,H,'#f3f7fa');
rect(0,0,W,titleHeight,'white');
c.drawImage(logo,W-(pin?284:257),pin?29:15,pin?237:214,pin?50:46);
text(lesson.title,pin?46:36,0,pin?643:895,titleHeight,pin?35:30,19,700,cols[1],'left',2);
const headingHeight=pin?194:114;
rect(0,titleHeight,W,headingHeight,ink);
text(lesson.question,pin?46:36,titleHeight,pin?908:1128,headingHeight,pin?54:42,28,700,'white','left',2);
const comparison=lesson.comparison;
if(comparison){
  const x=pin?36:28,y=pin?330:212,w=pin?928:510,h=pin?423:300;
  rect(x,y,w,h,'white',16);
  text(comparison.caption,x+25,y+9,w-50,pin?105:78,pin?32:22,pin?25:17,700,ink,'left',2);
  const rows=comparison.rows;
  const max=Math.max(...rows.map(r=>r[1]));
  const step=(h-(pin?120:88))/rows.length;
  rows.forEach(([label,value,number],j)=>{
    const top=y+(pin?106:82)+j*step;
    const lineH=Math.min(step*.52,pin?65:48);
    const barWidth=w-54;
    const size=pin?36:24;
    text(label,x+27,top,barWidth*.69,lineH,size,pin?25:17,600,body,'left');
    c.font='700 '+size+'px "DejaVu Sans",sans-serif';
    c.textAlign='right';c.textBaseline='middle';c.fillStyle=cols[j];
    c.fillText(number,x+w-27,top+lineH/2);
    rect(x+27,top+lineH+3,barWidth,pin?25:16,'#e6edf2',5);
    rect(x+27,top+lineH+3,barWidth*value/max,pin?25:16,cols[j],5);
  });
  lesson.steps.forEach(({label,detail},i)=>{
    const left=pin?44:563,top=pin?785+i*164:204+i*105;
    rect(left,top+5,6,pin?135:88,cols[i],3);
    text(label,left+22,top,pin?886:587,pin?53:33,pin?36:24,18,700,cols[i],'left');
    text(detail,left+22,top+(pin?53:34),pin?885:585,pin?98:62,pin?33:22,pin?24:17,400,body,'left',pin?3:2);
  });
}else{
 lesson.steps.forEach(({label,visual,detail},i)=>{
  const x=pin?38:27+i*387,y=pin?335+311*i:212,w=pin?924:372,h=pin?290:300,k=cols[i];
  rect(x,y,w,h,'white',14);
  if(pin){
    rect(x+26,y+22,57,51,k,10);
    text('0'+(i+1),x+26,y+22,57,51,26,22,700,'white');
    text(label,x+102,y+11,w-126,70,38,26,700,k,'left');
  }else{
    rect(x+16,y+17,42,38,k,8);
    text('0'+(i+1),x+16,y+17,42,38,20,19,700,'white');
    text(label,x+72,y+4,w-85,64,25,17,700,k,'left');
  }
  const bx=x+(pin?26:14),by=y+(pin?86:69),bw=w-(pin?52:28),bh=pin?91:86;
  rect(bx,by,bw,bh,pales[i],10);
  if(visual.startsWith('@'))graph(visual,bx+bw/2,by+bh/2,.77,k);
  else text(visual,bx+8,by,bw-16,bh,pin?47:33,pin?28:18,700,k,'center',pin?1:2);
  if(pin)text(detail,x+28,y+183,w-56,101,34,25,400,body,'left',3);
  else text(detail,x+18,y+160,w-36,132,23,18,400,body,'left',4);
 });
}
const start=pin?1280:533;
rect(0,start,W,H-start,'#ddf2ee');
rect(0,start,pin?12:9,H-start,cols[1]);
text(lesson.takeaway,pin?48:36,start,pin?905:1128,H-start,pin?39:28,pin?27:21,700,ink,'left',pin?4:2);
return [cv.toDataURL().split(',')[1],audit]
}"""
if __name__=='__main__':
 failed=[]
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
  p=b.new_page()
  p.evaluate("async s=>{window.logo=new Image();logo.src=s;await logo.decode()}",'data:image/svg+xml;base64,'+base64.b64encode((root/'data-science-lu-horizontal.svg').read_bytes()).decode())
  for i,t in enumerate(topics(json.loads((root/'infographics.json').read_text()))):
   if len(sys.argv)>1 and t['id'] not in sys.argv:continue
   for key in ['pinterest','open_graph']:
    try:png,audit=p.evaluate(draw,[t['share_lesson'],key=='pinterest'])
    except Exception as e: failed.append(t['id']);print('ERROR',i,key,str(e).splitlines()[0],flush=True);continue
    (root/t[key]['image_path']).write_bytes(base64.b64decode(png))
    print(i,key,json.dumps(audit,ensure_ascii=False),flush=True)
  b.close()
  if failed:raise SystemExit('Rendering failed for '+str(failed))
