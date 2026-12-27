from pathlib import Path
import sqlite3

query = Path("change.sql").read_text(encoding="utf-8")
with sqlite3.connect("file:population.sqlite?mode=ro", uri=True) as db:
    print(db.execute(query).fetchall())
db.close()