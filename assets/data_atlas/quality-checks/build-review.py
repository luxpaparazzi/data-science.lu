"""Generate offline references and portable, host-readable exports. Python 3, standard library."""
from pathlib import Path
from urllib.parse import unquote_to_bytes
import base64, csv, hashlib, io, json, re, sys
root=Path(__file__).resolve().parents[1]
source=(root/'atlas-content.json').read_text(encoding='utf-8')
data=json.loads(source)
check='--check' in sys.argv
def write(name,value):
    raw=value if isinstance(value,bytes) else (value if isinstance(value,str) else json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
    file=root/name
    if check:
        if file.read_bytes()!=raw: raise ValueError(f'Stale generated file {name}')
    else:
        file.parent.mkdir(exist_ok=True,parents=True)
        file.write_bytes(raw)
def inline(item):
    return json.dumps(item,ensure_ascii=False).replace('<',r'\u003c')
write('atlas-offline.js','// Generated from atlas-content.json for offline viewing.\nwindow.atlasOffline = '+source.rstrip()+';\n')
prefix='interactions/'
for path,content in data['standalone_sources'].items():
    if Path(path).is_absolute() or '..' in Path(path).parts:raise ValueError(path)
    if path.startswith('images/'):content=base64.b64decode(content.split(',',1)[1])
    if path.endswith('.parquet'):content=base64.b64decode(content)
    write('interactions/standalone/'+path,content)
placements=data['interaction_placements']
write(prefix+'placements.json',placements)
table=io.StringIO()
writer=csv.DictWriter(table,fieldnames=placements[0],lineterminator='\n')
writer.writeheader()
writer.writerows(placements)
write(prefix+'placements.csv',table.getvalue())
for key,values in data['interaction_inputs'].items(): write(prefix+'inputs/'+key+'.json',values)
def extract_image(match):
    ext={'svg+xml':'svg','jpeg':'jpg','webp':'webp','png':'png','gif':'gif'}[match[1]]
    raw=base64.b64decode(match[2]) if ";base64," in match[0] else unquote_to_bytes(match[2])
    file=hashlib.sha256(raw).hexdigest()[:20]+'.'+ext
    write(prefix+'images/'+file,raw)
    return '../../images/'+file
for unit,record in data['interaction_units'].items():
    folder=prefix+unit+'/'
    cfg=record['config']
    ref=record['reference']
    write(folder+'expected.json',data['interaction_checks'][unit])
    config=cfg.copy()
    if unit=='responsive':
        write(folder+'controller.mjs',ref['blocks'][2]['source'].split('\nconst payload=')[0])
        write(folder+'simulator.css',ref['blocks'][1]['source'])
    if unit=='frameworks':
        for name,example in config.pop('examples').items():write(folder+'examples/'+name+'.json',example)
        for index,css in enumerate(config.pop('css')):write(folder+'styles/'+str(index)+'.css',css)
        write(folder+'LICENSES.txt',config.pop('licenses'))
    elif unit=='sqlrooms':
        write(folder+'PopulationRoom.jsx',cfg['setup']+'\n\n'+cfg['code']+'\n')
    elif unit=='roc':
        write(folder+'example.py',cfg['py']['setup']+'\n\n'+cfg['py']['code'].replace('VALUE',str(cfg['default']))+'\n')
    elif unit=='plotly':
        for name,n in [('python.py',0),('javascript.js',2)]:
            write(folder+name,'\n\n'.join(cfg['listings'][n:n+2])+'\n')
    elif unit=='iot':
        for name,code in cfg['python'].items():write(folder+'examples/'+name+'.py',code+'\n')
        write(folder+'outputs.json',cfg['recorded'])
    for name,example in record.get('examples',{}).items():
        write(folder+'examples/'+name,'\n\n'.join(x for x in [example['setup'],example['source']] if x)+'\n')
    write(folder+'config.json',config)
    for id,markup in record['templates'].items():
        markup=re.sub(r'data:image/(svg\+xml|jpeg|webp|png|gif);base64,([A-Za-z0-9+/=]+)',extract_image,markup)
        markup=re.sub(r'data:image/(svg\+xml),(%3C[^"\s]+)',extract_image,markup)
        write(folder+'fragments/' +id+'.html',markup)
    shell=ref['shell']
    for i,b in enumerate(ref['blocks']):
        kind=b['kind']
        attrs=b['attributes']
        if 'asset' in b:
            content=(root/prefix/'runtime'/b['asset']).read_text(encoding='utf-8')
        elif 'json' in b:content=inline(b['json'])
        elif 'config' in b:content=inline(cfg)
        elif 'input' in b:content=inline(data['interaction_inputs'][b['input']])
        elif 'python' in b:content=inline(cfg['python'][b['python']])
        else:
            content=b['source']
            ext='css' if kind=='style' else 'js'
            filename='worker.js' if 'id="engine"' in attrs else f'reference/{i:02}.{ext}'
            write(folder+filename,content)
            if kind=='script':
                content=re.sub(r'__ATLAS_(UI|IOT|ROC|PLOTLY|HUGGING_FACE)__',lambda m:inline(
                    cfg['ui'] if m[1]=='UI' else [cfg] if m[1]=='ROC' else cfg['figure'] if m[1]=='PLOTLY' else cfg),content)
        shell=shell.replace(f'@@block-{i}@@',f'<{kind}{attrs}>{content}</{kind}>')
    if '@@block-' in shell or '__ATLAS_' in shell:raise ValueError(unit)
    write('review/'+unit+'.html',shell)
print('Verified' if check else 'Generated',len(placements),'placements and seven references')
