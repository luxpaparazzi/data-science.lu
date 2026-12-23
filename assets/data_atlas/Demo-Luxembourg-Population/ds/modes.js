// DS/ML starts where the validated BI material ends. Same five routes, new questions.
window.dsModes = {
  analyse:['Fit and test the models','Follow the saved Python analysis from three lagged rates to out-of-time tests. Live execution uses the site’s optional JupyterLite session.','analyse.html','analyse.ipynb',null,[],[0,1,2,3,4,8]],
  present:['Publish the findings','Quarto checks the exported scores in Python. Use the four questions to examine the published results.','present.html','present.qmd','present.qmd',[],[3,4,5,6,9]],
  'compare-js':['Recalculate errors in JavaScript','Choose a method, year or cutoff. The browser scores the saved predictions from JSON. Run previews an edited calculation separately.','compare-js.html',null, null,['read-json.js','score.js','profiles.js'],[1,3,4,5,6]],
  'compare-parquet':['Read the fitted results from Parquet','Hyparquet decodes 100 profiles and 500 forecasts. The same scoring functions operate on the decoded columns.','compare-parquet.html',null, null,['read-parquet.js','score.js','profiles.js'],[7,2,3,4,6]],
  explore:['Verify scores with SQL','Load DuckDB to query both Parquet tables. SQL recalculates the metrics and checks them against JavaScript.','explore.html',null,null,['query.js','queries.js','scoreSQL','errorSQL','classSQL','profileSQL'],[10,2,3,4,5,6]]
};
window.dsTopics = [
  ['scientific_problem_formulation','Define the target','as next year’s municipal growth, with one vote per place.'],
  ['feature_engineering','Build lagged features','from three completed annual growth rates.'],
  ['machine_learning_pipelines_data_leakage','Prevent leakage','by keeping the full-history clusters out of the predictors.'],
  ['model_evaluation','Compare forecast errors','in percentage points with a simple baseline.'],
  ['classification_thresholds_roc','Choose a threshold','by considering the cost of missed declines and false alarms.'],
  ['clustering','Interpret growth profiles','and compare K-means with alternative partitions.'],
  ['dimensionality_reduction','Read the PCA plot','without treating two components as the entire feature space.'],
  ['parquet_dashboard_performance','Understand Parquet','and distinguish file size from model quality.'],
  ['training_validation_testing','Split by time','so the test years follow the validation years.'],
  ['scientific_publishing','Publish the report','from the saved, reproducible model outputs.'],
  ['sql_advanced','Aggregate predictions with SQL','using a common test window across methods.']
];
window.dsExamples = {
  'read-json.js':['Read results','Restore both embedded JSON datasets without a network request.'],
  'read-parquet.js':['Decode results','Read the binary profile and prediction columns into the same row structure.'],
  'score.js':['Score forecasts','Recalculate mean absolute error and the four alert outcomes for the selected settings.'],
  'profiles.js':['Describe groups','Average features within each fitted profile and rank signed residuals.'],
  'query.js':['SQL connection','The DS/ML branch registers two local Parquet files. Training stays in Python.'],
  'queries.js':['SQL definitions','See how model, year and threshold select the four checked SQL queries.'],
  scoreSQL:['Test errors','Compare the seven methods after turning columns into rows.'],
  errorSQL:['Local errors','Join predictions with place names and rank by the magnitude of the error.'],
  classSQL:['Decline alerts','Count correct alerts, false alarms, correct non-alerts and missed declines.'],
  profileSQL:['Growth groups','Summarise the three standardised-feature groups in the original units.']
};
for(const [key, sql] of Object.entries(queries('average','test',.15))) lessons[key]=sql+';';
