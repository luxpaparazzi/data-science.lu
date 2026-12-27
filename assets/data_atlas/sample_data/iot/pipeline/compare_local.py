from pathlib import Path
import pandas as pd
import sqlite3, tempfile

folder = next(Path(".").glob("ml-*"))
df = pd.read_parquet(folder / "hours.parquet")
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    df.to_csv(root / "hours.csv", index=False)
    df.to_parquet(root / "hours.parquet", index=False, compression="snappy")
    with sqlite3.connect(root / "hours.db") as db:
        df.to_sql("hours", db, index=False)
        sql = pd.read_sql("SELECT * FROM hours", db)
    for copy in [sql, pd.read_csv(root/"hours.csv"), pd.read_parquet(root/"hours.parquet")]:
        copy["hour"]=pd.to_datetime(copy.hour,utc=True).astype(df.hour.dtype)
        pd.testing.assert_frame_equal(df,copy,rtol=1e-10,atol=1e-10)
    for f in sorted(root.iterdir()):
        print(f.name, f.stat().st_size, "bytes")
print(df.dtypes,df.memory_usage(index=False).sum())
