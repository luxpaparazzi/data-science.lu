"""Reconcile both published reports with municipal counts and test observations."""
import json
import re
from math import isclose
from statistics import mean


def check_map(data):
    for row in data["rows"]:
        densities = data["published"]["local"][row["code"]]["density"]
        assert len(row["d"]) == 16
        assert all(isclose(a, b, abs_tol=1e-6) for a, b in zip(row["d"], densities))
    for year, table in data["published"]["years"].items():
        for row in data["rows"]:
            code = row["code"]
            population = row["y" + year]
            prior = row["y" + str(int(year) - 1)]
            values = table["measures"]
            assert isclose(values["density"][code], population / row["area"])
            assert isclose(values["rate"][code], 100 * (population - prior) / prior)
        for key, values in table["measures"].items():
            order = table["order"][key]
            assert len(values) == 100
            for direction in ("high", "low"):
                numbers = [values[code] for code in order[direction]]
                assert numbers == sorted(values.values(), reverse=direction == "high")
            for code, value in values.items():
                assert order["rank"][code] == 1 + sum(v > value for v in values.values())


def check_scores(folder):
    page = (folder / "present.html").read_text(encoding="utf-8")
    assert "function score(" not in page and "function classify(" not in page
    tables = json.loads(re.search(r'id="published">([^<]+)</script>', page)[1])
    rows = json.loads((folder / "backtest.json").read_text(encoding="utf-8"))
    test = [r for r in rows if r["year"] >= 2024]
    assert len(test) == 300
    assert set(tables["scores"]) == {"test", "2024", "2025", "2026"}
    for year, scores in tables["scores"].items():
        sample = [r for r in test if year == "test" or str(r["year"]) == year]
        assert len({s["method"] for s in scores}) == 7
        for score in scores:
            key = score["method"]
            errors = [r["observed"] - r[key] for r in sample]
            assert isclose(score["mae"], mean(map(abs, errors)))
            if year != "test":
                records = tables["errors"][year][key]
                expected = {r["code"]: r["observed"] - r[key] for r in sample}
                assert {r["code"]: r["residual"] for r in records} == expected
                assert [r["magnitude"] for r in records] == sorted(map(abs, errors), reverse=True)

    for limit in range(5, 91, 5):
        row = tables["alerts"][str(limit)]
        actual = {i for i, r in enumerate(test) if r["observed"] < 0}
        alerts = {i for i, r in enumerate(test) if r["declineProbability"] >= limit / 100}
        hits = len(actual & alerts)
        correct = hits + len(test) - len(actual | alerts)
        assert row["tp"] == hits and row["tn"] == correct - hits
        assert row["fp"] == len(alerts - actual) and row["fn"] == len(actual - alerts)
        assert row["precision"] == (100 * hits / len(alerts) if alerts else None)
        assert row["recall"] == 100 * hits / len(actual)
        assert row["accuracy"] == 100 * correct / len(test)
    print("Verified Python report tables for 7 models, 4 periods and 18 thresholds.")
