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
    'Evaluate forecasts in Python and publish with Quarto',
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
    ['read-json.js', 'score.js', 'alerts.js', 'profiles.js', 'residuals.js'],
    [1, 3, 4, 5, 6],
  ],
  'compare-parquet': [
    'Score saved forecasts from Parquet records',
    'Hyparquet decodes Parquet. JS scores the same saved forecasts.',
    'compare-parquet.html',
    null,
    null,
    ['read-parquet.js', 'score.js', 'alerts.js', 'profiles.js', 'residuals.js'],
    [7, 2, 3, 4, 6],
  ],
  explore: [
    'Evaluate forecasts with DuckDB SQL',
    'DuckDB queries saved predictions in Parquet. Python trained the models before publication.',
    'explore.html',
    null,
    null,
    ['scoreSQL', 'errorSQL', 'classSQL', 'profileSQL', 'query.js', 'queries.js', 'engine.js'],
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
    'Average the absolute errors for the selected model and period. The unit is percentage points.',
  ],
  'alerts.js': [
    'Decline alerts',
    'Apply the cutoff to all 300 test cases in 2024–26, regardless of the period selected for scoring.',
  ],
  'residuals.js': [
    'Local errors',
    'Subtract predicted growth from observed growth. Positive values mean the forecast was too low.',
  ],
  'profiles.js': [
    'Describe groups',
    'Average the features within each fitted profile.',
  ],
  'query.js': [
    'SQL connection',
    'JS loads profiles, forecasts and density data into DuckDB-Wasm. Training stays in Python.',
  ],
  'engine.js': [
    'Run the report',
    'This adapter sends the selected SQL to DuckDB and passes its rows to the report.',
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
