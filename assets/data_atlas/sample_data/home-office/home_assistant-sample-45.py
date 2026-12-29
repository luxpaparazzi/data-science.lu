from pathlib import Path
import json
import os

folder = Path(os.environ["ATLAS_RUN"]).resolve(strict=True)
meta = json.loads((folder / "model_metadata.json").read_text())
print(folder.name, meta["model_version"])
import pandas as pd

path = folder / "hours.parquet"
df = pd.read_parquet(path, engine="pyarrow",
                     use_threads=False, pre_buffer=False)
print(df.shape, df.memory_usage(index=False).sum())
print(path.stat().st_size)
