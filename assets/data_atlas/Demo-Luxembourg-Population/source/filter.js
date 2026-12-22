// 1. A blank canton keeps the national comparison.
function selectPeers(data, canton) {
  return data.filter(row =>
    !canton || row.canton === canton
  );
}

// 2. Narrow the totals to one municipality.
// Keep peers intact for the comparison chart.
function selectRows(peers, code) {
  return peers.filter(row =>
    !code || row.code === code
  );
}

// 3. Recalculate each place for the chosen year.
function comparePlaces(peers, year) {
  return peers.map(row => ({
    ...row,
    ...measure([row], year)
  }));
}
