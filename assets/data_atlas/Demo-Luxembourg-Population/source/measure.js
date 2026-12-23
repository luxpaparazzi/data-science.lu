// Each year has its own column, such as y2026.
function total(rows, year) {
  const column = 'y' + year;
  let residents = 0;

  for (const row of rows) {
    residents += row[column];
  }
  return residents;
}

// Compare the same places at two consecutive dates.
// Sum first so each resident has the same weight.
function measure(rows, year) {
  const pop = total(rows, year);
  const prior = total(rows, year - 1);
  const change = pop - prior;
  const growth = 100 * change / prior;
  return { pop, prior, change, growth };
}
