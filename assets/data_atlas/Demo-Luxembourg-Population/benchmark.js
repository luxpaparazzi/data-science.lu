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
const questions = {
  day: 'A reader selects one day in a year of time-ordered events. How many requests arrived and how long did they take in total?',
  sum: 'After a month filter, how many seconds of work did each area receive?',
  distinct:
    'How many different people used the service in each area during the selected period?',
  p90: 'Within each area, how long did 90% of requests take or less?',
  population: 'For one selected year, how many people lived in each of the 12 cantons?',
};
const label = (n) => (n >= 1e6 ? n / 1e6 + 'M' : n / 1000 + 'k');
const ms = (x) => x.toFixed(x < 1 ? 2 : 1) + ' ms',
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
  $('question').textContent = questions[kind];
  $('method').disabled = kind !== 'day';
  $('method').value = 'js';
  render();
}
function render() {
  chosen = rows.find((r) => r.n === +$('size').value);
  const r = chosen,
    day = r.kind === 'day',
    keys = day ? ['js', 'db', 'seek'] : ['js', 'db'];
  $('sample').textContent = r.label;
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
      ? 'The timestamp order gives JavaScript a shortcut if you implement it.'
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
  $('query').textContent = r.sql;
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
  const totals = [
    ['JavaScript total', ms(js)],
    ['DuckDB total', ms(db)],
    ['DuckDB first wins', threshold ? fmt(threshold) + ' calls' : 'No crossover'],
  ];
  $('cards').replaceChildren(
    ...totals.map(([key, value]) => element('div', key, ' ', element('b', value))),
  );
  $('balance').textContent =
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
