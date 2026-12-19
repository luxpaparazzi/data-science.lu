const aliases = new Map([
  ["Data Quality, Integration and Harmonization", new Map([
    ["One-to-many joins — validate customer and order keys", "Data Quality, Integration and Harmonization"],
    ["Key harmonization before join validation", "Harmonize before validating keys"],
    ["Merge validation and relationship cardinality", "Merge and validate relationships"],
    ["Concatenation and index alignment", "Concatenate and align"],
    ["Missing values — flag invalid ages and lengths of stay", "Validation and missing data"],
  ])],
  ["Data Cleaning", new Map([
    ["Duplicate removal and median imputation for age", "Data Cleaning"],
    ["Ward-level means, deviations and ranks", "Group-based transformations"],
    ["Missing values — flag invalid ages and lengths of stay", "Validation and missing data"],
  ])],
  ["Exploratory Data Analysis (EDA)", new Map([["EDA — summary statistics, missing counts and correlations", "Exploratory Data Analysis (EDA)"]])],
  ["Feature Engineering", new Map([["Recency — days since the last visit", "Feature Engineering"], ["Ward-level means, deviations and ranks", "Group-based transformations"]])],
  ["Feature Preparation and Transformation", new Map([
    ["Standardization — fit on training data and scale the test set", "Feature Preparation and Transformation"],
    ["Median imputation and standardization in a pipeline", "Transform features safely"],
    ["Numeric preprocessing and one-hot encoding by column", "Mixed feature types"],
  ])],
  ["Sampling Methods", new Map([
    ["Simple random and stratified sampling — select 12 of 48 patients", "Sampling Methods"],
    ["Systematic and cluster sampling — every fourth patient or one clinic", "Systematic and cluster sampling"],
  ])],
  ["Experimental Design", new Map([["Random assignment to treatment and control groups", "Experimental Design"], ["Treatment effect — compare group means with Welch’s t-test", "Evaluate the randomized groups"]])],
  ["Linear Regression — Mathematical Foundations", new Map([["Regression with interactions — group-specific intercepts and slopes", "Different intercepts and slopes by group"]])],
  ["Machine Learning in Data Science", new Map([["Classification baseline — dummy classifier versus logistic regression", "Machine Learning in Data Science"], ["Unsupervised learning — K-means on standardized features", "Discover unlabeled groups"]])],
  ["Training, Validation and Testing", new Map([["Cross-validation and holdout scoring on development data", "Separate validation from final testing"]])],
  ["ML Pipelines", new Map([
    ["Classification pipeline — standardization and logistic regression", "ML Pipelines"],
    ["Data leakage prevention — fit preprocessing inside each fold", "Fit preparation inside every fold"],
    ["Numeric preprocessing and one-hot encoding by column", "Mixed feature types"],
  ])],
  ["Logistic Regression", new Map([["Logistic regression — predict class probabilities", "Logistic Regression"], ["Logistic regression — recovery odds by age and ward", "Logistic regression"]])],
  ["Distance Measures and K-Nearest Neighbors", new Map([["K-nearest neighbours — standardize features before classification", "Distance Measures and K-Nearest Neighbors"]])],
  ["Decision Trees and Ensemble Learning", new Map([["Random forest — train an ensemble of decision trees", "Decision Trees and Ensemble Learning"], ["Linear regression coefficients and random forest feature importance", "Regression and tree-based models"]])],
  ["Classification Thresholds and ROC Curves", new Map([["ROC threshold selection on validation data and test confusion matrix", "Select on validation, evaluate once on test"]])],
  ["Generalization and Model Optimization", new Map([
    ["Decision tree tuning with cross-validated grid search", "Generalization and Model Optimization"],
    ["Regularization — compare Lasso and Ridge regression", "Compare L1 and L2 penalties for numeric targets"],
    ["K-nearest neighbours — select k with cross-validated grid search", "Model choice and tuning"],
  ])],
  ["Clustering", new Map([["K-means — assign standardized observations to three clusters", "Clustering"]])],
  ["Dimensionality Reduction and PCA", new Map([["PCA — project standardized features onto two principal components", "Dimensionality Reduction and PCA"], ["PCA — loadings, explained variance and reconstruction", "Inspect loadings, retained variance and reconstruction"]])],
  ["Time Series", new Map([["Monthly sales — trailing average and year-over-year change", "Smooth and compare monthly totals"]])],
  ["ETL, ELT and Data Pipelines", new Map([["Merge validation and relationship cardinality", "Merge and validate relationships"], ["Missing values — flag invalid ages and lengths of stay", "Validation and missing data"]])],
  ["Pandas & Sampling", new Map([["Ward-level means, deviations and ranks", "Group-based transformations"]])],
  ["Python Basics", new Map([["NumPy arrays — sequences, vector arithmetic and summary statistics", "Mathematics and NumPy"]])],
  ["SciPy", new Map([["Normal and Student’s t distributions — probabilities and quantiles", "Continuous distributions"]])],
  ["Scikit-learn", new Map([["Unsupervised learning — K-means clustering and PCA", "Unsupervised learning and model alternatives"], ["Logistic regression — recovery odds by age and ward", "Logistic regression"]])],
]);

export function originalExampleTitle(topic, title) {
  return aliases.get(topic)?.get(title) || title;
}
