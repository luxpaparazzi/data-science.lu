// Each column counts residents on 1 January, for example y2026.
function total(rows, year) {
  const column = "y" + year;
  if (!rows.length) throw Error("Unavailable. Select at least one place.");
  let residents = 0;
  for (const row of rows) {
    const count = row[column];
    if (!Number.isSafeInteger(count) || count < 0)
      throw Error("Unavailable. Check the counts for " + year + ".");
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
  const growth = prior === 0 ? null : (100 * change) / prior;
  return { pop, prior, change, growth };
}

// Selecting one place changes the totals but preserves its peers.
function selectPeers(data, canton) {
  return data.filter((row) => !canton || row.canton === canton);
}

function selectRows(peers, code) {
  return peers.filter((row) => !code || row.code === code);
}

// measure.js supplies the counts, change and growth.
function comparePlaces(peers, year) {
  return peers.map((row) => ({ ...row, ...measure([row], year) }));
}

function topTen(stats, mode) {
  const field = mode === "loss" ? "change" : mode;
  const eligible = stats.filter((place) => {
    if (mode === "loss") return place.change < 0;
    if (mode === "change") return place.change > 0;
    return Number.isFinite(place[field]);
  });

  // Losses start with the most negative change. Break ties by code.
  const direction = mode === "loss" ? 1 : -1;
  eligible.sort((a, b) => {
    const difference = direction * (a[field] - b[field]);
    return difference || a.code.localeCompare(b.code);
  });
  return eligible.slice(0, 10);
}

export { total, measure, selectPeers, selectRows, comparePlaces, topTen };
