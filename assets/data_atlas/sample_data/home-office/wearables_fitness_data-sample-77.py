from pathlib import Path
import tempfile, sqlite3
import duckdb
import pandas as pd

folder = tempfile.TemporaryDirectory()
path = Path(folder.name) / "run.parquet"
pd.DataFrame({"elapsed_s": [0, 1, 2],
              "heart_rate_bpm": [141, 146, 150]}).to_parquet(path)
db = sqlite3.connect(":memory:")
db.execute("""CREATE TABLE runs (
    activity_id INTEGER PRIMARY KEY, path TEXT UNIQUE NOT NULL)""")
db.execute("INSERT INTO runs VALUES (?, ?)", (7101, str(path)))
db.commit()

paths = [r[0] for r in db.execute(Path(__file__).with_name("wearables_fitness_data-sample-77-1.sql").read_text(encoding="utf-8"))]
if paths:
    seconds = duckdb.execute(
        Path(__file__).with_name("wearables_fitness_data-sample-77-2.sql").read_text(encoding="utf-8"),
        [paths]
    ).fetchone()[0]
    print("Seconds at or above 145 bpm:", seconds)
else:
    print("No current recordings")
db.close()
folder.cleanup()
