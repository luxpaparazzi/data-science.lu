"""Validate the complete Atlas catalogue and verify temporary static metadata exports. Python 3."""
if not __debug__:
    raise RuntimeError('Run metadata checks without -O')
from editorial_checks import preflight, check_outputs, date_line, verify_image_metadata
import html,json,re,struct,csv
from pathlib import Path
from urllib.parse import urljoin
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parent
raw=(root/'atlas-content.json').read_text(encoding='utf-8')
D=json.loads(raw)
assert json.loads((root/'atlas-offline.js').read_text(encoding='utf-8').split('window.atlasOffline = ',1)[1].strip()[:-1])==D,'Rebuild the offline catalogue'
def walk(n,required=()):
 if isinstance(n,list):
  for x in n:yield from walk(x,required)
 elif isinstance(n,dict):
  if 'share' in n:
   yield n,required
  else:
   if 'landing_page'in n:
    assert n.get('hashtags'),n['id']
    required=required+tuple(n['hashtags'])
   for x in n.values():yield from walk(x,required)
pages=list(walk(D['root_pages']))+list(walk(D['chapters']))
byid={v['id']:v for v,_ in pages}
assert len(byid)==len(pages)
preflight(root, byid, walk)
print("Verified JSON-LD images", verify_image_metadata(root, D))
# A demo uses the same destination fields as an Atlas lesson, even with one mode.
def validate_demo(document, folder):
    sharing = document['sharing']
    platforms = sharing['platforms']
    required = D['sharing']['hashtag_limits']
    assert required.keys() <= platforms.keys(), (document['id'], required.keys() - platforms.keys())
    reference = pages[0][0]['share']['platforms']
    for name, limit in required.items():
        fields = platforms[name]
        for field in reference[name]:
            assert field in fields, (name, field)
            if field != 'hashtags':
                assert isinstance(fields[field], str) and fields[field].strip(), (name, field)
        tags = fields.get('hashtags', [])
        assert isinstance(tags, list) and len(tags) <= limit and len(tags) == len(set(tags)), name
        assert all(tag in sharing['hashtags'] and re.fullmatch(r'\w+', tag) for tag in tags), name
    assert platforms['threads']['tag'] == sharing['threads_tag']
    assert platforms['pinterest']['media'] == document['pinterest']['image_url']
    assert platforms['native']['text'] == sharing['text']
    assert set(sharing['preferred_hashtags']) <= set(sharing['hashtags'])
    for key, size in [('open_graph', (1200,630)), ('pinterest', (1000,1500))]:
        image = document[key]
        assert image['image_alt'].strip() and image['image_url'].startswith('https://')
        with (root / image['image_path']).open('rb') as f:
            assert struct.unpack('>II', f.read(24)[16:24]) == size
    # Embed a small generated copy so sharing never downloads the entire Atlas.
    page = root / folder
    source = page.read_text(encoding='utf-8')
    data = json.dumps(sharing, indent=2, ensure_ascii=False).replace('<',r'\u003c')
    pattern = r'(<script id="demoSharing" type="application/json">).*?(</script>)'
    updated, count = re.subn(pattern, lambda m:m[1]+'\n'+data+'\n    '+m[2], source, flags=re.S)
    assert count == 1, (folder, 'missing or duplicated demoSharing')
    for key, value in [('demo-caption', sharing['text']), ('demo-hashtags', ' '.join('#'+tag for tag in sharing['preferred_hashtags']))]:
        pattern = r'(<meta name="'+key+r'" content=")[^"]*(")'
        updated = re.sub(pattern, lambda m:m[1]+html.escape(value,quote=True)+m[2], updated)
    if updated != source:
        page.write_text(updated,encoding='utf-8')

project = next(x for x in D['demo_pages'] if x['id']=='luxembourg_population')
validate_demo(project,'templates/full-demo/index.html')
for demo in D.get('demo_pages', []):
    validate_demo(demo,demo['source_path'])
    if demo.get('asset_path'):
        validate_demo(demo, demo['asset_path']+'index.html')
for study in D.get('study_pages', []):
    validate_demo(study,study['source_path'])
for topic, _ in pages:
    lesson = topic['share_lesson']
    assert lesson['question'].strip() and lesson['takeaway'].strip(), topic['id']
    assert lesson['steps'] and all(s['detail'].strip() and s['label'].strip() for s in lesson['steps'])
    assert lesson['source'] == topic.get('path',topic['id'])
    assert topic['pinterest']['description'] == topic['share']['platforms']['pinterest']['description']
    for channel, size in [('open_graph',(1200,630)),('pinterest',(1000,1500))]:
        assert topic[channel]['image_alt'].strip()
        graphic = ET.parse(root / lesson['artwork'][channel]).getroot()
        assert tuple(int(graphic.get(field)) for field in ('width','height')) == size
    editorial = topic['editorial']
    if editorial['blog_status'] in D['blog_policy']['include_statuses']:
        assert topic.get('path') and editorial['blog_excerpt'].strip()
        assert not editorial.get('blog_exclusion_reason')
    else:
        assert editorial['blog_status']=='excluded' and editorial['blog_exclusion_reason']
    if editorial['last_major_update_on']:
        assert editorial['last_major_update_on'] > editorial['created_on']
print('Verified sharing lessons and demo destinations',len(pages),len(project['sharing']['platforms']))

# Embed only the used rules so the SVG also works as an image or offline.
import sys,os
css=root/'infograph.css'
rules=re.findall(r'([.\w, \t]+)\s*\{([^{}]*)\}',re.sub(r'/\*.*?\*/','',css.read_text(),flags=re.S))
marker='<style id="atlas-text-styles">'
sync='--sync-svg-styles' in sys.argv
count=0
for row,_ in pages:
 if 'path' not in row:continue
 for name in (row['path'],row['portrait']['path'],row['share_path']):
  file=root/name
  source=file.read_text(encoding='utf-8')
  classes={'.'+x for el in ET.fromstring(source).iter() for x in el.get('class','').split() if re.fullmatch(r't\d{3}',x)}
  if not classes:continue
  if name==row['share_path']:
   assert classes<=set(re.findall(r'\.t\d{3}\b',source)),name
   continue
  href=Path(os.path.relpath(css,file.parent)).as_posix()
  link='<?xml-stylesheet type="text/css" href="'+href+'"?>'
  lines=[];found=set()
  for selectors,declarations in rules:
   matches=[sel.strip()for sel in selectors.split(',')if sel.strip()in classes]
   if matches:
    lines.append(', '.join(matches)+' {'+declarations+'}')
    found.update(matches)
  assert found==classes,(name,classes-found)
  block=marker+'\n'+'\n'.join(lines)+'\n</style>'
  # Preserve the approved high-contrast ink in this landscape drawing on rebuild.
  if name == 'data-visualization-graphs/data_visualization_principles.svg':
   block = block.replace('.t135 { fill: #157C81; }', '.t135 { fill: #086267; }')
  if sync:
   raw=re.sub(re.escape(marker)+'.*?</style>','',source,flags=re.S)
   if link not in raw:
    assert 'xml-stylesheet' not in raw and raw.startswith('<svg'),name
    raw=link+'\n'+raw
   raw=re.sub(r'<svg\b[^>]*>',lambda m:m[0]+block,raw,count=1)
   ET.fromstring(raw)
   if raw!=source:file.write_text(raw,encoding='utf-8')
   source=raw
  assert link in source and source.count(marker)==1 and block in source, name+' needs --sync-svg-styles'
  count+=1
print(count,'viewer SVGs with shared text classes verified')
import tempfile, os
scratch=tempfile.TemporaryDirectory(prefix='atlas-review-')
review_root=Path(os.environ.get('ATLAS_INTERNAL_REVIEW_DIR') or scratch.name).resolve()
if review_root==root or root in review_root.parents:
 raise ValueError('Keep metadata outside the Atlas package.')
out=review_root/'metadata'
if out.exists():raise FileExistsError(out)
heads=out/'heads';heads.mkdir(exist_ok=True,parents=True)
esc=html.escape
seen={}
def unique(field,value):
 assert value and value not in seen.setdefault(field,set()),(field,value)
 seen[field].add(value)
site=D['sharing']['base_url']
base=D['sharing']['asset_base_url']
assert base.startswith('https://') and base.endswith('/')
xml=ET.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
gallery=['''<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title>The Data Atlas · Preview audit</title><style>body{background:#edf4f8;color:#123550;font:16px/1.5 system-ui;margin:3vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(520px,100%),1fr));gap:26px}article{background:white;border-radius:12px;overflow:hidden}img{width:100%;display:block}p{margin:16px;overflow-wrap:anywhere}input{font:inherit;padding:12px;width:min(520px,90%);border:1px solid #458591;border-radius:6px;margin-bottom:20px}a{color:#086569}</style><h1>The Data Atlas · Social previews</h1><input type="search" placeholder="Find a subject, chapter or hashtag" aria-label="Filter previews" oninput="document.querySelectorAll('article').forEach(e=>e.hidden=!e.textContent.toLowerCase().includes(this.value.toLowerCase()))"><main>''']
audit=[]
for v,parents in pages:
 k=v['id'];s=v['seo'];o=v['open_graph'];t=v['share'];tw=v['twitter'];url=t['url'];tags=t['hashtags']
 assert re.fullmatch('[a-z0-9_-]+',k)
 assert tags[:2]==['DataScienceLU','TheDataAtlas'] and set(parents)<=set(tags),k
 assert len(set(t.casefold() for t in tags))==len(tags) and all(re.fullmatch(r'\w+',h) for h in tags),k
 assert s['keywords'] and t['text'] and o['section'] and o['image_alt'] and o['source_subject'] in byid,k
 assert url==s['canonical_url']==o['url']==urljoin(site,t['url_path']) and '#' not in url and url.startswith('https://'),k
 for field,val in [('url',url),('title',s['title']),('description',s['description']),('og:title',o['title']),('image',o['image_path'])]:unique(field,val)
 assert o['image_path']==f'png/{k}_social.png' and o['image_url']==urljoin(base,o['image_path'])==tw['image'],k
 assert tw['image_alt']==o['image_alt'] and tw['title']==o['title'] and tw['description']==o['description'] and o['description'].strip() and s['description'].strip(),k
 assert o['image_type']=='image/png' and tw['card']=='summary_large_image' and o['site_name']==D['site']
 with (root/o['image_path']).open('rb') as f:header=f.read(24)
 assert header[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',header[16:])==(1200,630)==(o['image_width'],o['image_height']),k
 pin=v['pinterest'];assert pin['image_path']==f'png/{k}_pinterest.png' and pin['url']==url and pin['image_url']==urljoin(base,pin['image_path'])
 with (root/pin['image_path']).open('rb') as f:assert struct.unpack('>II',f.read(24)[16:24])==(1000,1500)==(pin['image_width'],pin['image_height'])
 ld=s['json_ld'];page,trail,obj=ld['@graph']
 primary=page['primaryImageOfPage']
 assert primary['@type']=='ImageObject' and primary['contentUrl']==pin['image_url'],k
 assert primary['encodingFormat']==pin['image_type']=='image/png',k
 for field,key in [('name','title'),('description','description')]:
  assert pin[key].strip() and primary[field]==pin[key],(k,field)
 assert (primary['width'],primary['height'])==(pin['image_width'],pin['image_height']),k
 assert page['url']==obj['mainEntityOfPage']['@id']==trail['itemListElement'][-1]['item']==url and page['primaryImageOfPage']['url']==obj['image']==pin['image_url'],k
 assert obj['headline']==o['title'] and obj['description']==page['description']==s['description'] and o['article_tags']==s['keywords']==obj['keywords'],k
 def tag(name,val,key='property'):
  return f'<meta {key}="{name}" content="{esc(str(val))}">'
 lines=['<title>'+esc(s['title'])+'</title>',tag('description',s['description'],'name'),tag('robots',s['robots'],'name'),f'<link rel="canonical" href="{esc(url)}">']
 for key in ['title','description','type','url','site_name','locale']:lines.append(tag('og:'+key,o[key]))
 lines.extend([tag('og:image',o['image_url']),tag('og:image:secure_url',o['image_url'])])
 for key in ['type','width','height','alt']:lines.append(tag('og:image:'+key,o['image_'+key]))
 assert obj['author']['url']==o['author'] and obj.get('dateModified')==o.get('modified_time')==v['editorial']['last_major_update_on'],k
 assert set(t['platforms'])==set(D['sharing']['hashtag_limits']), k
 lines.append(tag('fediverse:creator',D['sharing']['fediverse_creator'],'name'))
 lines.append('<link rel="me" href="'+esc(D['sharing']['mastodon_profile'])+'">')
 lines.append(tag('article:author',o['author']))
 for field in ('published_time','modified_time'):
  if o.get(field):lines.append(tag('article:'+field,o[field]))
 lines.append(tag('article:section',o['section']))
 lines.extend(tag('article:tag',q)for q in o['article_tags'])
 lines.extend(tag('twitter:'+key.replace('image_alt','image:alt'),val,'name') for key,val in tw.items())
 lines.append('<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False).replace('<','\\u003c')+'</script>')
 (heads/(k+'.html')).write_text('\n'.join(lines)+'\n',encoding='utf-8')
 entry=ET.SubElement(xml,'url')
 ET.SubElement(entry,'loc').text=url
 ET.register_namespace('image','http://www.google.com/schemas/sitemap-image/1.1')
 image_tag='{http://www.google.com/schemas/sitemap-image/1.1}'
 ET.SubElement(ET.SubElement(entry,image_tag+'image'),image_tag+'loc').text=pin['image_url']
 lastmod=v['editorial'].get('sitemap_lastmod_on',o.get('modified_time'))
 if lastmod:ET.SubElement(entry,'lastmod').text=lastmod
 img='../'+o['image_path'];label=' '.join('#'+x for x in tags)
 gallery.append(f'<article><a href="{img}"><img loading="lazy" src="{img}" alt="{esc(o["image_alt"])}"></a><p><strong>{esc(s["title"])}</strong><br>{esc(label)}</p><p><a href="../index.html#{k}">View topic</a> · <a href="../{pin["image_path"]}">Pinterest preview</a> · Artwork from {esc(byid[o["source_subject"]]["name"])}</p></article>')
 audit.append([k,s['title'],s['description'],url,o['image_url'],o['image_alt'],o['source_subject'],label])
ET.ElementTree(xml).write(out/'sitemap-atlas.xml',encoding='utf-8',xml_declaration=True)
(out/'gallery.html').write_text('\n'.join(gallery)+'</main></html>',encoding='utf-8')
with (out/'audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['Subject','Title','Description','Canonical','Social image','Image description','Source subject','Hashtags']);w.writerows(audit)
print(len(pages),'pages verified')

from datetime import date
assert not (out/'blog.json').exists(), 'Remove legacy blog export before packaging'
for page,_ in pages:
 k=page['id']
 e=page['editorial']
 created=e['created_on']
 updated=e['last_major_update_on']
 assert date.fromisoformat(created).isoformat()==created,k
 assert e['creation_basis'] in ('first_recorded','release_history','confirmed'),k
 if updated is not None:
  assert date.fromisoformat(updated).isoformat()==updated and updated>created,k
 assert e['change_type']==('new' if updated is None else 'updated'),k
 lines=e['change_summary']
 assert isinstance(lines,list) and 2<=len(lines)<=4,k
 assert all(isinstance(line,str) and line.strip() and not re.search(r'[\r\n<>]|https?://',line) for line in lines),k
print(len(pages),'editorial records verified')


demo_paths={p['id']:p['public_path'] for p in D['demo_pages']}
def article_url(ref):
 return byid[ref['target']]['seo']['canonical_url']+('#'+ref['anchor'] if ref.get('anchor') else '')

def linked_passage(row,body):
 sections=[*row.get('lead',[]),row.get('explanation',{}).get('summary',''),*row.get('explanation',{}).get('paragraphs',[])]
 spans=[]
 for ref in row.get('inline_links',[]):
  text=ref['text']
  if next(p for p in sections if text in p)==body:
   spans.append((body.index(text),text,article_url(ref)))
 for ref in row.get('links',[]):
  text=ref['text']
  spans.append((body.index(text),text,'https://www.data-science.lu'+demo_paths[ref['page_id']]+ref['settings']))
 pos=0
 out=''
 for idx,text,url in sorted(spans):
  assert idx>=pos,body
  out+=esc(body[pos:idx])+'<a href="'+esc(url)+'">'+esc(text)+'</a>'
  pos=idx+len(text)
 return out+esc(body[pos:])

def choices(row):
 if not row.get('diagram_choices'):return ''
 out='<div class="diagramChoices">'
 for a in row['diagram_choices']:
  task='<strong>'+esc(a['task'])+'</strong>' if a.get('task') else ''
  out+='<a href="'+esc(article_url(a))+'"><b>'+esc(a['label'])+'<span aria-hidden="true"> →</span></b>'+task+esc(a['question'])+'</a>'
 return out+'</div>'

def render_evidence(row):
 def subject(j,label):
  return '<a href="'+esc(byid[j]['seo']['canonical_url'])+'">'+esc(label)+'</a>'
 inline=[]
 def evidence(note):
  text=esc(note['text'])
  if not note.get('quote'):
   for link in note.get('resource_links',[]):
    word=esc(link['text'])
    assert text.count(word)==1 and link['url'].startswith('https://'),row['id']
    text=text.replace(word,'<a class="resourceLink" href="'+esc(link['url'])+'">'+word+'</a>',1)
   return text
  s=note['sources'][0]
  body=esc(note.get("context",""))
  if note.get("presentation")!="attributed_summary":body+=(' ' if body else '')+'<em class="verbatim">“'+text+'”</em>'
  return '<span class="quotation">'+body+' <small class="sourceNote"><em>[<a rel="noopener noreferrer" href="'+esc(s['url'])+'">'+esc(s['label'])+'</a>]</em></small></span>'
 notes=row.get('notes',[])
 checked=[]
 for n in notes:
  assert n['text'].strip() and n['placement'] in ('inline','claims'),row['id']
  assert n['inline_count']==len(n['sources'])==int(n['quote']),row['id']
  assert n['placement']!='claims' or n['quote'],row['id']
  if n['placement']=='inline':assert -1<=n['after']<len(row['explanation']['paragraphs']),row['id']
  assert n['role']==('source' if n['quote'] else 'explanation'),row['id']
  if n['quote']:
   source=n['sources'][0]
   assert source['url'].startswith('https://') and not n.get('resource_links'),row['id']
   assert all(source[k].strip() and source[k] in source['label'] for k in ('author','title','locator')),row['id']
   checked.append(source['url'])
 assert checked==[url for g in row['seo']['json_ld']['@graph'] for url in g.get('citation',[])],row['id']
 assert bool(row.get('claims_heading'))==any(n['placement']=='claims' for n in notes),row['id']
 if row.get('explanation'):
  ex=row['explanation']
  for index,body in enumerate([ex['summary']]+ex.get('paragraphs',[]),-1):
   additions=[evidence(n) for n in notes if n['placement']=='inline' and n['after']==index]
   if body and body not in row.get('lead',[]):inline.append('<p>'+' '.join([linked_passage(row,body),*additions])+'</p>')
   if row.get('choices_after')==index:inline.append(choices(row))
  if 'choices_after' not in row:inline.append(choices(row))
  claims=[n for n in notes if n['placement']=='claims']
  if claims:
   inline.append('<details class="fold claims"><summary>Claims / Citations</summary><div><strong>'+esc(row['claims_heading'])+'</strong>'+('<div class="claimsContext">'+esc(row['claims_context'])+'</div>' if row.get('claims_context') else '')+''.join('<p>'+evidence(n)+'</p>' for n in claims)+'</div></details>')
  worked=row.get('worked_example',{})
  if worked:
   (box,group),=[(b,g) for b in row['example_boxes'] for g in b['groups'] if g['kind']=='worked_example']
   intro=''.join('<p class="problemLead">'+linked_passage(worked,p)+'</p>' for p in box['introduction'])
   c=worked.get('comparison')
   content=[]
   for n,p in enumerate(worked['explanation']['paragraphs'],2):
    content.append('<p>'+linked_passage(worked,p)+'</p>')
    if c and c['after']==n:
     content.append('<table><caption>'+esc(c['caption'])+'</caption><tbody>'+''.join('<tr><th scope="row">'+esc(label)+'</th><td>'+str(n)+' of '+str(total)+'</td></tr>' for label,n,total in c['rows'])+'</tbody></table>')
   inline.append(intro+'<details class="caseFold"><summary>'+esc(group['label'])+' · '+esc(group['description'])+'</summary>'+''.join(content)+'</details>')
 cases=[]
 for prompt in row.get('demo_context',[]):
  para='<p class="demoContext">'+linked_passage(prompt,prompt['text'])+'</p>'
  if prompt['placement']=='prose':
   pos=next((i for i,t in enumerate(inline) if t.startswith(('<details','<section','<div class="diagramChoices'))),len(inline))
   inline.insert(pos,para)
  else:cases.append(para)
 if cases:
  label='Compare three data exploration tools' if row['id']=='self_service_bi' else 'Luxembourg population'
  inline.append('<details class="fold demoCase"><summary>Example · '+label+'</summary>'+''.join(cases)+'</details>')
 if row['id']=='time_series_analysis':
  inline.append('<section><h2>Contributions by discipline</h2><dl>'+''.join('<dt>'+subject(x['target'],x['label'])+'</dt><dd>'+esc(x['text'])+'</dd>' for x in row['purposes'])+'</dl></section>')
 if row.get('reference_table'):
  t=row['reference_table']
  inline.append('<table><caption>'+esc(t['title'])+'</caption><thead><tr>'+''.join('<th scope="col">'+esc(c)+'</th>' for c in t['columns'])+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+esc(c)+'</td>' for c in r)+'</tr>' for r in t['rows'])+'</tbody></table>')
 for key in row.get('group_links',[]):
  g=next(g for c in D['chapters'] for g in c.get('lesson_groups',[]) if g['id']==key)
  inline.append('<section id="'+esc(key)+'"><h2>'+esc(g['name'])+'</h2><ol>'+''.join('<li>'+subject(t,byid[t].get('menu_title',byid[t]['name']))+'</li>'for t in [*g['lessons'],*g.get('shortcuts',[])])+'</ol></section>')
 for t in row.get('study_topics',[]):
  links=''.join('<li><a rel="noopener noreferrer" href="'+esc(r['url'])+'">'+esc(r['name'])+'</a> <small>('+esc(r['provider'])+')</small></li>'for r in t['readings'])
  inline.append('<section id="'+esc(t['id'])+'"><h2>'+esc(t['title'])+'</h2><p>'+esc(t['body'])+'</p>'+('<details class="fold"><summary>External resources</summary><ul class="studyReadings">'+links+'</ul></details>' if links else '')+'</section>')
 for key in row.get('study_links',[]):
  owner,t=next((v,t)for v,_ in pages for t in v.get('study_topics',[])if t['id']==key)
  inline.append('<p><a href="'+esc(owner['seo']['canonical_url']+'#'+key)+'">'+esc(t['title'])+'</a></p>')
 return ''.join(s+'\n' for s in inline)

intro_dir=out/'introductions'
intro_dir.mkdir(exist_ok=True)
for record,_ in pages:
 k=record['id']
 seo=record['seo']
 terms=seo['keywords']
 assert record['blog_category'].strip() and len(terms)==len(set(t.casefold() for t in terms)),k
 assert seo['primary_topic']==terms[0] and (terms[0].casefold() in seo['h1'].casefold() or (k=='javascript_visualisation' and seo['h1']=='JS for Data Visualisation' and seo['title'].startswith('JavaScript for Data Visualisation'))) and seo['title'].strip(),k
 intro='<h1>'+esc(record['heading']['title'])+'</h1>\n'+date_line(record['editorial'])+'\n'
 for text in record.get('lead',[]):intro+='<p>'+linked_passage(record,text)+'</p>\n'
 intro+=render_evidence(record)
 (intro_dir/(k+'.html')).write_text(intro,encoding='utf-8')

check_outputs(review_root, byid)
print('Verified all introductions, head dates, JSON-LD and sitemap entries.')

# Host fallback for previous canonical paths. Use server redirects when available.
alias_dir=out/'aliases'
alias_dir.mkdir(exist_ok=True)
for old,new in D.get('page_aliases',{}).items():
 assert re.fullmatch(r'[a-zA-Z0-9_-]+',old) and old not in byid and new in byid
 dest=byid[new]['seo']['canonical_url']
 markup=('<!doctype html><meta charset="utf-8"><title>Atlas topic moved</title>'
         '<meta name="robots" content="noindex"><link rel="canonical" href="'+esc(dest)+'">'
         '<script>location.replace('+json.dumps(dest)+'+location.search+location.hash)</script>'
         '<a href="'+esc(dest)+'">'+esc(byid[new]['name'])+'</a>')
 (alias_dir/(old+'.html')).write_text(markup,encoding='utf-8')
