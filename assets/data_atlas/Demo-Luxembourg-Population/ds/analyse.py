# %% [markdown]
# # Machine learning pipeline with Python
# **Luxembourg Population (DS/ML)** · 100 municipalities · annual counts on 1 January, 2011–2026
#
# Start with the reconciled municipal series from [Luxembourg Population (BI)](https://www.data-science.lu/demos/luxembourg-population). Use pandas to prepare features and scikit-learn to standardise data, cluster municipalities and train regression and classification models. Evaluate predictions on later years.
#
# Each municipality has equal weight. Keep descriptive features from the full series separate from predictors available at each forecast date.
#
# [STATEC · DF_X021](https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile) · [Data Atlas · Define the prediction target](https://www.data-science.lu/data-atlas/scientific_problem_formulation/)
#
# ### 01 · Import and validate the BI dataset
# The BI workflow has already excluded canton and country totals. Keep the four-digit code as text. Put years on rows so a shift of one row always means one calendar year.
# %%
from pathlib import Path
import json
import numpy as np
import pandas as pd

snapshot = Path("../data/rows.json")
places = pd.DataFrame(json.loads(snapshot.read_text(encoding="utf-8")))
places = places.set_index("code", verify_integrity=True).sort_index()
counts = places.filter(regex=r"^y[0-9]{4}$").T
counts.index = counts.index.str[1:].astype(int)
counts = counts.sort_index()
assert counts.index.tolist() == list(range(2011, 2027))
assert counts.shape == (16, 100) and (counts > 0).all().all()
assert counts.loc[2026].sum() == 690959
rates = 100 * counts.pct_change(fill_method=None).iloc[1:]
print("Annual rates per municipality:", len(rates))
print("Municipalities:", len(places))
print("2026 residents:", f"{counts.loc[2026].sum():,}")
# %% [markdown]
# ### 02 · Correlation of population size with gains and growth rates
# Compare absolute and relative change using [Pearson correlation](https://www.data-science.lu/data-atlas/covariance_correlation/) with and without the largest municipality. Each point represents a municipality.
# %%
import matplotlib.pyplot as plt

start = counts.loc[2025]
gain = counts.loc[2026] - start
observed = rates.loc[2026]
correlations = {}
fig, axes = plt.subplots(1, 2, figsize=(9, 3.5), layout="constrained")
for ax, (name, values) in zip(axes, [("gain", gain), ("growth", observed)]):
    r = start.corr(values)
    correlations[name] = r
    other = start.drop(start.idxmax())
    correlations[name + "WithoutLargest"] = other.corr(values)
    print(f"{name.title()} · r = {r:.3f}, excluding the largest = {other.corr(values):.3f}")
    ax.scatter(start / 1000, values, color="#087e82", s=25, alpha=.76)
    ax.axhline(0, color="#aebfc8", linewidth=.8)
    ax.set(xlabel="2025 population (thousands)",
           ylabel="Residents gained" if name == "gain" else "Growth (%)",
           title=f"{name.title()} · r = {r:.3f}")
plt.show()
plt.close()
# %% [markdown]
# Larger places tend to add more residents. The relationship nearly disappears when we divide by the starting population. A near-zero correlation still allows nonlinear patterns. Neither chart identifies the causes of growth.
#
# ### 03 · Outlier detection with interquartile fences
# Find annual rates below the lower quartile minus 1.5 interquartile ranges or above the upper quartile plus 1.5 ranges. Keep all observations. The [fences](https://www.data-science.lu/data-atlas/robust_statistics/) identify places to check against local context.
# %%
q1, q3 = observed.quantile([.25, .75])
iqr = q3 - q1
lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
flag = ~observed.between(lower, upper)
outliers = dict(lower=lower, upper=upper, count=int(flag.sum()))
print(f"Growth fences: {lower:.3f}% to {upper:.3f}%")
for code in observed[flag].sort_values().index:
    print(f"{places.at[code, 'municipality']}: {gain[code]:+,} people ({observed[code]:+.2f}%)")
# %% [markdown]
# ### 04 · Distribution analysis
# Use three features for each place. The mean is the arithmetic average of 15 annual rates. Volatility is their population standard deviation. Momentum compares the final five annual rates with the first five. A negative value means slower recent growth and can occur even as population rises.
#
# These [features](https://www.data-science.lu/data-atlas/feature_engineering/) describe the complete history through 2026. They must stay outside the forecasting models.
# %%
from sklearn.preprocessing import StandardScaler

features = pd.DataFrame({
    "mean": rates.mean(),
    "volatility": rates.std(ddof=0),
    "momentum": rates.loc[2022:2026].mean() - rates.loc[2012:2016].mean(),
})
scaled = StandardScaler().fit_transform(features)
print("Median municipality across each feature")
print(features.median().round(3).to_string())
# %% [markdown]
# ### 05 · Clustering with K-means, Ward and DBSCAN
# [K-means](https://www.data-science.lu/data-atlas/clustering/) groups places that are close on the three standardised features. Try two to five groups and compare silhouette scores. A value near 1 indicates clear separation. Values near zero suggest overlap.
# %%
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

scores = {}
for k in range(2, 6):
    groups = KMeans(n_clusters=k, n_init=40, random_state=42).fit_predict(scaled)
    scores[str(k)] = silhouette_score(scaled, groups)
    if k == 3:
        chosen = groups
    print(f"{k} groups · silhouette {scores[str(k)]:.3f}")

# Assign names by the mean change in growth within each group.
order = features.groupby(chosen).momentum.mean().sort_values().index
labels = ["Slowing growth", "Steadier growth", "Faster recent growth"]
names = pd.Series(chosen, index=features.index).map(dict(zip(order, labels)))
profiles = features.groupby(names).mean().loc[labels]
profiles.index.name = "label"
profiles.insert(0, "count", names.value_counts())
print("Average growth (%), volatility and momentum (percentage points)")
print(profiles.round(2).to_string())
# %% [markdown]
# Two groups separate slightly better. Three distinguish a slowing profile from one with faster recent growth. The labels describe averages, and individual members may differ. These profiles are exploratory and depend on the features, dates and choice of group count.
#
# Compare [Ward hierarchical clustering](https://www.data-science.lu/data-atlas/hierarchical_clustering/) at the same group count. The adjusted Rand index measures agreement in which pairs of places are grouped together. A value of 1 means complete agreement and 0 is the chance reference. [DBSCAN](https://www.data-science.lu/data-atlas/density_based_clustering/) searches for dense regions without fixing the group count. Its result depends strongly on the radius.
# %%
from sklearn.cluster import AgglomerativeClustering, DBSCAN
from sklearn.metrics import adjusted_rand_score

ward = AgglomerativeClustering(n_clusters=3, linkage="ward").fit_predict(scaled)
dense = DBSCAN(eps=0.8, min_samples=5).fit_predict(scaled)
comparison = dict(wardARI=adjusted_rand_score(chosen, ward),
                  wardSilhouette=silhouette_score(scaled, ward),
                  dbscanGroups=len(set(dense) - {-1}),
                  dbscanNoise=int((dense == -1).sum()))
print(f"Ward · silhouette {comparison['wardSilhouette']:.3f}")
print(f"Ward vs K-means · adjusted Rand index {comparison['wardARI']:.3f}")
print("DBSCAN · groups:", comparison["dbscanGroups"],
      "· outside dense groups:", comparison["dbscanNoise"])
# %% [markdown]
# Ward and K-means agree only partly. The density rule finds one dense group and leaves 28 places outside it. A three-way split is one way of summarising the histories. It is not a fixed geographic division.
#
# ### 06 · Dimensionality reduction with PCA
# [Principal component analysis](https://www.data-science.lu/data-atlas/dimensionality_reduction/) rotates the feature space. The first two axes retain the greatest available variance in two dimensions. Colour shows membership based on all three features.
# %%
from sklearn.decomposition import PCA

pca = PCA(n_components=2)
coords = pca.fit_transform(scaled)
variance = pca.explained_variance_ratio_ * 100
print(f"Share of variance displayed: {variance.sum():.2f}%")
print(pd.DataFrame(pca.components_, columns=features.columns,
                   index=["PC1", "PC2"]).round(3).to_string())
fig, ax = plt.subplots(figsize=(8, 4), layout="constrained")
for label, colour, marker in zip(labels, ["#af501f", "#23568c", "#087e82"], ["^", "o", "s"]):
    x, y = coords[names == label].T
    ax.scatter(x, y, label=label, color=colour, marker=marker, s=35, alpha=.80)
ax.set(xlabel=f"PC1 ({variance[0]:.1f}%)", ylabel=f"PC2 ({variance[1]:.1f}%)")
ax.legend(frameon=False, loc="lower center", bbox_to_anchor=(.5, 1), ncol=3, fontsize=9)
plt.show()
plt.close()
# %% [markdown]
# ### 07 · Feature engineering for one-year forecasts
# Predict the annual growth rate ending in the target year from the previous three annual rates. The earliest target is 2015. The 2026 forecast uses growth for 2023, 2024 and 2025. All 100 places move across the [time split](https://www.data-science.lu/data-atlas/training_validation_testing/) together.
# %%
rates.index.name = "year"
data = pd.DataFrame({"observed": rates.stack()})
for n in [1, 2, 3]:
    data[f"lag{n}"] = rates.shift(n).stack()
data = data.dropna().sort_index()
years = data.index.get_level_values("year")
X = data[["lag1", "lag2", "lag3"]]
y = data.observed
assert len(data) == 1200 and years.min() == 2015
print("Target year, municipality, observed rate and earlier rates (%)")
print(data.loc[[(2026, "0302")]].round(3).to_string())
# %% [markdown]
# ### 08 · Chronological training, validation and testing
# Compare two simple rules against five estimators. Linear regression can weight the lags differently. Ridge shrinks the weights. A shallow tree partitions the rates, a forest averages trees and [nearest neighbours](https://www.data-science.lu/data-atlas/distance_measures_knn/) average similar histories. Scaling inside each pipeline uses training data only.
#
# Train through 2021 to validate on 2022–23. Refit through 2023 for the 2024–26 test. Within each block, update the observed lag values each year while holding the fitted parameters fixed. This is a sequence of one-year forecasts. No model sees later years or the descriptive profiles.
# %%
from sklearn.linear_model import LinearRegression, Ridge, LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.neighbors import KNeighborsRegressor

models = {
    "linear": LinearRegression(),
    "tree": DecisionTreeRegressor(max_depth=3, random_state=1),
    "ridge": make_pipeline(StandardScaler(), Ridge(alpha=100)),
    "forest": RandomForestRegressor(n_estimators=100, min_samples_leaf=15,
                                    random_state=1, n_jobs=1),
    "knn": make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=20)),
}
titles = {"previous": "Previous year", "average": "Three-year average",
          "linear": "Linear regression", "tree": "Decision tree",
          "ridge": "Ridge regression", "forest": "Random forest",
          "knn": "Nearest neighbours"}
blocks = []
for split, cutoff, stop in [("Validation", 2021, 2023), ("Test", 2023, 2026)]:
    train = years <= cutoff
    evaluate = (years > cutoff) & (years <= stop)
    future = X[evaluate]
    forecast = pd.DataFrame({"observed": y[evaluate], "previous": future.lag1,
                             "average": future.mean(axis=1)})
    for key, model in models.items():
        model.fit(X[train], y[train])
        forecast[key] = model.predict(future)
    logit = make_pipeline(StandardScaler(), LogisticRegression())
    logit.fit(X[train], y[train] < 0)
    forecast["declineProbability"] = logit.predict_proba(future)[:, 1]
    blocks.append(forecast)
    print(f"{split} · {train.sum()} training rows · {len(forecast)} forecasts per method")
backtest = pd.concat(blocks)
# %% [markdown]
# ### 09 · Regression models and baseline comparison
# [Mean absolute error](https://www.data-science.lu/data-atlas/model_evaluation/) averages the absolute difference between predicted and observed growth rates. One percentage point counts equally for every municipality. Lower is better. Inspect individual test years as well as the pooled score.
# %%
from sklearn.metrics import mean_absolute_error

valid, test = blocks
results = []
for key, label in titles.items():
    by_year = {str(year): mean_absolute_error(g.observed, g[key])
               for year, g in test.groupby(level="year")}
    results.append(dict(key=key, label=label, byYear=by_year,
                        validation=mean_absolute_error(valid.observed, valid[key]),
                        test=mean_absolute_error(test.observed, test[key])))
table = pd.DataFrame([{"Model": m["label"], "Validation": m["validation"],
                       "Test": m["test"], **m["byYear"]} for m in results])
print("Mean absolute error (percentage points)")
print(table.set_index("Model").round(3).to_string())
print("Lowest validation MAE:", table.loc[table.Validation.idxmin(), "Model"])
fig, ax = plt.subplots(figsize=(8, 3.5), layout="constrained")
ax.barh(table.Model, table.Test, color=["#087e82"] * 2 + ["#23568c"] * 5)
ax.invert_yaxis()
ax.set(xlabel="Mean absolute error on 2024–26 (percentage points)")
for i, value in enumerate(table.Test):
    ax.text(value + .02, i, f"{value:.3f}", va="center")
ax.set_xlim(0, table.Test.max() * 1.15)
plt.show()
plt.close()
# %% [markdown]
# Compare the three-year average with linear regression. The simple average has a smaller test error. Three test years give limited evidence about performance in later years. Economic shocks can affect many places at once, so 300 rows do not represent 300 independent years.
#
# **Error analysis by population size** Freeze the groups using the last count before the test period. A similar gain in residents corresponds to a larger percentage change in a smaller place. Compare [group errors](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--model-fairness-and-group-error-rates) in percentage points.
# %%
median = counts.loc[2023].median()
smaller = counts.loc[2023].le(median)
small = test.index.get_level_values("code").isin(smaller[smaller].index)
size_errors = dict(median=int(median), smallN=int(small.sum()), largeN=int((~small).sum()), models=[])
for key, label in titles.items():
    miss = (test.observed - test[key]).abs()
    size_errors["models"].append(dict(key=key, label=label, small=miss[small].mean(),
                                      large=miss[~small].mean()))
print(f"2023 median: {median:,.0f} residents · small group at or below median")
print("Mean absolute error, 2024–26 · 150 forecasts in each group (percentage points)")
print(pd.DataFrame(size_errors["models"]).set_index("label")[["small","large"]].round(3).to_string())
# %% [markdown]
# Every method has larger percentage-point errors for smaller places. A national summary alone would hide this difference. This comparison does not imply that errors in the number of people are larger there.
#
# ### 10 · Binary classification and threshold evaluation
# A decline means strictly negative growth. The [logistic model](https://www.data-science.lu/data-atlas/logistic_regression/) estimates its probability from the same three prior rates. Suppose at most one place in ten can be reviewed. Use the lowest candidate [warning threshold](https://www.data-science.lu/data-atlas/classification_thresholds_roc/) that keeps the fraction flagged within 10% on validation in this retrospective example. Carry it unchanged into the test. The test share may differ. Review both missed declines and false alarms against the rule that always predicts no decline.
# %%
from sklearn.metrics import confusion_matrix, roc_auc_score

threshold = next(t for t in [.05, .10, .15, .20, 1.]
                 if (valid.declineProbability >= t).mean() <= .10)
print(f"Threshold: {threshold:.0%} · validation flags: {(valid.declineProbability >= threshold).sum()} of {len(valid)}")
actual = test.observed < 0
warning = test.declineProbability >= threshold
tn, fp, fn, tp = map(int, confusion_matrix(actual, warning, labels=[False, True]).ravel())
classification = dict(tp=tp, fp=fp, tn=tn, fn=fn, threshold=threshold,
                      auc=roc_auc_score(actual, test.declineProbability),
                      precision=100 * tp / max(1, tp + fp), recall=100 * tp / max(1, tp + fn),
                      accuracy=100 * (tp + tn) / len(actual), baseline=100 * (~actual).mean())
print(f"ROC AUC: {classification['auc']:.3f}")
print("Warnings that matched declines:", tp, "· false alarms:", fp)
print("Missed declines:", fn, "· correct non-declines:", tn)
for key in ["precision", "recall", "accuracy", "baseline"]:
    print(f"{key.title()}: {classification[key]:.1f}%")
# %% [markdown]
# Only six of 22 warnings identify a decline. The model misses 39 of 45 declines. The baseline catches none, although it has higher accuracy. A warning can prompt a review, but it does not explain why a place shrank. The probabilities have not been independently calibrated. Choosing a threshold for real use would require a cost for each kind of error.
#
# Across all thresholds, area under the receiver operating characteristic curve (ROC AUC) is close to the chance reference of 0.5. For a randomly chosen pair consisting of a decline and a non-decline, the model gives the decline a higher score about 53% of the time, counting ties at half weight.
#
# **Sensitivity analysis** The next comparisons are exploratory. Use identical dates and predictors for supervised methods. Use the final split without further tuning. Fit through 2023 and evaluate on 2024–26. Lower MAE and higher ROC AUC are preferable. Compare groupings using all 15 historical rates, separately from forecasting.
# %%
from sklearn.linear_model import ElasticNet
from sklearn.svm import SVC
from sklearn.naive_bayes import GaussianNB
from sklearn.mixture import GaussianMixture
from sklearn.inspection import permutation_importance

extra = []
def record(method, metric, result, note):
    extra.append(dict(method=method, metric=metric, result=result, note=note))
    print(f"{method} · {metric}: {result}")
    print(" ", note)

fit = years <= 2023
held = years >= 2024
elastic = make_pipeline(StandardScaler(), ElasticNet(alpha=.1, l1_ratio=.5))
elastic.fit(X[fit], y[fit])
mae = mean_absolute_error(y[held], elastic.predict(X[held]))
record("Elastic net", "Growth MAE", f"{mae:.3f} pp", "Mixes two penalties on the lag weights.")

alternatives = {
    "Support vector machine": (make_pipeline(StandardScaler(), SVC(class_weight="balanced")),
                               "Ranks cases by distance from a curved decision boundary."),
    "Gaussian naïve Bayes": (GaussianNB(), "Assumes independent lag values within each class."),
    "Weighted logistic regression": (make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced")),
                                     "Gives decline and non-decline equal total weight during fitting.")
}
for method, (clf, note) in alternatives.items():
    clf.fit(X[fit], y[fit] < 0)
    ranking = (clf.decision_function(X[held]) if hasattr(clf, "decision_function")
               else clf.predict_proba(X[held])[:, 1])
    auc = roc_auc_score(y[held] < 0, ranking)
    record(method, "Decline ROC AUC", f"{auc:.3f}", note)

mixture = GaussianMixture(n_components=3, n_init=10, random_state=42).fit(scaled)
agreement = adjusted_rand_score(chosen, mixture.predict(scaled))
record("Gaussian mixture", "Agreement with K-means", f"{agreement:.3f} ARI",
       "Assigns each place to its most probable component. A value of 1 indicates identical partitions.")

# Shuffle one lag at a time within year, preserving the national context.
importance = []
for year in [2024, 2025, 2026]:
    use = years == year
    perm = permutation_importance(models["linear"], X[use], y[use], n_repeats=20,
                                  scoring="neg_mean_absolute_error", random_state=1)
    importance.append(perm.importances_mean)
diff = np.mean(importance, axis=0)
record("Permutation importance", "Change in linear MAE",
       ", ".join(f"{v:+.3f}" for v in diff) + " pp",
       "Shuffle lags 1, 2 and 3 separately within years. Larger increases suggest greater reliance on that lag.")
# %% [markdown]
# The Atlas explains [elastic net](https://www.data-science.lu/data-atlas/stat-further/#stat-further--elastic-net-regression), [support vector machines](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--support-vector-machines-svms), [naïve Bayes](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--naive-bayes-classification) and [class weighting](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--class-weighting-and-resampling). For the last two checks see [Gaussian mixtures](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--gaussian-mixture-models) and [permutation importance](https://www.data-science.lu/data-atlas/data-science-further/#data-science-further--permutation-feature-importance).
#
# These comparisons show how conclusions depend on assumptions. Searching for the strongest result after reviewing the test data would require a new, untouched evaluation period. The adjusted Rand index (ARI) measures grouping agreement, while the forecast errors and decline scores answer different questions.
#
# ### 11 · Residual analysis by municipality
# Use linear regression as a transparent reference for each municipality. Subtract predicted growth from observed growth. A positive residual means actual growth exceeded the forecast. Compare the three-year average and the longer-term profile for context.
# %%
last = test.loc[2026]
detail = places[["municipality", "canton"]].copy()
detail["population"] = counts.loc[2026]
detail["gain"] = gain
detail["observed"] = observed
detail["predicted"] = last.linear
detail["residual"] = observed - last.linear
detail["average"] = last.average
detail["cluster"] = names
detail[["pc1", "pc2"]] = coords
detail = detail.join(features)
detail["outlier"] = flag
detail["declineProbability"] = last.declineProbability
assert len(detail) == 100 and not detail.isna().any().any()
print("Growth rates (%) and linear regression residuals (percentage points)")
print(detail[["municipality", "observed", "predicted", "residual", "average"]]
      .sort_values("municipality").round(3).to_string(max_rows=100))
# %% [markdown]
# ### 12 · Out-of-sample projection and limitations
# Treat the mean growth rate for 2024–26 as a simple scenario for the year to 1 January 2027. Compare it with the 90th percentile of the absolute errors of the same rule across the 300 test observations. This describes past misses across places. It cannot provide a calibrated prediction interval for a particular municipality.
# %%
detail["nextAverage"] = rates.loc[2024:2026].mean()
error_p90 = (test.observed - test.average).abs().quantile(.90)
print(f"Historical 90th percentile of absolute errors: {error_p90:.3f} percentage points")
print("Contern · illustrative growth to 2027:", f"{detail.at['0302', 'nextAverage']:.2f}%")
# %% [markdown]
# **Check a place, year or threshold.** Open a table below to look up all 100 profiles and 300 test forecasts. For any one of the seven forecasts the signed error equals the actual growth rate minus the forecast. Compare thresholds on the same test rows. A dash in precision means no warnings were issued.
# %%
from IPython.display import HTML, display

def show_table(title, frame):
    # Pandas escapes values. Limit scrolling to the table.
    table = frame.to_html(index=False, border=0, float_format=lambda x: f"{x:.3f}", na_rep="—")
    display(HTML(f'<details><summary>{title}</summary>'
                 f'<div style="max-height:26rem;overflow:auto" tabindex="0">{table}</div></details>'))

profiles_view = detail.reset_index().sort_values("municipality")
profiles_view["Decline (%)"] = 100 * profiles_view.declineProbability
profiles_view = profiles_view.rename(columns={"nextAverage": "2027 (%)", "mean": "Mean (%)",
    "volatility": "SD (pp)", "momentum": "Shift (pp)", "gain": "Gain",
    "population": "Residents", "municipality": "Municipality", "cluster": "Profile"})
show_table("2026 profiles, decline probabilities and the 2027 scenario",
           profiles_view[["Municipality", "Profile", "Mean (%)", "SD (pp)", "Shift (pp)",
                          "Residents", "Gain", "Decline (%)", "2027 (%)", "pc1", "pc2"]])

lookup = test.reset_index().join(places.municipality, on="code")
lookup = lookup.sort_values(["municipality", "year"])
lookup["Decline (%)"] = 100 * lookup.declineProbability
show_table("All test forecasts · annual growth rates and decline probabilities (%)",
           lookup[["municipality", "year", "observed", *titles, "Decline (%)"]].rename(columns=titles))

sensitivity = []
for pct in range(5, 91, 5):
    warn = test.declineProbability >= pct / 100
    hit = int((warn & actual).sum())
    sensitivity.append({"Threshold (%)": pct, "Hits": hit, "False alarms": int(warn.sum()) - hit,
                        "Misses": int(actual.sum()) - hit, "Correct non-declines": int((~warn & ~actual).sum()),
                        "Precision (%)": 100 * hit / warn.sum() if warn.any() else np.nan,
                        "Recall (%)": 100 * hit / actual.sum()})
show_table("Decline warnings at different thresholds", pd.DataFrame(sensitivity))
# %% [markdown]
# ### 13 · Export shared model results
# Save all local profiles and predictions, together with the validation and test rows. The reporting views can recalculate errors or select a municipality without refitting. A browser without PyArrow can still produce JSON. In a live notebook, these outputs stay in your working directory.
# %%
summary = dict(models=results, clusters=profiles.reset_index().to_dict("records"),
               silhouette=scores["3"], silhouettes=scores, variance=variance.tolist(),
               correlations=correlations, outliers=outliers, classification=classification,
               clusteringComparison=comparison, errorP90=error_p90,
               sizeErrors=size_errors, sensitivity=extra)
Path("summary.json").write_text(json.dumps(summary, indent=2, allow_nan=False) + "\n",
                                encoding="utf-8")
for filename, frame in [("places", detail), ("backtest", backtest)]:
    output = frame.reset_index()
    if "year" in output:
        output["year"] = output["year"].astype("int32")
    for col in ["population", "gain"]:
        if col in output:
            output[col] = output[col].astype("int32")
    records = output.to_dict("records")
    Path(filename + ".json").write_text(json.dumps(records, ensure_ascii=False,
                                                  allow_nan=False), encoding="utf-8")
    print(filename + ".json · rows:", len(output))
    try:
        output.to_parquet(filename + ".parquet", engine="pyarrow",
                          index=False, compression="snappy")
        print(filename + ".parquet · rows:", len(output))
    except ImportError:
        print("Parquet needs PyArrow. Use the JSON output or rerun locally with PyArrow.")
# %% [markdown]
# **Monitoring forecast performance** Repeat the one-year comparison when the next official counts arrive. Keep forecasts as issued. Check for boundary or series changes before interpreting large residuals. The annual counts alone cannot separate migration from births, deaths or other causes.
#
# [Data Atlas · Evaluate the evidence](https://www.data-science.lu/data-atlas/scientific_evaluation_interpretation/) · [Data Atlas · Monitor models](https://www.data-science.lu/data-atlas/mlops_lifecycle/)
