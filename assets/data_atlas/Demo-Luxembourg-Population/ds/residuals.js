// A positive error means actual growth exceeded the forecast.
function residuals(forecasts, key, year) {
  const rows = [];
  for (const row of forecasts) {
    if (row.year !== year) continue;
    const predicted = row[key];
    if (!Number.isFinite(predicted) || !Number.isFinite(row.observed))
      throw Error('Unavailable. Check the observed and predicted growth rates.');
    rows.push({
      code: row.code, observed: row.observed, predicted,
      residual: row.observed - predicted
    });
  }
  // Rank by magnitude but retain the sign for interpretation.
  function largestFirst(a, b) {
    const diff = Math.abs(b.residual) - Math.abs(a.residual);
    return diff || a.code.localeCompare(b.code);
  }
  return rows.sort(largestFirst);
}
