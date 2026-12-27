// Each column counts residents on 1 January, for example y2026.
function total(rows, year) {
  const column = 'y' + year;
  if (!rows.length) throw Error('Unavailable. Select at least one place.');
  let residents = 0;
  for (const row of rows) {
    const count = row[column];
    if (!Number.isSafeInteger(count) || count < 0)
      throw Error('Unavailable. Check the counts for ' + year + '.');
    residents += count;
  }
  return residents;
}

// Sum first so each resident has the same weight.
// A zero baseline allows a change in residents but no percentage.
function measure(rows, year) {
  const pop = total(rows, year);
  const prior = total(rows, year - 1);
  const change = pop - prior;
  const growth = prior === 0 ? null : 100 * change / prior;
  return { pop, prior, change, growth };
}
