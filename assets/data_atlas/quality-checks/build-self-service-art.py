"""Rebuild the Self-Service BI editor comparison and its sharing assets with Inkscape."""
from pathlib import Path
import subprocess,html,re,os
os.chdir(Path(__file__).resolve().parents[1])
colors=['#236c98','#00796d','#755394']
titles=['Graphic Walker','Perspective','Huey']
actions=['Compare categories','Inspect a subtotal','Cross-tabulate values']
lines=[['Map a category to one axis','and a measure to the other.'],['Group by a dimension, then','expand a row to see its parts.'],['Put dimensions on both axes','and a measure in each cell.']]
navy='#143650'
def text(x,y,t,z=22,c=navy,b=False):
 return f'<text x="{x}" y="{y}" font-family="Liberation Sans,Arial,sans-serif" font-size="{z}" fill="{c}" font-weight="{700 if b else 400}">{html.escape(str(t))}</text>'
def rect(x,y,w,h,fill,r=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>'
def card(i):
 c=colors[i]
 s=rect(0,0,470,394,'white',16)+rect(0,0,470,8,c,4)+text(24,52,titles[i],32,c,True)+text(24,88,actions[i],26,navy,True)
 if i==0:
  for n,a in enumerate([8,6,4]):
   y=120+54*n
   s+=text(30,y+24,'ABC'[n],24)+rect(79,y,36*a,31,c,4)+text(90+36*a,y+24,a,24,navy,True)
 elif i==1:
  for n,(label,a) in enumerate([('−   All groups',18),('A',8),('B',6),('C',4)]):
   y=112+42*n
   s+=rect(22,y,426,40,'#d7f4ed' if n==0 else '#f1f6fa')+text(37 if n==0 else 76,y+29,label,24,c if not n else navy,not n)+text(385,y+29,a,24,navy,True)
 else:
  for n,row in enumerate([['Group','X','Y','Total'],['A',3,5,8],['B',4,2,6],['C',1,3,4]]):
   for j,val in enumerate(row):
    x=20+j*108;y=112+n*42
    s+=rect(x,y,106,40,'#efe7f8' if not n or j==3 else '#f1f6fa')+text(x+13,y+29,val,23,c if not n else navy,not n or j==3)
 for n,t in enumerate(lines[i]):s+=text(24,328+n*32,t,24)
 return s
def draw(path,w,h,mode='',demo=False,output=None):
 vertical=h>w
 title='Self-Service BI'+(' & Visual Exploration' if demo else '')
 s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img"><title>{html.escape(title)} · Charts, grids and pivot tables</title>'+rect(0,0,w,h,'#edf4f8')
 if mode:
  brand=Path('data-science-lu-horizontal.svg').read_text()
  brand=brand[brand.index('<svg'):]
  brand=re.sub(r' (width|height|x|y)="[^"]+"','',brand.split('>',1)[0])+'>'+brand.split('>',1)[1]
  scale=w/1500
  s+=rect(0,0,w,124*scale,navy,12)+text(32*scale,78*scale,title,49*scale,'white',True)+rect(w-350*scale,20*scale,322*scale,84*scale,'white',10)+brand.replace('<svg ',f'<svg x="{w-340*scale}" y="{24*scale}" width="{302*scale}" height="{76*scale}" ',1)
 if vertical:
  z=1 if mode else .76
  for i in range(3):s+=f'<g transform="translate({(w-470*z)/2} {(126 if mode else 9)+i*410*z}) scale({z})">'+card(i)+'</g>'
  s+=text(40 if mode else 76,1455 if mode else 974,'Illustrative values · A + B + C = 18',34 if mode else 21,navy,True)
 else:
  scale=w/1500
  y=194 if mode=='social' else 146 if mode else 32
  if mode=='social':s+=text(36*scale,171*scale,'One measure, three ways to inspect it',32*scale,navy,True)
  for i in range(3):s+=f'<g transform="scale({scale}) translate({22+493*i} {y})">'+card(i)+'</g>'
  if mode=='social':
   s+=text(32*scale,660*scale,'All three views give the same total. Each bar equals its row in the grid and pivot table.',30*scale,navy,True)+text(32*scale,726*scale,'Fictional data   ·   A + B + C = 8 + 6 + 4 = 18',26*scale)
  elif mode:s+=text(29,592,'Fictional data   ·   The bars, grid rows and pivot row totals agree. Together they sum to 18.',26,navy,True)
  else:s+=text(30,492,'The same measure appears as a bar length, a subtotal and a row total.',32,navy,True)+text(30,542,'Fictional data   ·   A + B + C = 8 + 6 + 4 = 18',25)
 Path(path).write_text(s+'</svg>')
 if output:subprocess.run(['inkscape',path,'-w',str(2000 if mode=='download' else w),'-o',output],check=True)
draw('tools-graphs/self_service_bi.svg',1500,570)
draw('portrait/self_service_bi.svg',500,1000)
draw('sharable-infographs/tools-graphs/self_service_bi.svg',1500,630,'download',output='png/self_service_bi.png')
for demo in (False,True):
 for mode,w,h in [('social',1200,630),('pinterest',1000,1500)]:
  key='self_service_bi'+('_demo' if demo else '')+'_'+mode
  draw('sharing-artwork/'+key+'.svg',w,h,mode,demo,'png/'+key+'.png')
