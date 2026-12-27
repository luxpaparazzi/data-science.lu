"""Check the nine example links and run the actual bundled code offline."""
from pathlib import Path
import tempfile,subprocess,sys,json,zipfile
root=Path(__file__).resolve().parents[1]
def walk(x):
    if isinstance(x,list):
        for item in x:yield from walk(item)
    if isinstance(x,dict):
        yield x
        for item in x.values():yield from walk(item)
pages={v['id']:v for v in walk(json.loads((root/'infographics.json').read_text())['chapters']) if 'editorial' in v}
item=pages['integrating_sensor_data']
assert len(item['examples'])==9 and len(item['implementation_sections'])==14
for key in ['web_api_data_import','sensor_iot_data','batch_streaming_incremental_processing','ml_features_training','duckdb','pipeline_orchestration_reliability']:
    assert item['id'] in pages[key]['related']
    assert any('href="#'+key+'"' in s['body'] for s in item['implementation_sections'])
subprocess.run([sys.executable,'-B',str(root/'quality-checks/verify-v268.py')],check=True)
with tempfile.TemporaryDirectory() as tmp:
    with zipfile.ZipFile(root/'sample_data/iot/sensor_pipeline_examples.zip') as archive:
        for entry in archive.namelist():
            assert archive.read(entry)==(root/'sample_data/iot/pipeline'/entry).read_bytes()
        archive.extractall(tmp)
    def run(*cmd):
        return subprocess.check_output([sys.executable,'-B',*cmd],cwd=tmp,text=True)
    run('home_ml.py')
    folder=next(Path(tmp).glob('ml-*'))
    for t,expected in [('18:05','1.201'),('18:10','Already saved'),('19:05','review True')]:
        assert expected in run('hourly.py',str(folder),'--at','2026-02-20T'+t+':00Z')
    for f in Path(tmp).glob('example_*.py'):run(f.name)
    assert 'missing_features' in run('validate_tick.py')
    run('compare_local.py')
print('v269: links, local scripts, simulated scheduling, retry and format comparisons passed.')
