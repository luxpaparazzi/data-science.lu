// Quarto embeds the prepared figures and this script in the offline HTML.
(() => {
  const get = id => document.getElementById(id);
  const { places, rankings } = JSON.parse(get('snapshot').dataset.json);
  const byCode = new Map(places.map(row => [row.code, row]));
  const signed = n => n.toLocaleString('en-GB', { signDisplay: 'exceptZero' });
  const state = new URLSearchParams(location.hash.slice(1));
  for (const row of places) get('place').add(new Option(row.municipality, row.code));
  get('place').value = byCode.has(state.get('place')) ? state.get('place') : '0302';
  if (Object.hasOwn(rankings, state.get('rank'))) get('rank').value = state.get('rank');

  function draw() {
    const key = get('rank').value;
    const top = rankings[key].map(code => byCode.get(code));
    const value = row => key === 'growth' ? row.growth : Math.abs(row.change);
    get('bars').replaceChildren();
    for (const row of top) {
      const line = document.createElement('div');
      line.className = key === 'loss' ? 'bar loss' : 'bar';
      const bar = document.createElement('i');
      bar.style.setProperty('--share', 100 * value(row) / value(top[0]) + '%');
      const count = document.createElement('b');
      count.textContent = key === 'growth' ? row.growth.toFixed(2) + '%' : signed(row.change);
      const track = document.createElement('div');
      track.append(bar);
      const name = document.createElement('span');
      name.textContent = row.municipality;
      line.append(name, track, count);
      get('bars').append(line);
    }
    const row = byCode.get(get('place').value);
    const title = document.createElement('strong');
    title.textContent = row.municipality + ' · ' + signed(row.change) + ' residents (' + row.growth.toFixed(2) + '%)';
    get('detail').replaceChildren(title, row.comparison);
    if (location.protocol !== 'file:') history.replaceState(null, '', '#' + new URLSearchParams({rank:key, place:row.code}));
  }
  get('rank').onchange = get('place').onchange = draw;
  draw();
})();
