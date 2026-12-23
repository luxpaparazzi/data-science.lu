function topTen(stats, mode) {
  // 1. Keep the relevant places before ranking them.
  const eligible = [];
  for (const place of stats) {
    if (mode === 'loss' && place.change >= 0) continue;
    if (mode === 'change' && place.change <= 0) continue;
    eligible.push(place);
  }

  // 2. The largest loss is the most negative change.
  function compareValues(first, second) {
    // Rank equal values by the four-digit identifier in every view.
    const field = mode === 'loss' ? 'change' : mode;
    if (first[field] === second[field]) return first.code.localeCompare(second.code);
    if (mode === 'loss') {
      return first.change - second.change;
    }
    return second[mode] - first[mode];
  }
  eligible.sort(compareValues);

  // 3. Limit the chart only. Totals still use all rows.
  return eligible.slice(0, 10);
}
