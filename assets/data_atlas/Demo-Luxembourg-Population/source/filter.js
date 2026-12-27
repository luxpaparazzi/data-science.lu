// Selecting one place changes the totals but preserves its peers.
function selectPeers(data, canton) {
  return data.filter(row => !canton || row.canton === canton);
}

function selectRows(peers, code) {
  return peers.filter(row => !code || row.code === code);
}

// measure.js supplies the counts, change and growth.
function comparePlaces(peers, year) {
  return peers.map(row => ({ ...row, ...measure([row], year) }));
}
