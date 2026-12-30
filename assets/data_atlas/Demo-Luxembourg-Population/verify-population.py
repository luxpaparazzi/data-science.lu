"""Verify the frozen public release and all three publication paths locally.

Run after both notebooks and the reports have been rebuilt. This checks stored
values independently of a running web server. See ../SITEBUILDER.md for UI checks.
"""
from pathlib import Path
from report_checks import check_all
import base64, json, csv, html, io, re, statistics
import pandas as pd
here = Path(__file__).resolve().parent
atlas = here.parent
ds = here / 'ds'
study = atlas / 'studies/luxembourg-population'
read = lambda file: file.read_text(encoding='utf-8')
load = lambda file: json.loads(read(file))
raw = {(r['CANTON'],int(r['TIME_PERIOD'])):r['OBS_VALUE']
       for r in csv.DictReader((here/'sample_data/luxembourg_population.csv').open(encoding='utf-8-sig'))}
places = load(here/'data/rows.json')
by_code = {p['code']:p for p in places}
years = list(range(2011,2027))
assert len(by_code) == len(places) == 100
for year in years:
    for code, p in by_code.items():
        assert p['y'+str(year)] == int(raw[code,year])
    assert sum(p['y'+str(year)] for p in places) == int(raw['T',year])
    for n in range(1,13):
        prefix = f'{n:02}'
        assert sum(p['y'+str(year)] for p in places if p['code'].startswith(prefix)) == int(raw['C'+prefix,year])
assert pd.read_parquet(here/'data/population.parquet').to_dict('records') == places
for mode in ("compare-js", "compare-parquet"):
    page = read(here / (mode + ".html"))
    embedded = page.split('id="snapshot">')[1].split('</script>')[0]
    if mode == "compare-parquet":
        assert base64.b64decode(embedded) == (here / "data/population.parquet").read_bytes()
    else:
        assert json.loads(embedded) == places
public = json.loads(read(study/'population.js').split('const municipalities = ',1)[1].strip().rstrip(';'))
assert len(public)==100 and set(p['code'] for p in public)==set(by_code)
for r in public:
    place = by_code[r['code']]
    assert r['counts'] == [place['y'+str(y)] for y in years]
    assert r['name']==place['municipality'] and r['path']
print('Reconciled the country, 12 cantons, 100 municipalities and the study on all 16 dates.')
snapshot = json.loads(html.unescape(re.search(r'<div id="snapshot".*?data-json="([^"]+)"', read(here/'present.html'))[1]))
n = 0
for scope, data in snapshot['reports'].items():
    area = [p for p in places if not scope or p['canton']==scope]
    assert data['history']==[sum(p['y'+str(y)] for p in area) for y in years]
    for year in years[1:]:
        def pop(p): return p[f'y{year}']
        def prior(p): return p[f'y{year-1}']
        def gain(p): return pop(p)-prior(p)
        def growth(p): return 100*gain(p)/prior(p)
        stats = data['years'][str(year)]
        for label,metric in [('gain',gain),('growth',growth),('loss',gain),('pop',pop)]:
            candidates = [p for p in area if (label!='loss' or gain(p)<0) and (label!='gain' or gain(p)>0)]
            order = sorted(candidates,key=lambda p:((1 if label=='loss' else -1)*metric(p),p['code']))
            assert stats['rankings'][label] == [p['code'] for p in order[:10]]
            n+=1
        assert stats['change'] == sum(map(gain,area))
        assert stats['up']==sum(gain(p)>0 for p in area) and stats['down']==sum(gain(p)<0 for p in area)
assert n == 780
print('Verified all 780 reporting rankings, including tied values.')
summary = load(ds/'summary.json')
records = load(ds/'backtest.json')
profiles = load(ds/'places.json')
close = lambda a,b:abs(a-b)<1e-8
assert len(records)==len({(r['code'],r['year']) for r in records})==500
assert set(r['year'] for r in records)==set(range(2022,2027))
assert set(r['code'] for r in profiles)==set(by_code)
for r in records:
    p = by_code[r['code']]
    rate = lambda y: 100*(p['y'+str(y)]/p['y'+str(y-1)]-1)
    y = r['year']
    assert close(r['observed'],rate(y)) and close(r['previous'],rate(y-1))
    assert close(r['average'],statistics.mean(rate(y-i) for i in [1,2,3]))
for model in summary['models']:
    for column,dates in [('test',[2024,2025,2026]),('validation',[2022,2023])]:
        mae=statistics.mean(abs(r['observed']-r[model['key']]) for r in records if r['year'] in dates)
        assert close(mae,model[column])
for k in ['tp','fp','tn','fn']:
    signs={'tp':(True,True),'fp':(True,False),'tn':(False,False),'fn':(False,True)}
    cl=summary['classification']
    assert cl[k]==sum((r['declineProbability']>=cl['threshold'],r['observed']<0)==signs[k]
                      for r in records if r['year']>=2024)
for page in ('present','compare-js','compare-parquet','explore'):
    code=read(ds/(page+'.html'))
    for key,expected in [('summary',summary),('places',profiles),('backtest',records)]:
        if page=='explore' and key in ('places','backtest'):
            assert 'id="'+key+'"' not in code
            assert pd.read_parquet(ds/(key+'.parquet')).to_dict('records')==expected
            continue
        embedded=re.search('<script[^>]+id="'+key+'">([^<]+)</script>',code)[1]
        if page=='compare-parquet' and key!='summary':
            found=pd.read_parquet(io.BytesIO(base64.b64decode(embedded))).to_dict('records')
        else:
            found=json.loads(embedded)
        assert found==expected
for base in [here,ds,here/'lifecycle']:
    notebook=load(base/'analyse.ipynb')
    code=[c for c in notebook['cells'] if c['cell_type']=='code']
    assert all(c.get('execution_count') is not None for c in code)
    assert not any(o['output_type']=='error' for c in code for o in c['outputs'])
print('Verified scoring, prediction files, embedded results and saved notebook status.')
catalogue = load(atlas/'atlas-content.json')
pages = [*catalogue['demo_pages'],*catalogue['study_pages']]
for record in pages:
    assert (atlas/record['source_path']).exists()
    for path in record.get('modes',{}).values():
        if isinstance(path,dict):
            if record['id'] != 'self_service_bi_demo':
                assert record['default_mode']=='main' and list(record['modes'])==['main']
                assert path == {'name':record['name'], 'settings':''}
                continue
            assert path['lesson_id'] == 'self_service_bi'
            assert path['anchor'].startswith('bi-') and path['settings'].startswith('?tool=')
            assert path['settings'][6:] in record['modes']
        else:
            assert (atlas/path).exists()
    source=read(atlas/record['source_path'])
    assert 'https://www.data-science.lu'+record['public_path']+'"' in source
    assert json.loads(re.search(r'<script id="demoSharing" type="application/json">(.*?)</script>',source,re.S)[1]) == record['sharing']
print('Checked canonical routes, mode files and all sharing records.')

from density import reconcile
panel, areas, actual, reference = reconcile(here/'data')
assert all(p['area']==areas[p['code']] for p in public)
for folder in [here,ds]:
    for mode in ('analyse','present','compare-js','compare-parquet','explore'):
        content=read(folder/(mode+'.html'))
        assert content.count('id="density-data"')==1
        payload=json.loads(content.split('id="density-data">')[1].split('</script>')[0])
        assert payload['mode']==mode and payload['ds']==(folder==ds)
        assert len(payload['rows'])==100
        for p in payload['rows']:
            c=p['code']
            assert p['area']==areas[c]
            if mode=='explore':
                assert all('y'+str(y) not in p and p['check'][y-2011]==reference[c,y] for y in years)
                continue
            assert all(p['y'+str(y)]/p['area']==actual[c,y] and p['check'][y-2011]==reference[c,y] for y in years)
        if folder==ds and mode=='explore':
            assert all(not values for values in payload['predictions'].values())
            assert all(not values for values in payload['risk'].values())
        elif folder==ds:
            for r in records:
                if r['year']>=2024:
                    assert all(payload['predictions'][str(r['year'])][r['code']][m['key']]==r[m['key']] for m in summary['models'])
print("Verified ten density panels, the study areas and all seven forecast series.")

# Compare the actual embedded series, supplementary findings and all mobile report maps.
import math
analysis = load(ds/'density_results.json')
fact= pd.read_parquet(here/'data/density/facts.parquet')
assert len(fact)==1600 and not fact.duplicated(['code','yr']).any()
for row in fact.itertuples():
    assert abs(row.residents/row.area-actual[row.code,row.yr])<1e-10
for folder in [here,ds]:
    for mode in ('analyse','present','compare-js','compare-parquet','explore'):
        content=read(folder/(mode+'.html'))
        payload=json.loads(content.split('id="density-data">')[1].split('</script>')[0])
        assert payload['paths']==load(here/'data/map.json')['paths']
        if mode=='compare-parquet':
            assert base64.b64decode(payload['parquet'])==(here/'data/density/facts.parquet').read_bytes()
        if mode in ('analyse','present'):
            assert all(p['d']==[actual[p['code'],y] for y in years] for p in payload['rows'])
        if folder==ds:
            assert payload['analysis']==analysis
            if mode=='explore':
                assert 'declineProbability' in payload['sql']
                continue
            assert all(payload['risk'][str(r['year'])][r['code']]==r['declineProbability'] for r in records if r['year']>=2024)
for model in summary['models']:
    key=model['key']
    testrows=[r for r in records if r['year']>=2024]
    errors=[abs(r['observed']-r[key])*actual[r['code'],r['year']-1]/100 for r in testrows]
    assert math.isclose(sum(errors)/300,analysis['errors'][key]['perkm'])
assert sum(c['n'] for c in analysis['clusters'])==100
assert sum(h['declines'] for h in analysis['halves'].values())==45
print('Verified all card inputs, native densities, group totals, seven density error scores and decline probabilities.')

# The dashboard must be reproducible by the final input in both teaching notebooks.
for folder in [here, ds]:
    cells = load(folder/'analyse.ipynb')['cells']
    assert cells[0]['cell_type'] == 'markdown'
    assert cells[-1]['id'] == 'density-dashboard'
    count = 0
    for i, cell in enumerate(cells):
        if cell['cell_type'] != 'code':
            continue
        count += 1
        assert cell['execution_count'] == count and cell['outputs']
        intro = cells[i-1]
        assert intro['cell_type'] == 'markdown' and any(
            t.strip() and not t.startswith('#') for t in intro['source'])
        assert ('show_dashboard(graphic)' in ''.join(cell['source'])) == (i == len(cells)-1)
    result = ''.join(cells[-1]['outputs'][0]['data']['text/html'])
    saved = read(folder/'analyse.html')
    portable = read(folder/'population-dashboard.html')
    assert portable in html.unescape(result)
    assert saved.count('id="notebook-dashboard"') == 1
    assert saved.index('<h1') < saved.index('show_dashboard') < saved.index('id="notebook-dashboard"') < saved.index('</main>')
    assert 'anchor.replaceChildren(host)' in saved
    assert "saved?document.querySelector" not in saved
    def dashboard(page):
        return json.loads(page.split('id="density-data">')[1].split('</script>')[0])
    assert dashboard(portable) == dict(dashboard(saved), standalone=True)
    print(folder.name, count, 'explained inputs and final dashboard verified.')

# Verify what the reader actually sees, including generated syntax highlighting.
count = 0
for folder in [here, ds]:
    lessons = json.loads(read(folder / "source/lessons.js").split("=", 1)[1].strip().rstrip(";"))
    for name, source in lessons.items():
        if not name.endswith(".js"):
            continue
        candidates = [folder / "source" / name, folder / name, here / name]
        original = next(path for path in candidates if path.is_file())
        assert source == read(original), original
        count += 1
    for preview in sorted((folder / "source").glob("*.html.html")) + [
        folder / "source" / (name + ".html") for name in [
            "present.js", "present.css", "present.qmd", "publish.py",
            *(["evaluation.py", "summary.json"] if folder == ds else
              ["quarto_metrics.py", "indicators.py", "municipalities.json", "rows.json", "density-view.js", "density-view.css"])
        ]
    ]:
        original = folder / preview.stem
        if original.name == "rows.json":
            original = here / "data/rows.json"
        raw = re.search(r"<pre>(.*?)</pre>", read(preview), re.S)[1]
        shown = html.unescape(re.sub(r"<[^>]*>", "", raw))
        if original.suffix == ".json":
            assert json.loads(shown) == load(original), original
        else:
            assert shown.strip() == read(original).strip(), original
        count += 1
    for mode in ("analyse", "present", "compare-js", "compare-parquet", "explore"):
        document = read(folder / (mode + ".html"))
        assert document.count('id="density-data"') == 1
        panel = dashboard(document)
        assert panel["viewHTML"] == read(here / "density-view.html")
        assert panel["viewCSS"] == read(here / "density-view.css")
        assert read(here / "density-view.js").strip() in document
        if mode == "explore":
            assert panel["sql"] == read(folder / "source/density.sql")
        if folder == ds and mode != "analyse":
            assert read(ds / "present.js").strip() in document
        if folder == here and mode == "present":
            assert read(here / "present.js").strip() in document
assert count == 35, count
print("Verified", count, "file previews and shared dashboard assets.")
check_all()

from quarto_checks import check_map, check_scores
for folder in (here, ds):
    check_map(dashboard(read(folder / "present.html")))
check_scores(ds)
