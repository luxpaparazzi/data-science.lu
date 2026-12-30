"""Private reference renderer. Run --build after editing the catalogue, then --check."""
from pathlib import Path
from html import escape as h
import json,base64,re,sys,struct
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
DEST=HERE/'directory-examples'
SITE='https://www.data-science.lu'
def require(ok,why):
    if not ok: raise ValueError(why)
def text(x,key):
    v=x.get(key)
    require(isinstance(v,str) and v.strip(),str(x.get('id',key))+' needs '+key)
    return v
def local(path):
    require(not path.startswith('/') and '..' not in path.split('/') and '\\' not in path and (ROOT/path).is_file(),path)
    return ROOT/path
def validate(c):
    require(c['schema_version']>=49 and 'demo_page' not in c['applied_project'],'Unexpected legacy record')
    ids=set();urls=set();files=set()
    for group,key in [('demos','demo_pages'),('studies','study_pages')]:
        meta=c['directory_pages'][group]
        require(meta['collection']==key and isinstance(c[key],list) and c[key],key)
        for k in ('title','menu_title','overview_label'):text(meta,k)
        for r in [meta,*c[key]]:
            uid=text(r,'id');url=text(r,'public_path');file=text(r,'source_path')
            require(uid not in ids and url not in urls and file not in files,'Duplicate ID, route or source '+uid)
            ids.add(uid);urls.add(url);files.add(file)
            require(re.fullmatch('/'+group+'/' + ('' if r is meta else r'[a-z0-9_-]+/'),url),url)
            if r is not meta:local(file)
            else:require(file==group+'/index.html',file)
            require(isinstance(r.get('seo'),dict),uid+' seo')
            for k in ('title','description','canonical_url'):text(r['seo'],k)
            require(r['seo']['canonical_url']==SITE+url,uid+' canonical')
            if r is meta:continue
            for k in ('name','menu_title','directory_description'):text(r,k)
            if 'dataset_note' in r:text(r,'dataset_note')
            for k in ('open_graph','twitter','pinterest','sharing'):require(isinstance(r.get(k),dict) and r[k],uid+' '+k)
            require(r['sharing'].get('platforms'),uid+' platforms')
            for k in ('open_graph','pinterest'):
                img=r[k];text(img,'image_alt')
                f=local(text(img,'image_path'))
                require(f.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n',f)
                if k=='open_graph':require(struct.unpack('>II',f.read_bytes()[16:24])==(img['width'],img['height'])==(1200,630),uid+' dimensions')
    demos={x['id'] for x in c['demo_pages']};studies={x['id'] for x in c['study_pages']}
    for x in [c['applied_project'],*c['study_pages']]:
        refs=x.get('related_demos',[])
        require(isinstance(refs,list) and len(set(refs))==len(refs) and set(refs)<=demos,x['id']+' related_demos')
    for x in c['demo_pages']:
        if 'builds_on' in x:require(x['builds_on'] in demos-{x['id']},x['id'])
        if 'study_id' in x:require(x['study_id'] in studies,x['id'])
def card(x,offline):
    og=x['open_graph']
    url='../'+x['source_path'] if offline else SITE+x['public_path']
    src='../'+og['image_path'] if offline else 'data:image/png;base64,'+base64.b64encode(local(og['image_path']).read_bytes()).decode()
    note='<small>'+h(x['dataset_note'])+'</small>' if x.get('dataset_note') else ''
    return (f'<a href="{h(url)}" data-id="{h(x["id"])}"><img loading="lazy" src="{h(src)}" alt="{h(og["image_alt"])}" width="{og["width"]}" height="{og["height"]}">'
            f'<h2>{h(x["menu_title"])}</h2><p>{h(x["directory_description"])}</p>{note}</a>')
def menu(meta,rows):
    links=[(meta['overview_label'],meta['public_path'])]+[(r['menu_title'],r['public_path']) for r in rows]
    body=''.join(f'<a class="entry" href="{SITE+h(url)}">{h(label)}</a>' for label,url in links)
    return f'<details><summary class="pill">{h(meta["menu_title"])} <span aria-hidden="true">▾</span></summary><div class="list">{body}</div></details>'
def render(c, *, public=False):
    validate(c)
    shell=(HERE/'directory-layout.html.in').read_text()
    def eligible(meta):
        return [r for r in c[meta['collection']] if not public or r.get('publication_status') != 'private_evaluation']
    menus={g:menu(m,eligible(m)) for g,m in c['directory_pages'].items()}
    for group,m in c['directory_pages'].items():
        rows=eligible(m)
        values=dict(menus,group=group,title=h(m['title']),seo=h(m['seo']['title']),canonical=h(m['seo']['canonical_url']),description=h(m['seo']['description']),active='3' if group=='demos' else '4',cards='\n'.join(card(x,False) for x in rows))
        yield DEST/(group.title()+'.html'),re.sub('@@([a-z]+)@@',lambda match:values[match[1]],shell)
        nav='<nav><a href="../index.html">Data Atlas</a>'+''.join(f'<a href="../{h(t["source_path"])}">{h(t["title"])}</a>' for t in c['directory_pages'].values())+'</nav>'
        offline='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+values['seo']+'</title><style>body{margin:4vw auto;max-width:1220px;padding:0 4vw;background:#edf4f7;color:#0d2c44;font:17px/1.45 system-ui}nav a{margin-right:1em;color:#006e68}.atlas-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,305px),1fr));gap:22px}.atlas-cards a{display:flex;flex-direction:column;border:1px solid #afcad9;background:white;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit}.atlas-cards img{width:100%;height:auto}.atlas-cards :is(h2,p){margin:12px 20px}.atlas-cards small{margin-top:auto;padding:14px 20px;background:#e1efed;color:#175663}a:hover h2{text-decoration:underline}</style>'+nav+'<main><h1>'+values['title']+'</h1><div class="atlas-cards">'+'\n'.join(card(x,True) for x in rows)+'</div></main></html>'
        yield ROOT/m['source_path'],offline
if __name__=='__main__':
    require(sys.argv[1:] in [['--build'],['--check']],'Use --build or --check')
    c=json.loads((ROOT/'atlas-content.json').read_text())
    for path,html in render(c):
        if path.parent==DEST:
            import tempfile
            with tempfile.TemporaryDirectory() as tmp:
                preview=Path(tmp)/path.name
                preview.write_text(html,encoding='utf-8')
                require('data:image/png;base64,' in preview.read_text(encoding='utf-8') and '@@' not in html,'Incomplete preview')
            print('Checked temporary preview',path.name)
            continue
        if sys.argv[1]=='--build': 
            path.parent.mkdir(exist_ok=True)
            path.write_text(html)
        else:require(path.read_text()==html,'Stale '+str(path))
        print(path.relative_to(ROOT))
