"""Exploratory extension. Use only past counts for features and group membership."""

from pathlib import Path
import json
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.metrics import roc_auc_score, brier_score_loss


def analyse(folder=Path(".")):
    folder = folder.resolve()
    data = folder.parent / "data"
    places = (
        pd.DataFrame(json.loads((data / "rows.json").read_text(encoding="utf8")))
        .set_index("code")
        .sort_index()
    )
    area = pd.Series(json.loads((data / "density/areas.json").read_text()))
    pop = places.filter(regex="^y").T.astype(float)
    pop.index = pop.index.str[1:].astype(int)
    density = pop / area
    rate = 100 * pop.pct_change()
    # Fix the halves before measuring subsequent growth. Give each municipality one vote.
    sparse = density.loc[2011].rank(method="first") <= 50
    growth = 100 * (pop.loc[2026] / pop.loc[2011] - 1)
    report = {"halves": {}, "years": {}, "local": {}, "features": {}}
    for label, group in [("lower", sparse), ("upper", ~sparse)]:
        report["halves"][label] = dict(
            mean=growth[group].mean(),
            median=growth[group].median(),
            start=density.loc[2011, group].median(),
            end=density.loc[2026, group].median(),
            declines=int((rate.loc[2024:2026, group] < 0).sum().sum()),
        )
    # Cluster using only pre-test information, independently of the growth-only profiles.
    # Estimate volatility from a pre-test sample. The separate descriptive profiles
    # use all 15 observed annual rates and report population SD (ddof=0).
    features = pd.DataFrame(
        dict(
            log_density=np.log(density.loc[2023]),
            growth=rate.loc[2012:2023].mean(),
            volatility=rate.loc[2012:2023].std(ddof=1),
        )
    )
    X = StandardScaler().fit_transform(features)
    labels = KMeans(n_clusters=3, n_init=30, random_state=42).fit_predict(X)
    groups = sorted(set(labels), key=lambda k: density.loc[2023, labels == k].median())
    report["clusters"] = []
    for k in groups:
        use = labels == k
        report["clusters"].append(
            dict(
                n=int(use.sum()),
                median=density.loc[2023, use].median(),
                growth=features.growth[use].mean(),
                sd=features.volatility[use].mean(),
                future=rate.loc[2024:2026, use].mean().mean(),
            )
        )
    for i, c in enumerate(places.index):
        report["local"][c] = dict(group=groups.index(labels[i]), lower=bool(sparse[c]))
    for yr in (2024, 2025, 2026):
        x = density.loc[yr - 1]
        y = rate.loc[yr]
        slope = np.polyfit(np.log2(x), y, 1)[0]
        report["years"][yr] = dict(r=x.corr(y), slope=slope, rank=x.rank().corr(y.rank()))
    # The same training and scoring windows as the original seven methods.
    frame = pd.concat(
        [
            pd.DataFrame(
                dict(
                    year=t,
                    target=rate.loc[t],
                    lag1=rate.loc[t - 1],
                    lag2=rate.loc[t - 2],
                    lag3=rate.loc[t - 3],
                    log_density=np.log(density.loc[t - 1]),
                )
            )
            for t in range(2015, 2027)
        ]
    )
    saved = json.loads((folder / "backtest.json").read_text())
    for name, cut, end in [("validation", 2021, 2023), ("test", 2023, 2026)]:
        train = frame[frame.year <= cut]
        test = frame[(frame.year > cut) & (frame.year <= end)]
        out = {}
        for use in (False, True):
            cols = ["lag1", "lag2", "lag3"] + (["log_density"] if use else [])
            pred = LinearRegression().fit(train[cols], train.target).predict(test[cols])
            error = abs(test.target - pred)
            if not use:
                expected = {(r["year"], r["code"]): r["linear"] for r in saved}
                assert np.allclose(
                    pred, [expected[t, c] for t, c in zip(test.year, test.index)], atol=1e-8
                )
            prob = (
                make_pipeline(StandardScaler(), LogisticRegression())
                .fit(train[cols], train.target < 0)
                .predict_proba(test[cols])[:, 1]
            )
            out["density" if use else "base"] = dict(
                mae=error.mean(),
                auc=roc_auc_score(test.target < 0, prob),
                brier=brier_score_loss(test.target < 0, prob),
                byyear={int(t): v for t, v in error.groupby(test.year).mean().items()},
            )
        report["features"][name] = out
    for m in json.loads((folder / "summary.json").read_text())["models"]:
        k = m["key"]
        cases = [r for r in saved if r["year"] >= 2024]
        err = np.array([abs(r["observed"] - r[k]) for r in cases])
        prior = np.array([density.loc[r["year"] - 1, r["code"]] for r in cases])
        report.setdefault("errors", {})[k] = dict(
            correlation=np.corrcoef(err, prior)[0, 1],
            lower=err[[sparse[c["code"]] for c in cases]].mean(),
            upper=err[[not sparse[c["code"]] for c in cases]].mean(),
            perkm=np.mean(err * prior / 100),
        )
    return report


if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    result = analyse(root)
    (root / "density_results.json").write_text(
        json.dumps(result, indent=2, allow_nan=False)
    )
    print({k: v for k, v in result.items() if k not in ("local", "errors")})
    print(result["errors"]["average"])
