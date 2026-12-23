"""Last publishing step after rebuilding the ten base reports and notebooks."""
from density import reconcile,Path,json
import pandas as pd, base64
import os, io, re, html, contextlib, runpy
root=Path(__file__).resolve().parent
os.chdir(root)
rows, areas, values, official = reconcile(root/'data')
for r in rows:
    r.update(area=areas[r['code']],check=[official[r['code'],y] for y in range(2011,2027)])
models={m['key']:m['label'] for m in json.loads(Path('ds/summary.json').read_text())['models']}
forecasts=json.loads(Path('ds/backtest.json').read_text())
predictions={y:{p['code']:{k:p[k] for k in models} for p in forecasts if p['year']==y} for y in (2024,2025,2026)}
analysis=json.loads(Path('ds/density_results.json').read_text())
scores={r['key']:r['test'] for r in json.loads(Path('ds/summary.json').read_text())['models']}
paths=json.loads(Path('data/map.json').read_text())['paths']
risk={y:{p['code']:p['declineProbability'] for p in forecasts if p['year']==y} for y in (2024,2025,2026)}
facts=pd.DataFrame([dict(code=r['code'],yr=y,residents=r['y'+str(y)],area=r['area']) for r in rows for y in range(2011,2027)])
facts=facts.astype({'yr':'int32','residents':'int32'})
facts.to_parquet('data/density/facts.parquet',index=False)
sql='SELECT f.*, f.residents / f.area AS density FROM municipal_facts f'
for ds in (False,True):
    folder=root/'ds' if ds else root
    os.chdir(folder)
    title='Evaluate the forecasts in residents per km²' if ds else 'Join reference areas and validate density'
    note=('Apply each predicted growth rate to the previous January’s density. Compare the average absolute miss across municipalities. A given percentage error matters more in dense places.' if ds else 'Use the 2018 DF_X010 areas in km². Pool the two pairs of merged municipalities and match the 100 current codes. Check every calculated result against DF_X020 only after the join. Keep both series unrounded until display.')
    prefix='../' if ds else ''
    code='''from pathlib import Path
import sys, json
sys.path.insert(0, str(Path("PREFIX.").resolve()))
from density import reconcile
panel, km2, actual, check = reconcile(Path("PREFIXdata"))
print("Checked",len(actual),"densities. Maximum absolute difference",
      f"{max(abs(d-check[k]) for k,d in actual.items()):.2e}")
'''.replace('PREFIX',prefix)
    if ds:
        code+='''test_rows = json.loads(Path("backtest.json").read_text())
methods = json.loads(Path("summary.json").read_text())["models"]
for method in methods:
    errors = []
    for r in test_rows:
        c, y = r["code"], r["year"]
        if y >= 2024:
            estimate = actual[c,y-1] * (1 + r[method["key"]]/100)
            errors.append(abs(actual[c,y] - estimate))
    assert len(errors)==300
    print(method["label"], round(sum(errors)/len(errors), 3), "residents/km²")
'''
    else:
        code+='''for year in (2011,2025,2026):
    residents = sum(r[f"y{year}"] for r in panel)
    print(year, "Country", round(residents/sum(km2.values()),2))
    for c in sorted(km2, key=lambda c: actual[c,year], reverse=True)[:3]:
        name = next(r["municipality"] for r in panel if r["code"]==c)
        print(name, round(actual[c,year],2))
'''
    code+="""
# Change these two values to compare a different place and year.
city, year = "0302", 2026
by_code = {p["code"]:p for p in panel}
def indicators(c):
    r=by_code[c]
    n, prior = r["y"+str(year)],r["y"+str(year-1)]
    return dict(residents=n, gain=n-prior, growth=100*(n/prior-1),
                density=actual[c,year], density_change=actual[c,year]-actual[c,year-1])
import pandas as pd
comparison=pd.DataFrame.from_dict({c:indicators(c) for c in km2},orient="index")
comparison["municipality"]=[by_code[c]["municipality"] for c in comparison.index]
for metric in ("residents","gain","growth","density","density_change"):
    print(metric, comparison.loc[city,metric].round(2), "· highest",comparison.nlargest(7,metric).municipality.tolist())
print(comparison.nlargest(5,"density").round(2).to_string())
"""
    if ds:
        code+="""
sys.path.insert(0,str(Path(".").resolve()))
from density_analysis import analyse
report = analyse(Path("."))
for topic in ("years","halves","features","clusters","errors"):
    print(topic, json.dumps(report[topic], indent=2))
print("Selected density group",report["local"][city]["group"]+1)
"""
    log=io.StringIO()
    with contextlib.redirect_stdout(log): exec(code,{})
    print(log.getvalue())
    f=Path('analyse.ipynb')
    nb=json.loads(f.read_text())
    cells=[c for c in nb['cells'] if not c.get('id','').startswith('density-')]
    count=max(c.get('execution_count') or 0 for c in cells)+1
    cells.extend([dict(cell_type='markdown',id='density-title',metadata={},source=['## '+title+'\n',note]),dict(cell_type='code',id='density-code',metadata={},source=code.splitlines(True),execution_count=count,outputs=[dict(output_type='stream',name='stdout',text=log.getvalue().splitlines(True))])])
    # Include native maps in the live notebook without requiring a JS extension.
    mapcode="""from IPython.display import SVG, display
from html import escape
geometry=json.loads(Path("PREFIXdata/map.json").read_text())["paths"]
# Pick a numeric column from comparison to redraw the map.
def municipal_map(metric):
    ranks=comparison[metric].rank(pct=True)
    colors=["#dcebf4","#a8d7e5","#5ba8bf","#257397","#113e69"]
    shapes="".join(f'<path fill="{colors[min(4,int((ranks[c]-.001)*5))]}" d="{geometry[c]}"><title>{escape(by_code[c]["municipality"])} · {comparison.loc[c,metric]:.2f}</title></path>' for c in geometry)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="270" viewBox="0 0 428 660"><text x="10" y="24" font-size="18">{metric} · {year} · darker = higher quintile</text><g transform="translate(0 42)" stroke="white" fill-rule="evenodd">{shapes}</g></svg>'
display(SVG(municipal_map("density")))
""".replace("PREFIX",prefix)
    if ds:
        mapcode+="""
comparison["profile"]=[report["local"][c]["group"]+1 for c in comparison.index]
comparison["miss"]=[abs(r["observed"]-r["average"]) for r in sorted(test_rows,key=lambda r:r["code"]) if r["year"]==year]
display(SVG(municipal_map("miss")))
"""
    from IPython.display import SVG
    import IPython.display as disp
    from unittest.mock import patch
    figures=[]
    scope={}
    with contextlib.redirect_stdout(io.StringIO()), patch.object(disp,'display',lambda obj: figures.append(obj.data)):
        exec(code,scope)
        exec(mapcode,scope)
    cells.append(dict(cell_type="code",id="density-native-map",metadata={},source=mapcode.splitlines(True),execution_count=count+1,outputs=[dict(output_type="display_data",metadata={},data={"image/svg+xml":svg}) for svg in figures]))
    nb['cells']=cells
    f.write_text(json.dumps(nb,ensure_ascii=False,indent=1))
    for mode in ('analyse','present','compare-js','compare-parquet','explore'):
        path=Path(mode+'.html')
        page=re.sub('<!-- density:start -->.*?<!-- density:end -->','',path.read_text(),flags=re.S)
        payload=dict(ds=ds,rows=rows,mode=mode,python=(root/'density.py').read_text().split('if __name__')[0]+code)
        payload.update(paths=paths,sql=sql)
        if mode in ('analyse','present'):
            payload['rows']=[dict(r,d=[values[r['code'],y] for y in range(2011,2027)]) for r in rows]
        if mode=='compare-parquet':
            payload['parquet']=base64.b64encode((root/'data/density/facts.parquet').read_bytes()).decode()
        if ds:
            payload.update(models=models,predictions=predictions,analysis=analysis,scores=scores,risk=risk)
            payload['sql']='SELECT f.*, f.residents/f.area AS density, '+', '.join('b."'+k+'"' for k in models)+' FROM municipal_facts f LEFT JOIN backtest b ON f.code=b.code AND f.yr=b.year'
            payload['python']+='\n'+Path('density_analysis.py').read_text()
        if mode=='analyse':
            cellshtml='<h2>'+title+'</h2><p>'+note+'</p><pre style="overflow:auto">'+html.escape(code)+'</pre><pre style="overflow:auto">'+html.escape(log.getvalue())+'</pre>'
            assert '</main>' in page
            page=page.replace('</main>','<!-- density:start -->'+cellshtml+'<!-- density:end --></main>',1)
        script='<!-- density:start --><script type="application/json" id="density-data">'+json.dumps(payload,separators=(',',':'),ensure_ascii=False)+'</script><script>\n'+(root/'density-view.js').read_text()+'\n</script><!-- density:end -->'
        if ds and mode=='explore':
            page=page.replace("el('activate').hidden=true;await draw();","await window.checkDensitySQL(db.query);el('activate').hidden=true;await draw();")
        tag='</body>'  if '</body>' in page else '</html>'
        pos=page.rfind(tag)
        path.write_text(page[:pos]+script+page[pos:] if pos>=0 else page+script)
os.chdir(root)
runpy.run_path(str(root.parent/'studies/luxembourg-population/refresh.py'))
