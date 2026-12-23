// Only choose known model columns and years. No visitor-supplied SQL.
function queries(key, period, cutoff) {
  const models = ['average','previous','linear','tree','forest','ridge','knn'];
  if (!models.includes(key) || !['test','2024','2025','2026'].includes(period)
      || !Number.isFinite(cutoff) || cutoff < 0 || cutoff > 1) throw Error('Invalid choice');
  const year = period === 'test' ? 2026 : Number(period);
  const scope = period === 'test' ? 'year >= 2024' : 'year = ' + year;
  return {
    scoreSQL: `-- One row per method. Score only the years shown.
SELECT method, avg(abs(observed - estimate)) AS mae,
       count(*)::INTEGER AS n
FROM (UNPIVOT backtest ON ${models.map(m => '"'+m+'"').join(', ')}
      INTO NAME method VALUE estimate)
WHERE ${scope}
GROUP BY method ORDER BY mae, method`,
    errorSQL: `-- Largest errors first. Join the BI codes to the fitted results.
SELECT b.code, p.municipality, b.observed, b."${key}" AS predicted,
       b.observed - b."${key}" AS residual
FROM backtest b JOIN places p USING (code)
WHERE b.year = ${year}
ORDER BY abs(residual) DESC, b.code`,
    classSQL: `-- Keep all 300 test cases when moving the threshold.
WITH decisions AS (
  SELECT observed < 0 AS declined,
         declineProbability >= ${cutoff.toFixed(2)} AS flag
  FROM backtest WHERE year >= 2024
)
SELECT count(*) FILTER (WHERE flag AND declined)::INTEGER AS tp,
       count(*) FILTER (WHERE flag AND NOT declined)::INTEGER AS fp,
       count(*) FILTER (WHERE NOT flag AND NOT declined)::INTEGER AS tn,
       count(*) FILTER (WHERE NOT flag AND declined)::INTEGER AS fn
FROM decisions`,
    profileSQL: `-- Summarise the labels fitted in the Python notebook.
SELECT cluster AS label, count(*)::INTEGER AS count,
       avg(mean) AS mean, avg(volatility) AS volatility,
       avg(momentum) AS momentum
FROM places GROUP BY cluster ORDER BY cluster`
  };
}
