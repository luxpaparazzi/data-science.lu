from pathlib import Path
import pandas as pd

path = next(Path(".").glob("ml-*/hours.parquet"))
df = pd.read_parquet(path)
print(df.shape, df.memory_usage(index=False).sum())
print(path.stat().st_size)
