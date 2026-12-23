// Calculate the map values from the JSON snapshot.
export function localResult(peers, code, year, key, low) {
  const ranked = [];
  const selected = [];

  // 1. Compare each place with its own previous population.
  for (const row of peers) {
    const place = Object.assign({}, row);
    place.pop = row['y' + year];
    place.prior_pop = row['y' + (year - 1)];
    place.gain = place.pop - place.prior_pop;
    place.rate = 100 * place.gain / place.prior_pop;
    ranked.push(place);

    // Only the trend narrows to the chosen municipality.
    if (!code || row.code === code) {
      selected.push(row);
    }
  }

  // 2. Rank all peers. Break ties by municipality name.
  function compareValues(first, second) {
    if (first[key] !== second[key]) {
      if (low) return first[key] - second[key];
      return second[key] - first[key];
    }
    if (first.municipality < second.municipality) return -1;
    if (first.municipality > second.municipality) return 1;
    return 0;
  }
  ranked.sort(compareValues);

  // 3. Add the selected populations separately for each year.
  const trend = [];
  for (let yr = 2011; yr <= 2026; yr++) {
    let residents = 0;
    for (const place of selected) {
      residents += place['y' + yr];
    }
    trend.push({ yr: yr, pop: residents });
  }
  return [ranked, trend];
}
