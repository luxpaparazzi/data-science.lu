// Apply the warning threshold to every test year, regardless of the MAE period.
function classify(rows, cutoff) {
  if (!Number.isFinite(cutoff) || cutoff < 0 || cutoff > 1)
    throw Error('Use a probability between 0 and 1.');
  const result = { tp: 0, fp: 0, tn: 0, fn: 0 };
  for (const row of rows) {
    if (row.year < 2024 || row.year > 2026) continue;
    const risk = row.declineProbability;
    if (!Number.isFinite(risk) || risk < 0 || risk > 1 || !Number.isFinite(row.observed))
      throw Error('Unavailable. Check the probability and growth rate.');
    const flag = risk >= cutoff;
    const decline = row.observed < 0;
    if (flag && decline) result.tp++;      // Correct alert
    if (flag && !decline) result.fp++;     // False alarm
    if (!flag && !decline) result.tn++;    // Correct non-alert
    if (!flag && decline) result.fn++;     // Missed decline
  }
  return result;
}
