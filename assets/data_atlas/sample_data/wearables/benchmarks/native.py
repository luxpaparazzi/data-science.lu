import os,sys,time,json,tempfile,sqlite3,psutil
from pathlib import Path
import numpy as np,pandas as pd,duckdb,pyarrow as pa,pyarrow.csv as csv,pyarrow.parquet as pq,psycopg
from benchmark_storage import dataset
mode=sys.argv[1]
pg=mode=='PostgreSQL'
sq=mode=='SQLite'
dd=mode=='DuckDB'
hy=mode=='Hybrid'
files=not(pg or sq or dd)
ext='csv' if mode=='CSV' else 'parquet'
tmp=tempfile.TemporaryDirectory()
root=Path(tmp.name)
data=np.fromfile('input.bin',dtype=dataset(1).to_records(index=False).dtype)
frame=pd.DataFrame.from_records(data)
expected=(data['heart_rate_bpm']>=145).reshape(-1,3600).sum(axis=1).tolist()
del data
extra=frame[:3600].copy()
extra.activity_id=1096
extra.timestamp_s+=1095*86400
fixed=frame[-3600:].copy()
fixed.heart_rate_bpm+=5
meta=[(i,1) for i in range(1,1096)]
eng=duckdb.connect(str(root/'store.db') if dd else ':memory:',config={'threads':2})
db=psycopg.connect('dbname=postgres',autocommit=True) if pg else eng if dd else sqlite3.connect(root/'local.db') if sq or hy else None
if pg:
 Path('backend').write_text(str(db.info.backend_pid))
 db.execute('create schema wearables_trial')
 db.execute('set search_path to wearables_trial')
def run(sql):return db.execute(sql)
def block(f):
 return pa.Table.from_pandas(f,preserve_index=False)
def store(f):
 if files:
  i=int(f.activity_id.iloc[0])
  dst=root/f'{i}.{ext}'
  if ext=='csv':csv.write_csv(block(f),str(dst))
  else:pq.write_table(block(f),dst,compression='zstd')
 elif sq:db.executemany('insert into samples values(?,?,?,?,?,?,?,?)',f.itertuples(index=False,name=None))
 elif pg:
  with db.cursor().copy('copy samples from stdin with (format csv)') as out:
   for b in block(f).to_batches(65536):
    buf=pa.BufferOutputStream()
    csv.write_csv(b,buf,write_options=csv.WriteOptions(include_header=False))
    out.write(memoryview(buf.getvalue()))
 else:
  eng.register('incoming',block(f))
  run('insert into samples select * from incoming')
  eng.unregister('incoming')
def versions(rows):
 if db is None:
  for i,v in rows:(root/f'{i}.rev').write_text(str(v))
 else:run('insert into versions values '+','.join(map(str,rows)))
def load():
 if db is not None:
  run('begin')
  run('create table versions(id integer primary key, v integer)')
 if files:
  for a in range(0,len(frame),3600):store(frame.iloc[a:a+3600])
 else:
  run('create table samples(timestamp_s bigint,activity_id integer,heart_rate_bpm smallint,cadence_spm smallint,speed_m_s real,altitude_m real,latitude_deg double precision,longitude_deg double precision)')
  store(frame)
  run('create index by_run on samples(activity_id)')
 versions(meta)
 if db is not None:run('commit')
def detect():
 old={i:int((root/f'{i}.rev').read_text()) for i in range(1066,1096)} if db is None else dict(run('select * from versions where id between 1066 and 1095').fetchall())
 return [i for i in range(1066,1096) if old[i]!=(2 if i==1095 else 1)]
def change(i,f,v):
 if db is not None:run('begin')
 if v!=1:
  if db is None:(root/f'{i}.rev').unlink()
  else:run(f'delete from versions where id={i}')
  if not files:run(f'delete from samples where activity_id={i}')
  elif v==0:(root/f'{i}.{ext}').unlink()
 if v:
  store(f)
  versions([(i,v)])
 if db is not None:run('commit')
def read(i=None):
 src='samples'
 if files:
  path=root/f"{i or '*'}.{ext}"
  if hy and i:assert run(f'select v from versions where id={i}').fetchone()
  src=f"read_parquet('{path}')" if ext!='csv' else f"""read_csv('{path}',header=true,auto_detect=false,columns={{'timestamp_s':'BIGINT','activity_id':'INTEGER','heart_rate_bpm':'SMALLINT','cadence_spm':'SMALLINT','speed_m_s':'FLOAT','altitude_m':'FLOAT','latitude_deg':'DOUBLE','longitude_deg':'DOUBLE'}})"""
 sql=f'select * from {src} where activity_id={i} order by timestamp_s' if i else f'select activity_id,count(*),sum(case when heart_rate_bpm>=145 then 1 else 0 end) from {src} group by activity_id order by activity_id'
 return (eng if files else db).execute(sql).fetchall()
out={'mode':mode}
def measure(name,fn):
 start=time.perf_counter()
 res=fn()
 out[name]=(time.perf_counter()-start)*1000
 return res
measure('load',load)
if dd:run('checkpoint')
if pg:run('analyze samples')
out['MB']=(run("select pg_total_relation_size('samples')+pg_total_relation_size('versions')").fetchone()[0] if pg else sum(p.stat().st_size for p in root.iterdir()))/1e6
assert measure('detect',detect)==[1095]
one=measure('fetch',lambda:read(548))
assert len(one)==3600 and np.allclose(one,frame.iloc[547*3600:548*3600].values,rtol=1e-6,atol=1e-7)
vals=measure('scan',read)
assert vals==[(i+1,3600,n) for i,n in enumerate(expected)]
measure('add',lambda:change(1096,extra,1))
assert len(read(1096))==3600
measure('edit',lambda:change(1095,fixed,2))
assert not detect() and [r[2] for r in read(1095)]==fixed.heart_rate_bpm.tolist()
measure('delete',lambda:change(1096,None,0))
assert (not (root/f'1096.{ext}').exists()) if files else not read(1096)
assert read()==vals[:-1]+[(1095,3600,int((fixed.heart_rate_bpm>=145).sum()))]
out['seconds']=sum(expected)
print(json.dumps(out))
if pg:
 run('drop table samples,versions')
 run('drop schema wearables_trial')
if db is not None:db.close()
eng.close()
tmp.cleanup()
