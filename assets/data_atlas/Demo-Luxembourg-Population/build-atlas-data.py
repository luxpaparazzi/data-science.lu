"""Rebuild the teaching extract, SQLite file and portable SQL script from the saved STATEC edition."""
from pathlib import Path
import csv, json, sqlite3
home = Path(__file__).resolve().parent
sample = home.parent / 'sample_data'
# Use the saved identifiers and canton mapping. Check the original annual values.
places = json.loads((home / 'data/rows.json').read_text())
raw = list(csv.DictReader((sample / 'luxembourg_population.csv').open(encoding='utf-8-sig')))
lookup = {(r['CANTON'],int(r['TIME_PERIOD'])):r['OBS_VALUE'] for r in raw}
assert len(lookup)==len(raw)
dim = sorted((p['code'],p['municipality'],p['canton']) for p in places)
assert len(dim)==len(set(r[0] for r in dim))==100
assert len(set(r[2] for r in dim))==12
facts=[]
for year in range(2011,2027):
    for p in places:
        value = int(lookup[p['code'],year])
        assert value == p['y'+str(year)]
        facts.append((p['code'],year,value))
    assert sum(r[2] for r in facts[-100:]) == int(lookup['T',year])
db = sqlite3.connect(':memory:')
db.executescript('''PRAGMA foreign_keys=ON;
CREATE TABLE municipalities(code TEXT PRIMARY KEY, municipality TEXT NOT NULL, canton TEXT NOT NULL);
CREATE TABLE population(code TEXT REFERENCES municipalities(code) NOT NULL, year INTEGER NOT NULL,
 residents INTEGER NOT NULL CHECK(residents>=0), PRIMARY KEY(code,year));
CREATE INDEX by_year ON population(year,code);
CREATE VIEW annual AS SELECT p.code, municipality, canton, year, residents
 FROM population p JOIN municipalities m ON m.code=p.code;
CREATE VIEW changes AS SELECT *, residents-prior AS gain,
 100.0*(residents-prior)/NULLIF(prior,0) AS growth FROM
 (SELECT *, LAG(residents) OVER(PARTITION BY code ORDER BY year) AS prior FROM annual);
''')
db.executemany('INSERT INTO municipalities VALUES(?,?,?)',dim)
db.executemany('INSERT INTO population VALUES(?,?,?)',facts)
db.commit()
assert db.execute('pragma foreign_key_check').fetchall()==[]
with (sample/'population_annual.csv').open('w',newline='',encoding='utf8') as f:
    writer=csv.writer(f)
    writer.writerow(['code','municipality','canton','year','residents'])
    writer.writerows(db.execute('SELECT * FROM annual ORDER BY year,code'))
(sample/'population.sql').write_text('\n'.join(db.iterdump())+'\n',encoding='utf8')
with sqlite3.connect(sample/'population.sqlite') as out:
    db.backup(out)
with sqlite3.connect(':memory:') as check:
    check.executescript((sample/'population.sql').read_text())
    print(check.execute('SELECT SUM(residents), SUM(gain),SUM(gain<0) FROM changes WHERE year=2026').fetchone())
