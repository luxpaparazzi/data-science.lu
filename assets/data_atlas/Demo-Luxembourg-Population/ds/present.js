// Fit once, then compare the same predictions in all five delivery formats.
const el = (id) => document.getElementById(id);
const read = (id) => JSON.parse(el(id).textContent);
const summary = read('summary');
const shapes = read('geometry');
const method = el('lab').dataset.mode;
const published = method === 'present' ? read('published') : null;
const params = new URLSearchParams(location.hash.slice(1));
let places,
  cases,
  byCode,
  db,
  statements,
  ticket = 0;
let topic = ['forecast', 'size', 'groups', 'risk'].includes(params.get('topic'))
  ? params.get('topic')
  : 'forecast';
let model = summary.models.some((m) => m.key === params.get('model'))
  ? params.get('model')
  : 'average';
const signed = (v, n = 2) => (v > 0 ? '+' : '') + v.toFixed(n);
const pct = (v) => signed(v) + '%';
const pp = (v) => signed(v) + ' pp';
const tones = ['#177a73', '#97511c', '#495896'];
const color = (row) => tones[summary.clusters.findIndex((c) => c.label === row.cluster)];

// The template owns the layout. JS supplies changing values only.
function node(tag, ...content) {
  const element = document.createElement(tag);
  element.append(...content);
  return element;
}
function drawGraphic(tag, attributes, text) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
  if (text !== undefined) shape.textContent = text;
  return shape;
}
function dot(row) {
  const marker = node('span');
  marker.className = 'dot';
  marker.style.setProperty('--color', color(row));
  return marker;
}
function cell(label, value) {
  return node('div', label, node('b', value));
}
function tableRow(...values) {
  return node('tr', ...values.map((value) => node('td', value)));
}
function bar(label, value, width, negative = false) {
  const track = node('i');
  track.style.setProperty('--width', width + '%');
  track.classList.toggle('negative', negative);
  return node('button', node('span', label), track, node('b', value));
}

const atlasLinks = {
  forecast: ['model_evaluation', 'Model evaluation metrics'],
  groups: ['clustering', 'Cluster analysis'],
  size: ['covariance_correlation', 'Correlation and covariance'],
  risk: ['classification_thresholds_roc', 'Classification thresholds'],
};

function chart(x, y, xLabel, yLabel, selected, groups = false) {
  const values = (f) => places.map(f);
  const x0 = Math.min(...values(x), 0),
    x1 = Math.max(...values(x));
  const y0 = Math.min(...values(y), 0),
    y1 = Math.max(...values(y));
  const X = (v) => 60 + (440 * (v - x0)) / (x1 - x0);
  const Y = (v) => 218 - (183 * (v - y0)) / (y1 - y0);
  const label = (v) => (Math.abs(v) > 999 ? (v / 1000).toFixed(0) + 'k' : v.toFixed(1));

  const plot = el('scatterTemplate').content.firstElementChild.cloneNode(true);
  plot.setAttribute(
    'aria-label',
    yLabel + ' by ' + xLabel + ', ' + selected.municipality + ' highlighted in gold',
  );
  plot.querySelector('.y-axis').textContent = yLabel;
  plot.querySelector('.x-axis').textContent = xLabel;
  for (let i = 0; i < 5; i++) {
    const a = x0 + (i * (x1 - x0)) / 4,
      b = y0 + (i * (y1 - y0)) / 4;
    plot.append(
      drawGraphic('path', { d: `M60 ${Y(b)} H500 M${X(a)} 35 V218`, class: 'gridline' }),
      drawGraphic('text', { x: 52, y: Y(b) + 4, 'text-anchor': 'end' }, label(b)),
      drawGraphic('text', { x: X(a), y: 237, 'text-anchor': 'middle' }, label(a)),
    );
  }
  plot.append(drawGraphic('path', { d: 'M60 ' + Y(0) + ' H500', class: 'zero' }));
  for (const place of [...places.filter((p) => p !== selected), selected]) {
    const point = drawGraphic('circle', {
      'data-code': place.code,
      cx: X(x(place)),
      cy: Y(y(place)),
      r: place === selected ? 6 : 4.2,
      class: place === selected ? 'chosen' : 'point',
    });
    if (groups && place !== selected) point.style.setProperty('--color', color(place));
    const label =
      place.municipality +
      ' · ' +
      x(place).toLocaleString('en-GB') +
      ' / ' +
      y(place).toLocaleString('en-GB');
    point.append(drawGraphic('title', {}, label));
    plot.append(point);
  }
  return plot;
}
function list(rows, value, format) {
  const max = Math.max(...rows.map((p) => Math.abs(value(p))), 0.0001);
  return rows.map((p) => {
    const width = (100 * Math.abs(value(p))) / max;
    const button = bar(
      byCode.get(p.code).municipality,
      format(value(p)),
      width,
      value(p) < 0,
    );
    button.className = 'item';
    button.dataset.code = p.code;
    return button;
  });
}

function forecast(p, scores, ranked, year) {
  if (!published) scores.sort((a, b) => a.mae - b.mae);
  const label = (k) => summary.models.find((m) => m.key === k).label;
  el('sample').textContent = scores[0].n + ' forecasts · MAE';
  const ranking = scores.map((result) => {
    const button = bar(
      label(result.method),
      result.mae.toFixed(3),
      (100 * result.mae) / scores.at(-1).mae,
    );
    button.className = 'score';
    button.dataset.key = result.method;
    button.setAttribute('aria-pressed', String(model === result.method));
    return button;
  });
  el('scores').replaceChildren(...ranking);
  el('reading').textContent =
    label(scores[0].method) +
    ' had the lowest error here. ' +
    (el('period').value === 'test'
      ? 'Linear regression led on validation in 2022–23. The order changed on the test years.'
      : 'Compare all three years before interpreting this ranking.');
  const r = ranked.find((r) => r.code === p.code);
  el('focus').textContent = `${p.municipality} · ${year} · ${label(model)}`;
  el('errors').replaceChildren(
    cell('Forecast', pct(r.predicted)),
    cell('Observed', pct(r.observed)),
    cell('Error', pp(r.residual)),
  );
  el('residual').textContent =
    'Observed growth was ' +
    (r.magnitude ?? Math.abs(r.residual)).toFixed(2) +
    ' percentage points ' +
    (r.direction ?? (r.residual >= 0 ? 'above' : 'below')) +
    ' the forecast. Errors use unrounded rates.';
  el('largest').textContent = 'Largest absolute errors · ' + year;
  el('misses').replaceChildren(...list(ranked.slice(0, 5), (r) => r.residual, pp));
  const segment = summary.sizeErrors.models.find((m) => m.key === model);
  el('segmentation').textContent =
    `Across 2024–26, ${label(model)} had a mean absolute error of ` +
    `${segment.small.toFixed(3)} percentage points in the 50 municipalities with at ` +
    `most ${summary.sizeErrors.median.toLocaleString('en-GB')} residents in 2023, ` +
    `compared with ${segment.large.toFixed(3)} in the larger 50. ` +
    `Each group contributes 150 forecasts. ` +
    `A change of ten people moves a small place’s rate more.`;
  el('projectionText').textContent =
    `For ${p.municipality}, averaging the 2024–26 rates gives ${pct(p.nextAverage)}. ` +
    `This is an illustration, not an official forecast. ` +
    `In the 300 historical tests, 90% of absolute errors for this rule were at most ` +
    `${summary.errorP90.toFixed(2)} percentage points. ` +
    `That figure describes past errors across all places.`;
}
function risk(p, c, limit) {
  const { tp, fp, tn, fn } = c;
  const metric = (key, part, total) => {
    const value = published ? c[key] : total ? (100 * part) / total : null;
    return value == null ? '—' : value.toFixed(1) + '%';
  };
  const flagged = published ? c.flags[p.code] : p.declineProbability >= limit;
  const nAlerts = published ? c.alerts : tp + fp;
  const declines = published ? c.declines : tp + fn;
  el('cut').textContent = Math.round(limit * 100) + '%';
  for (const [id, value] of Object.entries({ tp, fp, tn, fn })) el(id).textContent = value;
  el('metrics').replaceChildren(
    cell('Precision', metric('precision', tp, nAlerts)),
    cell('Recall', metric('recall', tp, declines)),
    cell(
      'Accuracy',
      metric('accuracy', published ? null : tp + tn, published ? null : tp + tn + fp + fn),
    ),
  );
  el('auc').textContent =
    `The area under the ROC curve is ${summary.classification.auc.toFixed(3)}. ` +
    `The model barely ranks declines above non-declines more often than chance (0.500). ` +
    `Treat the warnings with caution.`;
  el('quality').textContent =
    `${tp} of ${declines} declines detected, ${fp} false alarms. ` +
    `${nAlerts ? '' : 'No alerts means precision is undefined. '}Always predicting ` +
    `“no decline” already scores ${summary.classification.baseline.toFixed(1)}% ` +
    `accuracy. ` +
    `The initial 15% threshold limited alerts to at most 10% of validation cases. ` +
    `Moving it here is a sensitivity check on the test set.`;
  el('flag').textContent =
    `${p.municipality} · 2026. ` +
    `A predicted decline probability of ${(published ? published.places[p.code].risk : p.declineProbability * 100).toFixed(2)}% ` +
    `${flagged ? 'triggers an alert' : 'stays below the threshold'}` +
    `. ` +
    `Actual growth was ${pct(p.observed)}.`;
}
function groups(p, clusters) {
  el('profile').replaceChildren(
    node('b', p.municipality),
    node('br'),
    'Mean ' + pct(p.mean) + ' per year',
    node('br'),
    'SD ' + p.volatility.toFixed(2) + ' pp',
    node('br'),
    'Shift ' + pp(p.momentum),
  );
  el('groupsTable').replaceChildren(
    ...clusters.map((group) =>
      tableRow(
        node('span', dot({ cluster: group.label }), group.label),
        group.count,
        pct(group.mean),
        group.volatility.toFixed(2),
        signed(group.momentum),
      ),
    ),
  );
  const selected = el('map').querySelector('[data-code="' + p.code + '"]');
  for (const path of el('map').querySelectorAll('path')) {
    path.classList.toggle('chosen', path === selected);
  }
  selected.parentNode.append(selected);
  el('pca').replaceChildren(
    chart(
      (p) => p.pc1,
      (p) => p.pc2,
      'Principal component 1',
      'Principal component 2',
      p,
      true,
    ),
  );
  const alt = summary.clusteringComparison;
  el('variance').textContent =
    `The first two principal components preserve ` +
    `${(published ? published.variance : summary.variance[0] + summary.variance[1]).toFixed(1)}% of the variation in ` +
    `the three standardised features. ` +
    `The gold point marks ${p.municipality}. ` +
    `The silhouette score is ${summary.silhouette.toFixed(3)} for three groups ` +
    `versus ${summary.silhouettes['2'].toFixed(3)} for two. ` +
    `Three gives a more detailed description, with some overlap.`;
  el('clusterComparison').textContent =
    `The grouping depends on the method. ` +
    `Ward’s three groups only partly agree with K-means (adjusted Rand index ` +
    `${alt.wardARI.toFixed(2)}, where 1 is exact agreement). ` +
    `DBSCAN found ${alt.dbscanGroups} dense group and left ${alt.dbscanNoise} places ` +
    `unassigned at the notebook settings.`;
}
function size(p) {
  const gain = el('axis').value === 'gain';
  el('scatter').replaceChildren(
    chart(
      (p) => (published ? published.places[p.code].prior : p.population - p.gain),
      (p) => (gain ? p.gain : p.observed),
      'Residents in 2025',
      gain ? 'Change in residents' : 'Annual growth (%)',
      p,
    ),
  );
  const corr = summary.correlations;
  el('corr').textContent =
    `Pearson’s r is ${corr.gain.toFixed(3)} for the gain in residents and ` +
    `${corr.growth.toFixed(3)} for the percentage rate. ` +
    `Large places tend to add more people. ` +
    `Their starting size tells us little about the rate. ` +
    `Without Luxembourg City, the two correlations are ` +
    `${corr.gainWithoutLargest.toFixed(3)} and ` +
    `${corr.growthWithoutLargest.toFixed(3)}. ` +
    `The same distinction holds.`;
  el('local').textContent =
    `Gold point · ${p.municipality} started with ` +
    `${(published ? published.places[p.code].prior : p.population - p.gain).toLocaleString('en-GB')} residents and changed by ` +
    `${signed(p.gain, 0)} (${pct(p.observed)}).`;
  const fences = summary.outliers;
  el('fences').textContent =
    `${fences.count} growth rates fall outside ${pct(fences.lower)} to ${pct(fences.upper)}. ` +
    `These boundaries extend 1.5 interquartile ranges below the first quartile and above the third.`;
  el('outliers').replaceChildren(
    ...list(
      published
        ? published.outliers.map((code) => byCode.get(code))
        : places.filter((p) => p.outlier),
      (r) => r.observed,
      pct,
    ),
  );
}
function reportError(e) {
  el('status').hidden = false;
  el('status').textContent = e.message;
  console.error(e);
}
async function draw() {
  const mine = ++ticket;
  const p = byCode.get(el('place').value);
  const period = el('period').value,
    year = period === 'test' ? 2026 : Number(period);
  const cutoff = Number(el('cutoff').value) / 100;
  const filters = new URLSearchParams({
    place: p.code,
    period,
    model,
    topic,
    axis: el('axis').value,
    cutoff: el('cutoff').value,
  });
  history.replaceState(null, '', '#' + filters);
  if (parent !== window)
    parent.postMessage(
      { type: 'ds-settings', settings: Object.fromEntries(filters) },
      location.protocol === 'file:' ? '*' : location.origin,
    );
  el('cluster').replaceChildren(dot(p), p.cluster);
  for (const btn of document.querySelectorAll('.sections button')) {
    btn.setAttribute('aria-pressed', String(btn.value === topic));
    el(btn.value).hidden = btn.value !== topic;
  }
  const link = atlasLinks[topic];
  el('atlas').href = ['www.data-science.lu', 'data-science.lu'].includes(location.hostname)
    ? 'https://www.data-science.lu/data-atlas/' + link[0] + '/'
    : '../../index.html#' + link[0];
  el('atlas').textContent = 'Atlas · ' + link[1] + ' ↗';
  if (published) {
    // All choices were evaluated by Python before this document was published.
    const threshold = el('cutoff').value;
    forecast(p, published.scores[period], published.errors[year][model], year);
    risk(p, published.alerts[threshold], cutoff);
    groups(p, published.groups);
    size(p);
    return;
  }
  let scores = summary.models.map((m) => ({
    method: m.key,
    mae: score(cases, m.key, period),
    n: period === 'test' ? 300 : 100,
  }));
  let ranked = residuals(cases, model, year),
    alerts = classify(cases, cutoff),
    clusters = profiles(places);
  if (method === 'sql') {
    statements = queries(model, period, cutoff);
    if (db) {
      try {
        const result = await Promise.all(Object.values(statements).map(db.query));
        if (mine !== ticket) return;
        const [s, r, [a], c] = result;
        const close = (x, y) => Math.abs(x - y) < 1e-8;
        if (
          s.length !== 7 ||
          r.length !== 100 ||
          c.length !== 3 ||
          !s.every((row) =>
            close(row.mae, scores.find((x) => x.method === row.method).mae),
          ) ||
          !r.every((row) =>
            close(row.residual, ranked.find((x) => x.code === row.code).residual),
          ) ||
          !Object.keys(alerts).every((k) => alerts[k] === a[k]) ||
          !c.every((row) =>
            ['count', 'mean', 'volatility', 'momentum'].every((k) =>
              close(row[k], clusters.find((x) => x.label === row.label)[k]),
            ),
          )
        )
          throw Error('SQL differs from the JS check.');
        scores = s;
        ranked = r;
        alerts = a;
        clusters = c;
        el('message').textContent =
          'DuckDB active · Four SQL results agree with the JS checks.';
      } catch (e) {
        if (mine !== ticket) return;
        db = null;
        el('activate').hidden = false;
        el('activate').disabled = false;
        el('message').textContent = 'JS results retained. ' + e.message;
      }
    }
    if (parent !== window)
      parent.postMessage(
        { type: 'ds-queries', active: !!db, statements },
        location.protocol === 'file:' ? '*' : location.origin,
      );
  }
  forecast(p, scores, ranked, year);
  risk(p, alerts, cutoff);
  groups(p, clusters);
  size(p);
}
window.runLesson = (key) => db.query(statements[key]);
async function start() {
  [places, cases] = await readResults();
  for (const r of cases) r.year = Number(r.year);
  if (
    places.length !== 100 ||
    cases.length !== 500 ||
    (published
      ? !published.scores.test.length
      : !summary.models.every((m) => Math.abs(score(cases, m.key, 'test') - m.test) < 1e-8))
  )
    throw Error('Unexpected prediction file. Rebuild the DS publication.');
  places.sort((a, b) => a.municipality.localeCompare(b.municipality));
  byCode = new Map(places.map((p) => [p.code, p]));
  for (const p of places) el('place').add(new Option(p.municipality, p.code));
  el('place').value = byCode.has(params.get('place')) ? params.get('place') : '0302';
  for (const key of ['period', 'axis'])
    if ([...el(key).options].some((o) => o.value === params.get(key)))
      el(key).value = params.get(key);
  el('cutoff').value = params.get('cutoff') || '15';
  el('method').textContent = {
    js: 'JS · JSON',
    parquet: 'Parquet · Hyparquet',
    sql: 'DuckDB-Wasm',
    present: 'Quarto · Python',
  }[method];

  const localRows = places.map((place) => {
    const button = node('button', place.municipality);
    button.dataset.code = place.code;
    return tableRow(
      button,
      pct(place.observed),
      pct(place.predicted),
      signed(place.residual),
      place.cluster,
    );
  });
  el('all').replaceChildren(...localRows);
  el('legend').replaceChildren(
    ...summary.clusters.map((group) =>
      node('p', dot({ cluster: group.label }), group.label + ' · ' + group.count),
    ),
  );
  const map = el('profileMap');
  map.setAttribute('viewBox', '0 0 ' + shapes.width + ' 609');
  for (const place of places) {
    const region = drawGraphic('path', {
      'data-code': place.code,
      d: shapes.paths[place.code],
      fill: color(place),
    });
    region.append(drawGraphic('title', {}, place.municipality + ' · ' + place.cluster));
    map.append(region);
  }
  el('sensitivity').replaceChildren(
    ...summary.sensitivity.map((row) => {
      const title = [row.method, row.metric, row.result].join(' · ');
      return node('p', node('b', title), node('br'), row.note);
    }),
  );
  const history = summary.models.map((method) => {
    const errors = [method.validation, method.test, ...Object.values(method.byYear)];
    return tableRow(method.label, ...errors.map((value) => value.toFixed(3)));
  });
  el('history').replaceChildren(...history);

  for (const id of ['period', 'axis', 'place', 'cutoff'])
    el(id).oninput = () => draw().catch(reportError);
  document.addEventListener('click', (e) => {
    const item = e.target.closest('[data-code],[data-key],.sections button');
    if (!item) return;
    if (item.dataset.code) {
      el('place').value = item.dataset.code;
      if (item.closest('#all')) el('place').scrollIntoView();
    } else if (item.dataset.key) model = item.dataset.key;
    else topic = item.value;
    draw().catch(reportError);
  });
  if (method === 'sql') {
    el('engine').hidden = false;
    if (location.protocol === 'file:') {
      el('activate').disabled = true;
      el('message').textContent =
        'Offline JS results · SQL needs static HTTP or HTTPS hosting.';
    }
    el('activate').onclick = async () => {
      el('activate').disabled = true;
      try {
        const { connect } = await import('../query.js');
        db = await connect((info) => {
          el('message').textContent =
            info.phase +
            (info.size ? ' · ' + Math.round((100 * info.done) / info.size) + '%' : '');
        }, true);
        await window.checkDensitySQL(db.query);
        el('activate').hidden = true;
        await draw();
      } catch (e) {
        db = null;
        el('message').textContent = 'Could not start SQL. JS is still active. ' + e.message;
        el('activate').disabled = false;
      }
    };
  }
  await draw();
  el('status').hidden = true;
  el('ready').hidden = false;
}
start().catch(reportError);
