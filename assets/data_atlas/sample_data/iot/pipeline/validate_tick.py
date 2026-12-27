import os, tempfile, shutil, pandas as pd, json
from pathlib import Path
from building import building, TOKEN, ENTITY
from hourly import tick
base=next(Path('.').glob('ml-*'))
with tempfile.TemporaryDirectory() as tmp:
 d=Path(tmp)
 for name in ['forecast.joblib','model_metadata.json']:
  shutil.copy(base/name,d/name)
 w=pd.read_csv('fixtures/weather_hourly.csv')
 w[w.hour<'2026-02-20T17:00:00Z'].to_csv(d/'weather.csv',index=False)
 with building(json.load(open('fixtures/ha_meter_history.json'))[0]) as url:
  os.environ.update(HA_ENTITY=ENTITY,HA_TOKEN=TOKEN,HA_URL=url,HA_INITIAL='2026-02-19T16:00:00Z')
  for at in ['2026-02-20T16:55Z','2026-02-20T18:05Z']:
   tick(d,at,True)
  assert not (d/'live/20260220-18.json').exists()
  shutil.copy('fixtures/weather_hourly.csv',d/'weather.csv')
  for at in ['2026-02-20T18:10Z','2026-02-20T19:05Z']:
   tick(d,at,True)
  assert json.load(open(d/'live/20260220-18.json'))['review']
