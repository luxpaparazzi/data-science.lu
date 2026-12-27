"""Reproduce the new examples, mock optional collectors, and test the reader/study."""
import contextlib, csv, importlib.util, io, json, os, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
def records(x):
    if isinstance(x,dict):
        yield x
        for value in x.values():yield from records(value)
    elif isinstance(x,list):
        for value in x:yield from records(value)
C=json.loads((ROOT/'infographics.json').read_text())
for ex in records(C):
    if str(ex.get('id','')).startswith('iot-') and ex.get('code'):
        out=io.StringIO()
        with contextlib.redirect_stdout(out):exec(ex['setup']+'\n'+ex['code'],{})
        assert out.getvalue().strip()==ex['saved_text'].strip(), (ex['id'],out.getvalue())
        print('Reproduced',ex['id'],flush=True)
def load(name):
    spec=importlib.util.spec_from_file_location(name,ROOT/'sample_data/iot'/f'{name}.py')
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
class Response:
    def __init__(self,data):self.data=data
    def raise_for_status(self):pass
    def json(self):return self.data
fixture=json.loads((ROOT/'sample_data/iot/ha_history.json').read_text())
def fake_ha(url,**kwargs):
    assert url.endswith('/api/history/period/2026-01-15T00:00:00Z')
    assert kwargs['headers']['Authorization']=='Bearer test-token'
    assert kwargs['params']['filter_entity_id']=='sensor.grid_power'
    return Response(fixture)
assert load('collect_ha_history').fetch_history('https://example.invalid','test-token','sensor.grid_power','2026-01-15T00:00:00Z','2026-01-16T00:00:00Z',get=fake_ha)==fixture
mqtt=load('collect_mqtt')
assert mqtt.to_record(SimpleNamespace(topic='building/grid/power',retain=False,payload=b'{"power_kw":0.42}'),'2026-01-15T06:00:00Z')['payload']=='{"power_kw":0.42}'
def fake_weather(url,**kwargs):
    assert kwargs['params']['timezone']=='GMT'
    return Response({'hourly_units':{'temperature_2m':'°C'},'hourly':{'time':['2026-01-15T00:00'],'temperature_2m':[1.5]}})
w=load('collect_weather').fetch_weather(49.61,6.13,'2026-01-15','2026-01-15',get=fake_weather)
assert str(w.hour.dt.tz)=='UTC' and w.temp_c.iloc[0]==1.5
print('Collector contracts verified with mocked responses / message',flush=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def check(page,base,width,shots):
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'index.html#sensor_iot_data')
    topic=page.locator('[data-subject=sensor_iot_data]')
    el=topic.locator('atlas-explorer');el.locator('article').wait_for()
    def shot(loc,name):
        if shots:loc.screenshot(path=str(shots/f'{name}-{width}.png'))
    def state(s):
        assert s in el.locator('[role=status]').inner_text(),el.locator('[role=status]').inner_text()
    state('21 readings · observed maximum 2.40 kW')
    shot(el,'sampling')
    el.get_by_role('button',name='5 minutes').press('Enter');state('5 readings · observed maximum 0.80 kW');shot(el,'sampling-5')
    el.get_by_role('button',name='10 minutes').click();state('3 readings · observed maximum 0.58 kW')
    el.get_by_role('button',name='Reset').click();state('21 readings')
    assert el.evaluate('e=>e.shadowRoot.querySelector("article").scrollWidth<=e.clientWidth+1')
    shot(topic.locator('object.atlas').first,'sensor-art')
    page.evaluate("location.hash='integrating_sensor_data'")
    topic=page.locator('[data-subject=integrating_sensor_data]')
    el=topic.locator('atlas-explorer');el.locator('article').wait_for()
    state('0.42 kW · platform update time');shot(el,'mapping')
    el.get_by_role('button',name='MQTT',exact=True).click();state('0.42 kW · payload timestamp')
    el.get_by_role('button',name='openHAB').click();state('0.42 kW · collector receipt time');shot(el,'mapping-openhab')
    el.get_by_role('button',name='Reset').click();state('platform update time')
    assert el.evaluate('e=>e.shadowRoot.querySelector("article").scrollWidth<=e.clientWidth+1')
    shot(topic.locator('object.atlas').first,'integration-art')
    page.evaluate("location.hash='tools-overview'")
    tools=page.locator('[data-subject=tools-overview]');shot(tools.locator('object.atlas').first,'tools-art')
    page.goto(base+'studies/smart-building/index.html')
    page.locator('#daily').wait_for()
    page.wait_for_function("document.getElementById('daily').textContent.includes('19.46')")
    assert page.locator('#energy').inner_text()=='19.46 kWh'
    assert page.locator('#cost').inner_text()=='€4.98'
    assert page.locator('#coverage').inner_text()=='24 of 24 valid intervals'
    assert '0.91 kWh' in page.locator('#calculation').inner_text()
    assert ('offline mirror' if base.startswith('file:') else 'local CSV') in page.locator('#dataStatus').inner_text(),page.locator('#dataStatus').inner_text()
    shot(page.locator('.panel'),'study-complete')
    page.select_option('#scenario','meter_missing')
    assert page.locator('#daily').inner_text()=='19.46 kWh'
    assert page.locator('#energy').inner_text()=='15.90 kWh'
    assert page.locator('#cost').inner_text()=='€3.92'
    assert page.locator('#coverage').inner_text()=='22 of 24 valid intervals'
    assert 'unknown' in page.locator('#calculation').inner_text()
    page.select_option('#hour','18');assert 'unknown' in page.locator('#calculation').inner_text()
    shot(page.locator('.panel'),'study-missing')
    page.locator('summary').click()
    assert page.locator('#rows tr').count()==24
    assert page.locator('#rows tr').nth(17).locator('td').nth(1).inner_text()=='Unknown'
    assert page.locator('#rows tr').nth(18).locator('td').nth(4).inner_text()=='Unknown'
    assert page.locator('#download').count()==0
    page.locator('#reset').click();assert page.locator('#cost').inner_text()=='€4.98'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    assert not errors,errors
    print(base.split(':')[0],width,'IoT reader and study passed',flush=True)
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as srv,sync_playwright() as pw:
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for base,width in [(f'http://127.0.0.1:{srv.server_port}/',1360),(f'http://127.0.0.1:{srv.server_port}/',390),(ROOT.as_uri()+'/',390)]:
        p=b.new_page(viewport={'width':width,'height':1000},accept_downloads=True)
        s=Path(os.environ['ATLAS_SHOTS']) if 'ATLAS_SHOTS' in os.environ and base.startswith('http') else None
        check(p,base,width,s);p.close()
    b.close();srv.shutdown()
