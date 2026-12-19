import { originalExampleTitle } from "./atlas-example-aliases.js";

const patientData = `# Illustrative records, not real patient data.
import numpy as np
import pandas as pd
i = np.arange(48)
df = pd.DataFrame({
  "patient_id": i + 1, "age": 20 + (i * 7) % 65,
  "name": np.where(i % 2, " Alex Smith ", " Jamie Lee "),
  "ward": np.array(["A", "B", "C"])[i % 3],
  "clinic": np.array(["North", "South"])[i % 2],
  "region": np.array(["North", "South"])[i % 2],
  "days": i % 9 + 1, "wait": i % 12 + 2,
  "events": i % 5, "dose": i % 4 + 1,
  "admitted": pd.date_range("2026-01-01", periods=48),
  "last_visit": pd.date_range("2026-02-01", periods=48),
  "group": np.where(i % 2, "treatment", "control"),
  "outcome": 60 + (i * 3) % 17 + 2 * (i % 2),
})`;
export const patientExamples = new Map([
  ["Data Cleaning", [
    "Data Cleaning", "Detect invalid measurements and inspect outliers",
    "Group-based transformations", "String and date operations", "Validation and missing data",
  ]],
  ["Feature Engineering", [
    "Feature Engineering", "Calendar features, ratios and interactions",
    "Group-based transformations", "String and date operations",
  ]],
  ["Sampling Methods", [
    "Sampling Methods", "Systematic and cluster sampling", "Random, weighted and stratified samples",
    "Systematic, cluster and bootstrap sampling",
  ]],
  ["Experimental Design", ["Experimental Design", "Evaluate the randomized groups"]],
  ["Exploratory Data Analysis (EDA)", ["Exploratory Data Analysis (EDA)"]],
  ["Data Quality, Integration and Harmonization", [
    "Merge and validate relationships", "Concatenate and align", "Validation and missing data",
  ]],
  ["ETL, ELT and Data Pipelines", ["Merge and validate relationships", "Validation and missing data"]],
  ["Pandas & Sampling", [
    "Inspect, select and filter", "Clean and transform", "Group, aggregate and count",
    "Join, concatenate and reshape", "Random, weighted and stratified samples",
    "Systematic, cluster and bootstrap sampling", "Group-based transformations",
  ]],
  ["Pandas Advanced", [
    "Merge and validate relationships", "Concatenate and align", "Long ↔ wide format",
    "Group-based transformations", "String and date operations", "Validation and missing data",
  ]],
]);
const modelData = `# Illustrative synthetic data, not real observations.
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier
X, y = make_classification(n_samples=120, n_features=4, n_informative=3,
                         n_redundant=0, random_state=42)
X_train, X_test, y_train, y_test = train_test_split(
  X, y, test_size=0.25, stratify=y, random_state=42)
Xtr, Xte, ytr, yte = X_train, X_test, y_train, y_test
prep = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
pipe = make_pipeline(prep, KNeighborsClassifier(n_neighbors=5))
model = LogisticRegression(max_iter=1000).fit(X_train, y_train)`;
export const modelExamples = new Map([
  ["Feature Preparation and Transformation", ["Feature Preparation and Transformation", "Transform features safely", "Mixed feature types"]],
  ["Machine Learning in Data Science", ["Machine Learning in Data Science", "Discover unlabeled groups", "Split data and train a classifier", "Evaluate classification and regression"]],
  ["Features, Targets and Model Training", ["Features, Targets and Model Training", "Score new rows and check errors", "Split data and train a classifier"]],
  ["Training, Validation and Testing", ["Training, Validation and Testing", "Separate validation from final testing", "Full pipeline and cross-validation"]],
  ["ML Pipelines", ["ML Pipelines", "Fit preparation inside every fold", "Mixed feature types"]],
  ["Logistic Regression", ["Logistic Regression", "From linear score to odds and decision"]],
  ["Distance Measures and K-Nearest Neighbors", ["Distance Measures and K-Nearest Neighbors", "Compare distances and weighted voting"]],
  ["Decision Trees and Ensemble Learning", ["Decision Trees and Ensemble Learning", "Compare one tree, bagging and boosting", "Regression and tree-based models"]],
  ["Classification Thresholds and ROC Curves", ["Select on validation, evaluate once on test"]],
  ["Generalization and Model Optimization", ["Generalization and Model Optimization", "Model choice and tuning", "Compare L1 and L2 penalties for numeric targets"]],
  ["Clustering", ["Clustering", "Assess inertia and silhouette for candidate cluster counts"]],
  ["Dimensionality Reduction and PCA", ["Dimensionality Reduction and PCA", "Inspect loadings, retained variance and reconstruction"]],
  ["Scikit-learn", [
    "Split data and train a classifier", "Transform features safely", "Full pipeline and cross-validation",
    "Model choice and tuning", "Unsupervised learning and model alternatives", "Mixed feature types",
    "Evaluate classification and regression", "Regression and tree-based models",
  ]],
]);
const numpyData = "# Illustrative array from the example.\nimport numpy as np\na = np.array([[1, 2, 3], [4, 5, 6]])";
const scipyData = `# Illustrative measurements, not real observations.
import numpy as np
from scipy import stats
a = np.array([8, 9, 10, 11, 12, 13])
b = np.array([7, 9, 10, 12, 14, 15])
c = np.array([9, 10, 12, 13, 14, 16])
before = np.array([10, 12, 11, 14, 13, 15])
after = np.array([9, 11, 9, 12, 12, 13])
x = np.array([1, 2, 3, 4, 5, 6])
y = np.array([2, 1, 4, 3, 6, 5])`;
const customerData = `# Illustrative customer and order records.
import pandas as pd
customers = pd.DataFrame({"id": [1, 2, 3], "customer_id": [1, 2, 3],
                        "region": [" north ", "south", "north"]})
orders = pd.DataFrame({"order_id": [101, 102, 103, 104],
                     "customer_id": [1, 1, 2, 3]})`;
const salesData = `# Illustrative sales records.
import pandas as pd
df = pd.DataFrame({"year": [2025, 2026, 2026, 2026],
                 "region": ["North", "North", "South", "South"],
                 "product": ["A", "A", "A", "B"],
                 "revenue": [80, 120, 90, 150],
                 "quantity": [8, 10, 9, 15]})`;
const regressionData = `${patientData}
import statsmodels.formula.api as smf
df["recovered"] = np.random.default_rng(42).integers(0, 2, len(df))
new = pd.DataFrame({"age": [35, 62], "ward": ["A", "C"]})`;
const monthlyData = `# Illustrative monthly revenue.
import pandas as pd
df = pd.DataFrame({"date": pd.date_range("2025-01-01", periods=24, freq="MS"),
                 "revenue": [80 + (month * 7) % 40 for month in range(24)]})`;
export const otherExamples = new Map([
  ["Data Quality, Integration and Harmonization", new Map([
    ["Data Quality, Integration and Harmonization", customerData],
    ["Harmonize before validating keys", customerData],
  ])],
  ["Relational Data Modelling", new Map([["Validate parent and child keys", customerData]])],
  ["Relationships and Cardinality", new Map([["Check join multiplicity", customerData]])],
  ["Dimensions, Measures and Calculation Context", new Map([["Apply filter context before grouping", salesData]])],
  ["Measure Additivity", new Map([["Recalculate ratios from additive totals", salesData]])],
  ["Time Series", new Map([["Smooth and compare monthly totals", monthlyData]])],
  ["Time Intelligence", new Map([["Year-to-date and year-over-year totals", monthlyData]])],
  ["Linear Regression — Mathematical Foundations", new Map([
    ["Different intercepts and slopes by group", regressionData],
  ])],
  ["Logistic Regression", new Map([["Logistic regression", regressionData]])],
  ["Statsmodels", new Map([
    ["Linear regression and prediction", regressionData],
    ["Multiple regression and categories", regressionData],
    ["Interpret statistical output", regressionData],
    ["Logistic regression", regressionData],
  ])],
  ["Scikit-learn", new Map([["Logistic regression", regressionData]])],
  ["Dimensional and Semantic Data Modelling", new Map([
    ["Join dimension attributes at fact grain", `# Illustrative fact and dimension records.
import pandas as pd
facts = pd.DataFrame({"product_key": [1, 2, 1], "customer_key": [1, 1, 2], "revenue": [120, 80, 90]})
products = pd.DataFrame({"product_key": [1, 2], "category": ["A", "B"]})
customers = pd.DataFrame({"customer_key": [1, 2], "region": ["North", "South"]})`],
  ])],
  ["Segmentation and Cohort Analysis", new Map([
    ["Compute cohort retention against month zero", '# Illustrative customer activity.\nimport pandas as pd\nactivity = pd.DataFrame({"cohort_month": ["Jan", "Jan", "Jan", "Feb", "Feb"], "months_since_signup": [0, 0, 1, 0, 1], "customer_id": [1, 2, 1, 3, 3]})'],
  ])],
  ["Historical Data and Change Management", new Map([
    ["Compare original, current and historical values", '# Illustrative change history.\nimport pandas as pd\nchanges = pd.DataFrame({"id": [1, 1, 2], "region": ["North", "South", "North"], "changed_at": pd.to_datetime(["2025-01-01", "2026-01-01", "2025-06-01"])})'],
  ])],
  ["Python Basics", new Map([
    ["Operators and conditions", "# Illustrative values.\nage, active = 42, True"],
    ["Loops and comprehensions", "# Illustrative ages.\nages = [24, 42, 65]"],
    ["Mathematics and NumPy", "# Illustrative ages.\nages = [24, 42, 65]"],
    ["Create and inspect arrays", "# Illustrative setup.\nimport numpy as np"],
  ])],
  ["Python Advanced", new Map([
    ["Inheritance and composition", "# Illustrative base class.\nclass Patient:\n    def __init__(self, age, days):\n        self.age = age\n        self.days = days"],
  ])],
  ["NumPy", new Map([
    ["Create and inspect arrays", numpyData], ["Axes and aggregation", numpyData],
    ["Indexing and Boolean masks", numpyData], ["Reshape and transpose", numpyData],
    ["Vectorization and broadcasting", numpyData], ["Statistics and random sampling", numpyData],
  ])],
  ["SciPy", new Map([
    ["Continuous distributions", scipyData], ["Discrete probabilities and proportions", scipyData],
    ["t-tests and mean confidence interval", scipyData], ["ANOVA and categorical tests", scipyData],
    ["Non-parametric alternatives", scipyData], ["Relationships and resampling", scipyData],
  ])],
]);
export const sampleSetup = (topic, title) => {
  const requestedTitle = title;
  title = originalExampleTitle(topic, title);
  const other = otherExamples.get(topic)?.get(title);
  if (other) return other;
  if (patientExamples.get(topic)?.includes(title)) {
    let setup = patientData;
    if (requestedTitle === "Simple random and stratified sampling — select 12 of 48 patients") {
      setup += '\ndf["age_group"] = pd.cut(df.age, bins=[0, 40, 65, 120], labels=["under 40", "40 to 65", "over 65"])';
    }
    if (title === "Merge and validate relationships") {
      setup += '\nwards = pd.DataFrame({"ward": ["A", "B"], "floor": [1, 2]})';
    } else if (title === "Concatenate and align") {
      setup += '\ndf1, df2 = df.iloc[:24], df.iloc[24:]\ndetails = pd.DataFrame({"patient_id": df.patient_id, "discharged": True})';
    } else if (title === "Join, concatenate and reshape") {
      setup += '\nwards = pd.DataFrame({"ward": ["A", "B"], "floor": [1, 2]})\ndf1, df2 = df.iloc[:24], df.iloc[24:]';
    } else if (title === "Detect invalid measurements and inspect outliers") {
      setup += '\ndf.loc[0, "age"] = 150';
    } else if (title === "Validation and missing data") {
      setup += '\ndf.loc[0, "age"] = np.nan\ndf.loc[1, "days"] = -1\ndf.loc[1, "patient_id"] = df.loc[0, "patient_id"]';
    }
    return setup;
  }
  if (!modelExamples.get(topic)?.includes(title)) return "";
  let setup = modelData;
  if (title === "Mixed feature types") {
    setup += '\nimport numpy as np\nimport pandas as pd\ndf = pd.DataFrame({"age": 50 + 10 * X[:, 0], "days": 5 + X[:, 1], "ward": np.where(X[:, 2] > 0, "A", "B")})';
  } else if (title === "From linear score to odds and decision") {
    setup += '\nm = model';
  } else if (title === "Compare distances and weighted voting") {
    setup += '\nm = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5))';
  } else if (title === "Assess inertia and silhouette for candidate cluster counts") {
    setup += '\nfrom sklearn.cluster import KMeans';
  } else if (title === "Inspect loadings, retained variance and reconstruction") {
    setup += '\nfrom sklearn.decomposition import PCA\npca = PCA(n_components=2)\nZ = pca.fit_transform(StandardScaler().fit_transform(X))';
  } else if (title === "Evaluate classification and regression") {
    setup += '\npred = model.predict(Xte)\nprob = model.predict_proba(Xte)[:, 1]\ny_true, y_hat = [2.0, 4.0, 6.0], [2.5, 3.5, 5.5]';
  } else if (title === "Features, Targets and Model Training") {
    setup += '\nimport pandas as pd\ndf = pd.DataFrame({"age": 50 + 10 * X[:, 0], "income": 50000 + 10000 * X[:, 1], "churn": y})';
  } else if (title === "Score new rows and check errors") {
    setup += '\nX_new, y_new = X_test, y_test';
  } else if (title === "Select on validation, evaluate once on test") {
    setup += '\nX_train, X_val, y_train, y_val = train_test_split(X_train, y_train, test_size=0.25, stratify=y_train, random_state=42)\nmodel = LogisticRegression(max_iter=1000).fit(X_train, y_train)';
  } else if (title === "Regression and tree-based models") {
    setup += '\nfrom sklearn.datasets import make_regression\nX_reg, y_reg = make_regression(n_samples=120, n_features=4, noise=10, random_state=42)\nX_reg_tr, X_reg_te, y_reg_tr, y_reg_te = train_test_split(X_reg, y_reg, random_state=42)';
  } else if (title === "Compare L1 and L2 penalties for numeric targets") {
    setup += '\nfrom sklearn.datasets import make_regression\nX_train, y_train = make_regression(n_samples=120, n_features=4, noise=10, random_state=42)';
  }
  return setup;
};

