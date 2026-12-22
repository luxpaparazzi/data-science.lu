export function localResult(peers, code, year, key, low) {
  // 1. Read the selected and previous year from JSON.
  const ranked = peers.map(row => {
    const pop = row['y' + year];
    const prior_pop = row['y' + (year - 1)];
    const gain = pop - prior_pop;
    const rate = 100 * gain / prior_pop;
    return { ...row, pop, prior_pop, gain, rate };
  });

  // 2. Rank all neighbours within the active canton.
  // Break ties by name to keep the order stable.
  ranked.sort((a, b) =>
    (low ? 1 : -1) * (a[key] - b[key]) ||
    (a.municipality < b.municipality ? -1 :
     a.municipality > b.municipality ? 1 : 0)
  );

  // 3. Restrict the trend to the selected place.
  const areas = code
    ? peers.filter(row => row.code === code)
    : peers;
  const trend = Array.from({length: 16}, (_, i) => {
    const yr = 2011 + i;
    const pop = areas.reduce(
      (sum, row) => sum + row['y' + yr], 0
    );
    return { yr, pop };
  });
  return [ranked, trend];
}
