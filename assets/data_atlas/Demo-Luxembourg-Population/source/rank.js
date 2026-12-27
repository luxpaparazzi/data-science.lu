function topTen(stats, mode) {
  const field = mode === 'loss' ? 'change' : mode;
  const eligible = stats.filter(place => {
    if (mode === 'loss') return place.change < 0;
    if (mode === 'change') return place.change > 0;
    return Number.isFinite(place[field]);
  });

  // Losses start with the most negative change. Break ties by code.
  const direction = mode === 'loss' ? 1 : -1;
  eligible.sort((a, b) => {
    const difference = direction * (a[field] - b[field]);
    return difference || a.code.localeCompare(b.code);
  });
  return eligible.slice(0, 10);
}
