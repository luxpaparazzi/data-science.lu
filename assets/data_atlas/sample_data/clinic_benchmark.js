'use strict';
const $ = (id) => document.getElementById(id);
const fmt = (n, d = 12) => n.toLocaleString('en-GB', {
  maximumFractionDigits: d
});
const short = (n) =>
  n === 0 ? '0' : n.toLocaleString('en-GB', {
    maximumSignificantDigits: 4
  });
const serverFields =
  'source,action,rows,bytes,setup_ms,run,no_cache_ms,cached_ms,result_rows,response_bytes'.split(
    ',',
  );
const tasks = {
  Open: [
    'Clinic overview',
    'Show the mean waiting time and number of visits for each of the four clinics.',
    'Time the first request separately. It includes the cost of opening a connection, even if the operating system already holds the data in memory.',
  ],
  Filter: [
    'Clinic B by month',
    'Select clinic B and group its visits by month. Return visit counts and mean waits for the five months.',
    'A small response can still require a large scan. Compare the time here with the time to open all four clinics.',
  ],
  Drill: [
    'April visit details',
    'Open 20 April visits at clinic B, ordered by visit ID. The result is a page of records for inspection.',
    'A selective lookup and a full summary can favour different storage layouts. Check how the ranking changes from Open to Drill.',
  ],
};
const options = {
  no_cache_ms: [
    'Server time',
    'ms',
    1,
    'Median query and encoding time without a saved answer. Shorter bars are faster.',
  ],
  cached_ms: [
    'Result cache lookup',
    'ns',
    1000000,
    'Median time per lookup of an encoded answer. Each run averages a batch of hits.',
  ],
  bytes: [
    'Stored source size',
    'MB',
    1 / 1000000,
    'Size on disk, including the structures in each file. The action does not change this measure.',
  ],
  setup_ms: [
    'Source setup time',
    'ms',
    1,
    'Time to prepare the stored source. This cost is separate from dashboard requests.',
  ],
};

function make(tag, content, cls) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (cls) node.className = cls;
  return node;
}

function parse(text) {
  const browserFields = ['source', 'action', 'run', 'no_cache_ms', 'cached_ms'];
  const rows = [];
  let row = [],
    field = '',
    q = false;
  text = text.replace(/^\uFEFF/, '') + '\n';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (q && text[i + 1] === '"') {
        field += '"';
        i++;
      } else q = !q;
    } else if (!q && c === ',') {
      row.push(field.trim());
      field = '';
    } else if (!q && (c === '\n' || c === '\r')) {
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (q || rows.length < 2)
    throw Error('Choose a complete results CSV with a header and measurements.');
  const header = rows.shift(),
    web = !header.includes('rows') && header.length === browserFields.length,
    fields = web ? browserFields : serverFields,
    idx = fields.map((k) => header.indexOf(k));
  if (idx.includes(-1))
    throw Error('Missing columns. Use the same header as the original results CSV.');
  const sources = new Map(),
    counts = new Set(),
    sizes = new Set();
  for (const arr of rows) {
    const rec = {};
    fields.forEach((f, i) => {
      const x = arr[idx[i]];
      if (!x || arr.length !== header.length)
        throw Error('A row is incomplete or has a different number of fields.');
      if (i < 2) rec[f] = x;
      else {
        const n = Number(x);
        if (
          !Number.isFinite(n) ||
          n < 0 ||
          (!f.endsWith('_ms') && !Number.isSafeInteger(n))
        )
          throw Error('Invalid numeric value in ' + f + '.');
        rec[f] = n;
      }
    });
    if (web) rec.rows = 3000000;
    if (!Object.hasOwn(tasks, rec.action) || rec.source.length > 64 || !rec.rows)
      throw Error('Check the action, source name and row count.');
    if (!sources.has(rec.source))
      sources.set(rec.source, {
        Open: [],
        Filter: [],
        Drill: []
      });
    const list = sources.get(rec.source)[rec.action];
    if (list.some((v) => v.run === rec.run))
      throw Error('Each source and action must have unique run numbers.');
    list.push(rec);
    sizes.add(rec.rows);
  }
  if (sources.size > 40 || sizes.size !== 1)
    throw Error('Use up to 40 sources with the same input row count.');
  for (const v of sources.values())
    for (const k of Object.keys(tasks)) {
      counts.add(v[k].length);
      v[k].sort((a, b) => a.run - b.run);
    }
  if (counts.size !== 1 || counts.has(0))
    throw Error('Include equally many runs of Open, Filter and Drill for every source.');
  return {
    sources,
    n: Array.from(counts)[0],
    size: Array.from(sizes)[0],
    scope: web ? 'browser' : 'server',
  };
}

function median(rows, column) {
  const values = [];
  for (const row of rows) values.push(row[column]);
  values.sort(function ascending(a, b) {
    return a - b;
  });
  const middle = Math.floor(values.length / 2);
  if (values.length % 2 === 1) return values[middle];
  return (values[middle - 1] + values[middle]) / 2;
}
const embedded = (id) =>
  parse(
    new TextDecoder().decode(
      Uint8Array.from(atob($(id).href.split(',')[1]), (c) => c.charCodeAt(0)),
    ),
  );
const baselines = {
  browser: embedded('webdownload'),
  server: embedded('download')
};
const comparisons = {
  browser: null,
  server: null
};
const browserOptions = {
  no_cache_ms: [
    'Browser response',
    'ms',
    1,
    'Median time for a query, local HTTP transfer, JSON decoding, a table and bars, then two animation frames.',
  ],
  cached_ms: [
    'Browser response with cached data',
    'ms',
    1,
    'The server reuses the result. The browser still requests, decodes and displays it.',
  ],
};
let layer = 'browser',
  original = baselines.browser,
  rerun = null,
  action = 'Open';

function setLayer(name) {
  layer = name;
  original = baselines[name];
  rerun = comparisons[layer];
  $('dataset').value = rerun ? '1' : '0';
  document
    .querySelectorAll('[data-layer]')
    .forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.layer === layer)));
  const web = layer === 'browser',
    m = $('metric');
  if (web && !Object.hasOwn(browserOptions, m.value)) m.value = 'no_cache_ms';
  m.options[1].text = web ? 'Cached response · ms' : 'Cache lookup · ns';
  for (const item of [m.options[2], m.options[3]]) {
    item.hidden = web;
    item.disabled = web;
  }
  $('units').textContent = web ?
    'Both browser measurements include two animation frames. The original server trial ran separately.' :
    '1 ms = 1,000,000 ns. Select Cache lookup for nanoseconds. The table retains milliseconds from the CSV. Size and setup describe the whole source.';
  $('status').className = '';
  $('status').textContent = rerun ?
    rerun.filename +
    ' · ' +
    rerun.sources.size +
    ' sources, ' +
    rerun.n +
    ' runs per action. The orange bars above show this rerun. Check that the input and query definitions match.' :
    '';
  refresh();
}

function active() {
  return rerun && $('dataset').value === '1' ? rerun : original;
}

function list(dataset, metric) {
  const results = [];
  for (const [name, trials] of dataset.sources) {
    const rows = trials[action];
    results.push({
      name,
      value: median(rows, metric),
      rows
    });
  }

  function fastestFirst(a, b) {
    if (a.value === b.value) return a.name.localeCompare(b.name);
    return a.value - b.value;
  }
  return results.sort(fastestFirst);
}

function ceiling(n) {
  if (!n) return 1;
  const order = Math.pow(10, Math.floor(Math.log10(n)));
  return [1, 1.2, 1.6, 2, 2.4, 3.2, 4, 5, 6, 8, 10].find((x) => x * order >= n) * order;
}

function range(rows, column) {
  let low = Infinity;
  let high = -Infinity;
  for (const row of rows) {
    low = Math.min(low, row[column]);
    high = Math.max(high, row[column]);
  }
  if (low === high) return fmt(low);
  return fmt(low) + '–' + fmt(high);
}

function updateChart() {
  const web = layer === 'browser',
    k = $('metric').value,
    [label, u, factor, sub] = (web ? browserOptions : options)[k];
  const focus = $('focus').checked;
  const series = [original];
  if (rerun) series.push(rerun);
  const items = [];
  const names = [];
  let largest = 0;
  for (const dataset of series) {
    const visible = [];
    for (const entry of list(dataset, k)) {
      if (focus && entry.name !== 'Parquet' && entry.name !== 'Parquet unsorted') continue;
      visible.push(entry);
      if (!names.includes(entry.name)) names.push(entry.name);
      largest = Math.max(largest, entry.value * factor);
    }
    items.push(visible);
  }
  const max = ceiling(largest);
  $('charttitle').textContent = (focus ? 'Parquet · ' : '') + label + ' (' + u + ')';
  $('subtitle').textContent = sub;
  $('lead').textContent =
    fmt(original.size) +
    ' synthetic visits · ' +
    original.sources.size +
    ' sources · ' +
    original.n +
    ' runs per action. Select an action to compare the same request across sources.';
  const [title, desc, tip] = tasks[action];
  $('step').textContent = 'Original workload · ' + action;
  $('task').textContent = title;
  $('actiontext').textContent = desc;
  const group = list(baselines.server, 'no_cache_ms').flatMap((e) => e.rows);
  $('outrows').textContent = range(group, 'result_rows');
  $('outsize').textContent = range(group, 'response_bytes') + ' B';
  $('actionnote').textContent = web ?
    'Waiting for two animation frames creates an apparent floor near 33 ms on this machine. ' +
    (action === 'Open' ?
      'Open measures the first data view after the page loads.' :
      'Treat differences of a few tenths of a millisecond near that floor with caution.') :
    tip;
  const plot = $('plot');
  plot.replaceChildren();
  let aria = label + ' for ' + action + '. ' + u + '. ';
  const axis = make('div', undefined, 'axis');
  for (let i = 0; i <= 4; i++) axis.append(make('span', short((max * i) / 4)));
  plot.append(axis, make('span'));
  for (const name of names) {
    const grid = make('div', undefined, 'plotcell'),
      vals = make('div', undefined, 'vals');
    let txt = name + '. ';
    items.forEach((a, i) => {
      const x = a.find((e) => e.name === name);
      const slot = make('div', undefined, 'track'),
        v = x ? x.value * factor : null;
      const bar = make('div', undefined, 'bar' + (i ? ' usr' : ''));
      if (v !== null) bar.style.width = (100 * v) / max + '%';
      const val = make('div', v === null ? '—' : short(v), 'val' + (i ? ' usr' : ''));
      txt +=
        (i ? 'Rerun ' : 'Original ') +
        (v === null ? 'unavailable' : fmt(v) + ' ' + u) +
        '. ';
      slot.append(bar);
      grid.append(slot);
      vals.append(val);
    });
    aria += txt;
    grid.title = txt;
    vals.title = txt;
    plot.append(make('div', name, 'name'), grid, vals);
  }
  plot.setAttribute('aria-label', aria);
  const first = items[0][0],
    last = items[0].at(-1);
  let msg =
    first.name +
    ' recorded the lowest original ' +
    label.toLowerCase() +
    ' at ' +
    short(first.value * factor) +
    ' ' +
    u +
    '.';
  if (web && k === 'cached_ms')
    msg =
    'The browser medians cluster near the two-frame wait. Switch to Server to isolate the cache lookup in nanoseconds.';
  else if (web && k === 'no_cache_ms' && !focus) {
    const value = (n) => items[0].find((x) => x.name === n)?.value;
    msg =
      action === 'Open' ?
      'The first view took ' +
      short(value('Parquet')) +
      ' ms with Parquet and ' +
      short(value('CSV')) +
      ' ms with CSV. Compare the next two actions before choosing a storage format.' :
      action === 'Filter' ?
      'The two Parquet layouts look similar in the browser. Switch to Server to see the effect of clustering rows by clinic and month.' :
      'Several sources reach the two-frame floor. Switch to Server to see how quickly the SQLite index can locate 20 visits.';
  } else if (k === 'cached_ms')
    msg =
    'A hit reuses the saved response. The source engine does no query work during this lookup.';
  else if (k === 'bytes')
    msg =
    'Smaller files can reduce transfer and storage. Measure the actual query plan to judge response time.';
  else if (k === 'setup_ms')
    msg =
    'Setup is a preparation cost. For repeated use, compare it with the time saved across many requests.';
  else if (first.value === last.value)
    msg = 'The original measurements have equal medians for this action.';
  else if (first.value > 0 && last.value / first.value >= 1.05)
    msg += ' ' + last.name + ' took ' + short(last.value / first.value) + ' times as long.';
  if (focus) {
    const val = (n) => items[0].find((x) => x.name === n).value * factor;
    const cmp =
      'By clinic and month, ' +
      short(val('Parquet')) +
      ' ' +
      u +
      '. By visit ID, ' +
      short(val('Parquet unsorted')) +
      ' ' +
      u +
      '. ';
    const note =
      k === 'cached_ms' ?
      'Cache hits reuse the saved responses, so the file layout is no longer involved.' :
      k === 'bytes' ?
      'The smaller file may still read more data when a filter matches every row group.' :
      k === 'setup_ms' ?
      'File creation excludes the shared sort. Consider the sorting cost when planning a rebuild.' :
      web ?
      'The two-frame wait can hide differences in query time. Compare the Server view.' :
      action === 'Filter' ?
      'Grouping visits by clinic can let the query skip entire row groups for other clinics.' :
      action === 'Drill' ?
      'This lookup favoured the visit ID order. It only requests the first 20 results.' :
      'The opening summary uses all clinics. Compare Filter to see how data order affects a more selective query.';
    msg = cmp + note;
  }
  if (rerun)
    msg +=
    ' The bars share one scale. A dash means that the source is missing from one dataset.';
  $('finding').textContent = msg;
}

function table(id, labels, records, index = -1) {
  const el = $(id);
  el.replaceChildren();
  const head = el.createTHead(),
    body = el.createTBody(),
    tr = head.insertRow();
  labels.forEach((s, j) => {
    const cell = make('th', s, j === index ? 'pick' : '');
    cell.scope = 'col';
    tr.append(cell);
  });
  for (const row of records) {
    const r = body.insertRow();
    row.forEach((v, j) => {
      const e = make(j ? 'td' : 'th', String(v), index === j ? 'pick' : '');
      if (!j) e.scope = 'row';
      r.append(e);
    });
  }
}

function updateTable() {
  const d = active(),
    k = $('metric').value;
  const a = list(d, k);
  $('precision').textContent =
    (d === original ? 'Original' : 'Local rerun') +
    ' · ' +
    action +
    ' · ' +
    fmt(d.size) +
    ' input rows · Median of ' +
    d.n +
    ' runs per source. Timings in this table use milliseconds.';
  if (layer === 'browser') {
    table(
      'exact',
      ['Source', 'No cache (ms)', 'Cached (ms)'],
      a.map((e) => [
        e.name,
        fmt(median(e.rows, 'no_cache_ms')),
        fmt(median(e.rows, 'cached_ms')),
      ]),
      k === 'cached_ms' ? 2 : 1,
    );
  } else {
    const cols = [
      'Source',
      'No cache (ms)',
      'Cache hit (ms)',
      'Source (bytes)',
      'Setup (ms)',
      'Result rows',
      'JSON (bytes)',
    ];
    const summaries = [];
    const metrics = ['no_cache_ms', 'cached_ms', 'bytes', 'setup_ms'];
    for (const entry of a) {
      const summary = [entry.name];
      for (const metric of metrics) summary.push(fmt(median(entry.rows, metric)));
      summary.push(range(entry.rows, 'result_rows'), range(entry.rows, 'response_bytes'));
      summaries.push(summary);
    }
    table('exact', cols, summaries, metrics.indexOf(k) + 1);
  }
  const sel = $('source'),
    prev = sel.value;
  sel.replaceChildren();
  for (const name of d.sources.keys()) sel.add(new Option(name, name));
  if (d.sources.has(prev)) sel.value = prev;
  updateRuns();
}

function updateRuns() {
  const d = active(),
    name = $('source').value,
    a = d.sources.get(name);
  $('runinfo').textContent =
    (d === original ? 'Original' : 'Local rerun') +
    ' · ' +
    fmt(d.size) +
    ' visits · Timings in milliseconds.';
  const rows = [];
  for (const task of Object.keys(tasks)) {
    for (const trial of a[task]) {
      const row = [task + ' ' + trial.run, fmt(trial.no_cache_ms), fmt(trial.cached_ms)];
      if (layer === 'server')
        row.push(
          fmt(trial.bytes),
          fmt(trial.setup_ms),
          fmt(trial.result_rows),
          fmt(trial.response_bytes),
        );
      rows.push(row);
    }
  }
  if (layer === 'browser')
    table(
      'raw',
      ['Action & run', 'No cache (ms)', 'Cached (ms)'],
      rows.map((r) => r.slice(0, 3)),
    );
  else
    table(
      'raw',
      [
        'Action & run',
        'No cache (ms)',
        'Cache hit (ms)',
        'Source (bytes)',
        'Setup (ms)',
        'Result rows',
        'JSON (bytes)',
      ],
      rows,
    );
}

function refresh() {
  $('clear').hidden = $('tablepick').hidden = $('localkey').hidden = !rerun;
  updateChart();
  updateTable();
}
document.querySelectorAll('[data-action]').forEach(
  (b) =>
  (b.onclick = () => {
    action = b.dataset.action;
    document
      .querySelectorAll('[data-action]')
      .forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
    refresh();
  }),
);
document
  .querySelectorAll('[data-layer]')
  .forEach((b) => (b.onclick = () => setLayer(b.dataset.layer)));
$('focus').onchange = updateChart;
$('metric').onchange = refresh;
$('source').onchange = updateRuns;
$('dataset').onchange = updateTable;
$('load').onclick = () => $('file').click();
$('file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 3000000) throw Error('Choose a benchmark CSV smaller than 3 MB.');
    const local = parse(await file.text());
    if (local.size !== baselines[local.scope].size)
      throw Error(
        'This run has ' +
        fmt(local.size) +
        ' visits. Compare a rerun with ' +
        fmt(original.size) +
        ' visits for the same workload.',
      );
    local.filename = file.name;
    comparisons[local.scope] = local;
    setLayer(local.scope);
    $('metric').focus();
  } catch (err) {
    $('status').textContent = err.message;
    $('status').className = 'danger';
  }
  e.target.value = '';
};
$('clear').onclick = () => {
  comparisons[layer] = null;
  setLayer(layer);
  $('status').textContent = 'Original data restored.';
  $('load').focus();
};
setLayer(location.hash==='#server'?'server':'browser');

// Inline viewers inherit the Atlas heading. Keep standalone pages independent.
if (window.parent !== window && new URLSearchParams(location.search).get('embed') === 'atlas') {
  document.documentElement.classList.add('atlasEmbedded');
  for (const a of document.querySelectorAll('a[href]:not([download])')) {
    if (a.getAttribute('href').startsWith('#')) continue;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
}
