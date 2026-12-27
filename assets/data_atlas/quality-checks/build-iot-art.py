"""Generate editable landscape, narrow, standalone and social art for v263.
No remote resources. Run from the extracted package; then render with render_share.py.
"""
from pathlib import Path
import json,html,math,csv
R=Path(__file__).resolve().parents[1]
NAVY='#143850'; TEAL='#04736f'; BLUE='#205f99'; PALE='#edf4f9'; MINT='#e1f3ef'; GREY='#526e7f'; AMBER='#b97829'; EDGE='#dbe5ea'; WHITE='#fff'
logo=(R/'data-science-lu-stacked.svg').read_text()
logo=logo[logo.index('<svg'):].strip()
# Preserve the original vector logo. A nested SVG has its own viewBox.
import re
logo=re.sub(r'\bwidth="[^"]+"','width="220"',logo,count=1)
logo=re.sub(r'\bheight="[^"]+"','height="76"',logo,count=1)
def esc(s): return html.escape(str(s))
class Art:
 def __init__(self,w,h,title,alt):
  self.w,self.h=w,h;self.title=title;self.alt=alt;self.parts=[];self.spots=[]
  self.rect(0,0,w,h,'#ffffff')
 def rect(self,x,y,w,h,fill=PALE,stroke=None,r=8): self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"'+(f' stroke="{stroke}"' if stroke else '')+'/>')
 def t(self,x,y,s,size=24,color=NAVY,b=False,anchor='start'): self.parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{700 if b else 400}" text-anchor="{anchor}">{esc(s)}</text>')
 def lines(self,x,y,lines,size=24,color=NAVY,b=False,spacing=None): 
  for j,s in enumerate(lines):self.t(x,y+j*(spacing or size*1.32),s,size,color,b)
 def line(self,x,y,x2,y2,c=EDGE,w=2,dash=''):
  self.parts.append(f'<line x1="{x}" y1="{y}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="{w}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
 def circle(self,x,y,r,fill):self.parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>')
 def arrow(self,x,y,x2,y2):
  self.line(x,y,x2,y2,GREY,2.4)
  a=math.atan2(y2-y,x2-x)
  pts=[(x2,y2),(x2-9*math.cos(a-.5),y2-9*math.sin(a-.5)),(x2-9*math.cos(a+.5),y2-9*math.sin(a+.5))]
  self.parts.append('<polygon points="'+ ' '.join(f'{a:.2f},{b:.2f}' for a,b in pts)+'" fill="'+GREY+'"/>')
 def mark(self,target,x,y,w,h):
  self.spots.append(dict(target=target,left=x/self.w*100,top=y/self.h*100,width=w/self.w*100,height=h/self.h*100))
 def card(self,x,y,w,h,head,lines,accent=TEAL,size=23,headsize=28,target=None):
  self.rect(x,y,w,h,PALE,EDGE,8);self.rect(x,y,w, max(headsize*1.75,34),accent,None,8)
  self.t(x+13,y+headsize*1.25,head,headsize,WHITE,True)
  self.lines(x+13,y+headsize*1.75+size*1.27,lines,size,spacing=size*1.38)
  if target:self.mark(target,x,y,w,h)
 def banner(self,x,y,w,h,lines,size=24):
  self.rect(x,y,w,h,MINT);self.rect(x,y,5,h,TEAL);self.lines(x+15,y+size*1.34,lines,size,b=True)
 def header(self,title,sub,kind):
  h=95 if kind=='social' else 132 if kind=='pin' else 128
  self.rect(0,0,self.w,h,NAVY,None,10)
  fs=34 if kind=='social' else 40 if kind=='pin' else 42
  self.t(22,fs+8,title,fs,WHITE,True);self.t(22,h-14,sub,22 if kind!='share' else 28,'#a5e8e1')
  # The original stacked logo is nested in an independently sized white panel.
  bw,bh=240,h-20;bx=self.w-bw-14
  self.rect(bx,10,bw,bh,WHITE,None,9)
  raw=(R/'data-science-lu-horizontal.svg').read_text()
  raw=raw[raw.index('<svg'):].strip()
  # Transform the original logo's root viewport, retaining all paths and definitions.
  raw=re.sub(r'\bwidth="[^"]+"','width="220"',raw,count=1)
  raw=re.sub(r'\bheight="[^"]+"','height="64"',raw,count=1)
  self.parts.append(f'<g transform="translate({bx+10} {10+(bh-64)/2})">{raw}</g>')
  return h+12
 def render(self):return f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" role="img" aria-label="{esc(self.alt)}" font-family="Liberation Sans,Arial,sans-serif"><title>{esc(self.title)}</title><desc>{esc(self.alt)}</desc>'+''.join(self.parts)+'</svg>\n'
def save(art,path):(R/path).write_text(art.render(),encoding='utf-8')
def boxrel(art):return {'width':art.w,'height':art.h,'hotspots':art.spots}

SENSOR_ALT='A measurement flows from a connected device through acquisition and normalisation to analysis. Power is a rate, energy a cumulative counter, temperature a level and an alarm an event. In an illustrative 20-minute trace, five-minute sampling misses a 2.40 kW peak.'
INTEGRATE_ALT='Home Assistant and openHAB expose state and history; MQTT publishes messages. Pull history or subscribe to changes, retain source identity and timestamp, convert 420 W to 0.42 kW and store in analytical files or databases.'
STUDY_ALT='For one simulated UTC hour, meter readings of 1204.50 and 1205.41 kWh give 0.91 kWh; join 1.5 degrees Celsius and 0.24 euro per kWh for the same hour, giving 0.22 euro variable cost. Missing the 18:00 boundary leaves two hour allocations unknown.'
TOOLS_ALT='Seven tools areas: Python, SQL, DuckDB, JavaScript visualisation, Git, publishing and sensor integration, with a link to the tool directory.'
titles={'sensor_iot_data':'Sensor and IoT Data','integrating_sensor_data':'Integrating Sensor Data','smart_building_study':'Smart Building Analytics','tools-overview':'Tools'}
subs={'sensor_iot_data':'From physical measurements to data','integrating_sensor_data':'Extract, normalise and retain observations','smart_building_study':'One building, one UTC hour','tools-overview':'From data acquisition to a published report'}
alts={'sensor_iot_data':SENSOR_ALT,'integrating_sensor_data':INTEGRATE_ALT,'smart_building_study':STUDY_ALT,'tools-overview':TOOLS_ALT}
# Native diagrams at reader scale. Landscape visual teaches a mechanism; narrow view reflows it.
def sensor(a,y,narrow=False,compact=False):
 w=a.w
 if narrow:
  x=12;cw=w-24;fs=14;hs=17
  a.banner(x,y,cw,62,['A sensor observation needs a source,','time, unit and quality.'],fs);y+=74
  items=[('Physical sources',['Meter · temperature · water meter','Levels, rates, counters and events.'],NAVY,'planning_data_collection'),('Acquisition',['Periodic sampling or state changes','Platform API or direct messaging.'],BLUE,'integrating_sensor_data'),('Normalised record',['grid_power  |  06:00 UTC','0.42 kW  |  valid'],TEAL,'data_quality_integration_harmonization'),('Analysis',['Monitoring, statistics and forecasts','Preserve the observation grain.'], '#53689a','time_series_preparation')]
  for i,(h,ls,c,t) in enumerate(items):
   a.card(x,y,cw,94,h,ls,c,fs,hs,t)
   if i<3:a.arrow(w/2,y+97,w/2,y+113)
   y+=116
  # use remaining space for sampled point comparison
  a.t(x,y+3,'Sampling: a short peak disappears',17,NAVY,True);y+=14
  power_chart(a,x+7,y,cw-14,155,fs=11)
  a.banner(x,y+163,cw,60,['Illustrative peak: 2.40 kW at 1 min','Five-minute sampling: 0.80 kW'],13)
 else:
  x=18;cw=(w-36-3*30)/4
  a.banner(x,y,w-36,60,['A measurement becomes useful data when its source, time, unit and quality are known.'], 25 if w>=1400 else 21);y+=74
  items=[('Physical sources',['Power · temperature','Water flow · events'],NAVY,'planning_data_collection'),('Acquisition',['Periodic sampling','State changes / events'],BLUE,'integrating_sensor_data'),('Analytical records',['grid_power, 06:00 UTC','0.42 kW · valid'],TEAL,'data_quality_integration_harmonization'),('Analysis',['Monitoring, statistics','Forecasts and anomalies'],'#53689a','time_series_preparation')]
  for i,(h,ls,c,t) in enumerate(items):
   bx=x+i*(cw+30)
   a.card(bx,y,cw,146,h,ls,c,22 if w>=1400 else 17,26 if w>=1400 else 21,t)
   if i<3:a.arrow(bx+cw+3,y+77,bx+cw+25,y+77)
  y+=163
  a.t(x,y+25,'Sampling: a short power peak disappears',26 if w>=1400 else 22,NAVY,True)
  power_chart(a,x+5,y+32,w*.64-20,210 if w>=1400 else 176,fs=17 if w>=1400 else 14)
  bx=w*.68
  a.card(bx,y+49,w-bx-18,175 if w>=1400 else 160,'Illustrative result',['1-minute maximum: 2.40 kW','5-minute maximum: 0.80 kW','Missing detail cannot be recovered.'],TEAL,21 if w>=1400 else 17,24 if w>=1400 else 20)
def power_chart(a,x,y,w,h,fs=14):
 data=[float(r['power_kw']) for r in csv.DictReader((R/'sample_data/iot/power_minute.csv').open())]
 l=x+fs*2.7;r=x+w-fs*1.6;bot=y+h-fs*1.8;top=y+fs*1.7
 X=lambda i:l+i*(r-l)/20;Y=lambda v:bot-v*(bot-top)/2.5
 a.t(l,y+fs,'Power (kW)',fs,GREY)
 for val in [0,1,2]:
  a.line(l,Y(val),r,Y(val),EDGE,1);a.t(l-7,Y(val)+fs*.36,val,fs,GREY,False,'end')
 for i in [0,5,10,15,20]:a.t(X(i),bot+fs*1.25,f'06:{i:02}',fs,GREY,False,'middle')
 pts=' '.join(f'{X(i):.2f},{Y(v):.2f}' for i,v in enumerate(data))
 a.parts.append(f'<polyline points="{pts}" fill="none" stroke="#90a5b4" stroke-width="2.5" stroke-dasharray="5 3"/>')
 pts=' '.join(f'{X(i):.2f},{Y(data[i]):.2f}' for i in range(0,21,5))
 a.parts.append(f'<polyline points="{pts}" fill="none" stroke="{TEAL}" stroke-width="3"/>')
 for i in range(0,21,5):a.circle(X(i),Y(data[i]),3.3,TEAL)
 a.t(X(7)+4,Y(2.4)-3,'2.40',fs,AMBER,True)
def integrating(a,y,narrow=False,compact=False):
 w=a.w
 if narrow:
  x=12;cw=w-24;fs=14;hs=17
  a.banner(x,y,cw,62,['Pull the available history; subscribe','to new changes.'],fs);y+=74
  a.card(x,y,cw,128,'Source',['Home Assistant / openHAB','REST history or current state','MQTT topics and payloads'],NAVY,fs,hs,'web_api_data_import');y+=146
  a.card(x,y,cw,128,'Collect',['Pull: bounded history and checkpoints','Push: changes and arrival time','Reconcile disconnects and retries'],BLUE,fs,hs,'batch_streaming_incremental_processing');y+=146
  a.card(x,y,cw,141,'Normalise',['Source: state "420", unit W','Stable ID: grid_power','Time: 06:00 UTC, state updated','Value: 0.42 kW · valid'],TEAL,fs,hs,'data_quality_integration_harmonization');y+=159
  a.card(x,y,cw,110,'Store and analyse',['Time-series or SQL database','Parquet snapshot → DuckDB / Pandas'], '#53689a',fs,hs,'data_structures_storage_formats')
  for yy in [y-159-146-146-9,y-159-146-9,y-9]:a.arrow(w/2,yy-5,w/2,yy+5)
  a.banner(x,y+123,cw,64,['A broker transports messages.','It is not a historical archive.'],13)
 else:
  x=18;cw=(w-36-3*30)/4;fs=22 if w>=1400 else 17;hs=27 if w>=1400 else 21
  a.banner(x,y,w-36,60,['Recover available past observations, then capture new events and retain source provenance.'],25 if w>=1400 else 21);y+=74
  items=[('Source',['Home Assistant','openHAB persistence','MQTT messages'],NAVY,'web_api_data_import'),('Collect',['REST: bounded history','WebSocket: changes','MQTT: subscription'],BLUE,'batch_streaming_incremental_processing'),('Normalise',['Stable ID + UTC time','420 W → 0.42 kW','Quality and time kind'],TEAL,'data_quality_integration_harmonization'),('Retain',['Time-series / SQL store','Parquet snapshot','Pandas / DuckDB'],'#53689a','data_structures_storage_formats')]
  for i,(h,ls,c,t) in enumerate(items):
   bx=x+i*(cw+30);a.card(bx,y,cw,172,h,ls,c,fs,hs,t)
   if i<3:a.arrow(bx+cw+3,y+86,bx+cw+25,y+86)
  y+=190
  a.card(x,y,(w-54)/2,155,'Source payload',['entity_id: sensor.grid_power','state: "420"  |  attributes.unit: W','last_updated: 06:00 UTC'],NAVY,fs,hs)
  a.card(x+(w-54)/2+18,y,(w-54)/2,155,'Common observation',['sensor_id: grid_power','value: 0.42  |  unit: kW  |  valid','time_kind: state_updated'],TEAL,fs,hs)
  a.banner(x,y+169,w-36,50,['Keep the raw record. MQTT routes messages; a separate store is needed for history.'],21 if w>=1400 else 17)
def building(a,y,narrow=False,compact=False):
 w=a.w
 if narrow:
  x=12;cw=w-24;fs=14;hs=17
  a.banner(x,y,cw,62,['Join one building and one UTC hour.','Calculate energy before joining.'],fs);y+=75
  for h,lines,c in [('Meter counter',['08:00  1204.50 kWh','09:00  1205.41 kWh'],NAVY),('Weather API',['08:00  1.5 °C','Temperature at interval start'],BLUE),('Tariff',['08:00  €0.24 / kWh','Price effective for the hour'],TEAL)]:
   a.card(x,y,cw,103,h,lines,c,fs,hs);y+=116
  a.banner(x,y,cw,99,['[08:00, 09:00) UTC','Import = 0.91 kWh','Cost = €0.22 (rounded)'],fs);y+=113
  a.card(x,y,cw,120,'Missing boundary',['Missing 18:00 → 2 unknown intervals.','Daily meter total: 19.46 kWh.','Exact cost across gap is unknown.'],AMBER,fs,hs)
 else:
  x=18;cw=(w-36-2*18)/3;fs=23 if w>=1400 else 18;hs=28 if w>=1400 else 22
  a.banner(x,y,w-36,60,['One building, one UTC hour: subtract consecutive counter readings, then join weather and tariff.'],25 if w>=1400 else 20);y+=74
  for i,(h,ls,c) in enumerate([('Meter counter',['08:00   1204.50 kWh','09:00   1205.41 kWh'],NAVY),('Weather API',['08:00   1.5 °C','Temperature at interval start'],BLUE),('Tariff',['08:00    €0.24 / kWh','Price effective for the hour'],TEAL)]):
   a.card(x+i*(cw+18),y,cw,144,h,ls,c,fs,hs)
   a.arrow(x+i*(cw+18)+cw/2,y+148,x+i*(cw+18)+cw/2,y+163)
  y+=168
  a.banner(x,y,w-36,82,['Joined interval [08:00, 09:00) UTC: 0.91 kWh · 1.5 °C · €0.24/kWh','Variable energy cost: €0.22 (rounded).'],fs);y+=94
  a.card(x,y,w-36,126,'Missing 18:00 counter reading',['Two unknown hourly allocations, but daily import is still 19.46 kWh.','A tariff change at 18:00 prevents exact cost allocation across the gap.'],AMBER,fs,hs)
TOOL_ROWS=[
 ('Python',['Group by region','df.groupby(“region”)'],'python-overview',BLUE),
 ('SQL',['Filter records','WHERE year = 2026'],'sql-overview',TEAL),
 ('DuckDB',['Query a file in place','read_parquet(…)'],'duckdb','#654e93'),
 ('JavaScript',['Update an interactive chart','D3.js · Chart.js · Plotly.js'],'javascript_visualisation',BLUE),
 ('Git',['Save a code revision','git commit'],'git-overview','#654e93'),
 ('Publishing',['Render a report','Quarto · HTML'],'publishing-overview',TEAL),
 ('Sensor data integration',['Collect and normalise measurements','API · MQTT · state history'],'integrating_sensor_data',NAVY)]
def tools(a,y,narrow=False,compact=False):
 w=a.w
 if narrow:
  x=12;cw=w-24
  for h,ls,t,c in TOOL_ROWS:
   a.card(x,y,cw,98,h,ls,c,14,17,t);y+=109
  a.banner(x,y,cw,44,['Tool directory · compare platforms'],14);a.mark('other-tools',x,y,cw,44)
 else:
  x=18;cw=(w-36-3*12)/4;fs=22 if w>=1400 else 16;hs=26 if w>=1400 else 20
  for i,(h,ls,t,c) in enumerate(TOOL_ROWS):
   row=i//4;col=i%4;bx=x+col*(cw+12);by=y+row*155
   ww=cw if i!=6 else cw*2+12
   a.card(bx,by,ww,142,h,ls,c,fs,hs,t)
  a.banner(x,y+310,w-36,50,['Tool directory · compare platforms, applications and licences'],fs);a.mark('other-tools',x,y+310,w-36,50)
DRAW={'sensor_iot_data':sensor,'integrating_sensor_data':integrating,'smart_building_study':building,'tools-overview':tools}
PATHS={'sensor_iot_data':'data-preparation-graphs/sensor_iot_data.svg','integrating_sensor_data':'tools-graphs/integrating_sensor_data.svg','smart_building_study':'studies/smart-building/overview.svg','tools-overview':'tools-graphs/tools-overview.svg'}
dims={'sensor_iot_data':(1600,545,400,810),'integrating_sensor_data':(1600,535,400,727),'smart_building_study':(1600,487,400,680),'tools-overview':(1600,385,400,825)}
# Standalone art uses the landscape body (with an independent branded header).
def generate():
 meta={}
 for key,draw in DRAW.items():
  if key=="smart_building_study":continue  # Retired in v287
  w,h,pw,ph=dims[key];title,alt=titles[key],alts[key];path=PATHS[key]
  a=Art(w,h,title,alt);draw(a,12);save(a,path)
  b=Art(pw,ph,title,alt);draw(b,12,True)
  pp='portrait/'+key+'.svg';save(b,pp)
  share_path='sharable-infographs/'+path if key!='smart_building_study' else 'studies/smart-building/download.svg'
  (R/share_path).parent.mkdir(parents=True,exist_ok=True)
  c=Art(w,h+140,title,alt);draw(c,c.header(title,subs[key],'share'));save(c,share_path)
  # Social layout recomposes to wide, phone pin reflows the narrow diagram into its own canvas.
  social=Art(1200,630,title,alt);yy=social.header(title,subs[key],'social');draw(social,yy,False,True)
  save(social,'sharing-artwork/'+key+'_social.svg')
  pin=Art(1000,1500,title,alt);yy=pin.header(title,subs[key],'pin')
  # Separate Pin composition: narrow teaching cards scaled to fit a 1000x1500 panel.
  # Use a 520-wide logical canvas to retain larger labels in the phone image.
  content=Art(400,ph,title,alt);draw(content,12,True)
  scale=min(940/400, (1500-yy-40)/ph); tx=(1000-400*scale)/2
  pin.parts.append(f'<g transform="translate({tx:.2f} {yy+6}) scale({scale:.4f})">'+''.join(content.parts[1:])+'</g>')
  save(pin,'sharing-artwork/'+key+'_pinterest.svg')
  meta[key]={**boxrel(a),'portrait':{**boxrel(b),'path':pp,'name':title,'wide':[],'image_alt':alt},'path':path,'share_path':share_path,'png_path':'png/'+key+'.png','map_links':[x['target'] for x in a.spots],'image_alt':alt}
 return meta
if __name__=='__main__':
 print(json.dumps(generate(),indent=2))
