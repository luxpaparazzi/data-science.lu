"""Reconstruct the browser inputs from Atlas files with pandas, NumPy and PyArrow."""
import pandas as pd,numpy as np,sqlite3,sys,hashlib,math,re,json,os,xml.etree.ElementTree as ET
from pathlib import Path as P
root=P(__file__).resolve().parents[1];s=root/'sample_data';l=root/'Demo-Luxembourg-Population'
pop='Luxembourg';hc='Health & clinics';shop='Commerce';home='Energy & sensors';sport='Wearables';other='Learning examples';perf='Benchmarks';texts='Language models'
datasets=[];seen={}
def src(p):return str(p.relative_to(root)) if isinstance(p,P) else p
def label(name):return name.replace('_',' ').replace('-',' ').capitalize()
def add(group,title,f,source,x='',y='',note=''):
 f=pd.DataFrame(f).reset_index(drop=True)
 if f.empty: print('empty',title);return
 f.columns=[re.sub('[^0-9A-Za-z_]+','_',str(k)).strip('_') or 'field' for k in f]
 labels=[]
 for col in f.columns:
  while col.lower() in [k.lower() for k in labels]:col+='_label'
  labels.append(col)
 f.columns=labels
 for c in f:
  if f[c].dtype=='object':
   f[c]=f[c].map(lambda v:json.dumps(v,ensure_ascii=False) if isinstance(v,(list,dict,np.ndarray)) else v)
 key=hashlib.sha256(f.to_json(orient='records').encode()).hexdigest()
 if key in seen:seen[key]['source']+=' · '+src(source);return
 nums=[]
 for c in f:
  v=f[c]
  if not pd.api.types.is_bool_dtype(v) and pd.api.types.is_numeric_dtype(v) and not re.search(r'(^id$|_id$|^code$|year|^yr$|^month$|time_period|date_key|^CANTON$|^ward_b$|^returned$)',c,re.I) and not v.isna().all():
   nums.append(c)
  else:f[c]=v.map(lambda a:None if pd.isna(a) else str(a))
 options=[k for k in f if k not in nums and f[k].notna().all() and f[k].nunique()<=32 and f[k].nunique()>1]
 if not x:x=next((k for k in ['canton','clinic','region','ward','year','month','action','product','product_id','sport','source','mode','name','type'] if k in options),options[0] if options else '')
 if not x:
  if len(f)<=32:
   x=next((c for c in f if c not in nums and f[c].notna().all() and f[c].nunique()==len(f)),None)
  if not x:
   x='Row_band';size=max(1,math.ceil(len(f)/10))
   f[x]=[str(i+1) if size==1 else f'{i//size*size+1:04}–{min(len(f),(i//size+1)*size):04}' for i in range(len(f))]
 if f[x].isna().any():f[x]=f[x].fillna('Missing')
 if not y:y=next((k for k in ['residents','revenue','visits','units','distance_km','import_kwh','amount','population','minutes','days','climb_m','gain','total_minutes'] if k in nums),'Records')
 if y=='Records': f[y]=1;nums.append(y)
 assert y in nums,(title,y,nums)
 rows=json.loads(f.to_json(orient='records',double_precision=14))
 ref={}
 for row in rows:
  k=str(row[x]);ref[k]=ref.get(k,0)+(row[y] or 0)
 d=dict(group=group,title=title,source=src(source),note=note,x=x,y=y,rows=rows,nums=nums,ref=ref)
 datasets.append(d);seen[key]=d
a=pd.read_csv(s/'population_annual.csv',dtype={'code':str})
add(pop,'Population · 2026',a[a.year==2026],s/'population_annual.csv','canton','residents','100 municipalities on 1 January 2026.')
add(pop,'Population · 2011–2026',a,s/'population_annual.csv','year','residents','One row per municipality and year. Compare annual totals separately.')
add(pop,'Population change · 2011–2026',a[a.year==2026].merge(a[a.year==2011][['code','residents']],on='code',suffixes=('_2026','_2011')).assign(change=lambda f:f.residents_2026-f.residents_2011),s/'population_annual.csv','canton','change','Joined by municipality code. Change is the 2026 count minus the 2011 count.')
f=pd.read_csv(s/'shop_sales_fact.csv').merge(pd.read_csv(s/'shop_product.csv'),on='product_id');f['margin']=f.revenue-f.line_cost
add(shop,'Product revenue and margin',f,'sample_data/shop_sales_fact.csv + shop_product.csv','product','revenue','Joined on product ID. Margin equals revenue less line cost.')
f=pd.read_csv(s/'wearables/sessions.csv');f['Month']=f.date.str[:7]
add(sport,'Running distance by month',f,s/'wearables/sessions.csv','Month','distance_km','Month extracted from session date.')
def group(p):
 n=src(p).lower()
 if 'wearables' in n:return sport
 if 'iot' in n or 'weather' in n or 'mqtt' in n:return home
 if 'benchmark' in n or 'browser_results' in n:return perf
 if any(k in n for k in ['clinic','patient','discharge','hospital','ml_']):return hc
 if any(k in n for k in ['shop','sales','studio']):return shop
 if any(k in n for k in ['population','density','quarto','rows.json','geojson']):return pop
 return other
# The full walkthrough has its own export with wider integer storage.
# Verify every value and keep the original dataset URL indices unchanged.
# Project downloads are separate from the self-service BI selector. Check their
# integrity independently and retain the full comparison for every demo input.
project_files = {s/'density.csv', *(s/'weather'/name for name in
    ('findel_daily.csv','asta_oct.csv','weather.sqlite','weather_response.json'))}
assert all(path.is_file() for path in project_files)
pd.testing.assert_frame_equal(pd.read_csv(s/'density.csv'),pd.read_csv(l/'data/density/validation.csv'),check_exact=True)
with sqlite3.connect((s/'weather/weather.sqlite').as_uri()+'?mode=ro', uri=True) as weather:
 for table in ('findel_daily','asta_oct'):
  rows=pd.read_sql_query('select * from '+table,weather)
  assert len(rows)>0 and not rows.duplicated().any()
  pd.testing.assert_frame_equal(rows,pd.read_csv(s/'weather'/(table+'.csv')),check_dtype=False,rtol=1e-12,atol=1e-12)
assert json.loads((s/'weather/weather_response.json').read_text())['hourly']==json.loads((s/'web_api/data/weather_response.json').read_text())['hourly']
canonical=l/'municipalities.parquet'
walkthrough=l/'lifecycle/municipalities.parquet'
pd.testing.assert_frame_equal(pd.read_parquet(canonical),pd.read_parquet(walkthrough),
                              check_dtype=False,check_exact=True)
# Application bundles are separate sources. Check their files independently
# without renumbering the saved Data Exploration Tools dataset keys.
apps=s/'browser-applications'
flow=apps/'flowmap-data'
flows=pd.read_csv(flow/'flows.csv')
locs=pd.read_csv(flow/'locations.csv')
assert len(locs)==72 and locs.id.is_unique and len(flows)==71
assert set(flows.origin)|set(flows.dest) <= set(locs.id)
assert (flows['count']>0).all()
assert len(pd.read_csv(flow/'residence_areas_2025.csv'))==78
assert len(pd.read_csv(flow/'resident_shares_2021.csv'))==102
pd.testing.assert_frame_equal(pd.read_csv(apps/'source/full.csv'),pd.read_csv(s/'population_annual.csv'))
pkg=json.loads((apps/'source/package.json').read_text())
lock=json.loads((apps/'source/package-lock.json').read_text())
assert pkg['dependencies']==lock['packages']['']['dependencies']
for path in sorted([*s.rglob('*.csv'),*s.rglob('*.parquet'),*l.rglob('*.csv'),*l.rglob('*.parquet'),root/'browser-labs/population/population.csv']):
 if path.is_relative_to(apps):continue
 if path==walkthrough or path in project_files:continue
 f=pd.read_parquet(path) if path.suffix=='.parquet' else pd.read_csv(path,dtype={'code':str,'CANTON':str,'LAU2':str},keep_default_na=False,na_values=[''])
 title={'data':'Patient stays' if 'web_api' not in str(path) else 'Meter reading','luxembourg_population':'STATEC · historical observations','DF_X010':'STATEC · territorial divisions','DF_X020':'STATEC · population density','facts':'Density · source facts','validation':'Density · validation','medians':'Wearable storage medians','population':'Population · wide table','recording':'Running · per-sample readings','power_minute':'Power · minute readings','source':'Source records','meter_missing':'Meter · missing reading','ml_discharges':'Readmissions · simulated'}.get(path.stem,label(path.stem))
 if path.name=='population_annual.csv':continue
 if path.stem=='recording':f['Minute']=(f.elapsed_s//60).astype(int).astype(str)
 x,y={'clinic_visits':('clinic','Records'),'ml_discharges':('returned','Records'),'recording':('Minute','Records'),'discharges':('ward','Records'),'hourly_features':('Day','import_kwh'),'scored_test':('Day','import_kwh'),'backtest':('year','observed'),'municipalities':('canton','change')}.get(path.stem,('',''))
 if path.stem=='recording': f['Minute']='Minute '+f.Minute.str.zfill(2)
 if path.stem in ('DF_X020','luxembourg_population'):x='TIME_PERIOD'
 if path.stem=='municipalities':
  f=f.merge(a[a.year==2026][['code','canton']],on='code');title='Municipality change · latest year'
 if path.stem=='hourly_features':title+=' · '+path.suffix[1:].upper()
 if path.stem in ('meter','meter_missing'):f['Hour']=f.timestamp.str.slice(11,16);x='Hour';y='meter_kwh'
 if path.stem=='power_minute':y='power_kw'
 if path.stem=='weather':x='hour';y='temp_c'
 if path.stem=='tariff':x='hour';y='eur_per_kwh'
 if path.stem=='discharges':x='ward'
 if x=='Day':f['Day']=f.hour.astype(str).str[:10]
 if x and x not in f:x=''
 if x and x in f and pd.api.types.is_numeric_dtype(f[x]):f[x]=f[x].astype(str)
 add(group(path),title,f,path,x,y,'Canton added from population_annual.csv by municipality code.' if path.stem=='municipalities' else '')
for path in sorted(s.rglob('*.jsonl')):
 add(perf,'Wearable trials · '+path.stem,pd.read_json(path,lines=True),path,'mode','Records')
for path in sorted(s.rglob('*.sqlite')):
 if path in project_files:continue
 con=sqlite3.connect(path)
 for (tab,) in con.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'"):
  f=pd.read_sql_query(f'SELECT * FROM "{tab}"',con)
  add(group(path),label(path.stem)+' · '+tab.replace('_',' '),f,src(path)+' / '+tab)
 con.close()
for path in sorted([*s.rglob('*.json'),*l.glob('data/rows.json')]):
 if path.is_relative_to(apps):continue
 j=json.loads(path.read_text())
 if path.name=='model_metadata.json' or path in project_files:continue
 if path.name=='checked.json':j=[dict(year=y,canton=c,residents=n) for y,t in j.items() for c,n in t.items()]
 if path.stem in ('api_fixtures','workflow_responses','runtime_trials'):
  for nm,obj in j.items():
   add(sport,label(path.stem)+' · '+nm,pd.json_normalize(obj),src(path)+' / '+nm,note='Nested records flattened. Inner arrays are shown as text.')
  continue
 if path.stem=='weather_response':j=j['hourly']
 if isinstance(j,dict) and 'results' in j:j=j['results']
 if isinstance(j,list) and j and isinstance(j[0],list):j=j[0]
 if path.stem=='storage_benchmark':j=[dict(format=k,bytes=v) for k,v in j['sizes_bytes'].items()]
 f=pd.DataFrame(j) if path.stem=='weather_response' else pd.json_normalize(j)
 add(group(path),label(path.stem)+' · JSON',f,path,note='JSON fields flattened for tabular analysis.')
for path in [s/'municipal_boundaries.geojson',l/'data/communes4326.geojson']:
 g=json.loads(path.read_text());add(pop,'Boundary attributes · '+path.stem,[dict(**r['properties'],geometry_type=r['geometry']['type']) for r in g['features']],path,note='Attributes and geometry type only. Polygon coordinates are excluded.')
path=l/'data/density/areas.json';add(pop,'Municipal areas',[dict(code=k,area_km2=v) for k,v in json.loads(path.read_text()).items()],path)
path=s/'lustat_population.xml';add(pop,'STATEC · XML extract',[dict(year=i.find('{*}ObsDimension').attrib['value'],residents=int(i.find('{*}ObsValue').attrib['value'])) for i in ET.parse(path).findall('.//{*}Obs')],path,'year','residents')
path=s/'wearables/example_activity.tcx';add(sport,'Activity · TCX track points',[{e.tag.split('}')[-1]:e.text for e in pt.iter() if e.text and e.text.strip()} for pt in ET.parse(path).findall('.//{*}Trackpoint')],path)
for path in [s/n for n in ('qwen_roles.npz','qwen_next_tokens.npz','distilbert_roles.npz')]:
 z=np.load(path)
 if 'words' in z:
  add(texts,label(path.stem),dict(word=z['words'].astype(str),role=z['Y'].astype(str),length=np.linalg.norm(z['X'],axis=1)),path,'role','Records','One row per token with the embedding norm. Full vector dimensions omitted.')
 else:
  top=z['logits'].argsort()[-50:][::-1];add(texts,'Qwen · next token scores',dict(token_id=top,logit=z['logits'][top]),path,note='Top 50 candidate logits by score, without decoding.')
for path in [l/'ds/summary.json',l/'ds/density_results.json']:
 for k,v in json.loads(path.read_text()).items():
  if isinstance(v,list) and isinstance(v[0],dict):f=pd.json_normalize(v)
  elif isinstance(v,dict) and isinstance(next(iter(v.values())),dict):f=pd.json_normalize([dict(item=i,**q) for i,q in v.items()])
  elif isinstance(v,dict):f=pd.DataFrame([{'item':i,'value':str(q)} for i,q in v.items()])
  else:continue
  add(pop,label(path.stem)+' · '+k,f,src(path)+' / '+k)
bench=[];prep=[]
for path in sorted(l.glob('trial*.json')):
 t=json.loads(path.read_text())
 for e in t['cases']:
  for r in e['times']:bench.append(dict(r,trial=path.stem,volume=e['n'],workload=e['kind']))
 for r in t['prep']:prep.append(dict(r,trial=path.stem))
add(perf,'Population · query trials',bench,'Demo-Luxembourg-Population/trial1–4.json','workload','Records')
add(perf,'Population · preparation trials',prep,'Demo-Luxembourg-Population/trial1–4.json','trial','Records')

import gzip,base64
p=root/'demos/self-service-bi/assets/tables.js'
prepared=json.loads(gzip.decompress(base64.b64decode(p.read_text().split('="',1)[1][:-2])))
assert len(prepared)==len(datasets)
for i,(a,b) in enumerate(zip(datasets,prepared)):
 origin=b.pop('origin')
 assert origin and (not b['source'].startswith('sample_data/iot/') or 'ictional' in origin)
 checks=b.pop('checks')
 assert checks==[len(a['ref'])]*3
 assert a==b,(i,a['title'],[k for k in a if a[k]!=b[k]])
print('Verified',len(datasets),'tables and',sum(len(t['rows']) for t in datasets),'rows including projections.')
