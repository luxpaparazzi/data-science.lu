// 1. Keep the whole country unless a canton is selected.
function selectPeers(data, canton) {
  const peers = [];
  for (const row of data) {
    if (!canton || row.canton === canton) {
      peers.push(row);
    }
  }
  return peers;
}

// 2. Narrow the totals without changing the comparison group.
function selectRows(peers, code) {
  const selected = [];
  for (const row of peers) {
    if (!code || row.code === code) {
      selected.push(row);
    }
  }
  return selected;
}

// 3. Calculate the same indicators for each municipality.
function comparePlaces(peers, year) {
  const results = [];

  for (const row of peers) {
    const metrics = measure([row], year);

    // Copy the original record and add the calculated values.
    const place = Object.assign({}, row, metrics);
    results.push(place);
  }

  return results;
}
