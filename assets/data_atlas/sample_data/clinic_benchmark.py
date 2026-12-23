"""Reproduce the Atlas clinic benchmark. Only simulated records are used.

From the extracted Atlas root:
    python -m pip install duckdb
    python sample_data/clinic_benchmark.py

The default run creates temporary files for three million rows and writes
clinic_benchmark_run.csv to the working directory. Allow 2 GB of free space.
Use --copies 500 --runs 3 for a quick 100,000-row check. Run on a local disk.
"""

import argparse
import csv
import json
import platform
import random
import sqlite3
import tempfile
from pathlib import Path
from statistics import median
from time import perf_counter_ns

import duckdb

INPUT = Path(__file__).with_name("clinic_visits.csv")
SOURCES = (
    "CSV",
    "JSON Lines",
    "Parquet",
    "DuckDB SQL",
    "SQLite SQL",
    "Parquet unsorted",
)
# Compare the same three requests for each storage format.
QUERIES = {
    # The overview summarises every clinic.
    "Open": """
        SELECT clinic, COUNT(*) AS visits, SUM(wait_min) AS minutes
        FROM {source}
        GROUP BY clinic
        ORDER BY clinic
    """,
    # The filter narrows the overview to one clinic and groups by month.
    "Filter": """
        SELECT month, COUNT(*) AS visits, SUM(wait_min) AS minutes
        FROM {source}
        WHERE clinic = 'B'
        GROUP BY month
        ORDER BY month
    """,
    # Retrieve a limited set of individual visits for the selected month.
    "Drill": """
        SELECT visit_id, wait_min
        FROM {source}
        WHERE clinic = 'B' AND month = 4
        ORDER BY visit_id
        LIMIT 20
    """,
}
TYPES = "{'visit_id':'INTEGER','month':'INTEGER','clinic':'VARCHAR','wait_min':'INTEGER'}"
FIELDS = (
    "source",
    "action",
    "rows",
    "bytes",
    "setup_ms",
    "run",
    "no_cache_ms",
    "cached_ms",
    "result_rows",
    "response_bytes",
)


def quoted(path):
    return "'" + str(path).replace("'", "''") + "'"


def elapsed(start):
    return (perf_counter_ns() - start) / 1_000_000


def engine(path=":memory:", readonly=False):
    return duckdb.connect(str(path), read_only=readonly, config={"threads": 1})


def prepare(folder, copies):
    # The five offsets sum to zero. Each original mean stays unchanged.
    with engine() as con:
        con.execute(f"""
            CREATE TABLE raw AS
            SELECT (200 * i + visit_id)::INTEGER AS visit_id,
                   month::INTEGER AS month, clinic,
                   (wait_min + (i % 5) - 2)::INTEGER AS wait_min
            FROM range({copies}) AS series(i)
            CROSS JOIN read_csv({quoted(INPUT)}, header=true)
            ORDER BY visit_id
        """)
        count, total = con.execute(
            "SELECT COUNT(*), SUM(wait_min) FROM raw"
        ).fetchone()
        assert (count, total) == (200 * copies, 5300 * copies)
        con.execute(
            "CREATE TABLE ordered AS SELECT * FROM raw ORDER BY clinic, month, visit_id"
        )
        # All sources except the control use the same order. Common preparation
        # and sorting are excluded from setup_ms. It measures writing each format.
        paths = {}
        for name, file, relation, options in [
            ("CSV", "visits.csv", "ordered", "FORMAT CSV, HEADER"),
            ("JSON Lines", "visits.jsonl", "ordered", "FORMAT JSON, ARRAY FALSE"),
            (
                "Parquet",
                "visits.parquet",
                "ordered",
                "FORMAT PARQUET, COMPRESSION ZSTD, ROW_GROUP_SIZE 65536",
            ),
            (
                "Parquet unsorted",
                "unsorted.parquet",
                "raw",
                "FORMAT PARQUET, COMPRESSION ZSTD, ROW_GROUP_SIZE 65536",
            ),
        ]:
            path = folder / file
            start = perf_counter_ns()
            con.execute(f"COPY {relation} TO {quoted(path)} ({options})")
            paths[name] = (path, elapsed(start))
        path = folder / "visits.duckdb"
        start = perf_counter_ns()
        con.execute(f"ATTACH {quoted(path)} AS saved")
        con.execute("CREATE TABLE saved.visits AS SELECT * FROM ordered")
        con.execute("DETACH saved")
        paths["DuckDB SQL"] = (path, elapsed(start))
        path = folder / "visits.sqlite"
        start = perf_counter_ns()
        db = sqlite3.connect(path)
        try:
            db.execute(
                "CREATE TABLE visits (visit_id INTEGER, month INTEGER, clinic TEXT, wait_min INTEGER)"
            )
            result = con.execute("SELECT * FROM ordered")
            while chunk := result.fetchmany(50000):
                db.executemany("INSERT INTO visits VALUES (?,?,?,?)", chunk)
            db.execute(
                "CREATE INDEX clinic_lookup ON visits(clinic, month, visit_id, wait_min)"
            )
            db.commit()
        finally:
            db.close()
        paths["SQLite SQL"] = (path, elapsed(start))
    return paths


def connect(name, path):
    if name == "DuckDB SQL":
        return engine(path, True), "visits"
    if name == "SQLite SQL":
        return sqlite3.connect(path.as_uri() + "?mode=ro", uri=True), "visits"
    if name == "CSV":
        reader = f"read_csv({quoted(path)}, header=true, auto_detect=false, columns={TYPES})"
    elif name == "JSON Lines":
        reader = f"read_json({quoted(path)}, format='newline_delimited', columns={TYPES})"
    else:
        reader = f"read_parquet({quoted(path)})"
    return engine(), reader


def response(db, source, action):
    rows = db.execute(QUERIES[action].format(source=source)).fetchall()
    if action != "Drill":
        rows = [(label, n, round(total / n, 2)) for label, n, total in rows]
    return json.dumps(rows, separators=(",", ":")).encode("utf-8")


def run(paths, copies, runs):
    expected = {}
    timings = []
    rng = random.Random(177)
    for run_id in range(1, runs + 1):
        order = list(SOURCES)
        rng.shuffle(order)
        for name in order:
            path, setup = paths[name]
            start = perf_counter_ns()
            db, source = connect(name, path)
            try:
                for action in QUERIES:
                    # Opening a new connection is part of "Open" only.
                    if action != "Open":
                        start = perf_counter_ns()
                    payload = response(db, source, action)
                    uncached = elapsed(start)
                    rows = json.loads(payload)
                    if payload != expected.setdefault(action, payload):
                        raise ValueError(
                            f"{name} returned a different {action} result"
                        )
                    if action == "Open":
                        assert sum(r[1] for r in rows) == 200 * copies
                        assert rows[1] == ["B", 80 * copies, 30.0]
                    elif action == "Filter":
                        assert rows[3] == [4, 16 * copies, 38.0]
                    else:
                        assert len(rows) == 20
                    # Fixed public dataset. Real keys must include the verified
                    # permission scope, data revision and all filter values.
                    key = (name, action, copies, "public-demo-v1")
                    cache = {key: payload}
                    loops = 100000
                    start_hit = perf_counter_ns()
                    for _ in range(loops):
                        hit = cache[key]
                    cached = elapsed(start_hit) / loops
                    assert hit == payload
                    timings.append(
                        [
                            name,
                            action,
                            copies * 200,
                            path.stat().st_size,
                            round(setup, 3),
                            run_id,
                            round(uncached, 6),
                            round(cached, 9),
                            len(rows),
                            len(payload),
                        ]
                    )
            finally:
                db.close()
        print(f"Verified round {run_id} of {runs}", flush=True)
    return timings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--copies", type=int, default=15000)
    parser.add_argument("--runs", type=int, default=5)
    parser.add_argument(
        "--output", type=Path, default=Path("clinic_benchmark_run.csv")
    )
    args = parser.parse_args()
    if not (
        5 <= args.copies <= 1000000 and args.copies % 5 == 0 and args.runs > 0
    ):
        parser.error(
            "Use a positive run count and a multiple of five copies from 5 to 1000000."
        )
    if args.output.suffix.lower() != ".csv" or args.output.exists():
        parser.error(
            "Choose a new CSV filename with --output. Existing files are preserved."
        )
    print(
        "Python",
        platform.python_version(),
        "DuckDB",
        duckdb.__version__,
        "SQLite",
        sqlite3.sqlite_version,
        platform.system(),
        platform.machine(),
    )
    with tempfile.TemporaryDirectory(dir=Path.cwd()) as temp:
        data = prepare(Path(temp), args.copies)
        values = run(data, args.copies, args.runs)
    with args.output.open("x", encoding="utf-8", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(FIELDS)
        writer.writerows(values)
    print(
        "Median elapsed milliseconds. Cache hits exclude transport and rendering."
    )
    for name in SOURCES:
        for action in QUERIES:
            group = [r for r in values if r[0] == name and r[1] == action]
            print(
                name,
                action,
                "no result cache",
                round(median(r[6] for r in group), 3),
                "cache hit",
                round(median(r[7] for r in group), 7),
            )
    print("Saved the individual measurements to", args.output)


if __name__ == "__main__":
    main()
