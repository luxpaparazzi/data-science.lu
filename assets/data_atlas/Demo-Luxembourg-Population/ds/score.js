// Each row describes one forecast for one place and year.
function inPeriod(year, period) {
  if (period === 'test') return year >= 2024 && year <= 2026;
  if (period === 'validation') return year === 2022 || year === 2023;
  return year === Number(period);
}

// Mean absolute error in percentage points. Every forecast counts once.
function score(rows, key, period) {
  let total = 0;
  let count = 0;
  for (const row of rows) {
    if (!inPeriod(row.year, period)) continue;
    const prediction = row[key];
    if (!Number.isFinite(prediction) || !Number.isFinite(row.observed))
      throw Error('Unavailable. Check the observed and predicted growth rates.');
    total += Math.abs(row.observed - prediction);
    count++;
  }
  if (!count) throw Error('Unavailable. No forecasts in this period.');
  return total / count;
}
