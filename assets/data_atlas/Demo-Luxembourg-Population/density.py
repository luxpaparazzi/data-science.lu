"""Reconcile STATEC sources. Run from either notebook or the release build."""

import csv, json
from decimal import Decimal
from pathlib import Path


def density_per_km2(residents, area_km2):
    """Use unrounded land area so rankings and checks stay reproducible."""
    return residents / area_km2


def reconcile(data):
    # DF_X010 uses its own 2018 identifiers. Never join these to today's codes.
    raw = data / "density"

    def read(name):
        with (raw / name).open(encoding="utf-8-sig", newline="") as f:
            yield from csv.DictReader(f)

    names = {
        "Luxembourg": ["Luxembourg-City"],
        "Redange/Attert": ["Redange"],
        "Groussbus-Wal": ["Grosbous", "Wahl"],
        "Bous-Waldbredimus": ["Bous", "Waldbredimus"],
    }
    hectares = {}
    for r in read("DF_X010.csv"):
        if (
            r["SPECIFICATION"] == "S01"
            and r["SURFACE_AREA"].startswith("SSL")
            and r["TIME_PERIOD"] == "2018"
        ):
            area = Decimal(r["OBS_VALUE"]) * 100
            assert area > 0 and area == int(area) and r["Surface Area"] not in hectares
            hectares[r["Surface Area"]] = int(area)
    assert len(hectares) == 102 and sum(hectares.values()) == 258636
    rows = json.loads((data / "rows.json").read_text(encoding="utf-8"))
    areas, used, density = {}, [], {}
    for p in rows:
        code, name = p["code"], p["municipality"]
        parts = names.get(name, [name])
        used.extend(parts)
        areas[code] = sum(hectares[s] for s in parts) / 100
        for year in range(2011, 2027):
            density[code, year] = density_per_km2(p[f"y{year}"], areas[code])
    assert sorted(used) == sorted(hectares) and len(areas) == len(rows) == 100
    # DF_X020 enters only after every density has been calculated.
    official = {}
    for r in read("DF_X020.csv"):
        key = r["CANTON"], int(r["TIME_PERIOD"])
        if key in density:
            assert key not in official
            official[key] = float(r["OBS_VALUE"])
    assert official.keys() == density.keys() and len(density) == 1600
    errors = {k: abs(v - official[k]) for k, v in density.items()}
    assert max(errors.values()) < 1e-6, max(errors, key=errors.get)
    return rows, areas, density, official


if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    dest = root / "data" / "density"
    rows, areas, density, official = reconcile(root / "data")
    (dest / "areas.json").write_text(json.dumps(areas, indent=2))
    with (dest / "validation.csv").open("w", newline="", encoding="utf-8") as f:
        out = csv.writer(f)
        out.writerow(
            [
                "code",
                "municipality",
                "year",
                "population",
                "area_km2",
                "calculated",
                "DF_X020",
                "difference",
            ]
        )
        for p in rows:
            c = p["code"]
            for y in range(2011, 2027):
                out.writerow(
                    [
                        c,
                        p["municipality"],
                        y,
                        p[f"y{y}"],
                        areas[c],
                        density[c, y],
                        official[c, y],
                        density[c, y] - official[c, y],
                    ]
                )
    print(
        "Validated",
        len(density),
        "maximum absolute error",
        max(abs(v - official[k]) for k, v in density.items()),
    )
    for y in [2011, 2025, 2026]:
        print(
            y,
            sorted(
                (
                    (round(density[p["code"], y], 3), p["municipality"], p[f"y{y}"])
                    for p in rows
                ),
                reverse=True,
            )[:5],
        )
