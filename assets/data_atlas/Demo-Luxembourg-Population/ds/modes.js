// DS/ML starts where the validated BI material ends. Five views of the same model outputs.
window.dsModes = {
  analyse: [
    'Machine learning with Python and scikit-learn',
    'Python trains models and tests them on later years. Read saved results or run the notebook. JS displays the final map.',
    'analyse.html',
    'analyse.ipynb',
    null,
    [],
    [0, 1, 2, 3, 4, 8],
  ],
  present: [
    'Publishing reproducible model evaluations with Quarto',
    'Python scores forecasts and evaluates every alert threshold before publication. Quarto embeds the results. JS selects and displays them.',
    'present.html',
    'present.qmd',
    'present.qmd',
    [],
    [3, 4, 5, 6, 9],
  ],
  'compare-js': [
    'Score saved forecasts from JSON records',
    'JS reads JSON and scores saved Python forecasts. The models stay fixed.',
    'compare-js.html',
    null,
    null,
    ['read-json.js', 'score.js', 'profiles.js'],
    [1, 3, 4, 5, 6],
  ],
  'compare-parquet': [
    'Score saved forecasts from Parquet records',
    'Hyparquet decodes Parquet. JS scores the same saved forecasts.',
    'compare-parquet.html',
    null,
    null,
    ['read-parquet.js', 'score.js', 'profiles.js'],
    [7, 2, 3, 4, 6],
  ],
  explore: [
    'Compare forecast scores in JS and SQL',
    'JS preview · Load DuckDB-Wasm to score saved forecasts with SQL.',
    'explore.html',
    null,
    null,
    ['query.js', 'queries.js', 'scoreSQL', 'errorSQL', 'classSQL', 'profileSQL'],
    [10, 2, 3, 4, 5, 6],
  ],
};
window.dsTopics = [
  [
    'scientific_problem_formulation',
    'Define the target',
    'as next year’s municipal growth, with one vote per place.',
  ],
  [
    'feature_engineering',
    'Build lagged features',
    'from three completed annual growth rates.',
  ],
  [
    'machine_learning_pipelines_data_leakage',
    'Prevent leakage',
    'by keeping the full-history clusters out of the predictors.',
  ],
  [
    'model_evaluation',
    'Compare forecast errors',
    'in percentage points with a simple baseline.',
  ],
  [
    'classification_thresholds_roc',
    'Choose a threshold',
    'by considering the cost of missed declines and false alarms.',
  ],
  [
    'clustering',
    'Interpret growth profiles',
    'and compare K-means with alternative partitions.',
  ],
  [
    'dimensionality_reduction',
    'Read the PCA plot',
    'without treating two components as the entire feature space.',
  ],
  [
    'parquet_dashboard_performance',
    'Understand Parquet',
    'and distinguish file size from model quality.',
  ],
  [
    'training_validation_testing',
    'Split by time',
    'so the test years follow the validation years.',
  ],
  [
    'scientific_publishing',
    'Publish the report',
    'from the saved, reproducible model outputs.',
  ],
  [
    'sql_advanced',
    'Aggregate predictions with SQL',
    'using a common test window across methods.',
  ],
];
window.dsExamples = {
  'read-json.js': [
    'Read results',
    'Restore both embedded JSON datasets without a network request.',
  ],
  'read-parquet.js': [
    'Decode results',
    'Hyparquet decodes the profiles and predictions into the same rows as the JSON view.',
  ],
  'score.js': [
    'Score forecasts',
    'Recalculate mean absolute error and the four alert outcomes for the selected settings.',
  ],
  'profiles.js': [
    'Describe groups',
    'Average features within each fitted profile and rank signed residuals.',
  ],
  'query.js': [
    'SQL connection',
    'JS loads profiles, forecasts and density data into DuckDB-Wasm. Training stays in Python.',
  ],
  'queries.js': [
    'SQL definitions',
    'See how model, year and threshold select the four checked SQL queries.',
  ],
  scoreSQL: ['Test errors', 'Compare the seven methods after turning columns into rows.'],
  errorSQL: [
    'Local errors',
    'Join predictions with place names and rank by the magnitude of the error.',
  ],
  classSQL: [
    'Decline alerts',
    'Count correct alerts, false alarms, correct non-alerts and missed declines.',
  ],
  profileSQL: [
    'Growth groups',
    'Summarise the three standardised-feature groups in the original units.',
  ],
};
for (const [key, sql] of Object.entries(queries('average', 'test', 0.15)))
  lessons[key] = sql + ';';
