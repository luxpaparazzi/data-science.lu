"""Check each model on the same 300 observations before publication."""

from pathlib import Path
import json
from statistics import mean


def load(name):
    return json.loads(Path(name + ".json").read_text(encoding="utf-8"))


profiles = load("places")
predictions = load("backtest")
results = load("summary")
test = [row for row in predictions if row["year"] >= 2024]
assert len(test) == 300 and len(profiles) == 100
assert len({(row["code"], row["year"]) for row in test}) == 300

# Reproduce each test error independently with standard Python.
for model in results["models"]:
    error = mean(abs(row["observed"] - row[model["key"]]) for row in test)
    assert abs(model["test"] - error) < 1e-8

# Check the classification result at the threshold chosen on validation.
threshold = results["classification"]["threshold"]
hits = sum(
    row["declineProbability"] >= threshold and row["observed"] < 0 for row in test
)
assert hits == results["classification"]["tp"]


def period_results(rows):
    """Score each tested method on the same set of municipality-years."""
    scores = []
    for model in results["models"]:
        key = model["key"]
        errors = [abs(row["observed"] - row[key]) for row in rows]
        scores.append({"method": key, "mae": mean(errors), "n": len(errors)})
    return sorted(scores, key=lambda score: score["mae"])


def residuals(rows, key):
    """Retain the sign of the error while ordering by its magnitude."""
    records = []
    for row in rows:
        error = row["observed"] - row[key]
        records.append(
            {
                "code": row["code"],
                "predicted": row[key],
                "observed": row["observed"],
                "residual": error,
                "magnitude": abs(error),
                "direction": "above" if error >= 0 else "below",
            }
        )
    return sorted(records, key=lambda row: (-row["magnitude"], row["code"]))


def percent(part, total):
    return 100 * part / total if total else None


def alerts_at(cutoff):
    """The slider changes the alert rule, always using all 300 test observations."""
    counts = {"tp": 0, "fp": 0, "tn": 0, "fn": 0}
    for row in test:
        decline = row["observed"] < 0
        alert = row["declineProbability"] >= cutoff / 100
        outcome = ("tp" if decline else "fp") if alert else ("fn" if decline else "tn")
        counts[outcome] += 1
    tp, fp, tn, fn = (counts[key] for key in ("tp", "fp", "tn", "fn"))
    return {
        **counts,
        "precision": percent(tp, tp + fp),
        "recall": percent(tp, tp + fn),
        "accuracy": percent(tp + tn, len(test)),
        "declines": tp + fn,
        "alerts": tp + fp,
        "flags": {p["code"]: p["declineProbability"] >= cutoff / 100 for p in profiles},
    }


def report_tables():
    scores = {"test": period_results(test)}
    errors = {}
    for year in (2024, 2025, 2026):
        rows = [row for row in test if row["year"] == year]
        scores[year] = period_results(rows)
        errors[year] = {m["key"]: residuals(rows, m["key"]) for m in results["models"]}

    groups = []
    for label in sorted({place["cluster"] for place in profiles}):
        members = [place for place in profiles if place["cluster"] == label]
        averages = {
            field: mean(p[field] for p in members)
            for field in ("mean", "volatility", "momentum")
        }
        groups.append({"label": label, "count": len(members), **averages})

    return {
        "scores": scores,
        "errors": errors,
        "groups": groups,
        "alerts": {limit: alerts_at(limit) for limit in range(5, 91, 5)},
        "variance": sum(results["variance"][:2]),
        "places": {
            p["code"]: {
                "prior": p["population"] - p["gain"],
                "risk": 100 * p["declineProbability"],
            }
            for p in profiles
        },
        "outliers": [p["code"] for p in profiles if p["outlier"]],
    }
