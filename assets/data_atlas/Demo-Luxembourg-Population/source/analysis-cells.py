# Open Data to Decision Making
from pathlib import Path
import pandas as pd
import numpy as np
from IPython.display import display, Markdown
import matplotlib.pyplot as plt
assert Path('sample_data/luxembourg_population.csv').exists()
print('Data folder:', Path('sample_data').name)
print('pandas version:', pd.__version__)

# 1. Frame the question
# 01 · Define a local planning question
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
gain = municipal.loc[2026] - municipal.loc[2025]

print("Residents added nationally:", int(gain.sum()))
print("Municipalities losing residents:", int((gain < 0).sum()))

# 02 · Identify the dataset and its coverage
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})

print("Dataflow:", df["DATAFLOW"].unique().tolist())
print("Areas:", df["area"].nunique())
print("Reference years:", df["year"].nunique())
print("Rows:", len(df))

# 2. Import and validate
# 03 · Read the national series from SDMX-CSV
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})

selected = df["area"].eq("T") & df["year"].between(2023, 2025)
cols = ["FREQ", "area", "year", "population", "OBS_STATUS"]
series = df.loc[selected, cols].sort_values("year")
print("Annual national counts and flags:")
print(series.to_string(index=False))

# 04 · Flatten the same three observations from XML
# XML comparison only. Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.T?startPeriod=2023&endPeriod=2025&format=genericdata
from pathlib import Path
payload = Path("sample_data/lustat_population.xml").read_bytes()

import xml.etree.ElementTree as ET

root = ET.fromstring(payload)
ns = {"g": "http://www.sdmx.org/resources/sdmxml/schemas/v2_1/data/generic"}
series, = root.findall(".//g:Series", ns)  # Expect exactly one series
key = {v.attrib["id"]: v.attrib["value"]
       for v in series.findall("g:SeriesKey/g:Value", ns)}
if key != {"FREQ": "A", "CANTON": "T"}:
    raise ValueError(f"Unexpected series: {key}")

rows = []
for obs in series.findall("g:Obs", ns):
    period = obs.find("g:ObsDimension", ns)
    value = obs.find("g:ObsValue", ns)
    if period is None or period.get("id") != "TIME_PERIOD" or value is None:
        raise ValueError("Missing year or population")
    attrs = {a.attrib["id"]: a.attrib["value"]
             for a in obs.findall("g:Attributes/g:Value", ns)}
    rows.append((int(period.attrib["value"]), key["FREQ"], key["CANTON"],
                 int(value.attrib["value"]), attrs.get("OBS_STATUS", "")))

rows.sort()
if [r[0] for r in rows] != [2023, 2024, 2025]:
    raise ValueError("Check for missing, extra or duplicate years")
print("Year | Frequency | Area | Residents | Status")
for year, freq, area, count, status in rows:
    print(year, freq, area, f"{count:,}", status or "unflagged", sep=" | ")
change = rows[-1][3] - rows[0][3]
print("Change in residents:", f"{change:+,}")
print("Total growth:", f"{change / rows[0][3]:.2%}")

# 05 · Separate geographic levels
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})

df["level"] = "unknown"
df.loc[df.area.eq("T"), "level"] = "country"
df.loc[df.area.str.fullmatch(r"C[0-9]{2}"), "level"] = "canton"
df.loc[df.area.str.fullmatch(r"[0-9]{4}"), "level"] = "municipality"
print("Records by level:")
print(df.level.value_counts())

# 06 · Reconcile published totals
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

recent = municipal.loc[1983:]
gap = recent.sum(axis=1) - counts.loc[1983:, "T"]
print("Missing municipal counts:", int(recent.isna().sum().sum()))
print("Municipal sum minus published total:")
print(gap[gap != 0].head())

# 07 · Keep missing counts distinct from zero
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

print("Missing source records:")
print(df.loc[df.population.isna(), ["area", "year"]].head())
total = municipal.sum(axis=1, min_count=municipal.shape[1])
print("Complete 2010 total available:", pd.notna(total.loc[2010]))

# 3. Model the data
# 08 · Build a municipal fact table
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})

rows = df.loc[df.area.str.fullmatch(r"[0-9]{4}")]
areas = rows[["area"]].drop_duplicates()
dates = rows[["year"]].drop_duplicates()
fact = rows[["area", "year", "population"]]
print("Areas, years and facts:", len(areas), len(dates), len(fact))
print("Duplicate keys:", fact.duplicated(["area", "year"]).sum())

# 09 · Validate a many-to-one join
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})

areas = df[["area"]].drop_duplicates()
areas["national"] = areas.area.eq("T")
joined = df.merge(areas, on="area", validate="many_to_one")
print("Rows before and after:", len(df), len(joined))
print("National records:", int(joined.national.sum()))

# 10 · Prevent triple counting
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

print("All geographic levels:", int(counts.loc[2026].sum()))
print("Municipalities only:", int(municipal.loc[2026].sum()))
print("Published total:", int(counts.loc[2026, "T"]))

# 4. Report the indicators
# 11 · Calculate a growth KPI
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

before, now = counts.loc[[2025, 2026], "T"]
print("Residents:", int(now))
print("Annual change:", int(now - before))
print("Growth:", f"{now / before - 1:.2%}")

# 12 · Compare matching calendar years
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

national = counts["T"]
prior = national.reindex(national.index - 1)
prior.index = national.index
print("Annual changes in selected years:")
print((national - prior).loc[[1851, 2025, 2026]])

# 13 · Drill down from a KPI to municipalities
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
gain = municipal.loc[2026] - municipal.loc[2025]

print("National gain:", int(gain.sum()))
print("Largest three gains by municipal code:")
print(gain.nlargest(3).astype(int))

# 5. Analyse local changes
# 14 · Separate population level from annual growth
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

national = counts.loc[2021:, "T"]
trend = pd.DataFrame({"residents": national, "gain": national.diff(),
                      "growth_pct": national.pct_change() * 100})
print("Population and annual growth:")
print(trend.tail(4).round(2))

# 15 · Compare local growth with the national rate
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
gain = municipal.loc[2026] - municipal.loc[2025]

rate = gain / municipal.loc[2025]
benchmark = counts.loc[2026, "T"] / counts.loc[2025, "T"] - 1
print("National rate:", f"{benchmark:.2%}")
print("Median municipal rate:", f"{rate.median():.2%}")
print("Areas above national growth:", int((rate > benchmark).sum()))

# 16 · Reconcile gains and losses
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
gain = municipal.loc[2026] - municipal.loc[2025]

print("Gains:", int(gain[gain > 0].sum()))
print("Losses:", int(gain[gain < 0].sum()))
print("Net change:", int(gain.sum()))

# 17 · Distinguish slower growth from decline
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
gain = municipal.loc[2026] - municipal.loc[2025]

previous = municipal.loc[2025] - municipal.loc[2024]
slower = (gain > 0) & (gain < previous)
print("Grew more slowly:", int(slower.sum()))
print("Lost residents:", int((gain < 0).sum()))

# 18 · Plot annual population gains
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
import matplotlib.pyplot as plt

annual = counts.loc[2022:, "T"].diff().dropna()
print("Annual gains:", annual.astype(int).tolist())
plt.bar(annual.index.astype(str), annual, color="#087e79")
plt.title("Annual population gains in Luxembourg")
plt.ylabel("Additional residents")
plt.xlabel("Year ending on 1 January")
plt.show()

# 6. Explore distributions
# 19 · Describe municipal population sizes
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
sizes = municipal.loc[2025]

print("Residents per municipality in 2025:")
print(sizes.describe().round(2))

# 20 · Plot the distribution of municipality sizes
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
sizes = municipal.loc[2025]
import matplotlib.pyplot as plt

print("Sample skewness:", round(sizes.skew(), 2))
plt.hist(sizes, bins=25, color="#207c87")
plt.axvline(sizes.mean(), color="#ac4b20", label="Mean")
plt.axvline(sizes.median(), color="#12334c", linestyle="--", label="Median")
plt.title("Municipal population in Luxembourg, 2025")
plt.xlabel("Residents")
plt.ylabel("Municipalities")
plt.legend()
plt.show()

# 21 · Flag unusually large municipalities
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
sizes = municipal.loc[2025]

q1, q3 = sizes.quantile([0.25, 0.75])
limit = q3 + 1.5 * (q3 - q1)
print("Upper fence:", limit)
print("Above fence:", int((sizes > limit).sum()))

# 22 · Standardise municipality sizes
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
sizes = municipal.loc[2025]

z = (sizes - sizes.mean()) / sizes.std(ddof=0)
print("Highest population z-scores:")
print(z.nlargest(3).round(2))

# 23 · Compare size with absolute and relative growth
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
gain = municipal.loc[2026] - municipal.loc[2025]

size = municipal.loc[2025]
print("Size and absolute gain:", round(size.corr(gain), 3))
print("Size and relative gain:", round(size.corr(gain / size), 3))

# 24 · Draw a reproducible municipal sample
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
sizes = municipal.loc[2025]

sample = sizes.sample(n=20, random_state=42)
print("Sample mean:", round(sample.mean(), 2))
print("Full mean:", round(sizes.mean(), 2))

# 25 · Estimate sampling variability
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
sizes = municipal.loc[2025]

import numpy as np
rng = np.random.default_rng(42)
means = [rng.choice(sizes, 20, replace=False).mean() for _ in range(5000)]
print("Mean across samples:", round(np.mean(means), 2))
print("Simulated standard error:", round(np.std(means, ddof=1), 2))

# 26 · Compare sampling distributions
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
sizes = municipal.loc[2025]
import matplotlib.pyplot as plt

import numpy as np
rng = np.random.default_rng(42)
for n in [5, 40]:
    means = rng.choice(sizes, size=(3000, n), replace=True).mean(axis=1)
    print("Sample size and spread:", n, round(means.std(), 2))
    plt.hist(means, bins=35, alpha=0.55, density=True, label=f"n={n}")
plt.title("Municipal sample means with replacement")
plt.xlabel("Mean residents per municipality")
plt.ylabel("Density")
plt.legend()
plt.show()

# 7. Evaluate a forecast
# 27 · Create lagged growth features
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
area = rates["0304"]
print("Annual growth and previous growth in percent:")
print(pd.DataFrame({"target": area, "lag1": area.shift(1)}).tail(3).round(2))

# 28 · Inspect one supervised example
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
# Each feature uses only earlier annual rates from the same municipality.
rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
data = pd.DataFrame({"target": rates.stack()})
for lag in (1, 2, 3):
    data[f"lag{lag}"] = rates.shift(lag).stack()
data = data.dropna().sort_index()
years = data.index.get_level_values("year")
X = data[["lag1", "lag2", "lag3"]]
y = data["target"]

print("Feature table dimensions:", X.shape)
print("Rates for 0304 used to predict 2026:")
print(X.loc[(2026, "0304")].round(2))
print("Observed target:", round(y.loc[(2026, "0304")], 2))

# 29 · Split all municipalities by target year
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
# Each feature uses only earlier annual rates from the same municipality.
rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
data = pd.DataFrame({"target": rates.stack()})
for lag in (1, 2, 3):
    data[f"lag{lag}"] = rates.shift(lag).stack()
data = data.dropna().sort_index()
years = data.index.get_level_values("year")
X = data[["lag1", "lag2", "lag3"]]
y = data["target"]

print("Training through 2021:", int((years <= 2021).sum()))
print("Validation 2022–2023:", int(((years >= 2022) & (years <= 2023)).sum()))
print("Test 2024–2026:", int((years >= 2024).sum()))

# 30 · Check feature dates before forecasting
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
# Each feature uses only earlier annual rates from the same municipality.
rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
data = pd.DataFrame({"target": rates.stack()})
for lag in (1, 2, 3):
    data[f"lag{lag}"] = rates.shift(lag).stack()
data = data.dropna().sort_index()
years = data.index.get_level_values("year")
X = data[["lag1", "lag2", "lag3"]]
y = data["target"]

target_year = 2026
print("Latest allowed rate:", target_year - 1)
lag = X.loc[target_year, "lag1"]
print("Matches prior observations:", lag.equals(rates.loc[target_year - 1]))
print("Target excluded:", "target" not in X.columns)

# 31 · Fit a regression on three prior growth rates
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
# Each feature uses only earlier annual rates from the same municipality.
rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
data = pd.DataFrame({"target": rates.stack()})
for lag in (1, 2, 3):
    data[f"lag{lag}"] = rates.shift(lag).stack()
data = data.dropna().sort_index()
years = data.index.get_level_values("year")
X = data[["lag1", "lag2", "lag3"]]
y = data["target"]

from sklearn.linear_model import LinearRegression
model = LinearRegression().fit(X[years <= 2021], y[years <= 2021])
print("Lag coefficients:", model.coef_.round(3))
print("Intercept:", round(model.intercept_, 3))

# 32 · Limit the depth of a regression tree
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
# Each feature uses only earlier annual rates from the same municipality.
rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
data = pd.DataFrame({"target": rates.stack()})
for lag in (1, 2, 3):
    data[f"lag{lag}"] = rates.shift(lag).stack()
data = data.dropna().sort_index()
years = data.index.get_level_values("year")
X = data[["lag1", "lag2", "lag3"]]
y = data["target"]

from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error
train = years <= 2021
valid = (years == 2022) | (years == 2023)
tree = DecisionTreeRegressor(max_depth=3, random_state=1)
tree.fit(X[train], y[train])
print("Leaves:", tree.get_n_leaves())
print("Validation MAE:", round(mean_absolute_error(y[valid], tree.predict(X[valid])), 3))

# 33 · Compare forecasts against two simple baselines
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
# Each feature uses only earlier annual rates from the same municipality.
rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
data = pd.DataFrame({"target": rates.stack()})
for lag in (1, 2, 3):
    data[f"lag{lag}"] = rates.shift(lag).stack()
data = data.dropna().sort_index()
years = data.index.get_level_values("year")
X = data[["lag1", "lag2", "lag3"]]
y = data["target"]

from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error

for label, end, stop in [("Validation", 2021, 2023), ("Test", 2023, 2026)]:
    train = years <= end
    evaluate = (years > end) & (years <= stop)
    future = X[evaluate]
    predictions = {"Previous year": future["lag1"],
                   "Three-year average": future.mean(axis=1)}
    for name, model in [("Linear regression", LinearRegression()),
                        ("Tree", DecisionTreeRegressor(max_depth=3, random_state=1))]:
        model.fit(X[train], y[train])
        predictions[name] = model.predict(future)
    print("MAE in percentage points:", label)
    for name, values in predictions.items():
        print(name, round(mean_absolute_error(y[evaluate], values), 3))

# 8. Decide and monitor
# 34 · Select areas for a capacity review
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")
gain = municipal.loc[2026] - municipal.loc[2025]

print("Largest absolute gains:")
print(gain.nlargest(3).astype(int))
print("Largest relative gains in percent:")
print((100 * gain / municipal.loc[2025]).nlargest(3).round(2))

# 35 · Check a release before refreshing the dashboard
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

latest = counts.index.max()
current = municipal.loc[latest]
if current.isna().any() or current.sum() != counts.loc[latest, "T"]:
    raise ValueError("Investigate incomplete or inconsistent totals")
print("Validated year:", latest)
print("Validated municipalities:", len(current))

# 36 · Score the last forecast and prepare the next one
import pandas as pd

# Official STATEC download: https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
df = pd.read_csv("sample_data/luxembourg_population.csv", dtype={"CANTON": "string"})
df = df.rename(columns={"CANTON": "area", "TIME_PERIOD": "year",
                        "OBS_VALUE": "population"})
counts = df.pivot(index="year", columns="area", values="population").sort_index()
municipal = counts.filter(regex="^[0-9]{4}$")

rates = municipal.loc[2011:].pct_change(fill_method=None) * 100
last = rates.index.max()
forecast = rates.loc[last-3:last-1].mean()
error = (forecast - rates.loc[last]).abs()
print("Latest annual MAE:", round(error.mean(), 3))
print("Next target year:", last + 1)
print("Baseline rates for three area codes:")
print(rates.tail(3).mean().head(3).round(2))

# 9. Prepare the decision brief
import json
from pathlib import Path
import pandas as pd
from IPython.display import display
raw = pd.read_csv('sample_data/luxembourg_population.csv', dtype={'CANTON':str})
assert not raw.duplicated(['CANTON','TIME_PERIOD']).any()
all_levels = raw.pivot(index='CANTON', columns='TIME_PERIOD', values='OBS_VALUE')
areas = all_levels.filter(regex=r'^\d{4}$', axis=0)[[2025,2026]].copy()
assert areas.notna().all().all() and (areas[2025]>0).all()
assert (areas.sum() == all_levels.loc['T',[2025,2026]]).all()
areas = areas.astype(int)
areas['change'] = areas[2026]-areas[2025]
areas['growth'] = (100*areas.change/areas[2025]).round(2)
areas = areas.sort_values('change', ascending=False)
print('National gain:', areas.change.sum())
print('Declines:', (areas.change<0).sum())
display(areas.head().style.format({'growth':'{:.2f}%'}).bar(subset=['change'],color='#a7ded9'))

# Cross-check with SQL
import sqlite3
with sqlite3.connect(':memory:') as con:
    areas.to_sql('municipalities', con, index=True)
    total = con.execute('SELECT SUM(change), SUM(change < 0) FROM municipalities').fetchone()
assert total == (8986,17)
print('SQL check · change and declines:', total)

# Select an area in JupyterLab
import matplotlib.pyplot as plt
def history(area):
    lines = all_levels.loc[[area,'T'],2016:2026].T
    indexed = 100*lines/lines.iloc[0]
    ax = indexed.rename(columns={'T':'Luxembourg',area:'Area '+area}).plot(
        figsize=(8,3.4),color=['#087e78','#23486a'],marker='o',linewidth=2)
    ax.set(title='Population change since 2016',ylabel='Index · 2016 = 100',xlabel='1 January')
    ax.grid(axis='y',alpha=.2)
    plt.tight_layout()
    plt.show()
history(areas.index[0])

import ipywidgets as widgets
picker = widgets.Dropdown(options=sorted(areas.index), value=areas.index[0], description='Area')
chart = widgets.Output()
def refresh(change):
    with chart:
        chart.clear_output(wait=True)
        history(change['new'])
picker.observe(refresh, names='value')
display(picker,chart)

# Publish a small, reviewed extract
export = areas.reset_index().rename(columns={'CANTON':'code',2025:'prior',2026:'current'})
# STATEC code list CL_CANTON_COMMUNE 1.0, snapshot supplied with this notebook
names = pd.read_csv('sample_data/area_names.csv',dtype={'code':str})
export = export.merge(names, on='code', how='left', validate='one_to_one')
assert export.municipality.notna().all()
display(export.head(5))
export.to_json('municipalities.json', orient='records', indent=2)
export.to_parquet('municipalities.parquet',index=False)
assert pd.read_parquet('municipalities.parquet').equals(export)
print('Published municipal rows:', len(export))
print('Next review: compare service usage and spare capacity with the largest absolute increases.')

# Decision