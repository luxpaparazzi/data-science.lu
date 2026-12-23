"""Profile a clinic filter locally on the approved 20-row teaching extract.

From the extracted Atlas folder, in a Python environment, run
    python -m pip install dash duckdb
    python sample_data/clinic_dashboard.py --check
    python sample_data/clinic_dashboard.py
Open http://127.0.0.1:8050/ and press Ctrl+C in the terminal to stop.
Keep clinic_monthly.csv and clinic_monthly.parquet next to this file.
The example serves one local user. Restart it after replacing either input.
"""

from functools import lru_cache
from pathlib import Path
from statistics import median
import sys
from time import perf_counter_ns

import duckdb
from dash import Dash, Input, Output, dcc, html

BASE = Path(__file__).resolve().parent
CSV = BASE / "clinic_monthly.csv"
PARQUET = BASE / "clinic_monthly.parquet"
MONTHS = ["All months", "January", "February", "March", "April", "May"]
CLINICS = ["All clinics", "A", "B", "C", "D"]
SCHEMA = dict(
    clinic="VARCHAR", month="BIGINT", visits="BIGINT", total_minutes="BIGINT"
)
db = duckdb.connect(":memory:")


def csv_rows():
    return db.read_csv(str(CSV), header=True, columns=SCHEMA)


def parquet_rows():
    return db.read_parquet(str(PARQUET))


# Loading and validating the database are deliberately outside the query timer.
rows = sorted(csv_rows().fetchall())
if len(rows) != 20 or rows != sorted(parquet_rows().fetchall()):
    raise ValueError("Expected the two matching 20-row clinic extracts.")
parquet_rows().create("monthly")


def query(source, clinic, month):
    # Form expressions exclusively from predefined values, never request text.
    if clinic not in CLINICS or month not in MONTHS:
        raise ValueError("Unknown selection")
    data = source()
    if clinic != CLINICS[0]:
        data = data.filter(f"clinic = '{CLINICS[CLINICS.index(clinic)]}'")
    if month != MONTHS[0]:
        data = data.filter(f"month = {MONTHS.index(month)}")
    return data.aggregate("sum(visits), sum(total_minutes)").fetchall()[0]


@lru_cache(maxsize=30)
def saved(clinic, month):
    return query(parquet_rows, clinic, month)


def memory_rows():
    return db.table("monthly")


def time_call(call, *arguments):
    start = perf_counter_ns()
    totals = call(*arguments)
    return totals, (perf_counter_ns() - start) / 1_000_000


def profile(clinic, month):
    # One cache lookup per interaction exposes the real miss or hit.
    hits = saved.cache_info().hits
    totals, elapsed = time_call(saved, clinic, month)
    hit = saved.cache_info().hits > hits
    timings = []
    for label, source in [
        ("CSV file", csv_rows),
        ("Parquet file", parquet_rows),
        ("DuckDB table in memory", memory_rows),
    ]:
        # Check agreement on every run before comparing median timings.
        samples = []
        for _ in range(5):
            result, duration = time_call(query, source, clinic, month)
            if result != totals:
                raise ValueError(
                    "Results diverged. Check both files and restart."
                )
            samples.append(duration)
        timings.append((label, median(samples)))
    timings.append(("Result cache" + (" · hit" if hit else " · miss"), elapsed))
    return totals, timings


app = Dash(
    __name__,
    title="Clinic query lab",
    serve_locally=True,
    include_assets_files=False,
)
app.index_string = """<!doctype html>
<html lang="en"><head>{%metas%}<title>{%title%}</title>{%favicon%}{%css%}
<style>
*{box-sizing:border-box}
body{margin:0;color:#153247;background:#f4f7f6;font:16px/1.5 system-ui,sans-serif}
main{width:min(92%,800px);margin:32px auto}h1{letter-spacing:-.03em;line-height:1.12}
h2{font-size:20px;margin-bottom:6px}p{color:#3f5868}
b{color:#006d65}section{display:flex;flex-wrap:wrap;gap:12px;align-items:end}
section>div{flex:1 1 144px;min-width:0}label{font-weight:bold;font-size:14px}
button{color:white;background:#006d65;border:none;padding:12px 17px;border-radius:6px;
font:600 15px system-ui;cursor:pointer}button:focus-visible{outline:3px solid #3463bd}
.summary{background:#153247;color:white;padding:18px;border-radius:8px;
font-size:20px;font-weight:650;font-variant-numeric:tabular-nums}
table{width:100%;border-spacing:0;background:white;overflow:hidden;border-radius:8px;
text-align:left;font-variant-numeric:tabular-nums}
th,td{padding:10px;border-bottom:1px solid #dae5e7}
thead{background:#dceceb}td:last-child,th:last-child{text-align:right}
.track{width:35%}i{display:block;background:#00756f;height:12px;border-radius:3px}
small{display:block;color:#405c6b;margin:10px 0}
@media(max-width:500px){main{margin:18px auto}th,td{font-size:14px;padding:8px}
.track{width:18%}.summary{font-size:17px}section>div{flex-basis:125px}}
</style></head>
<body>{%app_entry%}<footer>{%config%}{%scripts%}{%renderer%}</footer></body></html>"""


def selector(key, title, options):
    return html.Div(
        [
            html.Label(title, htmlFor=key),
            dcc.Dropdown(options, options[0], id=key, clearable=False),
        ]
    )


app.layout = html.Main(
    [
        html.B("The Data Atlas   /   Local query lab"),
        html.H1("How quickly does a clinic filter respond?"),
        html.P(
            "Select B, then April. Run the same selection again to see what the cache saves."
        ),
        html.Section(
            [
                selector("clinic", "Clinic", CLINICS),
                selector("month", "Month", MONTHS),
                html.Button("Run again", id="repeat", n_clicks=0),
            ]
        ),
        html.Div(id="result", **{"aria-live": "polite"}),
        html.Small(
            "The first three timings show the median of five local queries. The last row "
            "measures one lookup. A miss includes the Parquet query. A hit reuses its totals."
        ),
        html.H2("What can these timings tell us?"),
        html.P(
            f"Both files contain 20 simulated monthly totals. CSV uses {CSV.stat().st_size:,} bytes "
            f"and Parquet uses {PARQUET.stat().st_size:,} bytes. Opening a tiny file can dominate "
            "its scan. The database table was loaded once before timing began."
        ),
        html.P(
            "DuckDB runs all three queries. The timer includes Python and fetching the result. "
            "It excludes network and display time. Operating-system caches may already be warm. "
            "Test realistic files, filters and concurrent readers before choosing a storage format."
        ),
        html.Small(
            "January–May · Restart after updating both files to reload the table and clear the cache."
        ),
    ]
)


@app.callback(
    Output("result", "children"),
    Input("clinic", "value"),
    Input("month", "value"),
    Input("repeat", "n_clicks"),
)
def refresh(clinic, month, _):
    (visits, minutes), timings = profile(clinic, month)
    longest = max(ms for _, ms in timings) or 1
    lines = []
    for label, ms in timings:
        bar = html.I(style={"width": f"{100 * ms / longest}%"})
        lines.append(
            html.Tr(
                [
                    html.Th(label, scope="row"),
                    html.Td(bar, className="track"),
                    html.Td(f"{ms:.4f}" if ms >= 0.0001 else "<0.0001"),
                ]
            )
        )
    return [
        html.P(
            f"{minutes / visits:g} min mean wait · {visits} visits · {minutes:,} total minutes",
            className="summary",
        ),
        html.H2("Time to return the same totals"),
        html.Table(
            [
                html.Thead(
                    html.Tr([html.Th("Query path", colSpan=2), html.Th("ms")])
                ),
                html.Tbody(lines),
            ]
        ),
    ]


def check():
    for c in CLINICS:
        for m in MONTHS:
            profile(c, m)
    saved.cache_clear()
    for c, m, expected in [
        ("All clinics", "All months", (200, 5300)),
        ("B", "All months", (80, 2400)),
        ("B", "April", (16, 608)),
    ]:
        result, first = profile(c, m)
        _, repeat = profile(c, m)
        assert (
            result == expected
            and first[-1][0].endswith("miss")
            and repeat[-1][0].endswith("hit")
        )
        print(c, m, "mean minutes", result[1] / result[0])
    print("All 30 selections agree. Cache checks passed.")


if __name__ == "__main__":
    if "--check" in sys.argv:
        check()
    else:
        app.run(host="127.0.0.1", port=8050, debug=False, threaded=False)
