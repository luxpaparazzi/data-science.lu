// 1. Add residents across the selected municipalities.
// Each row holds one place and a column for each year.
function total(rows, year) {
  const column = 'y' + year;
  return rows.reduce(
    (sum, row) => sum + row[column], 0
  );
}

// 2. Compare the same places on two consecutive dates.
// Divide the change in totals by last year's total.
// Averaging local percentages would give a small
// village the same weight as a large city.
function measure(rows, year) {
  const pop = total(rows, year);
  const prior = total(rows, year - 1);
  const change = pop - prior;
  const growth = 100 * change / prior;
  return { pop, prior, change, growth };
}
