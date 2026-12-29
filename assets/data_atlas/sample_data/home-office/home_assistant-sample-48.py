from pathlib import Path
import json
import os

folder = Path(os.environ["ATLAS_RUN"]).resolve(strict=True)
meta = json.loads((folder / "model_metadata.json").read_text())
print(folder.name, meta["model_version"])
import pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error as mae

df = pd.read_parquet(folder / "hours.parquet", engine="pyarrow",
                     use_threads=False, pre_buffer=False)
cols = ["lag_1", "lag_24", "temp_lag_1", "hour_sin", "hour_cos"]
data = df.dropna(subset=cols + ["import_kwh"]).sort_values("hour")
train = data[data.hour < "2026-02-12T00:00:00Z"]
test = data[data.hour >= "2026-02-19T00:00:00Z"]

model = make_pipeline(StandardScaler(), Ridge(alpha=1.0))
model.fit(train[cols], train.import_kwh)
pred = model.predict(test[cols]).clip(min=0)
print("Yesterday MAE: %.3f kWh" % mae(test.import_kwh, test.lag_24))
print("Ridge MAE: %.3f kWh" % mae(test.import_kwh, pred))
