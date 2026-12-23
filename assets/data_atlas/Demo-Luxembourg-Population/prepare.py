"""Prepare matching dashboard extracts from the local STATEC snapshots."""

from pathlib import Path
import pandas as pd

root = Path(__file__).parent
sample = root / "sample_data"

# 1. Keep geographic identifiers as text, including leading zeros.
records = pd.read_csv(sample / "luxembourg_population.csv", dtype={"CANTON": str})
names = pd.read_csv(sample / "area_names.csv", dtype={"code": str})
recent = records.loc[records.TIME_PERIOD.between(2011, 2026)]
counts = recent.pivot(index="CANTON", columns="TIME_PERIOD", values="OBS_VALUE")

# 2. Four-digit codes identify municipalities. Check against the country row.
places = counts.loc[counts.index.str.len() == 4].astype("int32")
assert len(places) == 100
assert (places.sum() == counts.loc["T"]).all()

# 3. The first two digits identify the canton. Reconcile every year separately.
cantons = "Capellen Esch Luxembourg Mersch Clervaux Diekirch Redange Wiltz Vianden Echternach Grevenmacher Remich".split()
for number, canton in enumerate(cantons, 1):
    prefix = f"{number:02}"
    members = places.loc[places.index.str.startswith(prefix)]
    assert (members.sum() == counts.loc["C" + prefix]).all(), canton

# 4. Use the same column names and row order in both browser formats.
places.columns = ["y" + str(year) for year in places.columns]
places.index.name = "code"
places = places.reset_index().merge(names, on="code", validate="one_to_one")
places["canton"] = [cantons[int(code[:2]) - 1] for code in places.code]
places.to_parquet(
    root / "data/population.parquet", index=False, compression="snappy"
)
places.to_json(root / "data/rows.json", orient="records", force_ascii=False)
