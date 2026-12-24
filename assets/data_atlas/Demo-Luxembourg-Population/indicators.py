"""Calculate and check all the rankings before the report is published."""

# Quarto runs Python once, when we publish this report.
from pathlib import Path
import json

# The BI notebook exports a two-year brief and a complete municipal history.
brief = json.loads(Path("municipalities.json").read_text(encoding="utf-8"))
rows = json.loads(Path("data/rows.json").read_text(encoding="utf-8"))
rows.sort(key=lambda row: row["code"])
by_code = {row["code"]: row for row in rows}
assert len(rows) == len(by_code) == len(brief) == 100
assert {row["code"] for row in brief} == set(by_code)
for record in brief:
    place = by_code[record["code"]]
    assert record["municipality"] == place["municipality"]
    assert record["prior"] == place["y2025"]
    assert record["current"] == place["y2026"]

# Each January is a separate stock. Sum places first and then divide.
years = range(2011, 2027)


def totals(group):
    return [sum(r[f"y{year}"] for r in group) for year in years]


def measure(counts, i):
    previous, current = counts[i - 1 : i + 1]
    change = current - previous
    return change, 100 * change / previous


country = totals(rows)
assert country[-2:] == [681973, 690959]
history = {r["code"]: totals([r]) for r in rows}
cantons = sorted({r["canton"] for r in rows})
groups = {"": rows}
for canton in cantons:
    groups[canton] = [r for r in rows if r["canton"] == canton]
assert len(cantons) == 12

# Build a reproducible reference value for the default ranking.
country_gain, _ = measure(country, len(country) - 1)
ordered = sorted(rows, key=lambda r: r["y2026"] - r["y2025"], reverse=True)
leaders = ordered[:3]
added = sum(r["y2026"] - r["y2025"] for r in leaders)
names = [r["municipality"] for r in leaders]
check = (
    f"{names[0]} City, {names[1]} and {names[2]} added {added:,} residents, "
    f"{added / country_gain:.0%} of national growth."
)
# Precompute each year's peer ranking at national and canton level.
# Codes break ties consistently with the order in the annual extract.
reports = {}
for scope, group in groups.items():
    counts = totals(group)
    reports[scope] = {"history": counts, "years": {}}
    for i, year in enumerate(years):
        if i == 0:
            continue  # 2011 supplies the first denominator.
        changes = {r["code"]: measure(history[r["code"]], i) for r in group}
        growing = [key for key, (gain, _) in changes.items() if gain > 0]
        shrinking = [key for key, (gain, _) in changes.items() if gain < 0]
        rankings = {
            "gain": sorted(growing, key=lambda k: -changes[k][0])[:10],
            "growth": sorted(changes, key=lambda k: -changes[k][1])[:10],
            "loss": sorted(shrinking, key=lambda k: changes[k][0])[:10],
            "pop": sorted(changes, key=lambda k: -history[k][i])[:10],
        }
        added = sum(changes[k][0] for k in growing)
        lost = -sum(changes[k][0] for k in shrinking)
        change, growth = measure(counts, i)
        assert added - lost == change
        reports[scope]["years"][year] = {
            "up": len(growing),
            "down": len(shrinking),
            "unchanged": len(group) - len(growing) - len(shrinking),
            "added": added,
            "lost": lost,
            "change": change,
            "growth": growth,
            "share": 100 * counts[i] / country[i],
            "rankings": rankings,
        }
# Rates are on the same scale. Subtract them to obtain percentage points.
places = []
for r in rows:
    values = history[r["code"]]
    annual = {}
    for i, year in enumerate(years):
        if i == 0:
            continue
        change, rate = measure(values, i)
        difference = rate - reports[""]["years"][year]["growth"]
        annual[year] = {
            "change": change,
            "growth": rate,
            "difference": difference,
            "share": 100 * values[i] / country[i],
        }
    places.append(
        {
            "code": r["code"],
            "municipality": r["municipality"],
            "canton": r["canton"],
            "history": values,
            "years": annual,
        }
    )

snapshot = {"places": places, "reports": reports, "years": list(years)}
