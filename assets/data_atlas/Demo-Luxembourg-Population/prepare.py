from pathlib import Path
import pandas as pd
p=Path(__file__).parent/'sample_data'
d=pd.read_csv(p/'luxembourg_population.csv',dtype={'CANTON':str})
a=pd.read_csv(p/'area_names.csv',dtype={'code':str})
d=d[d.TIME_PERIOD.between(2011,2026)].pivot(index='CANTON',columns='TIME_PERIOD',values='OBS_VALUE')
m=d.loc[d.index.str.len()==4].astype('int32')
assert len(m)==100 and (m.sum()==d.loc['T']).all()
cantons='Capellen Esch Luxembourg Mersch Clervaux Diekirch Redange Wiltz Vianden Echternach Grevenmacher Remich'.split()
for i,c in enumerate(cantons,1):
 k=f'{i:02}';assert (m[m.index.str.startswith(k)].sum()==d.loc['C'+k]).all(),c
m.columns=['y'+str(y) for y in m.columns]
m.index.name='code'
m=m.reset_index().merge(a,on='code')
m['canton']=[cantons[int(k[:2])-1] for k in m.code]
m.to_parquet(p.parent/'data/population.parquet',index=False,compression='snappy')
m.to_json(p.parent/'data/rows.json',orient='records',force_ascii=False)
