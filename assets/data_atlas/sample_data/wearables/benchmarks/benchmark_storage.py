"""Generate a synthetic daily runner's year, measure storage, and remove temporary files.
Run locally: python sample_data/wearables/benchmark_storage.py
Requires numpy, pandas, pyarrow; records file sizes, not query timings.
"""
import argparse
import gzip
import json
import sqlite3
import tempfile
from pathlib import Path
import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

def dataset(days=365, seconds=3600, interval=1):
    offsets = np.arange(0, seconds, interval, dtype=np.int64)
    t = np.tile(offsets, days)
    run = np.repeat(np.arange(1, days + 1, dtype=np.int32), len(offsets))
    # Synthetic signals and fictional coordinates, not personal measurements.
    rng = np.random.default_rng(42)
    n = len(t)
    return pd.DataFrame({
        "timestamp_s": 1767258000 + (run.astype(np.int64) - 1) * 86400 + t,
        "activity_id": run,
        "heart_rate_bpm": np.clip(np.round(135 + 15*np.sin(t/600) +
                              rng.normal(0, 3, n)), 0, 250).astype(np.int16),
        "cadence_spm": np.round(165 + rng.normal(0, 4, n)).astype(np.int16),
        "speed_m_s": np.round(3 + 0.25*np.sin(t/300) +
                              rng.normal(0, .08, n), 4).astype(np.float32),
        "altitude_m": np.round(120 + 20*np.sin(t/550), 3).astype(np.float32),
        "latitude_deg": np.round(0.10 + 0.01*np.sin(t/600), 6),
        "longitude_deg": np.round(-30.0 + 0.01*np.cos(t/600), 6),
    })

def measure(days=365, seconds=3600, interval=1):
    frame=dataset(days, seconds, interval)
    schema=pa.schema([(name, pa.from_numpy_dtype(dtype))
                      for name,dtype in frame.dtypes.items()])
    payload_bytes=sum(dtype.itemsize for dtype in frame.dtypes)*len(frame)
    with tempfile.TemporaryDirectory() as folder:
        root=Path(folder)
        parts={
            "CSV": root/"samples.csv",
            "CSV (gzip)": root/"samples.csv.gz",
            "JSON Lines": root/"samples.jsonl",
            "Parquet (Zstandard)": root/"samples.parquet",
            "SQLite (indexed)": root/"samples.sqlite",
        }
        frame.to_csv(parts["CSV"], index=False)
        with parts["CSV"].open("rb") as source, gzip.open(parts["CSV (gzip)"],"wb",compresslevel=6) as target:
            for chunk in iter(lambda:source.read(1024*1024),b""):
                target.write(chunk)
        frame.to_json(parts["JSON Lines"],orient="records",lines=True,double_precision=10)
        pq.write_table(pa.Table.from_pandas(frame,schema=schema,preserve_index=False),
                       parts["Parquet (Zstandard)"],compression="zstd")
        with sqlite3.connect(parts["SQLite (indexed)"]) as db:
            frame.to_sql("samples",db,index=False)
            db.execute("CREATE UNIQUE INDEX sample_key ON samples(activity_id,timestamp_s)")
            db.commit()
            assert db.execute("SELECT COUNT(*) FROM samples").fetchone()[0]==len(frame)
        assert pq.read_metadata(parts["Parquet (Zstandard)"]).num_rows==len(frame)
        sizes={name:path.stat().st_size for name,path in parts.items()}
    return {"days":days,"seconds_per_run":seconds,"interval_s":interval,
            "rows":len(frame),"numeric_payload_bytes":payload_bytes,
            "bytes_per_row":payload_bytes//len(frame) if len(frame) else 0,
            "sizes_bytes":sizes,"schema":{name:str(dtype) for name,dtype in frame.dtypes.items()},
            "versions":{"numpy":np.__version__,"pandas":pd.__version__,
                        "pyarrow":pa.__version__,"sqlite":sqlite3.sqlite_version}}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days",type=int,default=365)
    parser.add_argument("--seconds",type=int,default=3600)
    parser.add_argument("--interval",type=int,default=1)
    args=parser.parse_args()
    if min(args.days,args.seconds,args.interval)<=0:parser.error("Positive inputs required.")
    print(json.dumps(measure(args.days,args.seconds,args.interval),indent=2))
