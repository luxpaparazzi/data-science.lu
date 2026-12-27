import os,sys,psutil,time,json,subprocess
from pathlib import Path
for r in range(3):
 modes=['SQLite','PostgreSQL','DuckDB','CSV','Parquet','Hybrid']
 for mode in modes[2*r:]+modes[:2*r]:
  if mode not in sys.argv[1:] and len(sys.argv)>1:continue
  Path('backend').unlink(missing_ok=True)
  p=subprocess.Popen([sys.executable,'native.py',mode],stdout=subprocess.PIPE)
  peak=0
  while p.poll() is None:
   try:
    rss=psutil.Process(p.pid).memory_info().rss
    if Path('backend').exists():rss+=psutil.Process(int(Path('backend').read_text())).memory_info().rss
    peak=max(peak,rss)
   except (ValueError,psutil.Error):pass
   time.sleep(.02)
  if p.returncode:print('FAILED',mode,flush=True);continue
  obj=json.loads(p.stdout.read())
  obj.update(trial=r+1,RSS=peak/1e6)
  print(json.dumps(obj),flush=True)
