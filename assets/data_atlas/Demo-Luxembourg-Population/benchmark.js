const $ = (id) => document.getElementById(id);
let data = window.benchmarkData;
function element(tag, ...values) {
  const item = document.createElement(tag);
  item.append(...values);
  return item;
}
function swatch(method) {
  const icon = element('i');
  icon.className = method;
  return icon;
}
const names = {
  js: 'JavaScript scan',
  seek: 'JavaScript binary search',
  db: 'DuckDB-Wasm',
};
const workloads = {
  day: 'Filter one day of time-ordered records. Return the number of records and the total duration.',
  sum: 'Filter by month and sum duration for each area.',
  distinct: 'Filter by month and count unique user IDs per area.',
  p90: 'Compute the discrete 90th percentile of duration for each area after filtering.',
  population: 'Aggregate one year of municipal population data into 12 canton totals.'
};
const label = (n) => (n >= 1e6 ? n / 1e6 + 'M' : n / 1000 + 'k');
const ms = (x) => x.toFixed(2) + ' ms',
  fmt = (x) => x.toLocaleString('en-US');
let rows, chosen;
function chooseKind() {
  const kind = $('kind').value;
  rows = data.filter((r) => r.kind === kind);
  if (!rows.length) {
    $('kind').value = 'population';
    return chooseKind();
  }
  $('size').replaceChildren();
  for (const row of rows) $('size').add(new Option(fmt(row.n), row.n));
  $('size').value = (rows.find((r) => r.n === 5000000) || rows.at(-1)).n;
  $('question').textContent = workloads[kind];
  $('method').disabled = kind !== 'day';
  $('method').value = 'js';
  render();
}
function render() {
  chosen = rows.find((r) => r.n === +$('size').value);
  const r = chosen,
    day = r.kind === 'day',
    keys = day ? ['js', 'db', 'seek'] : ['js', 'db'];
  $('sample').textContent = (data === window.benchmarkData ? 'Saved measurements · ' : '') + r.label;
  $('keys').replaceChildren(...keys.map((k) => element('span', swatch(k), names[k])));
  let top = 0;
  for (const row of rows) {
    for (const key of keys) top = Math.max(top, row[key]);
  }
  const cases = rows.map((row) => {
    const bars = keys.map((key) => {
      const marker = swatch(key);
      marker.style.setProperty('--share', row[key] / top);
      const chart = element('div', marker, element('span', ms(row[key])));
      chart.className = 'bar';
      return chart;
    });
    const button = element(
      'button',
      element('strong', label(row.n)),
      element('div', ...bars),
    );
    button.className = 'case';
    button.classList.toggle('selected', row === r);
    button.value = row.n;
    return button;
  });
  $('bars').replaceChildren(...cases);
  let fast = keys[0];
  for (const key of keys) {
    if (r[key] <= r[fast]) fast = key;
  }
  $('takeaway').textContent =
    fmt(r.n) +
    ' observations · ' +
    names[fast] +
    ' had the lowest median at ' +
    ms(r[fast]) +
    '. ' +
    (day
      ? 'Binary search can restrict the scan to the selected interval because timestamps are sorted.'
      : 'This is a fixed calculation with a dedicated JavaScript implementation.');
  $('costdesc').textContent =
    'Startup was ' +
    ms(r.jsBoot) +
    ' for JavaScript and ' +
    ms(r.dbBoot) +
    ' for DuckDB.' +
    (r.kind === 'population'
      ? ''
      : ' Building this sample added ' +
        ms(r.jsPrep) +
        ' and ' +
        ms(r.dbPrep) +
        ', respectively.');
  const query = $('query');
  query.replaceChildren();
  for (const token of r.sql.split(/(\b(?:select|sum|from|where|count|as|and|group|by|order|distinct|quantile_disc|double|integer|\d+(?:\.\d+)?)\b)/gi)) {
    const span = element('span', token);
    if (/^\d/.test(token)) span.className='number';
    else if (/^[A-Za-z_]+$/.test(token)) span.className='keyword';
    query.append(span);
  }
  $('methodnote').textContent = day
    ? 'The SQL engine receives a date range. In JavaScript, the binary-search code is valid only because the time column is sorted.'
    : r.kind === 'population'
      ? 'The simple computation runs on the public Luxembourg data used by the demo.'
      : 'The SQL describes the requested measure. The JavaScript worker implements each calculation separately.';
  calculate();
}
function calculate() {
  const n = Math.max(1, Math.min(1e6, Math.floor(+$('n').value || 1))),
    r = chosen,
    k = $('method').value,
    setup = $('setup').value;
  const fixed = (m) =>
    setup === 'none' ? 0 : r[m + 'Boot'] + (setup === 'all' ? r[m + 'Prep'] : 0);
  const js = fixed('js') + r[k] * n,
    db = fixed('db') + r.db * n,
    saving = r[k] - r.db;
  const threshold =
    saving > 0 ? Math.max(1, Math.floor((fixed('db') - fixed('js')) / saving) + 1) : null;
  const table = $('session');
  while (table.rows.length) table.deleteRow(0);
  const title = table.insertRow();
  for (const label of ['Method','Startup','Preparation','Per request',fmt(n)+' interactions']) {
    title.append(element('th',label));
  }
  for (const key of r.kind === 'day' ? ['js','db','seek'] : ['js','db']) {
    const source = key === 'seek' ? 'js' : key;
    const row = table.insertRow();
    const boot = setup === 'none' ? 0 : r[source+'Boot'];
    const prep = setup === 'all' ? r[source+'Prep'] : 0;
    for (const value of [names[key],ms(boot),ms(prep),ms(r[key]),ms(fixed(source)+n*r[key])]) {
      row.insertCell().textContent=value;
    }
  }
  const totals = [
    [names[k]+' total', ms(js)],
    ['DuckDB-Wasm total', ms(db)],
    ['First lower SQL total', threshold ? fmt(threshold) + ' calls' : 'No crossover'],
  ];
  $('cards').replaceChildren(
    ...totals.map(([key, value]) => element('div', key, ' ', element('b', value))),
  );
  $('balance').textContent = js === db ? 'Equal estimated totals at this interaction count.' :
    (js <= db ? 'JavaScript' : 'DuckDB') +
    ' saves ' +
    ms(Math.abs(js - db)) +
    ' over ' +
    fmt(n) +
    ' interactions. ' +
    (threshold
      ? 'DuckDB saves ' + saving.toFixed(2) + ' ms per warm request.'
      : 'DuckDB has no per-request time advantage in this comparison.');
}
$('bars').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    $('size').value = b.value;
    render();
  }
};
$('kind').onchange = chooseKind;
$('size').onchange = render;
for (const k of ['method', 'setup', 'n']) $(k).oninput = calculate;
$('stopTest').onclick = () => location.reload();
chooseKind();
if (typeof DecompressionStream !== 'function') {
  $('runner').hidden = false;
  $('runner').textContent =
    'This browser cannot unpack DuckDB. The saved benchmark results remain available.';
} else if (location.protocol.startsWith('http')) {
  $('runner').hidden = false;
  $('run').onclick = async () => {
    $('run').disabled = true;
    $('test').disabled = true;
    const mode = $('test').value;
    let sizes = [];
    let days = [];
    if (mode === 'small') {
      sizes = [10000, 100000];
      days = [10000, 100000];
    } else if (mode === 'grouped') {
      sizes = [10000, 50000, 100000, 250000, 500000, 1000000, 2000000, 3000000];
    } else {
      days = [10000, 100000, 250000, 500000, 1000000, 2000000, 3000000, 5000000];
      if (mode === 'large') days.push(8000000, 12000000);
    }
    $('status').textContent = 'Starting worker…';
    try {
      const { measure, sqlText } = await import('./measure.js');
      const r = await measure(
        sizes,
        (message, s) =>
          ($('status').textContent =
            message + ' · ' + s.cases.length + ' comparisons verified'),
        days,
      );
      data = r.cases.map((row) => {
        const prep = r.prep.find(
          (t) => t.n === row.n && (row.kind === 'day') === (t.kind === 'day'),
        );
        return Object.assign({}, row, {
          label:
            'This device · ' +
            row.times.length +
            ' measured queries · ' +
            (r.saved ? 'stored engine' : 'fresh SQL session'),
          jsBoot: r.jsBoot,
          dbBoot: r.dbBoot,
          jsPrep: prep?.js || 0,
          dbPrep: prep?.db || 0,
          sql:
            row.kind === 'day'
              ? data.find((x) => x.kind === 'day').sql
              : sqlText(row.kind, row.kind === 'population' ? 2026 : 9),
        });
      });
      for (const option of $('kind').options)
        option.disabled = !data.some((row) => row.kind === option.value);
      $('kind').value = days.length ? 'day' : 'distinct';
      chooseKind();
      $('download').href = URL.createObjectURL(
        new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }),
      );
      $('download').hidden = false;
      $('status').textContent =
        'All results matched. Charts now show this device. Reset to restore saved runs.';
    } catch (e) {
      $('status').textContent =
        'Stopped. ' + e.message + ' · Reset and try the quick test.';
    }
  };
} else {
  $('runner').hidden = false;
  $('runner').textContent =
    'To run new tests, serve this folder over HTTP as described in README.md. The saved results work offline.';
}

// Inline viewers inherit the Atlas heading. Keep standalone pages independent.
if (window.parent !== window && new URLSearchParams(location.search).get('embed') === 'atlas') {
  document.documentElement.classList.add('atlasEmbedded');
  for (const a of document.querySelectorAll('a[href]:not([download])')) {
    if (a.getAttribute('href').startsWith('#')) continue;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
}
