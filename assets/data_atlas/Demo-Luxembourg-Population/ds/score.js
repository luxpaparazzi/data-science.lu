// Each observation is one real one-year-ahead forecast for one place.
function inPeriod(year, period) {
  if (period === 'test') return year >= 2024;
  if (period === 'validation') return year <= 2023;
  return year === Number(period);
}

// Mean absolute error in percentage points.
// A large and a small municipality each contribute one error per year.
function score(rows, key, period) {
  let total = 0;
  let count = 0;
  for (const row of rows) {
    if (!inPeriod(row.year, period)) continue;
    const prediction = row[key];
    total += Math.abs(row.observed - prediction);
    count++;
  }
  if (!count) throw Error('No forecasts in this period');
  return total / count;
}

// Check all 300 test observations. Each belongs to exactly one cell.
function classify(rows, cutoff) {
  const result = {tp:0, fp:0, tn:0, fn:0};
  for (const row of rows) {
    if (row.year < 2024) continue;
    const flag = row.declineProbability >= cutoff;
    const decline = row.observed < 0;
    if (flag && decline) result.tp++;       // Correct alert
    if (flag && !decline) result.fp++;      // False alarm
    if (!flag && !decline) result.tn++;     // Correct non-alert
    if (!flag && decline) result.fn++;      // Missed decline
  }
  return result;
}
