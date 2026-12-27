"""Regression checks for the applied sensor workflow (no provider credentials)."""
from pathlib import Path
import contextlib, io, json, os, re, subprocess, sys, tempfile, zipfile
import pandas as pd

ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
X=json.loads((ROOT/'infographics.json').read_text())
def records(n):
    if isinstance(n,dict):
        yield n
        for v in n.values():yield from records(v)
    elif isinstance(n,list):
        for v in n:yield from records(v)
pages={p['id']:p for p in records(X['chapters']) if 'editorial' in p}
p=pages['integrating_sensor_data']
ids=[eid for s in p['implementation_sections'] for eid in s.get('example_ids',[])]
assert len(ids)==len(set(ids))==len(p['examples']) and len(ids)>=7
assert set(ids)=={e['id'] for e in p['examples']}
for s in p['implementation_sections']:
    for href in re.findall(r"href=['\"]([^'\"]+)['\"]",s['body']):
        if href.startswith('https://'):
            assert href.split('/')[2], href
        else:
            assert (href[1:] in pages or any(href[1:]==part.get('anchor') for v in pages.values() for part in v.get('implementation_sections',[]))) if href.startswith('#') else (ROOT/href).is_file(), href
for e in p['examples']:
    out=io.StringIO()
    with contextlib.redirect_stdout(out):exec(e['setup']+'\n'+e['code'],{})
    assert e['saved_text'].strip()==out.getvalue().strip(), e['id']
print("All displayed examples executed; results match the catalogue.")
with tempfile.TemporaryDirectory() as tmp:
    base=Path(tmp)
    with zipfile.ZipFile(ROOT/'sample_data/iot/sensor_pipeline_examples.zip') as z:
        assert z.testzip() is None
        assert not any(n.endswith('.joblib') or '__pycache__' in n for n in z.namelist())
        z.extractall(base)
    for cmd in [['make_fixtures.py'],['pipeline.py'],['train.py'],
                ['score.py','--at','2026-02-20T18:00:00Z'],['verify.py']]:
        subprocess.run([sys.executable,'-B',*cmd],cwd=base,check=True)
    reference=ROOT/'sample_data/iot/pipeline/output'
    pd.testing.assert_frame_equal(pd.read_parquet(base/'output/hourly_features.parquet'),
                                 pd.read_parquet(reference/'hourly_features.parquet'))
    pd.testing.assert_frame_equal(pd.read_csv(base/'output/scored_test.csv'),
                                 pd.read_csv(reference/'scored_test.csv'),rtol=1e-8,atol=1e-8)
    q=pd.read_parquet(base/'output/hourly_features.parquet')
    assert q.loc[q.import_kwh.isna(),'hour'].dt.strftime('%Y-%m-%d %H:%M').tolist()==['2026-02-02 17:00','2026-02-02 18:00']
    assert len(q)==1008 and q.import_kwh.count()==1006
print("Clean bundle run, reproducibility, Parquet gap query (Pandas cross-check), and example references passed.")
