// 1. For gains or losses, keep only the relevant sign.
// For growth rates, compare every municipality.
function topTen(stats, mode) {
  const loss = mode === 'loss';
  const key = loss ? 'change' : mode;
  const eligible = stats.filter(row => {
    if (loss) return row.change < 0;
    if (mode === 'change') return row.change > 0;
    return true;
  });

  // 2. Put the largest loss first for declines.
  // For all other measures, start with the highest.
  const direction = loss ? -1 : 1;
  eligible.sort((a, b) =>
    direction * (b[key] - a[key])
  );

  // 3. Limit only the chart. The totals still
  // include every selected municipality.
  return eligible.slice(0, 10);
}
