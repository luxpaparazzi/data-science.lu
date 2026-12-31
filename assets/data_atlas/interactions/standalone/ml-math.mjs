function inPeriod(year, period) {
  if (period === "test") return year >= 2024 && year <= 2026;
  if (period === "validation") return year === 2022 || year === 2023;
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
      throw Error(
        "Unavailable. Check the observed and predicted growth rates.",
      );
    total += Math.abs(row.observed - prediction);
    count++;
  }
  if (!count) throw Error("Unavailable. No forecasts in this period.");
  return total / count;
}

// Apply the warning threshold to every test year, regardless of the MAE period.
function classify(rows, cutoff) {
  if (!Number.isFinite(cutoff) || cutoff < 0 || cutoff > 1)
    throw Error("Use a probability between 0 and 1.");
  const result = { tp: 0, fp: 0, tn: 0, fn: 0 };
  for (const row of rows) {
    if (row.year < 2024 || row.year > 2026) continue;
    const risk = row.declineProbability;
    if (
      !Number.isFinite(risk) ||
      risk < 0 ||
      risk > 1 ||
      !Number.isFinite(row.observed)
    )
      throw Error("Unavailable. Check the probability and growth rate.");
    const flag = risk >= cutoff;
    const decline = row.observed < 0;
    if (flag && decline) result.tp++; // Correct alert
    if (flag && !decline) result.fp++; // False alarm
    if (!flag && !decline) result.tn++; // Correct non-alert
    if (!flag && decline) result.fn++; // Missed decline
  }
  return result;
}

// Use the fitted labels from Python. Report the original units.
function profiles(places) {
  const groups = new Map();
  for (const place of places) {
    const label = place.cluster;
    if (
      !label ||
      ![place.mean, place.volatility, place.momentum].every(Number.isFinite)
    )
      throw Error(
        "Unavailable. Check the growth profile and its three measures.",
      );
    if (!groups.has(label)) {
      groups.set(label, {
        label,
        count: 0,
        mean: 0,
        volatility: 0,
        momentum: 0,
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
  return results.sort((a, b) => a.label.localeCompare(b.label));
}

// A positive error means actual growth exceeded the forecast.
function residuals(forecasts, key, year) {
  const rows = [];
  for (const row of forecasts) {
    if (row.year !== year) continue;
    const predicted = row[key];
    if (!Number.isFinite(predicted) || !Number.isFinite(row.observed))
      throw Error(
        "Unavailable. Check the observed and predicted growth rates.",
      );
    rows.push({
      code: row.code,
      observed: row.observed,
      predicted,
      residual: row.observed - predicted,
    });
  }
  // Rank by magnitude but retain the sign for interpretation.
  function largestFirst(a, b) {
    const diff = Math.abs(b.residual) - Math.abs(a.residual);
    return diff || a.code.localeCompare(b.code);
  }
  return rows.sort(largestFirst);
}

export { inPeriod, score, classify, profiles, residuals };
