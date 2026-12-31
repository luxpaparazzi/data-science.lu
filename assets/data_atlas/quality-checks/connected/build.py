from combine_v3 import *
from collections import Counter
import os
nav.select_one('.atlas-sidebar-header h1 a')['href']='#overview'
trans={'desk-sensor':'sensors','s45':'batch_streaming_incremental_processing','desk-api':'api','desk-time':'polling','api-weather-live':'code-api-weather-live','sensor_iot_data':'sensors','s34':'sensors','sensor-pipeline-ha-rest':'code-sensor-pipeline-ha-rest','api-rest-code':'code-api-rest','s40':live+'data-atlas/time_series_preparation/','time_series_preparation':live+'data-atlas/time_series_preparation/'}
keys=set(x['id'] for x in full.select('[id]'))
for el in full.select('details.moreArt'):
 other=el.find_next_sibling('details')
 if other and 'moreArt' in other.get('class',[]) and other.summary.get_text(strip=True)==el.summary.get_text(strip=True):
  other.summary.decompose()
  for child in list(other.contents):el.append(child.extract())
  other.decompose()
for img in full.select('img[loading]'):img.attrs.pop('loading')
for a in full.select('a[href]'):
 h=a['href'];label=a.get_text(' ',strip=True)
 if h.startswith('#'):
  k=h[1:];dest={'api-topics':'mqtt','api-events':'websocket','api-weather':'api'}.get(k,trans.get(k,k))
  if k=='web_api_data_import':
   dest={'MQTT':'mqtt','subscribe':'mqtt','WebSocket':'websocket','Web & API Data Import':'overview'}.get(label,'http')
  if dest.startswith('https:'):h=dest
  else:
   if dest not in keys:print('invalid',label,dest)
   h='#'+dest
 elif h.startswith(live):
  sub=h.split('/data-atlas/')[-1].strip('/').split('/')[0]
  sub={'web_api_data_import':'overview','import_sdmx':'sdmx'}.get(sub,sub)
  if sub in P:h='#'+sub
 a['href']=h
 if h.startswith(('https:','http:')):
  a['target']='_blank';a['rel']='noopener'
  if '↗' not in label and not a.find_parent('svg'):
   a['aria-label']=label+' (opens online)'
   a.append(parse('<svg aria-hidden="true" class="extIcon" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 13 13 3M5 3h8v8"/></svg>'))
 else:
  a.attrs.pop('target',None)
for el in full.select('.ex .interp:empty'):el['class'].append('nothing')
for button in full.select('button:not([type])'):button['type']='button'
for d in full.select('details.ex, details.resources, details.setup, details.moreArt'):
 d.attrs.pop('open',None)
def asset(name):return read('combo/live/'+name)
css='\n'.join(read(f) for f in [next(Path('live').glob('bootstrap*css'))]+['combo/live/'+f+'.css'for f in ['styles','atlas-page-reader','atlas-page','atlas-implementation','atlas-example-styles','split-view']]+['combo/source3','combo/source14','preview.css','combo.css','mcp/isolated.css','svg/isolated.css'])
css=css.replace('@import"https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@300;400;700&display=swap";','')
css=re.sub(r'@import [^;]*;','',css)
css=re.sub(r'url\((["\x27]?)(?!data:)[^()\s]{1,140}?\1\)',lambda m:m.group(0) if 'data:' in m.group() else 'none',css)
css+=read("revised/style.css")
explorer=read('combo/explorer.js').replace("new URL('atlas-explorers.css', document.currentScript.src).href",js(uri(z.read('atlas-explorers.css'),'text/css')))
r=read('combo/pkg/atlas-reader.js')
r=r[r.index(";(()=>{\nconst $=q=>document.querySelector('.integratedUnit '+q)"):r.index("(()=>{const box=document.querySelector('#calc613')")]+'})();'
r=r.replace("graph.querySelector('desc').textContent=txt;","if(graph.querySelector('desc'))graph.querySelector('desc').textContent=txt;")
r=r.replace("all('.c62').forEach(t=>t.setAttribute","fixProofs();all('.c62').forEach(t=>t.setAttribute")
r=r.replace("For your server · ","Server access · ").replace("Check the device and integration requirements","Device and integration requirements")
r='(()=>{const byId=new Map(Object.entries('+js({k:{field:t[field]}for k,t,field in [('raspberry_pi',P['raspberry_pi'],'temperature_series'),('smart_home_platforms',P['smart_home_platforms'],'compatibility_matrix'),('web_api_data_import',D['legacy']['web_api_data_import'],'transport_comparison')]})+'));'+r+'})();'
i=read('combo/source28')
i=i[i.index('function outage()'):i.index('setLayout(false);')]
i=i[:i.index('function savedResult')]+'''function savedResult(key){
 const [id,setup,text]=data.saved[key],area=byId('code-iot-'+id);
 const block=area.querySelector('.setup pre');block.innerHTML=setup;
 const x=examples['iot-'+id];x.setup=block.textContent;x.output=text;
 area.querySelector('.out').textContent=text;
 area.querySelector('.status').textContent='Recorded output';
 area.querySelector('.interp').hidden=true
}
'''+i[i.index('function planner'):]
i='(()=>{const data='+js({k:config[k]for k in ['outage','request','planner','saved']})+',byId=id=>document.getElementById(id);'+i+'})();'
books=[dict(id=k+'-books',owner=k,title=' · '.join(b['title'] for b in p.get('books',[]) if b.get('book_title')=='Distributed Systems'))for k,p in P.items()if any(b.get('book_title')=='Distributed Systems' for b in p.get('books',[]))]
meta={k:[p['name'],p.get('sub',''),p.get('search_aliases','')]for k,p in P.items()}
dialog='''<dialog id="directory" aria-labelledby="dirTitle"><div class="dirbar"><h2 id="dirTitle">Example index</h2><button class="dismiss" aria-label="Close">Close</button></div><div class="filters"><input id="lookup" type="search" aria-label="Filter examples" placeholder="Search examples or pages"><select id="scope" aria-label="Example selection"><option value="all">All examples</option><option value="fw">Framework comparisons</option><option value="svg">Responsive SVG</option><option value="mcp">MCP report and Python</option><option value="web">Former Web &amp; API page</option><option value="embedded">Embedded examples</option><option value="run">Runs offline</option><option value="local">Local scripts</option></select></div><p id="dirHint" role="status"></p><div id="resultsList"></div></dialog>
<dialog id="fileDialog" aria-labelledby="fileTitle"><div class="dirbar"><h2 id="fileTitle">Input file</h2><button class="dismiss">Close</button></div><pre id="fileView"></pre></dialog>'''
out=f'''<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(D['preview_title'])} · Data-Science.lu</title><style>{css}</style><link data-split-css rel="alternate"></head>
<body class="nav-fixed data-atlas-page quarto-light">{header}<div class="atlas-view"><main>{nav}<article>{toolbar}<div id="content" tabindex="0">{full}</div></article></main></div>{dialog}
<script>const entryPage={js(D["entry_page"])},topics={js(meta)},order={js(ids)},groups={js(groups)},examples={js(db)},inputs={js(D['inputs'])},exampleIndex={js(index)},books={js(books)};</script>'''
for s in [read('live/bootstrap.min.js'),asset('split-view.js'),explorer,read('move/combined.js'),read('fw/js1'), '(()=>{const bundle='+js(P['frameworks']['bundle'])+';'+read('fw/boot.js').replace('__SOURCE__',P['frameworks']['logic'])+'})();',P['responsive_svg']['interaction']['logic'],"(()=>{const pack="+js(P['mcp']['interaction']['pack'])+";"+P['mcp']['interaction']['logic']+"\n})();",r,read('combo/source4'),read('combo/source19').replace('details.fold','details.ex'),i]:
 out+='<script>\n'+s+'\n</script>\n'
cache=Path('combo/compiled-runtime')
assert cache.is_file()
out+=cache.read_text(encoding='utf8')+'</body></html>'
(ROOT/D['preview']).write_text(out,encoding='utf-8')
print(len(out),len(books),Counter((x['origin'],x['local'])for x in index),len(full.select('figure')))

assert {e['id']for e in index}=={e['id']for e in D['examples']}
assert len(index)==214
