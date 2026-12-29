from shapely.geometry import shape
from shapely.ops import unary_union
import csv,re,json
from pathlib import Path as P
regions={'Rheinland-Pfalz':'DE','Saarland':'DE','Wallonie':'BE','DG Belgien':'BE','Lorraine (Grand Est)':'FR','Grand Est':'FR'}
def pos(x,y):return round((x-2.65)*115,1),round((51.12-y)*176,1)
def path(g):
 g=g.buffer(0).simplify(.009)
 return ''.join('M'+' '.join('%s,%s'%pos(x,y) for x,y in a.exterior.coords)+'Z' for a in (g.geoms if hasattr(g,'geoms') else [g]))
areas=[]
for f in json.load(open('commuter.geojson'))['features']:
 p=f['properties'];g=shape(f['geometry']);point=g.representative_point();c=regions[p['region']]
 areas.append(dict(id=c+str(p['objectid']).zfill(3),country=c,name=p['name'],region=p['region'],count=int(p['commuters_2025']),lat=round(point.y,6),lng=round(point.x,6),pt=pos(point.x,point.y),path=path(g)))
areas.sort(key=lambda x:-x['count'])
lu=unary_union([shape(f['geometry']).buffer(0) for f in json.load(open('../work/m.json'))['features']])
pt=lu.centroid
assert lu.contains(pt)
target=dict(id='LU_ALL',name='Luxembourg (country)',lat=round(pt.y,6),lng=round(pt.x,6),pt=pos(pt.x,pt.y),path=path(lu))
def write(file,rows):
 with open('flowdata/'+file+'.csv','w',encoding='utf-8',newline='') as f:csv.writer(f).writerows(rows)
positive=[r for r in areas if r['count']]
write('locations',[['id','name','lat','lng']]+[[r['id'],r['name']+' ('+r['country']+')',r['lat'],r['lng']] for r in positive]+[[target['id'],target['name'],target['lat'],target['lng']]])
write('flows',[['origin','dest','count']]+[[r['id'],'LU_ALL',r['count']] for r in positive])
write('residence_areas_2025',[['id','area','region','country','commuters_2025']]+[[r['id'],r['name'],r['region'],r['country'],r['count']] for r in areas])
a=re.findall(r'^ *([^\n%]+?) +([0-9]+) +((?:\d+% +){6}\d+%)',open('census').read().split('Table 2.')[-1],re.M)[:-1]
domestic=[[k.title(),int(n),*[int(p.strip('%')) for p in v.split()]] for k,n,v in a]
print(len(domestic),sum(r[1] for r in domestic),sum(r['count'] for r in positive),pt)
assert len(domestic)==102 and len(positive)==71
write('resident_shares_2021',[['residence_municipality','respondents','within_municipality_pct','centre_pct','south_pct','nordstad_pct','mersch_pct','wiltz_pct','other_pct']]+domestic)
doc=json.dumps([areas,target,domestic],ensure_ascii=False)
P('data.js').write_text('const [areas,lu,residents]='+doc)
s=P('base').read_text().replace('SQLRooms · Luxembourg Population','Luxembourg commuting').replace('#rooms','#mobility')
s+=P('mobility').read_text().replace('INJECT',P('data.js').read_text()+'\nconst locCsv='+json.dumps(P('flowdata/locations.csv').read_text())+',flowCsv='+json.dumps(P('flowdata/flows.csv').read_text()))
P('commuting.html').write_text(s)
