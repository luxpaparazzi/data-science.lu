"""Reproduce the full sensor chapter download without any private account."""
from pathlib import Path
import tempfile,subprocess,sys,sqlite3,zipfile
root=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable,'-B',str(root/'quality-checks/verify-v266.py')],check=True)
with tempfile.TemporaryDirectory() as tmp:
    with zipfile.ZipFile(root/'sample_data/iot/sensor_pipeline_examples.zip') as archive:
        archive.extractall(tmp)
    for args in [['home_ml.py'],['chapter.py'],['chapter.py','--gap'],['chapter.py','--conflict'],['chapter.py','--gap','--conflict']]:
        subprocess.run([sys.executable,'-B',*args],cwd=tmp,check=True)
    with sqlite3.connect(next(Path(tmp).glob('ml-*/history.db'))) as db:
        assert db.execute('SELECT count(*),sum(review_flag) FROM evaluation').fetchone()==(168,9)
        assert db.execute('SELECT round(abs_error_kwh,3) FROM evaluation ORDER BY abs_error_kwh DESC LIMIT 1').fetchone()==(2.949,)
print("Home Assistant workflow verified.")
