"""Reproduce the two technical demo cards from the verified population results."""
from pathlib import Path
import html,os,subprocess,re,json
os.chdir(Path(__file__).resolve().parents[1])
D=json.loads(Path('atlas-content.json').read_text())
navy='#143650';teal='#00756b'
def txt(x,y,t,z,c=navy,b=False):
 return f'<text x="{x}" y="{y}" font-family="Liberation Sans,Arial,sans-serif" font-size="{z}" fill="{c}" font-weight="{700 if b else 400}">{html.escape(str(t))}</text>'
def rect(x,y,w,h,c,r=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
def write(i,pin):
 item=next(x for x in D['demo_pages'] if x['id']==('luxembourg_population','luxembourg_population_ds_ml')[i])
 w,h=(1000,1500) if pin else (1200,630)
 labels=['Three-year average','Linear regression','Ridge regression','Nearest neighbours','Random forest','Decision tree','Previous year'] if i else ['Luxembourg','Esch-sur-Alzette','Pétange','Schifflange','Differdange']
 vals=[1.213,1.243,1.250,1.277,1.285,1.292,1.415] if i else [2675,2667,1785,1514,1417]
 s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><title>{html.escape(item["name"])}</title>'+rect(0,0,w,h,'#edf4f8')+rect(0,0,w,100,navy)
 logo=Path('data-science-lu-horizontal.svg').read_text().split('<svg',1)[1]
 logo=re.sub(r' (width|height|x|y)="[^"]+"','',logo.split('>',1)[0])+'>'+logo.split('>',1)[1]
 s+=txt(29,63,item['name'],38 if not pin else 35,'white',True)+rect(w-273,16,248,68,'white',9)+f'<svg x="{w-267}" y="22" width="236" height="56" '+logo
 head=['Rank a measure','Compare forecast errors'][i]
 unit=['Residents per km²  ·  1 January 2026','Mean absolute error in percentage points  ·  Lower is better'][i]
 if pin:
  s+=txt(53,211,head,57,teal,True)+txt(55,274,unit,32)
  y=350;step=122 if i else 150; x=428;z=35;wide=340
 else:
  s+=txt(32,158,head,36,teal,True)+txt(33,198,unit,26)
  y=235;step=43 if i else 60;x=380;z=25;wide=605
 for n,(label,a) in enumerate(zip(labels,vals)):
  cy=y+n*step
  s+=txt(55 if pin else 34,cy+z,label,z,navy,n==0)+rect(x,cy+4,wide,z,'#d7e5ef',4)+rect(x,cy+4,a/max(vals)*wide,z,'#008779' if n==0 else '#306f98',4)+txt(x+wide+28,cy+z,f'{a:.3f}' if i else f'{a:,}',z,navy,True)
 detail=['Filter by date, sort by density and inspect a municipality on the map.','Test each model on the same 300 municipality-years.'][i]
 if pin:
  a,b=(['Filter by date, sort by density and','inspect a municipality on the map.'] if not i else ['Test each model on the same','300 municipality-years.'])
  s+=txt(55,1270,a,43,navy,True)+txt(55,1325,b,43,navy,True)
 else:s+=txt(32,570,detail,27,navy,True)
 s+=txt(55 if pin else 32,h-23 if not pin else 1426,'Luxembourg population  ·  STATEC  ·  '+('2024–2026 forecasts' if i else 'Five densest municipalities'),31 if pin else 23,teal)
 dest=item['pinterest' if pin else 'open_graph']['image_path']
 source='sharing-artwork/'+Path(dest).stem+'.svg'
 Path(source).write_text(s+'</svg>')
 subprocess.run(['inkscape',source,'-o',dest],check=True)
for i in [0,1]:
 for pin in [False,True]:write(i,pin)
