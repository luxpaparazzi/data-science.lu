from pandas_example import by_canton
from polars_example import plan
import duckdb
import json
from pathlib import Path

con = duckdb.connect()
sql = Path("reference.sql").read_text()
results = {}
for year in range(2011, 2027):
    pandas_counts = by_canton(year).to_dict()
    polars_counts = dict(plan(year).collect().rows())
    sql_counts = dict(con.execute(sql, [year]).fetchall())
    assert len(sql_counts) == 12 and pandas_counts == polars_counts == sql_counts
    results[year] = pandas_counts
assert sum(results[2026].values()) == 690959
assert sum(results[2025].values()) == 681973
assert results[2026]["Capellen"] == 56562
Path("checked.json").write_text(json.dumps(results, indent=2))
print("All 192 canton-year totals agree in Pandas, Polars and DuckDB.")
