import { originalExampleTitle } from "./atlas-example-aliases.js";

const byTitle = {
  "String and date operations": 'print(df[["name", "ward", "admitted", "month", "weekday"]])',
  "Split data and train a classifier": 'print("Predictions:", pred)\nprint("Probabilities:", prob)',
  "Transform features safely": 'print("Training features:\\n", Xtr_scaled)\nprint("Test features:\\n", Xte_scaled)',
};

const byTopic = {
  "Data Quality, Integration and Harmonization": {
    "Data Quality, Integration and Harmonization": "print(clean)",
    "One-to-many joins — validate customer and order keys": "print(clean)",
  },
  "Data Cleaning": { "Data Cleaning": "print(df)" },
  "Feature Engineering": {
    "Feature Engineering": 'print(df[["last_visit", "days_since_visit"]])',
    "Calendar features, ratios and interactions": 'print(df[["weekday", "rate", "exposure"]])',
  },
  "Feature Preparation and Transformation": {
    "Feature Preparation and Transformation": 'print("Training features:\\n", X_train_scaled)\nprint("Test features:\\n", X_test_scaled)',
  },
  "Sampling Methods": {
    "Sampling Methods": 'print("Random sample:\\n", random_sample)\nprint("Stratified sample:\\n", stratified)',
    "Systematic and cluster sampling": 'print("Systematic sample:\\n", systematic)\nprint("Cluster sample:\\n", clusters)',
  },
  "Experimental Design": { "Experimental Design": 'print(df["group"].value_counts())' },
  "Machine Learning in Data Science": { "Discover unlabeled groups": 'print("Groups:", groups)' },
  "Features, Targets and Model Training": {
    "Features, Targets and Model Training": 'print("Predictions:", model.predict(X))',
  },
  "Training, Validation and Testing": {
    "Training, Validation and Testing": 'print("Training:", X_train.shape, "Test:", X_test.shape)',
  },
  "ML Pipelines": { "ML Pipelines": 'print("Predictions:", model.predict(X_train))' },
  "Distance Measures and K-Nearest Neighbors": {
    "Distance Measures and K-Nearest Neighbors": 'print("Predictions:", m.predict(X_test))',
  },
  "Clustering": { "Clustering": 'print("Labels:", labels)' },
  "Relational Data Modelling": { "Validate parent and child keys": "print(joined)" },
  "Pipeline Orchestration and Reliability": {
    "Retry transient failures and report permanent errors": "print(store)",
  },
  "Python Basics": {
    "Operators and conditions": 'print("Conditions:", age >= 18 and active, age < 18 or not active)\nprint("Group:", group)',
    "Lists, tuples, dictionaries and sets": 'print("Ages:", ages, "Slice:", ages[1:3])\nprint("Pair:", pair, "Patient age:", patient.get("age"))\nprint("Unique ages:", sorted(unique_ages))',
  },
  "Python Advanced": {
    "Inheritance and composition": 'print("Patients in ward:", len(w.patients))',
    "User-defined functions": 'print("BMI:", bmi(80), bmi(weight=80, height=1.8))\nprint("Minimum and maximum:", lo, hi)',
    "Lambda and functional patterns": 'print("Square:", square(4))\nprint("Doubled:", list(map(lambda x: x * 2, values)))\nprint("Filtered:", list(filter(lambda x: x > 3, values)))\nprint("Sorted:", sorted(rows, key=lambda row: row[1]))\nprint("Sum:", reduce(lambda total, x: total + x, values, 0))',
    "Arguments and scope": 'print(total(2, 4, 6), report(age=42, days=5), add_item("example"))',
    "Object-oriented programming (OOP)": 'print("Age:", p.age, "Long stay:", p.long_stay())',
    "Reusable, documented and tested functions": 'print("Mean:", mean_value([2, 4, 6]))',
  },
  "Hypothesis Testing — One-Sample Mean": {
    "Known population SD: individual and mean z-scores": 'print(z_scores(sigma=4))  # Illustrative population standard deviation',
  },
  "Logistic Regression": {
    "Binary cross-entropy from linear scores": 'print(loss(np.array([0, 1]), np.array([-1., 1.])))',
  },
  "Generalization and Model Optimization": {
    "Compare the L1 and L2 penalty terms": 'print(objectives(loss=0.5, w=np.array([1., -2.]), strength=0.1))',
  },
  "Statsmodels": {
    "Power analysis and proportion tests": 'from math import ceil\nprint("Required size per group:", ceil(n))\nprint("z statistic and p-value:", z, p)',
  },
  "NumPy": {
    "Indexing and Boolean masks": 'print(a[0, 1], a[1, :], a[:, 1], a[:, :2], a[a > 3], a[(a >= 2) & (a < 5)], sep="\\n")',
  },
  "Pandas & Sampling": { "Clean and transform": "print(df)" },
};

export function outputStatements(topic, title) {
  title = originalExampleTitle(topic, title);
  return byTopic[topic]?.[title] || byTitle[title] || "";
}
