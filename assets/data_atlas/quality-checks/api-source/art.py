from pathlib import Path
import html,json,re,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[2]); ART=Path('tools-graphs/web-api')
N='#133851';T='#006e68';B='#215f9c';V='#694e97';P='#eaf3fb';G='#e0f5ef';L='#f1edfc'
spec=[
('overview','Web & API Data Import','A service can answer a request, publish changes or contact another application.',
['Client application','Web API','Source system'],[(0,1,'Request selected records'),(1,2,'Read matching data'),(2,1,'Return records'),(1,0,'Send a response')],'The API defines what the client can request and what the service returns.'),
('rest','REST resources and HTTP','A resource has an address. The response carries a representation.',
['Python client','HTTP API','Reading archive'],[(0,1,'GET /devices/42/readings'),(1,2,'Select device 42'),(2,1,'Return matching rows'),(1,0,'200 OK + JSON')],'The URL identifies the resource. The HTTP method describes the operation.'),
('response','Response validation','A successful request still needs a content check.',
['Client','API','Import table'],[(0,1,'GET with credentials'),(1,0,'401 · check credentials'),(0,1,'GET with valid credentials'),(1,0,'200 · check type and fields'),(0,2,'Save only validated rows')],'Check the status first, then the content type, fields and expected coverage.'),
('weather','Historical weather data','An HTTP request selects a location, period, variable and time zone.',
['Collector','Open-Meteo','Hourly table'],[(0,1,'Coordinates + date range'),(1,0,'Times and temperatures'),(0,2,'Match values by UTC hour'),(2,0,'Return aligned rows')],'The archive estimates outdoor conditions. A room sensor measures a different quantity.'),
('pages','Cursor pagination','Follow the continuation value supplied by the service.',
['Collector','API','Local snapshot'],[(0,1,'First page'),(1,0,'IDs 1–3 · next = 2'),(0,1,'Cursor 2'),(1,0,'IDs 4–6 · next = null'),(0,2,'Commit six distinct records')],'Stop at the documented end marker. Reject a repeated cursor before fetching again.'),
('events','WebSocket connections','One connection can carry messages in both directions.',
['Client','Event service','History API'],[(0,1,'Connect and subscribe'),(1,0,'Event 1 · off'),(1,0,'Event 3 · off after reconnect'),(0,2,'Request the missing period'),(2,0,'Event 2 · on')],'History recovery depends on the application. WebSocket alone cannot replay missed events.'),
('topics','MQTT messaging','A broker routes a publication to clients with matching subscriptions.',
['Device','MQTT broker','Subscriber'],[(2,1,'Subscribe to a topic'),(0,1,'Publish 0.42 kW'),(1,2,'Forward reading 0017'),(1,2,'Redelivery of 0017')],'The subscriber recognises a repeated reading using an ID supplied by the publisher.'),
('webhook','Webhook delivery','A provider makes an HTTP request to a registered receiver.',
['Provider','Receiver','Durable inbox'],[(0,1,'POST event 17'),(1,2,'Store event 17'),(2,1,'Confirm commit'),(1,0,'Acknowledge delivery'),(0,1,'Possible retry · same ID')],'Verify the sender, record the delivery once and acknowledge according to the provider contract.'),
('files','Saved files and web pages','The format determines how to read a saved response.',
['Local file','Parser','Validation'],[(0,1,'CSV · read codes as text'),(1,2,'Check area and year'),(0,1,'JSON · decode records'),(1,2,'Check the annual field'),(0,1,'HTML · inspect links')],'A repeatable import starts with a saved input and an explicit check for each format.'),
('home','Home Assistant integration','Use one source of record and compare it with live notifications.',
['Home Assistant','Python collector','SQLite'],[(0,1,'WebSocket state change'),(1,0,'GET retained history'),(0,1,'Grouped entity states'),(1,2,'Commit rows and checkpoint')],'In this workflow REST history supplies the stored readings. Live events help identify gaps.')]
logo=Path('quality-checks/api-source/logo.svg').read_text().replace('width="1272" height="270"','width="246" height="52"').replace('<svg ','<svg x="0" y="0" ',1)
def render(row,variant):
 key,title,sub,actors,edges,tip=row
 w,H={'wide':(1600,540),'narrow':(440,630),'share':(1600,760),'social':(1200,630),'pinterest':(1000,1500)}[variant]
 a=[]; add=a.append
 esc=html.escape
 def rect(x,y,b,h,col,r=12):add(f'<rect x="{x}" y="{y}" width="{b}" height="{h}" rx="{r}" fill="{col}"/>')
 def text(x,y,t,z,c=N,b=False,mid=False):
  add(f'<text x="{x}" y="{y}" font-size="{z}" fill="{c}" text-anchor="{"middle" if mid else "start"}" font-weight="{700 if b else 400}">{esc(t)}</text>')
 def line(x,y,u,v,c,width=3,dash=''):
  add(f'<line x1="{x}" y1="{y}" x2="{u}" y2="{v}" stroke="{c}" stroke-width="{width}" stroke-dasharray="{dash or "none"}"/>')
 def arrow(x,y,u,c):
  line(x,y,u,y,c,4);d=1 if u>x else -1
  add(f'<path fill="{c}" d="M {u} {y} l {-15*d} -8 v 16 Z"/>')
 rect(0,0,w,H,'#ffffff',0)
 colors=[B,T,V];pales=[P,G,L]
 if key=="overview":
  small=variant in ['narrow','pinterest']
  pin=variant=='pinterest'
  headed=variant not in ['wide','narrow']
  if headed:
   rect(0,0,w,140,N,0)
   text(30,58,title,44,'white',True)
   text(30,109,'Four ways to receive a sensor update',29,'#adebdf',True)
   if not pin:
    rect(w-290,28,270,82,'white');add(f'<g transform="translate({w-278} 43)">'+logo+'</g>')
  items=[('HTTP request','Client','API','Ask for a resource','GET history','JSON response',B,P),('WebSocket','Client','Service','Keep a connection open','Subscribe','State changes',T,G),('MQTT','Publisher','Subscriber','Route messages by topic','Publish','Forward',V,L),('Webhook','Provider','Receiver','Deliver an event by HTTP','POST event','Acknowledge','#975326','#fff1de')]
  available=H-(285 if pin else 160 if headed else 0)
  step=available/(4 if small else 2)
  cw=w if small else w/2
  for i,(label,left,right,desc,msg,reply,c,pale) in enumerate(items):
   x=0 if small else i%2*cw
   y=(150 if headed else 0)+(i if small else i//2)*step
   z=step/260
   rect(x+9,y+8,cw-18,step-16,pale,14)
   text(x+24,y+46*z,label,32*z,c,True)
   text(x+24,y+81*z,desc,25*z,N)
   lx=x+cw*.15;rx=x+cw*.85
   for px,txt in [(lx,left),(rx,right)]:
    rect(px-cw*.125,y+132*z,cw*.25,56*z,c,8)
    text(px,y+168*z,txt,24*z,'white',True,True)
   if i==2:
    rect(x+cw*.405,y+132*z,cw*.19,56*z,N,8)
    text(x+cw*.5,y+168*z,'Broker',24*z,'white',True,True)
    arrow(x+cw*.28,y+160*z,x+cw*.40,c);arrow(x+cw*.60,y+160*z,x+cw*.72,c)
    text(x+cw*.34,y+121*z,msg,21*z,c,True,True);text(x+cw*.66,y+222*z,reply,21*z,c,True,True)
   else:
    arrow(x+cw*.29,y+134*z,x+cw*.71,c);arrow(x+cw*.71,y+186*z,x+cw*.29,c)
    text(x+cw*.50,y+121*z,msg,23*z,c,True,True);text(x+cw*.50,y+221*z,reply,23*z,c,True,True)
  if pin:add('<g transform="translate(40 1390)">'+logo+'</g>')
  tip='A client requests resources, a WebSocket carries updates, an MQTT broker routes messages and a webhook delivers an HTTP event.'
  actors=['Client','Service'];edges=[(0,1,'HTTP request or subscription'),(1,0,'Response or state changes')]
 elif variant in ['narrow','pinterest']:
  pin=variant=='pinterest'
  if pin:
   rect(0,0,w,199,N,0);text(45,55,'DATA ATLAS    /    TOOLS',25,'#a4f5dc',True)
   text(45,130,title,49,'white',True);text(45,176,'Message flow',26,'white')
  y=238 if pin else 10
  step=(1050 if pin else 605)/len(edges)
  for n,(s,t,label) in enumerate(edges):
   rect(12,y,w-24,step-13,pales[s],14)
   z=32 if pin else 16
   text(w*.24,y+step*.34,actors[s],z,colors[s],True,True)
   text(w*.76,y+step*.34,actors[t],z,colors[t],True,True)
   arrow(w*.42,y+step*.34-z*.35,w*.58,colors[s])
   text(w/2,y+step*.71,label,z+1,N,False,True)
   y+=step
  if pin:
   import textwrap
   for j,l in enumerate(textwrap.wrap(tip,54)):text(42,1320+38*j,l,30,N,True)
   add('<g transform="translate(40 1416)">'+logo+'</g>')
 else:
  headed=variant!='wide';social=variant=='social'
  if headed:
   rect(0,0,w,117,N,0);text(35,51,title,37 if social else 44,'white',True)
   text(35,92,sub,19 if social else 23,'#b3f1e4')
   rect(w-290,20,270,77,'white');add(f'<g transform="translate({w-278} 32)">'+logo+'</g>')
  top=139 if headed else 13
  xs=[w*.16,w*.5,w*.84];end=H-(94 if headed else 28)
  for i,name in enumerate(actors):
   rect(xs[i]-w*.136,top,w*.272,68,colors[i]);text(xs[i],top+44,name,27 if social else 32,'white',True,True)
   line(xs[i],top+68,xs[i],end,'#99b6ca',2,'8 7')
  for j,(s,t,label) in enumerate(edges):
   y=top+80+(end-top-86)*(j+.72)/len(edges)
   x,u=xs[s],xs[t];c=colors[s]
   if abs(s-t)==2:rect(w/2-10,y-45,20,52,'white',0)
   arrow(x,y,u,c)
   text((x+u)/2,y-14,label,22 if social else 27,c,True,True)
   add(f'<circle cx="{x}" cy="{y}" r="6" fill="{c}"/>')
  if headed:
   rect(26,H-75,w-52,57,G);text(w/2,H-38,tip,20 if social else 24,N,True,True)
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{H}" viewBox="0 0 {w} {H}" role="img" aria-label="{esc(title+" — "+tip)}" font-family="Liberation Sans, Arial, sans-serif"><title>{esc(title)}</title><desc>{esc(". ".join(actors[s]+" to "+actors[t]+": "+label for s,t,label in edges))}</desc>'+''.join(a)+'</svg>'
def build():
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
  page=b.new_page()
  for row in spec:
   for v in ['wide','narrow','share','social','pinterest']:
    svg=render(row,v);p=ART/(row[0]+'_'+v)
    p.with_suffix('.svg').write_text(svg)
    page.set_content('<style>body{margin:0}svg{display:block}</style>'+svg)
    bad=page.evaluate("""()=>{let b=document.querySelector('svg').getBoundingClientRect();return [...document.querySelectorAll('body>svg>text')].filter(e=>{let r=e.getBoundingClientRect();return r.left<0||r.right>b.right||r.bottom>b.bottom}).map(e=>e.textContent)}""")
    if bad:print(row[0],v,bad)
    if v in ['share','social','pinterest']:page.locator('body>svg').screenshot(path=str(p.with_suffix('.png')))
  b.close()
if __name__=='__main__':build()
