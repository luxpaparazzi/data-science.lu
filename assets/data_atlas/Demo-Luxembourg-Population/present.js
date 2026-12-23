// Quarto embeds the prepared figures and this script in the offline HTML.
function initialiseReport() {
  function get(id) {
    return document.getElementById(id);
  }
  function signed(value) {
    return value.toLocaleString('en-GB', { signDisplay: 'exceptZero' });
  }

  // Read the results calculated by Python, indexed by municipality code.
  const snapshot = JSON.parse(get('snapshot').dataset.json);
  const byCode = new Map();
  for (const row of snapshot.places) {
    byCode.set(row.code, row);
    get('place').add(new Option(row.municipality, row.code));
  }
  const rankings = snapshot.rankings;
  const state = new URLSearchParams(location.hash.slice(1));
  get('place').value = '0302';
  if (byCode.has(state.get('place'))) get('place').value = state.get('place');
  if (Object.hasOwn(rankings, state.get('rank'))) get('rank').value = state.get('rank');

  function draw() {
    const key = get('rank').value;
    // Python already sorted the five places for each measure.
    const top = [];
    for (const code of rankings[key]) top.push(byCode.get(code));

    function value(row) {
      if (key === 'growth') return row.growth;
      return Math.abs(row.change);
    }
    get('bars').replaceChildren();
    for (const row of top) {
      const line = document.createElement('div');
      line.className = 'bar';
      if (key === 'loss') line.classList.add('loss');
      const bar = document.createElement('i');
      bar.style.setProperty('--share', (100 * value(row)) / value(top[0]) + '%');
      const count = document.createElement('b');
      count.textContent = signed(row.change);
      if (key === 'growth') count.textContent = row.growth.toFixed(2) + '%';
      const track = document.createElement('div');
      track.append(bar);
      const name = document.createElement('span');
      name.textContent = row.municipality;
      line.append(name, track, count);
      get('bars').append(line);
    }
    const row = byCode.get(get('place').value);
    const title = document.createElement('strong');
    title.textContent =
      row.municipality +
      ' · ' +
      signed(row.change) +
      ' residents (' +
      row.growth.toFixed(2) +
      '%)';
    get('detail').replaceChildren(title, row.comparison);
    if (location.protocol !== 'file:')
      history.replaceState(
        null,
        '',
        '#' + new URLSearchParams({ rank: key, place: row.code }),
      );
  }
  get('rank').onchange = get('place').onchange = draw;
  draw();
}
initialiseReport();
