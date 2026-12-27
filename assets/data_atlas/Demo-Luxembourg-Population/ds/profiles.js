// Use the fitted labels from Python. Report the original units.
function profiles(places) {
  const groups = new Map();
  for (const place of places) {
    const label = place.cluster;
    if (!label || ![place.mean, place.volatility, place.momentum].every(Number.isFinite))
      throw Error('Unavailable. Check the growth profile and its three measures.');
    if (!groups.has(label)) {
      groups.set(label, {
        label, count: 0, mean: 0, volatility: 0, momentum: 0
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
