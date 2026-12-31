from pathlib import Path
import json,re,zipfile,base64,html,copy
from bs4 import BeautifulSoup as BS
from urllib.parse import urljoin,urlparse
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer,SqlLexer,BashLexer
import os
os.chdir(Path(__file__).resolve().parent)
ROOT=Path.cwd().parents[1]
def read(n):return (Path(n) if Path(n).is_file() else ROOT/n).read_text(encoding="utf-8")
def parse(s):return BS(s,'html.parser')
def e(txt):return html.escape(str(txt),quote=True)
def js(data):return json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
def uri(data,mt='image/svg+xml'):return 'data:'+mt+';base64,'+base64.b64encode(data).decode()
class Assets:
 def read(self,filename):return (ROOT/filename).read_bytes()
 def namelist(self):return paths
z=Assets()
paths={f.relative_to(ROOT).as_posix() for f in ROOT.rglob('*') if f.is_file()}
catalog=json.loads(read("atlas-content.json"))
D=catalog["connected_chapters"].copy()
def collect(x):
 if isinstance(x,list):
  for i in x:yield from collect(i)
 elif isinstance(x,dict):
  if 'connected' in x:yield x['connected']
  else:
   for k in ('chapters','groups','infographics','landing_page','root_pages'):
    if k in x:yield from collect(x[k])
D["pages"]={item['key']:item for item in sorted(collect(catalog),key=lambda t:t['source_order'])}
assert len(D['pages'])==45
for entry in D['pages'].values():
 entry['examples']=entry.pop('snippets')
 if 'bundle' in entry:
  data=entry['bundle']['data'];data['examples']=data.pop('components');entry['bundle']['data']={k:data[k]for k in ['kits','reports','patterns','examples',*[j for j in data if j not in ('kits','reports','patterns','examples')]]}
reverse={v:k for k,v in D['routes'].items()}

P=D['pages'];groups=D['groups'];ids=list(P)
live='https://www.data-science.lu/'
site=parse(D['shell']);header=parse(D['header'])
nav=site.select_one('#panel');toolbar=site.select_one('article>header')
nav.select_one('.atlas-directory-link').decompose()
def al(k,level=3,title=''):
 return f'<a data-nav-level="{level}" data-nav-id="{k}" href="#{k}">{e(title or P[k].get("menu_title",P[k]["name"]))}</a>'
tree=nav.select_one('#tree');tree.clear()
fams=['Data Engineering','Data Visualization','Machine Learning','Tools','Projects']
for fi,f in enumerate(fams):
 branch=[g for g in groups if g['family']==f]
 lines=''
 for g in branch:
  key=g['ids'][0]
  if key=='responsive_svg':
   lines+='<details data-tree-group="responsive_svg" open><summary data-nav-level="2"><a data-nav-level="2" href="#responsive_svg">Dashboard design</a></summary>'+al(key)+'</details>'
  elif len(g['ids'])==1:lines+=al(key,2)
  else:lines+=f'<details data-tree-group="{key}" {"open" if D["entry_page"] in g["ids"] else ""}><summary data-nav-level="2">'+al(key,2,g['label'])+'</summary>'+''.join(al(k) for k in g['ids'][1:])+'</details>'
 tree.append(parse(f'<details data-tree-chapter="{fi}" open><summary data-nav-level="1"><a href="#{branch[0]["ids"][0]}" data-nav-level="1">{f}</a></summary>'+lines+'</details>'))
for label in nav.select('#choices label'):
 if label.input['value'] not in ['Python','SQL','Tools','External resources']:label.decompose()
toolbar.select_one('#prototype-share').decompose();toolbar.select_one('.prototype-restore').decompose()
toolbar.select_one('#crumb').clear();toolbar.select_one('#prototype-search-toggle').string='Search'
toolbar.select_one('#prototype-search-panel label').string='Search pages and examples'
for t in header.select('img[src]'):t['src']=uri(Path('live/'+Path(t['src']).name).read_bytes())
header.select_one('.navbar-brand')['href']='#overview'
header.select_one('.navbar-brand')['aria-label']='Open Data Channels'
header.select_one('.language-selector').decompose()
ul=header.select_one('.navbar-nav.me-auto');ul.clear()
for i,(name,cls,lc,branches) in enumerate([('The Data Atlas','data-world-nav','atlas-home-link',groups[:4]),('Tools','tools-nav','tools-home-link',groups[4:8]),('Projects','demo-nav','demo-home-link',groups[8:])]):
 li=''.join(f'<li><a class="dropdown-item" href="#{g["ids"][0]}"><span class="dropdown-text">{e(g.get("dropdown",g["label"]))}</span></a></li>'for g in branches)
 ul.append(parse(f'<li class="nav-item dropdown {cls}"><a class="nav-link {lc}" href="#{branches[0]["ids"][0]}">{name}</a><a class="nav-link dropdown-toggle" href="#" id="group-{i}" aria-label="Open {name} menu" aria-expanded="false" role="button" data-bs-toggle="dropdown"></a><ul class="dropdown-menu" aria-labelledby="group-{i}">{li}</ul></li>'))
header.select_one('#quarto-search').replace_with(parse('''<div class="pv"><button id="pvbtn" aria-expanded="false" aria-controls="pvbox">Preview ▾</button><div hidden id="pvbox"><b>Offline chapter preview</b><label>Infographic layout <select id="orientation"><option>Auto</option><option>Wide</option><option>Portrait</option></select></label><p>Only affected pages appear in the menu. Resource links and references to other Atlas subjects open online.</p><button class="openIndex">All examples</button><hr><p>Examples marked Offline run in the browser with bundled data. Local scripts show recorded or illustrative results. No client connects to live equipment.</p></div></div>'''))
header.select_one('#pvbox p').string=D['preview_notes']
nav.append(parse('<div class="footNav"><button class="openIndex">Example index</button><a id="books" href="#books" class="findBooks">Book references</a></div>'))
def link(url,txt):
 if not url.startswith(('https:','http:')):return f'<a href="#{url}">{e(txt)}</a>'
 return f'<a href="{e(url)}" target="_blank" rel="noopener">{e(txt)}</a>'
def inline(t):return re.sub(r'\[([^|]+)\|([^\]]+)\]',lambda m:link(*m.groups()),t)
def py(t,lang='Python'):
 return highlight(t,{'SQL':SqlLexer,'Shell':BashLexer}.get(lang,PythonLexer)(),HtmlFormatter(noclasses=True,nowrap=True,style='friendly')).rstrip()
def image_file(path):return uri(z.read(path),'image/png' if path.endswith('.png') else 'image/svg+xml')
seen=set();index=[];db={};I=D['interaction'];config=I['config'];placements={}
for k in I['templates']:
 if k.split('--')[0] in P or k.startswith('web_api_data_import--'):placements[k]=k.split('--')[-1]
def sample(x,owner,chart=''):
 key=x['id']
 if key in seen:return f'<p>{link("code-"+key,x["title"])}</p>'
 seen.add(key)
 lang=x.get('language','Python')
 a=x.get('setup','') or '';b=x['code'];local=x.get('local');out=x['output']
 db[key]={k:v for k,v in x.items() if k in ['setup','code','output','sqlrunner','files','local','language']}
 run='' if local else '<button class="edit">Edit</button><button class="run">Run</button>'
 flag=('Local '+lang if local else ('Offline SQLite' if lang=='SQL' else 'Offline Python'))
 purpose=x.get('purpose','') or ''
 if purpose:purpose='<p>'+e(purpose)+'</p>'
 if x.get('limit'):purpose+='<p class="limit">'+e(x['limit'])+'</p>'
 if x.get('files'):purpose+='<div class="filelist">Input files · '+' · '.join(f'<button data-file="{e(n)}">{e(Path(n).name)}</button>'for n in x['files'])+'</div>'
 setup='<details class="setup"><summary>Setup · included when copied</summary><pre>'+py(a,lang)+'</pre></details>' if a.strip() else ''
 index.append(dict(id='code-'+key,title=x['title'],owner=owner,lang=lang,origin=x.get('origin','Proposal'),local=bool(local)))
 return f'''<details class="ex" data-lang="{lang}" id="code-{e(key)}"><summary>{lang} · {e(x['title'])}</summary>
 {purpose}{setup}
 <div class="example" data-key="{e(key)}"><template><span>{flag}</span>{run}<button class="reset">Reset</button><button class="copySource">Copy</button></template>
 <div data-split-pair><div><pre class="source">{py(b,lang)}</pre><textarea hidden spellcheck="false" aria-label="Editable {lang}" rows="{max(6,min(18,len(b.splitlines())+1))}"></textarea></div>
 <div><strong class="status" aria-live="polite">{'Sample output' if local else 'Recorded output'}</strong>{chart}<pre class="out">{e(out)}</pre><p class="interp">{e(x.get('interpretation',''))}</p></div></div></div></details>'''
def art(x):
 if type(x['portrait'])==dict:
  def obj(fn,spots):
   hot=''
   for sp in spots:
    t=sp.get('target','');dest={'import_sdmx':'sdmx','web_api_data_import':'overview'}.get(t,t)
    if dest in P:
     coords=';'.join(f'{a}:{sp[a]}%'for a in ['left','top','width','height'])
     hot+=f'<a href="#{dest}" title="{e(P[dest]["name"])}" aria-label="{e(P[dest]["name"])}" style="{coords}"></a>'
   return '<img alt="'+e(x.get('image_alt') or x['name'])+'" src="'+image_file(fn)+'"><div class="spots">'+hot+'</div>'
  wide,narrow=obj(x['path'],x.get('hotspots',[])),obj(x['portrait']['path'],x['portrait'].get('hotspots',[]))
 else:
  def local_svg(path):
   return re.sub(r'href="#([^"]+)"',lambda m:'href="#'+reverse.get(m[1],m[1])+'"',read(path))
  wide,narrow=local_svg(x['path']),local_svg(x['portrait'])
 return f'<figure class="graphic"><div class="wideArt">{wide}</div><div class="portraitArt">{narrow}</div></figure>'
def resources(x):
 cols=[]
 for key,name in [('youtube','Videos'),('readings','Readings'),('books','Books'),('courses','Courses')]:
  items=x.get(key,[])
  if not items:continue
  out=''
  for free in (True,False):
   ls=''
   for it in items:
    if it.get('free',True)!=free:continue
    label=it.get('title') or it.get('name','')
    prov=it.get('provider','');why=it.get('reason','')
    if key=='books':
     if it.get('book_title')=='Distributed Systems':prov='Distributed Systems, 4th ed. · Maarten van Steen & Andrew S. Tanenbaum'
     else:prov=it.get('book_title','')+' · '+it.get('authors','')
    if key=='youtube' and prov!='YouTube':prov='YouTube: '+prov
    ls+='<li>'+link(it['url'],label)+(f' ({e(prov)})' if prov else '')+(' · '+e(why) if why else '')+'</li>'
   if ls:out+='<div class="access '+('' if free else 'paid')+'">'+('Free' if free else 'Paid')+'</div><ul>'+ls+'</ul>'
  if key=='books' and any(r.get('book_title')=='Distributed Systems' for r in items):out+='<p class="limit">The authors offer a free personalised digital edition by email.</p>'
  cols.append(f'<div class="rescol" id="{x["id"]}-{key}"><h3>{name}</h3>{out}</div>')
 return '<details class="resources"><summary>External resources</summary><div class="refgrid">'+''.join(cols)+'</div></details>' if cols else ''
def old_fragment(name,k):
 f=parse(I['templates'][name]);t=f.select_one('section');t.name='div';t['class']=['savedInteraction']
 title=t.select_one('.subject').find(['h1','h2']).text.strip();t.select_one('.subject').decompose()
 for b in t.select('.viewpic'):
  b.name='div';b.attrs={'class':['wideArt' if 'wide' in b['class'] else 'portraitArt']}
 for fig in t.select('.ill'):fig['class']=['graphic']
 for tag in t.select('[id=recap]'):tag['id']='iot-summary'
 if t.get('id')=='recap':
  t['id']='iot-summary'
  for tr in t.select('details.recap tr'):
   if tr.td and tr.td.get_text(strip=True) not in ('Mean level','Energy from power','Counter import','Return to baseline'):tr.decompose()
  for f1 in t.select('.graphic'):f1.decompose()
  return str(t)
 for pair in t.select('[data-split-pair]'):
  ident=pair.select_one('.cp')['data-src'];pre=pair.select_one('.inputs pre');body=pair.select_one('.snippet>pre')
  setup=pre.get_text() if pre else ''
  desc=pair.find_parent('details').summary.get_text(' ',strip=True).split('·')[-1].strip()
  x=dict(id=ident,origin='v324 · embedded',title=desc,setup=setup,code=body.get_text(),output=pair.select_one('.txtout').get_text(),interpretation=pair.select_one('.savedOutput p').get_text(' ',strip=True) if pair.select_one('.savedOutput p') else '')
  parent=pair.find_parent('details')
  parent.summary.decompose();parent.name='div';parent['class']=['inlineExample']
  pair.replace_with(parse(sample(x,k)))
 for el in t.select('script,style'):el.decompose()
 if not name.startswith('web_api_data_import--'):
  for el in t.select(':scope > figure.graphic'):el.decompose()
  if t.get('id')=='s49':
   if len(t.select('.copy>p'))>1:t.select('.copy>p')[-1].decompose()
  else:
   for el in t.select(':scope > .copy > p'):el.decompose()
  return str(t)
 if name.endswith('--s35'):
  for el in t.select(':scope > figure.graphic'):el.decompose()
  return str(t)
 return '<details class="moreArt"><summary>'+e(title)+'</summary>'+str(t)+'</details>'
def media(s,k):
 b=parse(s)
 for x in b.select('.exampleGuide,.guide,script'):x.decompose()
 for x in b.select('[data-atlas-interaction]'):
  name=x['data-atlas-interaction'];x.replace_with(parse(old_fragment(name,k)))
 for x in b.select('img[src],source[srcset]'):
  prop='src' if x.name=='img' else 'srcset';path=x.get(prop,'')
  if path and not path.startswith('data:'):
   if path in z.namelist():x[prop]=image_file(path)
   else:print('Missing image',path[:120])
 for x in b.select('a[href$=".zip"]'):
  if x.parent.name=='p':x.parent.decompose()
  else:x.decompose()
 for tag in b.select('.articleSample'):
  if not tag.get_text(strip=True) and not tag.select_one('[data-atlas-box]') and tag.get('id') in exmap:
   tag.append(parse('<span data-atlas-box="'+tag['id']+'"></span>'))
 for x in b.select('[data-atlas-box]'):
  key=x['data-atlas-box']
  if key not in exmap:print('missing box',key);continue
  img=''
  if key in ['device_cloud_apis-sample-6','device_cloud_apis-sample-28']:
   a=x.find_next_sibling('img')
   if a:img=str(a.extract())
  x.replace_with(parse(sample(exmap[key],k,img)))
 for a in b.select('.articleSample[id]'):
  if a['id'] in exmap:del a['id']
 for a in b.select('[data-address]'):
  if a.get('data-address','').startswith('http'):
   a.name='a';a['href']=a['data-address']
   for t in ['role','title','tabindex','data-address']:a.attrs.pop(t,None)
 for x in b.select('span.sr6,span.outside6'):x.decompose()
 return str(b)
exmap={x['id']:x for p in P.values() for x in p.get('examples',[])}
parts=D['legacy']['web_api_data_import']['implementation_sections']
def earlier(k):
 out=''
 if k=='sdmx':
  prior=D['legacy']['import_sdmx']
  out='<details class="moreArt"><summary>SDMX-CSV and XML representations</summary>'+art(prior)+'</details>'
 if k in D['legacy_media']:
  n=D['legacy_media'][k];h=parse(parts[n]['body']);fig=h.select_one('figure.review83')
  if n==0:
   out+='<details class="moreArt"><summary>Four ways to exchange data</summary>'+art(D['legacy']['web_api_data_import'])+'</details>'
  if fig:out+='<details class="moreArt"><summary>'+e(parts[n]['title'])+'</summary>'+str(fig)+'</details>'
  old=old_fragment('web_api_data_import--s'+str(n+35),k)
  out=(out[:-10]+old+'</details>') if n==0 and out.endswith('</details>') else out+old
 for h in D['legacy_sections'].get(k,[]):
  original=next(b for s in parts if (b:=parse(s['body']).find(id=h)))
  sec=original.parent
  title=original.get_text(strip=True)
  figs=sec.select('figure')
  if h=='api-overview':
   out+='<details id="api-overview" class="moreArt"><summary>Simulation · Delivery during an interruption</summary>'+str(sec.select_one('#apiCompare'))+'</details>'
  if figs:
   out+='<details class="moreArt" id="'+h+'"><summary>'+e(title)+'</summary>'+''.join(str(g) for g in figs)+'</details>'
 return '<div class="implementationUnit integratedUnit">'+media(out,k)+'</div>' if out else ''
def compose(k):
 x=P[k]
 if k=='frameworks':
  index.extend(x['example_index'])
  return '<section data-atlas-topic="frameworks" id="frameworks" tabindex="-1"><div class="subject"><h1>'+e(x['name'])+'</h1><p>'+e(x['sub'])+'</p></div><div id="fwMount"></div></section>'
 if k=='responsive_svg':
  index.extend(x['example_index'])
  return '<section data-atlas-topic="responsive_svg" id="responsive_svg" tabindex="-1"><div class="subject"><h1>'+e(x['name'])+'</h1><p>'+e(x['sub'])+'</p></div><div class="topic-explanation svgContent">'+x['infographic']+x['article']+'</div></section>'
 if k=='mcp':
  index.extend(x['example_index'])
  return '<section data-atlas-topic="mcp" id="mcp" tabindex="-1"><div class="subject"><h1>'+e(x['name'])+'</h1><p>'+e(x['sub'])+'</p></div>'+x['infographic']+'<div class="topic-explanation">'+x['article']+resources(x)+'</div></section>' 
 out=f'<section data-atlas-topic="{k}" id="{k}" tabindex="-1"><div class="subject"><h1>{e(x["name"])}</h1><p>{e(x["sub"])}</p></div>'+art(x)+'<div class="topic-explanation">'
 if x.get('comparison'):
  out=out[:out.index('<figure')]+x['comparison']+'<div class="topic-explanation">'
 out+=x.get('strip','')
 for t in x['paragraphs']:
  out+=inline(t if t.startswith(('<h2','<details','<p>','<ul','<div')) else '<p>'+t+'</p>')
 if x.get('bridge'):out+='<p>'+x['bridge']+'</p>'
 if x.get('implementation_sections'):
  for i,s in enumerate(x['implementation_sections']):
   label=s.get('title');anchor=s.get('anchor','');tag=f' id="{anchor}"' if anchor else ''
   title=(f'<h2{tag}>'+e(label)+'</h2>') if label else ('<span'+tag+'></span>' if tag else '')
   body=s['body'].removeprefix('None')
   if s.get('graphic'):body=art(s['graphic'])+body
   if s.get('preview_fold') or (k=='bidirectional_data_integration' and (s.get('collapsed') or i in [0,6])):title='<details class="sectionFold"'+tag+'><summary>'+e(label)+'</summary>';body+='</details>'
   if s.get('context_title') and '<div class="topic8"' in body:
    ix=body.index('<div class="topic8"');body=body[:ix]+'<details class="sectionFold"><summary>'+e(s['context_title'])+'</summary>'+body[ix:]+'</details>'
   out+='<div class="implementationUnit integratedUnit">'+title+media(body,k)+'</div>'
 if k=='smart_home_iot_recap':pass
 for x1 in x['examples']:
  if x1['id'] not in seen:out+=sample(x1,k)
 out+=earlier(k)
 tools=x.get('tools',{})
 if tools and isinstance(tools,dict) and tools.get('items'):
  out+='<details class="toolList"><summary>Tools</summary><p>'+e(tools.get('intro',''))+'</p>'
  for t in tools['items']:
   if t.get('reference_url'):out+='<p>'+link(t['reference_url'],t.get('display_name',t['tool_id']))+' · '+e(t.get('application',''))+'</p>'
  out+='</details>'
 if x.get('alternate'):
  out+='<details class="moreArt"><summary>'+x['alternate']+'</summary>'+art(x)+'</details>'
 return out+resources(x)+'</div></section>'
full=parse(''.join(compose(k) for k in ids))
for a in full.select('a[href]'):
 if a.text.strip()=='Subtract two totals':a['href']='#s31'
 if a.text.strip()=='Home Assistant' and a['href']=='#s29':a['href']='#home_assistant'
for page in full.select('section[data-atlas-topic]'):
 linked=set()
 for a in page.select('p a[href^="#"]'):
  if a.find_parent(['details','figure','table']):continue
  if a['href'] in linked:a.unwrap()
  else:linked.add(a['href'])

print('Examples',len(index),'missing',set(exmap)-seen)
