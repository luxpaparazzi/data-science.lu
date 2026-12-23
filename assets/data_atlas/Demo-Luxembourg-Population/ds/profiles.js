// Use the fitted labels from Python. Report the original units.
function profiles(places) {
  const groups = new Map();
  for (const place of places) {
    const label = place.cluster;
    if (!groups.has(label)) {
      groups.set(label, {
        label, count:0, mean:0, volatility:0, momentum:0
      });
    }
    const group = groups.get(label);
    group.count++;
    group.mean += place.mean;
    group.volatility += place.volatility;
    group.momentum += place.momentum;
  }
  const results = Array.from(groups.values());
  for (const group of results) {
    group.mean /= group.count;
    group.volatility /= group.count;
    group.momentum /= group.count;
  }
  return results.sort((a,b) => a.label.localeCompare(b.label));
}

// A positive error means actual growth exceeded the forecast.
function residuals(forecasts, key, year) {
  const rows = [];
  for (const row of forecasts) {
    if (row.year !== year) continue;
    const predicted = row[key];
    rows.push({
      code: row.code, observed: row.observed, predicted,
      residual: row.observed - predicted
    });
  }
  // Rank by magnitude but retain the sign for interpretation.
  function largestFirst(a,b) {
    const diff = Math.abs(b.residual) - Math.abs(a.residual);
    return diff || a.code.localeCompare(b.code);
  }
  return rows.sort(largestFirst);
}
