# %% [markdown]
# # Machine learning pipeline with Python
# **Machine Learning & Forecasting** · 100 municipalities · annual counts on 1 January, 2011–2026
#
# Start with the reconciled municipal series from [Interactive Dashboards & Reporting](https://www.data-science.lu/demos/business_intelligence/). Use pandas to prepare features and scikit-learn to standardise data, cluster municipalities and train regression and classification models. Evaluate predictions on later years.
#
# Run from the ds folder with the rest of the demo in place. Start from the first cell with the supplied BI export. Each later example uses the results above. The final cell builds an interactive dashboard from the saved forecasts.
#
# Each municipality has equal weight. Keep descriptive features from the full series separate from predictors available at each forecast date.
#
# [STATEC · DF_X021](https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile) · [Data Atlas · Define the prediction target](https://www.data-science.lu/data-atlas/scientific_problem_formulation/)
#
# ### 01 · Import and validate the BI dataset
# The BI workflow has already excluded canton and country totals. Keep the four-digit code as text. Put years on rows so a shift of one row always means one calendar year.
#
# Add the counts across places to check the national total. For each place divide each January count by the previous one, subtract 1 and multiply by 100. The first January is the baseline, so it has no annual rate.
# %%
from pathlib import Path
import json
import numpy as np
import pandas as pd

snapshot = Path("../data/rows.json")
places = pd.DataFrame(json.loads(snapshot.read_text(encoding="utf-8")))
assert places["code"].is_unique and places["code"].notna().all()
places = places.set_index("code").sort_index()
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
#
# Subtract the starting count from the next count to get the gain. Divide the gain by starting size for the rate. Pearson r measures the direction and strength of a linear relationship, from −1 to +1. Repeating the calculation without the largest place checks its influence.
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
    print(
        f"{name.title()} · r = {r:.3f}, excluding the largest = {other.corr(values):.3f}"
    )
    ax.scatter(start / 1000, values, color="#087e82", s=25, alpha=0.76)
    ax.axhline(0, color="#aebfc8", linewidth=0.8)
    ax.set(
        xlabel="2025 population (thousands)",
        ylabel="Residents gained" if name == "gain" else "Growth (%)",
        title=f"{name.title()} · r = {r:.3f}",
    )
plt.show()
plt.close()
# %% [markdown]
# Larger places tend to add more residents. The relationship nearly disappears when we divide by the starting population. A near-zero correlation still allows nonlinear patterns. Neither chart identifies the causes of growth.
#
# ### 03 · Outlier detection with interquartile fences
# Find annual rates below the lower quartile minus 1.5 interquartile ranges or above the upper quartile plus 1.5 ranges. Keep all observations. The [fences](https://www.data-science.lu/data-atlas/robust_statistics/) identify places to check against local context.
#
# The interquartile range is the upper quartile minus the lower quartile. Report each flagged rate beside the change in residents so that a small starting population is visible.
# %%
q1, q3 = observed.quantile([0.25, 0.75])
iqr = q3 - q1
lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
flag = ~observed.between(lower, upper)
outliers = dict(lower=lower, upper=upper, count=int(flag.sum()))
print(f"Growth fences: {lower:.3f}% to {upper:.3f}%")
for code in observed[flag].sort_values().index:
    print(
        f"{places.at[code, 'municipality']}: {gain[code]:+,} people ({observed[code]:+.2f}%)"
    )
# %% [markdown]
# ### 04 · Distribution analysis
# Use three features for each place. The mean is the arithmetic average of 15 annual rates. Volatility is their population standard deviation. Momentum compares the final five annual rates with the first five. A negative value means slower recent growth and can occur even as population rises.
#
# These [features](https://www.data-science.lu/data-atlas/feature_engineering/) describe the complete history through 2026. They must stay outside the forecasting models.
#
# Take the median of each feature across municipalities. Then centre each column on its mean and divide by its standard deviation so that a wider spread alone cannot dominate the distances.
#
# The Atlas also groups municipalities using five separate [annual growth rates](https://www.data-science.lu/data-atlas/clustering/#lu-clustering-1). Here, all three summary features come from the full 15-year history. The profiles and PCA percentages depend on this choice.
# %%
from sklearn.preprocessing import StandardScaler

features = pd.DataFrame(
    {
        "mean": rates.mean(),
        "volatility": rates.std(ddof=0),
        "momentum": rates.loc[2022:2026].mean() - rates.loc[2012:2016].mean(),
    }
)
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
# %% [markdown]
# **Name the three profiles.** Average each original feature within a group. Order the groups by momentum so that the labels have a consistent meaning.
# %%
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
#
# Ward merges groups while limiting the increase in within-group variation. DBSCAN looks for neighbours within a fixed distance. Count unassigned places separately from the dense groups.
# %%
from sklearn.cluster import AgglomerativeClustering, DBSCAN
from sklearn.metrics import adjusted_rand_score

ward = AgglomerativeClustering(n_clusters=3, linkage="ward").fit_predict(scaled)
dense = DBSCAN(eps=0.8, min_samples=5).fit_predict(scaled)
comparison = dict(
    wardARI=adjusted_rand_score(chosen, ward),
    wardSilhouette=silhouette_score(scaled, ward),
    dbscanGroups=len(set(dense) - {-1}),
    dbscanNoise=int((dense == -1).sum()),
)
print(f"Ward · silhouette {comparison['wardSilhouette']:.3f}")
print(f"Ward vs K-means · adjusted Rand index {comparison['wardARI']:.3f}")
print(
    "DBSCAN · groups:",
    comparison["dbscanGroups"],
    "· outside dense groups:",
    comparison["dbscanNoise"],
)
# %% [markdown]
# Ward and K-means agree only partly. The density rule finds one dense group and leaves 28 places outside it. A three-way split is one way of summarising the histories. It is not a fixed geographic division.
#
# ### 06 · Dimensionality reduction with PCA
# [Principal component analysis](https://www.data-science.lu/data-atlas/dimensionality_reduction/) rotates the feature space. The first two axes retain the greatest available variance in two dimensions. Colour shows membership based on all three features.
#
# Add the variance shares of the first two axes to measure how much variation the plot retains. The component weights show which features contribute most to each axis.
# %%
from sklearn.decomposition import PCA

pca = PCA(n_components=2)
coords = pca.fit_transform(scaled)
variance = pca.explained_variance_ratio_ * 100
print(f"Share of variance displayed: {variance.sum():.2f}%")
print(
    pd.DataFrame(pca.components_, columns=features.columns, index=["PC1", "PC2"])
    .round(3)
    .to_string()
)
fig, ax = plt.subplots(figsize=(8, 4), layout="constrained")
for label, colour, marker in zip(
    labels, ["#af501f", "#23568c", "#087e82"], ["^", "o", "s"]
):
    x, y = coords[names == label].T
    ax.scatter(x, y, label=label, color=colour, marker=marker, s=35, alpha=0.80)
ax.set(xlabel=f"PC1 ({variance[0]:.1f}%)", ylabel=f"PC2 ({variance[1]:.1f}%)")
ax.legend(
    frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1), ncol=3, fontsize=9
)
plt.show()
plt.close()
# %% [markdown]
# ### 07 · Feature engineering for one-year forecasts
# Predict the annual growth rate ending in the target year from the previous three annual rates. The earliest target is 2015. The 2026 forecast uses growth for 2023, 2024 and 2025. All 100 places move across the [time split](https://www.data-science.lu/data-atlas/training_validation_testing/) together.
#
# Read the example row from the target year backwards. Lag 1 is the previous annual rate, lag 2 is the rate two years earlier and lag 3 is the rate three years earlier.
#
# For the worked row, use Contern (0302). The Atlas example uses Luxembourg City (0304) to show the same three lags for another municipality.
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
#
# Count one row for each eligible municipality and target year. Each model sees only the earlier training block. Predictions for the remaining dates can then be checked against observations.
# %%
# Setup
from sklearn.linear_model import LinearRegression, Ridge, LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.neighbors import KNeighborsRegressor

titles = {
    "previous": "Previous year",
    "average": "Three-year average",
    "linear": "Linear regression",
    "tree": "Decision tree",
    "ridge": "Ridge regression",
    "forest": "Random forest",
    "knn": "Nearest neighbours",
}

# Calculation
models = {
    "linear": LinearRegression(),
    "tree": DecisionTreeRegressor(max_depth=3, random_state=1),
    "ridge": make_pipeline(StandardScaler(), Ridge(alpha=100)),
    "forest": RandomForestRegressor(
        n_estimators=100, min_samples_leaf=15, random_state=1, n_jobs=1
    ),
    "knn": make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=20)),
}
blocks = []
for split, cutoff, stop in [("Validation", 2021, 2023), ("Test", 2023, 2026)]:
    train = years <= cutoff
    evaluate = (years > cutoff) & (years <= stop)
    future = X[evaluate]
    forecast = pd.DataFrame(
        {
            "observed": y[evaluate],
            "previous": future.lag1,
            "average": future.mean(axis=1),
        }
    )
    for key, model in models.items():
        model.fit(X[train], y[train])
        forecast[key] = model.predict(future)
    logit = make_pipeline(StandardScaler(), LogisticRegression())
    logit.fit(X[train], y[train] < 0)
    forecast["declineProbability"] = logit.predict_proba(future)[:, 1]
    blocks.append(forecast)
    print(
        f"{split} · {train.sum()} training rows · {len(forecast)} forecasts per method"
    )
backtest = pd.concat(blocks)
# %% [markdown]
# ### 09 · Regression models and baseline comparison
# [Mean absolute error](https://www.data-science.lu/data-atlas/model_evaluation/) averages the absolute difference between predicted and observed growth rates. One percentage point counts equally for every municipality. Lower is better. Inspect individual test years as well as the pooled score.
#
# Compare validation errors first. Which method has the lowest average error?
# %%
from sklearn.metrics import mean_absolute_error

valid, test = blocks
results = []
for key, label in titles.items():
    by_year = {
        str(year): mean_absolute_error(g.observed, g[key])
        for year, g in test.groupby(level="year")
    }
    results.append(
        dict(
            key=key,
            label=label,
            byYear=by_year,
            validation=mean_absolute_error(valid.observed, valid[key]),
            test=mean_absolute_error(test.observed, test[key]),
        )
    )
table = pd.DataFrame(
    [
        {
            "Model": m["label"],
            "Validation": m["validation"],
            "Test": m["test"],
            **m["byYear"],
        }
        for m in results
    ]
)
print("Mean absolute error (percentage points)")
print(table.set_index("Model").round(3).to_string())
print("Lowest validation MAE:", table.loc[table.Validation.idxmin(), "Model"])
# %% [markdown]
# **Check the later years.** Plot the mean absolute errors on 2024–26. The first two bars show the simple forecasting rules. Shorter bars mean smaller errors.
# %%
fig, ax = plt.subplots(figsize=(8, 3.5), layout="constrained")
ax.barh(table.Model, table.Test, color=["#087e82"] * 2 + ["#23568c"] * 5)
ax.invert_yaxis()
ax.set(xlabel="Mean absolute error on 2024–26 (percentage points)")
for i, value in enumerate(table.Test):
    ax.text(value + 0.02, i, f"{value:.3f}", va="center")
ax.set_xlim(0, table.Test.max() * 1.15)
plt.show()
plt.close()
# %% [markdown]
# Compare the three-year average with linear regression. The simple average has a smaller test error. Three test years give limited evidence about performance in later years. Economic shocks can affect many places at once, so 300 rows do not represent 300 independent years.
#
# **Error analysis by population size** Freeze the groups using the last count before the test period. A similar gain in residents corresponds to a larger percentage change in a smaller place. Compare [group errors](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--model-fairness-and-group-error-rates) in percentage points.
#
# Split at the 2023 median, including places equal to the median in the smaller group. Average the absolute forecast errors separately within each group across the test years.
# %%
median = counts.loc[2023].median()
smaller = counts.loc[2023].le(median)
small = test.index.get_level_values("code").isin(smaller[smaller].index)
size_errors = dict(
    median=int(median), smallN=int(small.sum()), largeN=int((~small).sum()), models=[]
)
for key, label in titles.items():
    miss = (test.observed - test[key]).abs()
    size_errors["models"].append(
        dict(
            key=key, label=label, small=miss[small].mean(), large=miss[~small].mean()
        )
    )
print(f"2023 median: {median:,.0f} residents · small group at or below median")
print(
    "Mean absolute error, 2024–26 · 150 forecasts in each group (percentage points)"
)
print(
    pd.DataFrame(size_errors["models"])
    .set_index("label")[["small", "large"]]
    .round(3)
    .to_string()
)
# %% [markdown]
# Every method has larger percentage-point errors for smaller places. A national summary alone would hide this difference. This comparison does not imply that errors in the number of people are larger there.
#
# ### 10 · Binary classification and threshold evaluation
# A decline means strictly negative growth. The [logistic model](https://www.data-science.lu/data-atlas/logistic_regression/) estimates its probability from the same three prior rates. Suppose at most one place in ten can be reviewed. Use the lowest candidate [warning threshold](https://www.data-science.lu/data-atlas/classification_thresholds_roc/) that keeps the fraction flagged within 10% on validation in this retrospective example. Carry it unchanged into the test. The test share may differ. Review both missed declines and false alarms against the rule that always predicts no decline.
#
# Precision is the share of warnings followed by a decline. Recall is the share of actual declines that received a warning. Accuracy counts all correct decisions, including correctly unflagged cases. Compare it with the share of cases without a decline, the accuracy of never warning. ROC AUC measures how often a decline receives a higher probability than a non-decline, giving half credit for ties.
#
# The demo uses three prior rates and validates on 2022–23. The [Atlas logistic regression example](https://www.data-science.lu/data-atlas/logistic_regression/#lu-logistic-regression-1) illustrates a different classifier with a prior count and a single previous rate. Compare scores only for the same inputs and years.
# %%
threshold = next(
    t
    for t in [0.05, 0.10, 0.15, 0.20, 1.0]
    if (valid.declineProbability >= t).mean() <= 0.10
)
validation_flags = (valid.declineProbability >= threshold).sum()
print(f"Threshold: {threshold:.0%} · validation flags: {validation_flags} of {len(valid)}")
# %% [markdown]
# **Apply the validation threshold to 2024–26.** Count hits, false alarms, misses and correct non-declines. Compare accuracy with the result of never sending a warning.
# %%
from sklearn.metrics import confusion_matrix, roc_auc_score

actual = test.observed < 0
warning = test.declineProbability >= threshold
tn, fp, fn, tp = map(
    int, confusion_matrix(actual, warning, labels=[False, True]).ravel()
)
classification = dict(
    tp=tp,
    fp=fp,
    tn=tn,
    fn=fn,
    threshold=threshold,
    auc=roc_auc_score(actual, test.declineProbability),
    precision=100 * tp / max(1, tp + fp),
    recall=100 * tp / max(1, tp + fn),
    accuracy=100 * (tp + tn) / len(actual),
    baseline=100 * (~actual).mean(),
)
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
# **How sensitive are the forecasts to the model?** Keep the same three lags and dates. Fit through 2023 and evaluate on 2024–26 without further tuning.
#
# [Elastic net](https://www.data-science.lu/data-atlas/stat-further/#stat-further--elastic-net-regression) shrinks the weights on the lags and can set a weight to zero. Compare its mean absolute error in percentage points with the test errors in example 09. Lower is better.
# %%
# Setup
from sklearn.linear_model import ElasticNet

extra = {}


def record(method, metric, result, note):
    extra[method] = dict(method=method, metric=metric, result=result, note=note)
    print(f"{method} · {metric}: {result}")
    print(" ", note)


# Calculation
fit = years <= 2023
held = years >= 2024
elastic = make_pipeline(StandardScaler(), ElasticNet(alpha=0.1, l1_ratio=0.5))
elastic.fit(X[fit], y[fit])
mae = mean_absolute_error(y[held], elastic.predict(X[held]))
record(
    "Elastic net",
    "Growth MAE",
    f"{mae:.3f} pp",
    "Mixes two penalties on the lag weights.",
)
# %% [markdown]
# **Which classifier ranks declines higher?** Compare a [support vector machine](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--support-vector-machines-svms), [naïve Bayes](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--naive-bayes-classification) and [weighted logistic regression](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--class-weighting-and-resampling). ROC AUC uses the order of the scores, so a decision score or a probability will work. Higher is better.
# %%
from sklearn.svm import SVC
from sklearn.naive_bayes import GaussianNB

alternatives = {
    "Support vector machine": (
        make_pipeline(StandardScaler(), SVC(class_weight="balanced")),
        "Ranks cases by distance from a curved decision boundary.",
    ),
    "Gaussian naïve Bayes": (
        GaussianNB(),
        "Assumes independent lag values within each class.",
    ),
    "Weighted logistic regression": (
        make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced")),
        "Gives decline and non-decline equal total weight during fitting.",
    ),
}
for method, (clf, note) in alternatives.items():
    clf.fit(X[fit], y[fit] < 0)
    ranking = (
        clf.decision_function(X[held])
        if hasattr(clf, "decision_function")
        else clf.predict_proba(X[held])[:, 1]
    )
    auc = roc_auc_score(y[held] < 0, ranking)
    record(method, "Decline ROC AUC", f"{auc:.3f}", note)
# %% [markdown]
# **Do the groups agree?** Fit a [Gaussian mixture](https://www.data-science.lu/data-atlas/machine-learning-further/#machine-learning-further--gaussian-mixture-models) to the same three standardised features as K-means in example 05. These describe the full history. Compare group membership using the adjusted Rand index (ARI). A score near zero indicates chance agreement.
# %%
from sklearn.mixture import GaussianMixture

mixture = GaussianMixture(n_components=3, n_init=10, random_state=42).fit(scaled)
agreement = adjusted_rand_score(chosen, mixture.predict(scaled))
record(
    "Gaussian mixture",
    "Agreement with K-means",
    f"{agreement:.3f} ARI",
    "Assigns each place to its most probable component. "
    "A value of 1 indicates identical partitions.",
)
# %% [markdown]
# **Which lag does the linear forecast rely on?** For [permutation importance](https://www.data-science.lu/data-atlas/data-science-further/#data-science-further--permutation-feature-importance), shuffle one lag among places within each test year. Average the change in absolute error over 20 shuffles and then over the three years. Read the changes in percentage points in lag order, most recent first.
# %%
from sklearn.inspection import permutation_importance

importance = []
for year in [2024, 2025, 2026]:
    use = years == year
    perm = permutation_importance(
        models["linear"],
        X[use],
        y[use],
        n_repeats=20,
        scoring="neg_mean_absolute_error",
        random_state=1,
    )
    importance.append(perm.importances_mean)
diff = np.mean(importance, axis=0)
record(
    "Permutation importance",
    "Change in linear MAE",
    ", ".join(f"{v:+.3f}" for v in diff) + " pp",
    "Shuffle lags 1, 2 and 3 separately within years. "
    "Larger increases suggest greater reliance on that lag.",
)
# %% [markdown]
# These comparisons are exploratory. Choosing a model after seeing the test results would require a new, untouched evaluation period.
#
# ### 11 · Residual analysis by municipality
# Use linear regression as a transparent reference for each municipality. Subtract predicted growth from observed growth. A positive residual means actual growth exceeded the forecast. Compare the three-year average and the longer-term profile for context.
#
# To compare the two forecasts on equal terms, subtract each prediction from the same observation. Compare absolute residuals for size and retain the sign to see which way each prediction missed.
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
print(
    detail[["municipality", "observed", "predicted", "residual", "average"]]
    .sort_values("municipality")
    .round(3)
    .to_string(max_rows=100)
)
# %% [markdown]
# ### 12 · Out-of-sample projection and limitations
# Treat the mean growth rate for 2024–26 as a simple scenario for the year to 1 January 2027. Compare it with the 90th percentile of the absolute errors of the same rule across the 300 test observations. This describes past misses across places. It cannot provide a calibrated prediction interval for a particular municipality.
#
# Sort the historical absolute errors and locate the value at the 90th percentile. Roughly one forecast in ten missed by more than this amount.
# %%
detail["nextAverage"] = rates.loc[2024:2026].mean()
error_p90 = (test.observed - test.average).abs().quantile(0.90)
print(
    f"Historical 90th percentile of absolute errors: {error_p90:.3f} percentage points"
)
print(
    "Contern · illustrative growth to 2027:",
    f"{detail.at['0302', 'nextAverage']:.2f}%",
)
# %% [markdown]
# **Look up a municipality.** Match its growth profile and 2026 decline probability to its 2027 scenario. The two principal component columns locate it on the chart in example 06.
# %%
# Setup
from IPython.display import HTML, display
import sys

sys.path.insert(0, str(Path("..").resolve()))
from notebook_views import table_view


def show_table(title, frame):
    table = frame.to_html(
        index=False, border=0, float_format=lambda x: f"{x:.3f}", na_rep="—"
    )
    display(HTML(table_view(title, table)))


# Calculation
profiles_view = detail.reset_index().sort_values("municipality")
profiles_view["Decline (%)"] = 100 * profiles_view.declineProbability
profile_columns = {
    "municipality": "Municipality",
    "cluster": "Profile",
    "mean": "Mean (%)",
    "volatility": "SD (pp)",
    "momentum": "Shift (pp)",
    "population": "Residents",
    "gain": "Gain",
    "Decline (%)": "Decline (%)",
    "nextAverage": "2027 (%)",
    "pc1": "pc1",
    "pc2": "pc2",
}
show_table(
    "2026 profiles, decline probabilities and the 2027 scenario",
    profiles_view[list(profile_columns)].rename(columns=profile_columns),
)
# %% [markdown]
# **Check a forecast.** Match each of the 300 test rows to its municipality. Subtract any of the seven forecasts from observed growth to get its signed error in percentage points.
# %%
lookup = test.reset_index().join(places.municipality, on="code")
lookup = lookup.sort_values(["municipality", "year"])
lookup["Decline (%)"] = 100 * lookup.declineProbability
show_table(
    "All test forecasts · annual growth rates and decline probabilities (%)",
    lookup[["municipality", "year", "observed", *titles, "Decline (%)"]].rename(
        columns=titles
    ),
)
# %% [markdown]
# **Change the warning threshold.** At each threshold, count hits, false alarms, misses and correct non-declines on the same 300 rows. For precision, divide hits by warnings. For recall, divide hits by actual declines. A dash means no warnings were issued.
# %%
sensitivity = []
for pct in range(5, 91, 5):
    warn = test.declineProbability >= pct / 100
    hit = int((warn & actual).sum())
    sensitivity.append(
        {
            "Threshold (%)": pct,
            "Hits": hit,
            "False alarms": int(warn.sum()) - hit,
            "Misses": int(actual.sum()) - hit,
            "Correct non-declines": int((~warn & ~actual).sum()),
            "Precision (%)": 100 * hit / warn.sum() if warn.any() else np.nan,
            "Recall (%)": 100 * hit / actual.sum(),
        }
    )
show_table("Decline warnings at different thresholds", pd.DataFrame(sensitivity))
# %% [markdown]
# ### 13 · Export shared model results
# Save one row per municipality and one row per forecast case. Read the JSON files back and compare the records with the source tables before using them in the dashboard.
#
# In JupyterLite we use JSON to keep memory available for scikit-learn. A desktop run also writes and checks Parquet files. [Apache Arrow, PyArrow and Parquet](https://www.data-science.lu/data-atlas/apache_arrow_pyarrow_parquet/) explains how the same columns move between Python and other readers.
# %%
summary = dict(
    models=results,
    clusters=profiles.reset_index().to_dict("records"),
    silhouette=scores["3"],
    silhouettes=scores,
    variance=variance.tolist(),
    correlations=correlations,
    outliers=outliers,
    classification=classification,
    clusteringComparison=comparison,
    errorP90=error_p90,
    sizeErrors=size_errors,
    sensitivity=list(extra.values()),
)
Path("summary.json").write_text(
    json.dumps(summary, indent=2, allow_nan=False) + "\n", encoding="utf-8"
)
saved_summary = json.loads(Path("summary.json").read_text(encoding="utf-8"))
assert saved_summary == summary
print("summary.json · forecast methods:", len(saved_summary["models"]))
# %% [markdown]
# **Check the exported rows.** Read each file back. Verify the values in JSON and compare both the values and the column types in Parquet. JupyterLite stops after the JSON check.
# %%
import sys
from io import BytesIO

for filename, frame in [("places", detail), ("backtest", backtest)]:
    output = frame.reset_index()
    if "year" in output:
        output["year"] = output["year"].astype("int32")
    for col in ["population", "gain"]:
        if col in output:
            output[col] = output[col].astype("int32")
    records = output.to_dict("records")
    Path(filename + ".json").write_text(
        json.dumps(records, ensure_ascii=False, allow_nan=False), encoding="utf-8"
    )
    saved = json.loads(Path(filename + ".json").read_text(encoding="utf-8"))
    assert saved == records
    print(filename + ".json · rows:", len(saved))
    if sys.platform != "emscripten":
        data_bytes = output.to_parquet(
            None, engine="pyarrow", index=False, compression="snappy"
        )
        path = Path(filename + ".parquet")
        path.write_bytes(data_bytes)
        restored = path.read_bytes()
        assert restored and restored == data_bytes
        assert pd.read_parquet(BytesIO(restored)).equals(
            output.reset_index(drop=True)
        )
        print(filename + ".parquet · rows:", len(output))
if sys.platform == "emscripten":
    print(
        "JupyterLite uses the checked JSON files. Run locally to export Parquet as well."
    )
# %% [markdown]
# **Monitoring forecast performance** Repeat the one-year comparison when the next official counts arrive. Keep forecasts as issued. Check for boundary or series changes before interpreting large residuals. The annual counts alone cannot separate migration from births, deaths or other causes.
#
# [Data Atlas · Evaluate the evidence](https://www.data-science.lu/data-atlas/scientific_evaluation_interpretation/) · [Data Atlas · Monitor models](https://www.data-science.lu/data-atlas/mlops_lifecycle/)
# %% [markdown]
# ## From the calculations to the dashboard
# %% [markdown]
# ### 14 · Check the density of each municipality
#
# Density is the number of residents divided by land area in km². Match the 2018 DF_X010 areas to current boundaries by combining Grosbous with Wahl and Bous with Waldbredimus. Divide each January count by the corresponding area. Check the largest absolute gap against the independent DF_X020 series across 100 municipalities and 16 years. A difference below one millionth agrees within the source precision.
# %%
# Setup
from pathlib import Path
import sys, json

sys.path.insert(0, str(Path("..").resolve()))
from density import reconcile

# Calculation
panel, km2, densities, check = reconcile(Path("../data"))
print(
    "Checked",
    len(densities),
    "densities. Maximum absolute difference",
    f"{max(abs(d-check[k]) for k,d in densities.items()):.2e}",
)
# %% [markdown]
# ### 15 · Express forecast errors in residents per km²
#
# Multiply last January’s density by one plus the predicted percentage growth divided by 100. Subtract the actual density, take the absolute value and average the 300 misses over 2024–26 for each model. The same growth error produces a larger density error in a denser place.
# %%
test_rows = json.loads(Path("backtest.json").read_text())
methods = json.loads(Path("summary.json").read_text())["models"]
for method in methods:
    errors = []
    for r in test_rows:
        code, target_year = r["code"], r["year"]
        if target_year >= 2024:
            prior = densities[code, target_year - 1]
            estimate = prior * (1 + r[method["key"]] / 100)
            errors.append(abs(densities[code, target_year] - estimate))
    assert len(errors) == 300
    print(method["label"], round(sum(errors) / len(errors), 3), "residents/km²")
# %% [markdown]
# ### 16 · Compare the same place on five measures
#
# Choose a municipality code and a year from 2024 through 2026. Start with its resident count. Subtract the previous count for the gain and divide the gain by that earlier count for percentage growth. Compare residents per km² and the annual difference in that density. Rank each measure separately to see why the leaders can change.
# %%
# Change these two values to compare a different municipality and year.
city, year = "0302", 2026
by_code = {row["code"]: row for row in panel}


def indicators(code):
    row = by_code[code]
    residents = row[f"y{year}"]
    prior = row[f"y{year - 1}"]
    gain = residents - prior
    return {
        "residents": residents,
        "gain": gain,
        "growth": 100 * gain / prior,
        "density": densities[code, year],
        "density_change": densities[code, year] - densities[code, year - 1],
    }


indicators_by_place = pd.DataFrame.from_dict(
    {code: indicators(code) for code in km2}, orient="index"
)
indicators_by_place["municipality"] = [
    by_code[code]["municipality"] for code in indicators_by_place.index
]
print("Selected municipality:", by_code[city]["municipality"], year)
for metric, unit in [
    ("residents", "people"),
    ("gain", "people"),
    ("growth", "%"),
    ("density", "people/km²"),
    ("density_change", "people/km²"),
]:
    leaders = indicators_by_place.nlargest(7, metric).municipality
    print(metric, round(indicators_by_place.at[city, metric], 2), unit)
    print("Highest:", ", ".join(leaders))
print("Five highest densities")
print(indicators_by_place.nlargest(5, "density").round(2).to_string())
# %% [markdown]
# ### 17 · Does starting density predict growth?
#
# For each test year, relate the previous density to the next growth rate. Pearson r measures linear association and the rank correlation compares order. The slope estimates the change in growth, in percentage points, per doubling of density. Split places by 2011 density into two groups of 50 and compare growth through 2026 and the number of annual declines during 2024–26.
# %%
# Setup
sys.path.insert(0, str(Path(".").resolve()))
from density_analysis import analyse

# Calculation
report = analyse(Path("."))

print(pd.DataFrame(report["years"]).T.round(3))
print(pd.DataFrame(report["halves"]).T.round(3))
# %% [markdown]
# ### 18 · Does density improve predictions?
#
# Compare the three earlier growth rates alone with the same predictors plus the logarithm of prior density. Use 2022–23 for validation and 2024–26 for testing. Lower mean absolute error (MAE) means smaller growth misses. Higher AUC means better ranking of declines. The Brier score averages squared differences between decline probabilities and the actual zero or one outcomes. Lower is better.
# %%
for phase, variants in report["features"].items():
    print(phase)
    print(pd.DataFrame(variants).T[["mae", "auc", "brier"]].astype(float).round(4))
# %% [markdown]
# ### 19 · Compare groups and model errors
#
# Standardise log density in 2023, mean annual growth and its standard deviation through 2023. K-means groups similar places. Order the groups by median density, then compare their later growth. For each model, compare absolute growth errors in the two 2011 density halves and their correlation with prior density. The last column gives the mean absolute density error.
#
# These density groups use pre-test data and the sample standard deviation of growth through 2023. The earlier descriptive profiles use all 15 observed growth rates and their population standard deviation. Group numbers refer to different definitions.
# %%
print(pd.DataFrame(report["clusters"], index=[1, 2, 3]).round(3))
print("Selected density group", report["local"][city]["group"] + 1)
print(pd.DataFrame(report["errors"]).T.round(3))
# %% [markdown]
# ### 20 · Read the municipal maps
#
# Rank the municipalities by density and divide the ranks into five bands. Darker areas have higher values. The colours show relative position, so adjacent bands can differ by very little. The dashboard below uses labelled cutoffs instead of quintiles. The first map shows density and the second shows forecast error. Each map has its own scale.
# %%
from IPython.display import SVG, display
from notebook_views import map_view

geometry = json.loads(Path("../data/map.json").read_text(encoding="utf-8"))["paths"]


def municipal_map(metric, label):
    values = indicators_by_place[metric]
    ranks = values.rank(pct=True)
    heading = f"{label} · {year} · darker = higher quintile"
    return map_view(geometry, indicators_by_place.municipality, values, ranks, heading)


display(SVG(municipal_map("density", "Density")))

# %% [markdown]
# **Where did the three-year average miss by most?** Subtract the forecast from observed growth, take the absolute value and rank the gaps for the selected year.
# %%
miss = {
    row["code"]: abs(row["observed"] - row["average"])
    for row in test_rows
    if row["year"] == year
}
indicators_by_place["miss"] = pd.Series(miss).reindex(indicators_by_place.index)
assert indicators_by_place["miss"].notna().all()
display(SVG(municipal_map("miss", "Error (pp)")))
# %% [markdown]
# ### 21 · Explore the results in the dashboard
#
# The last cell passes the checked counts, areas and map boundaries together with forecasts and decline probabilities to a JavaScript view. Choose a year and municipality, then switch measures to compare the rankings. Changing the forecast method uses predictions already made for the test years. Running this cell also writes population-dashboard.html beside the notebook. Open that file if your notebook viewer blocks interactive output.
# %%
from notebook_dashboard import build_dashboard, show_dashboard

graphic = build_dashboard(
    panel,
    km2,
    densities,
    check,
    geometry,
    forecasts=test_rows,
    methods=methods,
    analysis=report,
)
show_dashboard(graphic)
