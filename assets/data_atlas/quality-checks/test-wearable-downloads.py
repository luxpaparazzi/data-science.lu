"""Run the downloadable scripts against synthetic HTTP responses only."""
import os, sys, tempfile, json, runpy, io, contextlib
from pathlib import Path
from unittest.mock import patch
try:
    import requests
except ImportError:
    from pip._vendor import requests
    sys.modules["requests"]=requests
folder = Path(__file__).resolve().parents[1]/'sample_data/wearables'
fixtures = json.loads((folder/'workflow_responses.json').read_text())
def run(name, replies, answers=()):
    calls=[]
    def respond(self, request, **kwargs):
        calls.append(request)
        res = requests.Response()
        value = replies.pop(0)
        res.status_code = 200
        res._content = value if isinstance(value,bytes) else json.dumps(value).encode()
        return res
    out=io.StringIO()
    env={k:'test' for k in ['GARMIN_PERSONAL_API_KEY','POLAR_ACCESS_TOKEN','WITHINGS_ACCESS_TOKEN','STRAVA_ACCESS_TOKEN','INTERVALS_API_KEY']}
    with patch.dict(os.environ,env),patch.object(requests.Session,'send',respond),patch('builtins.input',side_effect=answers),contextlib.redirect_stdout(out):
        runpy.run_path(str(folder/(name+'.py')))
    assert not replies
    return calls,out.getvalue()
with tempfile.TemporaryDirectory() as d:
    os.chdir(d)
    calls,out=run('garmin_runs',[b'token',fixtures['runs']])
    assert [r.method for r in calls]==['POST','GET']
    assert calls[0].headers['Authorization']=='ApiKey test' and calls[1].headers['Authorization']=='Bearer token'
    assert 'activityType=running' in calls[1].url and Path('runs.csv').read_text().splitlines()==['activity_id,km,min_per_km','7101,10.0,5.5','7102,5.0,5.0']
    assert json.loads(Path('runs.json').read_text())==fixtures['runs']
    calls,out=run('polar_fit',[fixtures['polar_exercises'],b'placeholder'])
    assert calls[1].url.endswith('/POL-01/fit') and Path('exercise.fit').read_bytes()==b'placeholder'
    assert 'No eligible' in run('polar_fit',[[]])[1]
    calls,out=run('withings_weight',[fixtures['withings']])
    assert '78.45' in out and 'action=getmeas' in calls[0].body
    assert 'Synthetic run' in run('strava_display',[[fixtures['strava_activity']]])[1]
    for kg in [None,75]:
        calls,out=run('intervals_review',[[dict(id='2026-12-01',weight=kg)]],['2026-12-01','78.45'])
        assert len(calls)==1 and calls[0].method=='GET' and ('Review PUT' in out)==(kg is None)
print('Five download scripts passed with mocked HTTP. Empty Polar list and both destination states passed.')
