"""Prepare the comparison map for both Quarto reports at publication time."""

from statistics import mean

YEARS = range(2011, 2027)


def series(rows):
    """Use total area and population for the group, including the national trend."""
    area = sum(row["area"] for row in rows)
    counts = [sum(row[f"y{year}"] for row in rows) for year in YEARS]
    changes = [now - prior for prior, now in zip(counts, counts[1:])]
    density = [count / area for count in counts]
    return {
        "pop": counts,
        "density": density,
        "gain": [None, *changes],
        "rate": [
            None,
            *[100 * change / prior for change, prior in zip(changes, counts)],
        ],
        "averageGain": [change / len(rows) for change in changes],
        "growthSince2011": [100 * (count / counts[0] - 1) for count in counts],
        "delta": [None, *[b - a for a, b in zip(density, density[1:])]],
        "since2011": [value - density[0] for value in density],
    }


def ranking(values):
    """Equal values share a rank. The municipal code breaks display ties."""
    high = sorted(values, key=lambda code: (-values[code], code))
    low = sorted(values, key=lambda code: (values[code], code))
    first = {}
    ranks = {}
    for position, code in enumerate(high, 1):
        ranks[code] = first.setdefault(values[code], position)
    return {"high": high, "low": low, "rank": ranks}


def map_results(data):
    rows = data["rows"]
    local = {row["code"]: series([row]) for row in rows}
    country = series(rows)
    cantons = {
        name: series([row for row in rows if row["canton"] == name])
        for name in sorted({row["canton"] for row in rows})
    }
    output = {"local": local, "country": country, "cantons": cantons, "years": {}}
    if data["ds"]:
        output["modelOrder"] = sorted(data["scores"], key=data["scores"].get)

    for year in range(2024 if data["ds"] else 2012, 2027):
        index = year - 2011
        measures = {
            key: {code: values[key][index] for code, values in local.items()}
            for key in ("pop", "gain", "rate", "density", "delta")
        }
        gains = list(measures["gain"].values())
        result = {
            "up": sum(value > 0 for value in gains),
            "down": sum(value < 0 for value in gains),
            "unchanged": gains.count(0),
        }
        if data["ds"]:
            measures["risk"] = {code: data["risk"][year][code] * 100 for code in local}
            measures["group"] = {
                code: data["analysis"]["local"][code]["group"] + 1 for code in local
            }
            result["models"] = {}
            for key in data["models"]:
                predictions = data["predictions"][year]
                errors = {}
                projections = {}
                for code in local:
                    forecast = predictions[code][key]
                    errors[code] = measures["rate"][code] - forecast
                    prior = local[code]["density"][index - 1]
                    projections[code] = prior * (1 + forecast / 100)
                absolute = {code: abs(value) for code, value in errors.items()}
                result["models"][key] = {
                    "residual": errors,
                    "error": absolute,
                    "mae": mean(absolute.values()),
                    "order": ranking(absolute),
                    "projection": projections,
                }
        result["measures"] = measures
        result["order"] = {key: ranking(values) for key, values in measures.items()}
        output["years"][year] = result
    return output
