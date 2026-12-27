// Only choose known model columns and years. No visitor-supplied SQL.
function queries(key, period, cutoff) {
  const models = ['average', 'previous', 'linear', 'tree', 'forest', 'ridge', 'knn'];
  if (
    !models.includes(key) || !['test', '2024', '2025', '2026'].includes(period) ||
    !Number.isFinite(cutoff) || cutoff < 0 || cutoff > 1
  ) throw Error('Invalid choice');
  const year = period === 'test' ? 2026 : Number(period);
  const scope = period === 'test' ? 'year BETWEEN 2024 AND 2026' : 'year = ' + year;
  return {
    scoreSQL: `-- One row per method. Score only the years shown.
SELECT method, avg(abs(observed - estimate)) AS mae,
       count(*)::INTEGER AS n
FROM (UNPIVOT backtest ON ${models.map((m) => '"' + m + '"').join(', ')}
      INTO NAME method VALUE estimate)
WHERE ${scope}
GROUP BY method ORDER BY mae, method`,
    errorSQL: `-- Isolate this model's residual before joining the place names.
WITH errors AS (
  SELECT code, observed, "${key}" AS predicted,
         observed - "${key}" AS residual
  FROM backtest
  WHERE year = ${year}
)
SELECT e.code, p.municipality, e.observed, e.predicted, e.residual
FROM errors e JOIN places p USING (code)
ORDER BY abs(e.residual) DESC, e.code`,
    classSQL: `-- Keep all 300 test cases when moving the threshold.
WITH decisions AS (
  SELECT observed < 0 AS declined,
         declineProbability >= ${cutoff.toFixed(2)} AS flag
  FROM backtest WHERE year BETWEEN 2024 AND 2026
), counts AS (
  SELECT count(*) FILTER (WHERE flag AND declined)::INTEGER AS tp,
         count(*) FILTER (WHERE flag AND NOT declined)::INTEGER AS fp,
         count(*) FILTER (WHERE NOT flag AND NOT declined)::INTEGER AS tn,
         count(*) FILTER (WHERE NOT flag AND declined)::INTEGER AS fn
  FROM decisions
)
SELECT tp, fp, tn, fn, tp + fp AS alerts, tp + fn AS declines,
       100.0 * tp / nullif(tp + fp, 0) AS precision,
       100.0 * tp / nullif(tp + fn, 0) AS recall,
       100.0 * (tp + tn) / (tp + fp + tn + fn) AS accuracy
FROM counts`,
    profileSQL: `-- Summarise the labels fitted in the Python notebook.
SELECT cluster AS label, count(*)::INTEGER AS count,
       avg(mean) AS mean, avg(volatility) AS volatility,
       avg(momentum) AS momentum
FROM places GROUP BY cluster ORDER BY cluster`,
  };
}
