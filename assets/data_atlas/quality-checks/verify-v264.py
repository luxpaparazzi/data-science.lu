"""Re-run v264 teaching examples; verify fixtures, cataloguing and local API contracts.
No credentials, requests or private recordings are used. Run from package root.
"""
import contextlib
import csv
import importlib.util
import io
import json
from pathlib import Path
import sqlite3
import sys
import xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
import os
os.chdir(ROOT)
DATA=ROOT/'sample_data/wearables'
D=json.loads((ROOT/'infographics.json').read_text())
def walk(x):
    if isinstance(x,dict):
        if 'id' in x and 'seo' in x and 'share' in x:yield x
        for v in x.values():yield from walk(v)
    elif isinstance(x,list):
        for v in x:yield from walk(v)
pages={x['id']:x for x in walk(D)}
ids=['wearables_fitness_data','bidirectional_data_integration']
assert len(pages)==220  # v282 includes Self-Service BI
for id in ids:
    page=pages[id]
    for e in page['examples']:
        for f in e.get('required_files',[]):assert (ROOT/f['path']).is_file()
        if e['language']=='Python':
            ns={}; out=io.StringIO()
            with contextlib.redirect_stdout(out):exec(e['setup']+'\n'+e['code'],ns)
            if e.get("saved_plot"):
                assert (ROOT/e["saved_plot"]).is_file() and len(ns["fig"].axes)==2
            else:assert out.getvalue().strip()==e["saved_text"],e["id"]
        else:
            db=sqlite3.connect((ROOT/e['database']).as_uri()+'?mode=ro',uri=True)
            assert db.execute(e['code']).fetchall()==[(0,3.4,5,6),(30,3.4,6,6)]
            db.close()
    assert page['editorial']['first_seen_release']=='v264'
    assert all(t in pages for t in page['related']+page['map_links'])
    for p in (page['path'],page['portrait']['path'],page['share_path'],page['png_path'],page['pinterest']['image_path'],page['open_graph']['image_path']):
        assert (ROOT/p).is_file()
benchmark=json.loads((DATA/'storage_benchmark.json').read_text())
assert benchmark['rows']==365*3600==1314000 and benchmark['numeric_payload_bytes']==40*benchmark['rows']==52560000
assert benchmark['sizes_bytes']=={'CSV':75178856,'CSV (gzip)':21241717,'JSON Lines':245836355,'Parquet (Zstandard)':7808688,'SQLite (indexed)':95428608}
fixture=json.loads((DATA/'api_fixtures.json').read_text())
def load(name):
    spec=importlib.util.spec_from_file_location(name,DATA/(name+'.py'))
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
c=load('collect'); fit=load('decode_fit')
def test(method,url,kwargs,payload,call):
    class Response:
        def raise_for_status(self):pass
        def json(self):return payload
    def send(m,u,**kw):
        assert (m,u)==(method,url),(m,u)
        assert kw==dict(timeout=30,**kwargs),kw
        return Response()
    assert call(send)==payload
token={'headers':{'Authorization':'Bearer test-token'}}
test('GET','https://personal.connectapi.garmin.com/hrv-service/hrv/2026-01-01',token,fixture['garmin_hrv'],lambda s:c.garmin_hrv('test-token','2026-01-01',s))
test('GET','https://www.polaraccesslink.com/v3/exercises',{**token,'params':{'samples':'true','route':'true'}},fixture['polar_exercises'],lambda s:c.polar_exercises('test-token',s))
test('POST','https://wbsapi.withings.net/measure',{**token,'data':{'action':'getmeas','meastype':1,'startdate':1,'enddate':2}},fixture['withings'],lambda s:c.withings_weight('test-token',1,2,s))
test('GET','https://intervals.icu/api/v1/athlete/0/wellness',{'auth':('API_KEY','test-key'),'params':{'oldest':'2026-12-01','newest':'2026-12-02'}},fixture['intervals_wellness'],lambda s:c.intervals_wellness('test-key','2026-12-01','2026-12-02',s))
test('GET','https://www.strava.com/api/v3/activities/10001',token,fixture['strava_activity'],lambda s:c.strava_one_activity('test-token',10001,s))
class HttpError:
    def raise_for_status(self):raise RuntimeError('simulated HTTP error')
try:c.polar_exercises('test-token',lambda *a,**k:HttpError())
except RuntimeError:pass
else:raise AssertionError('HTTP error silently ignored')
class WithingsError:
    def raise_for_status(self):pass
    def json(self):return {'status':2555}
try:c.withings_weight('test-token',1,2,lambda *a,**k:WithingsError())
except ValueError:pass
else:raise AssertionError('provider error silently ignored')
event=c.make_calendar_event(fixture['outbound'])
method,url,kwargs=c.calendar_request(event,'test-key')
assert method=='POST' and url.endswith('/events/bulk') and kwargs['params']=={'upsert':'true'}
assert kwargs['json'][0]['external_id']=='atlas-demo-001' and '- 10m 150w' in event['description']
assert fit.extract_records({'record_mesgs':[{'timestamp':'T','heart_rate':120}]})==[{'timestamp':'T','heart_rate':120,'speed':None,'cadence':None,'distance':None}]
print('Wearables: all catalogue teaching examples, storage results, 5 mocked read contracts, 2 error paths, calendar envelope and FIT projection verified.')
