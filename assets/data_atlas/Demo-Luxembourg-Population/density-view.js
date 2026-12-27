(() => {
  // Calculation and selection are independent of the browser and the chart markup.
  const total = (a, k) => a.reduce((s, r) => s + r[k], 0);
  // Use the area in square kilometres, keeping full precision for rankings.
  function calc(place, year) {
    const residents = place['y' + year];
    return residents / place.area;
  }
  const pop = (r, y) => r['y' + y],
    gain = (r, y) => pop(r, y) - pop(r, y - 1),
    rate = (r, y) => (100 * gain(r, y)) / pop(r, y - 1);
  const den = (r, y) => r.d?.[y - 2011] ?? calc(r, y);

  function selectMapData(data, byCode, p, y, m, k, low) {
    const { rows, ds, analysis: A, published } = data;
    // Published reports look up complete Python results for the current selection.
    const year = published?.years[y];
    const modelYear = year?.models?.[k];
    const order = year && (m === 'error' ? modelYear.order : year.order[m]);
    const local = published?.local[p.code];
    const national = published?.country;
    const index = y - 2011;
    const current = (row, field) => year.measures[field][row.code];
    const canton = published
      ? published.cantons[p.canton]
      : rows.filter((r) => r.canton === p.canton);
    const pred = (r) => data.predictions[y][r.code][k],
      err = (r) => (published ? modelYear.residual[r.code] : rate(r, y) - pred(r));
    const miss = (r) => (published ? modelYear.error[r.code] : Math.abs(err(r)));
    const risk = (r) => (published ? current(r, 'risk') : 100 * data.risk[y][r.code]);
    const group = (r) => (published ? current(r, 'group') : A.local[r.code].group + 1);
    const get = published
      ? m === 'error'
        ? miss
        : (r) => current(r, m)
      : {
          rate: (r) => rate(r, y),
          gain: (r) => gain(r, y),
          density: (r) => den(r, y),
          pop: (r) => pop(r, y),
          delta: (r) => den(r, y) - den(r, y - 1),
          error: (r) => Math.abs(err(r)),
          risk: (r) => 100 * data.risk[y][r.code],
          group: (r) => A.local[r.code].group + 1,
        }[m];
    const ordered = published
      ? (low ? order.low : order.high).map((code) => byCode.get(code))
      : [...rows].sort(
          (a, b) => (low ? 1 : -1) * (get(a) - get(b)) || a.code.localeCompare(b.code),
        );
    const totals = (a, t) => total(a, 'y' + t),
      growth = (a) => 100 * (totals(a, y) / totals(a, y - 1) - 1),
      density = (a) => totals(a, y) / total(a, 'area');
    const mae = published
      ? modelYear?.mae
      : ds
        ? rows.reduce((s, r) => s + Math.abs(err(r)), 0) / rows.length
        : 0;
    return {
      p,
      y,
      m,
      k,
      year,
      modelYear,
      order,
      local,
      national,
      index,
      current,
      canton,
      pred,
      err,
      miss,
      risk,
      group,
      get,
      ordered,
      totals,
      growth,
      density,
      mae,
    };
  }

  if (typeof document === 'undefined') {
    module.exports = { selectMapData, calc, gain, rate };
    return;
  }

  // Shared display for independently prepared Python, JSON, Parquet and SQL data.
  (async () => {
    const $ = (id) => document.getElementById(id);
    const data = JSON.parse($('density-data').textContent),
      { ds, mode, rows, analysis: A, paths } = data;
    const published = mode === 'present' ? data.published : null;
    if (mode === 'present' && !published) throw Error('Rebuild the Python report tables');
    const saved = mode === 'analyse',
      liveSQL = mode === 'explore';
    // Packaged reports resolve lessons beside the demo folder, even with a wrapper <base>.
    // Preserve the public canonical route (including the anchor for a Further Reading topic).
    const publicAtlas =
      data.standalone ||
      ['www.data-science.lu', 'data-science.lu'].includes(location.hostname);
    const atlasLink = (key, fragment = '') =>
      publicAtlas
        ? 'https://www.data-science.lu/data-atlas/' + key + '/' + fragment
        : new URL(
            (ds ? '../../' : '../') + 'index.html' + (fragment || '#' + key),
            document.baseURI,
          ).href;
    function routeLessons(scope) {
      for (const a of scope.querySelectorAll(
        'a[href^="https://www.data-science.lu/data-atlas/"]',
      )) {
        const lesson = a.pathname.split('/')[2];
        if (!lesson || !/^[a-z0-9_-]+$/i.test(lesson)) continue;
        a.href = atlasLink(lesson, a.hash);
        a.target = '_blank';
        a.rel = 'noopener';
      }
    }
    routeLessons(document);
    const measureLessons = {
      rate: ['measure_additivity', 'Growth rates'],
      gain: ['time_intelligence', 'Yearly change'],
      pop: ['geographical_visualization', 'Mapping counts'],
      density: ['measure_additivity', 'Ratios of totals'],
      delta: ['time_intelligence', 'Yearly change'],
      error: ['model_evaluation', 'Forecast errors'],
      risk: ['classification_thresholds_roc', 'Alert thresholds'],
      group: ['clustering', 'Clustering'],
    };
    if (data.frameCSS) {
      const outerStyles = document.createElement('style');
      outerStyles.textContent = data.frameCSS;
      document.head.append(outerStyles);
    }
    const host = document.createElement('div'),
      root = host.attachShadow({ mode: 'open' });
    host.id = 'density-comparison';
    host.hidden = liveSQL;
    const anchor = saved
      ? $('notebook-dashboard')
      : ds
        ? document.querySelector('.pick')
        : liveSQL
          ? $('engine')
          : mode === 'present'
            ? document.querySelector('body header')
            : document.querySelector('.filters');
    if (saved) anchor.replaceChildren(host);
    else
      anchor.insertAdjacentElement(
        !ds && (liveSQL || mode === 'present') ? 'afterend' : 'beforebegin',
        host,
      );
    // Keep complete source notes and instructions close to the data.
    // The demo already names the active method and shows its implementation guide.
    const framed = window.self !== window.top;
    function foldBefore(node, label, content) {
      const box = document.createElement('details'),
        summary = document.createElement('summary');
      box.className = 'reportNotes';
      summary.textContent = label;

      box.append(summary);
      node.before(box);
      for (const item of content) box.append(item);
    }
    function visualLabel(node) {
      if (node) node.classList.add('reader-only');
    }
    if (saved) {
      // The final code cell owns this output. Keep the introduction visible.
    } else if (ds) {
      if (framed) visualLabel(document.querySelector('.eyebrow'));
    } else if (mode === 'present') {
      if (framed) {
        const intro = document.querySelector('body header');
        // Keep the 2026 reference check visible beside the interactive results.
        for (const el of intro.querySelectorAll('h1,small,p:first-of-type'))
          visualLabel(el);
      }
    } else if (liveSQL) {
      if (framed) visualLabel(document.querySelector('header .wrap>div'));
      const reason = $('reason'),
        cost = $('costNote');
      if (reason && cost && location.protocol !== 'file:') {
        foldBefore(reason, 'How SQL uses Parquet and preserves filters', [reason, cost]);
      }
    } else if (framed) {
      visualLabel(document.querySelector('header h1'));
      visualLabel(document.querySelector('header b'));
    }
    const operation = {
      analyse: ds
        ? 'Feature evaluation and forecast errors'
        : 'Validation of growth and density indicators',
      present: ds
        ? 'Published model errors and density profiles'
        : 'Interactive growth and density rankings',
      'compare-js': ds ? 'Scoring JSON predictions' : 'Aggregating JSON records',
      'compare-parquet': ds
        ? 'Scoring decoded Parquet predictions'
        : 'Aggregating decoded Parquet rows',
      explore: ds
        ? 'Forecast error and density checks'
        : 'Population and density query results',
    }[mode];
    // Templates and styles are loaded once from the bundled dashboard files.
    const q = (selector) => root.querySelector(selector);
    const styles = document.createElement('style');
    styles.textContent = data.viewCSS;
    const template = document.createElement('template');
    template.innerHTML = data.viewHTML;
    root.append(styles, template.content);
    q('#operation').textContent = liveSQL ? 'National map · 100 municipalities' : operation;
    const measures = {
      rate: 'Growth %',
      gain: 'Net change',
      pop: 'Residents',
      density: 'Residents / km²',
      delta: 'Density change',
    };
    if (ds) {
      Object.assign(measures, {
        error: 'Forecast miss (pp)',
        risk: 'Decline probability',
        group: 'Density profiles',
      });
      for (const [key, label] of Object.entries(data.models))
        q('#model').add(new Option(label, key));
    } else q('#modelLabel').remove();
    for (const [key, label] of Object.entries(measures))
      q('#measure').add(new Option(label, key));
    for (const row of [...rows].sort((a, b) =>
      a.municipality.localeCompare(b.municipality),
    )) {
      q('#city').add(new Option(row.municipality, row.code));
    }
    for (let year = 2026; year >= (ds ? 2024 : 2012); year--)
      q('#yr').add(new Option(year, year));

    function populate(selector, values) {
      const fragment = q(selector).content.cloneNode(true);
      for (const slot of fragment.querySelectorAll('[data-value]')) {
        slot.replaceChildren(values[slot.dataset.value]);
      }
      return fragment;
    }

    const city = q('#city'),
      yr = q('#yr'),
      measure = q('#measure'),
      model = q('#model');
    const byCode = new Map(rows.map((r) => [r.code, r]));
    city.value = '0302';
    if (ds) {
      model.value = 'average';
      measure.value = 'error';
    }
    let low = false,
      engine = {
        analyse: data.standalone ? 'Python · notebook output' : 'Python · saved notebook',
        present: 'Quarto · Python',
        'compare-js': 'JS · JSON',
        'compare-parquet': 'Hyparquet',
        explore: 'Awaiting DuckDB',
      }[mode];
    const num = (n, k = 2) =>
        n.toLocaleString('en-GB', { minimumFractionDigits: k, maximumFractionDigits: k }),
      sign = (n, k = 2) => (n > 0 ? '+' : '') + num(n, k);

    function create(tag, text) {
      const node = document.createElement(tag);
      if (text !== undefined) node.textContent = text;
      return node;
    }
    function table(headings, body) {
      const grid = create('table');
      const header = grid.createTHead().insertRow();
      for (const title of headings) header.append(create('th', title));
      const records = grid.createTBody();
      for (const fields of body) {
        const record = records.insertRow();
        for (const value of fields) record.insertCell().append(value);
      }
      return grid;
    }
    function placeButton(place) {
      const button = create('button', place.municipality);
      button.dataset.id = place.code;
      return button;
    }

    function stats(pairs) {
      return pairs.map(([label, value]) => {
        const cell = create('div', label);
        cell.append(create('b', value));
        return cell;
      });
    }

    const sql = data.sql;
    function loadFacts(facts, precomputed) {
      if (facts.length !== 1600) throw Error('Incorrect number of observations');
      const seen = new Set();
      for (const f of facts) {
        f.yr = Number(f.yr);
        f.residents = Number(f.residents);
        const r = byCode.get(f.code),
          i = f.yr - 2011;
        const d = precomputed ? f.density : f.residents / f.area;
        const key = f.code + '/' + f.yr;
        if (
          !r ||
          !Number.isInteger(i) ||
          i < 0 ||
          i > 15 ||
          seen.has(key) ||
          !Number.isFinite(d) ||
          !Number.isSafeInteger(f.residents) ||
          f.residents < 0
        )
          throw Error('Invalid municipal observation');
        seen.add(key);
        r['y' + f.yr] = f.residents;
        (r.d ??= [])[i] = d;
        if (ds && liveSQL && f.yr >= 2024) {
          data.predictions[f.yr][r.code] = f;
          data.risk[f.yr][r.code] = f.declineProbability;
        }
      }
    }
    if (mode === 'compare-parquet') {
      const bytes = Uint8Array.from(atob(data.parquet), (ch) => ch.charCodeAt(0));
      loadFacts(await window.readRows({ file: bytes.buffer }), false);
      if (ds) {
        const [, predictions] = await readResults();
        for (const f of predictions)
          if (Number(f.year) >= 2024)
            for (const m of Object.keys(data.models))
              data.predictions[f.year][f.code][m] = f[m];
      }
    }
    if (liveSQL)
      window.checkDensitySQL = async (query) => {
        if (!query) {
          host.hidden = true;
          return;
        }
        const facts = await query(sql);
        loadFacts(facts, true);
        engine = 'DuckDB · 1,600 checked';
        host.hidden = false;
        render();
      };

    function trend(local, national) {
      const min = Math.min(...local, ...national, 0);
      const max = Math.max(...local, ...national, 1);
      const x = (index) => 8 + (274 * index) / (local.length - 1);
      const y = (value) => 8 + (74 * (max - value)) / (max - min);
      const graphic = q('#trendTemplate').content.cloneNode(true);
      graphic.querySelector('path').setAttribute('d', 'M8 ' + y(0) + 'H282');
      graphic.querySelector('text').textContent = 2027 - local.length;
      const lines = graphic.querySelectorAll('polyline');
      for (const [index, series] of [national, local].entries()) {
        const points = series.map((value, i) => x(i) + ',' + y(value)).join(' ');
        lines[index].setAttribute('points', points);
      }
      return graphic;
    }

    // Show the computation first. The reproducibility checks are optional reading.
    function sourcePanel(title, code, expanded = false) {
      const details = create('details');
      details.open = expanded;
      details.append(create('summary', title), create('pre', code));
      q('#source').append(details);
    }
    if (liveSQL) {
      sourcePanel('SQL · Density by municipality and year', sql, true);
    } else if (mode.startsWith('compare')) {
      sourcePanel('JS · Residents per km²', calc.toString(), true);
      if (mode === 'compare-parquet')
        sourcePanel(
          'Setup · Decode and validate the Parquet records',
          loadFacts.toString(),
        );
    } else {
      const { python: reconcile, analysisSource: analysis } = data;
      const formula = reconcile
        .slice(
          reconcile.indexOf('def density_per_km2('),
          reconcile.indexOf('def reconcile('),
        )
        .trim();
      sourcePanel('Python · Residents per km²', formula, true);
      sourcePanel(
        'Setup · density.py · Match boundaries and check the official series',
        reconcile.trim(),
      );
      if (published) sourcePanel('Python · Map indicators and rankings', data.mapSource);
      if (analysis)
        sourcePanel(
          'Python · density_analysis.py · Evaluate the additional feature',
          analysis.split('if __name__')[0].trim(),
        );
    }

    let last = '';
    function render() {
      if (host.hidden) return;
      const p = byCode.get(city.value),
        y = +yr.value,
        m = measure.value,
        k = model?.value;
      const key = [p.code, y, m, k, low, engine].join('|');
      if (last === key) return;
      last = key;
      if (!data.standalone && parent !== window)
        parent.postMessage(
          {
            type: 'comparison-state',
            settings: {
              lens: m,
              direction: low ? 'low' : 'high',
              focusPlace: p.code,
              focusYear: String(y),
              focusModel: k || '',
            },
          },
          location.protocol === 'file:' ? '*' : location.origin,
        );
      q('#engineNote').textContent = engine;
      const [lesson, label] = measureLessons[m],
        ref = q('#measureLesson');
      ref.href = atlasLink(lesson);
      ref.textContent = 'Atlas · ' + label;
      ref.title = 'Data Atlas · ' + label + ' (opens in a new tab)';
      const view = selectMapData(data, byCode, p, y, m, k, low);
      const format = formatMeasure(m);
      drawSummary(view);
      drawPlace(view);
      drawTrend(view);
      drawMap(view, format);
      drawRanking(view, format);
      drawTables(view);
      drawNotes(view);
    }

    function formatMeasure(m) {
      return (v) =>
        m === 'rate'
          ? sign(v) + '%'
          : m === 'gain'
            ? sign(v, 0)
            : m === 'pop'
              ? num(v, 0)
              : m === 'risk'
                ? num(v, 1) + '%'
                : m === 'group'
                  ? 'Group ' + v
                  : m === 'delta'
                    ? sign(v)
                    : num(v);
    }

    function drawSummary({ y, k, mae, year, national, index, totals, growth, density }) {
      q('#k').replaceChildren(
        ...stats(
          ds
            ? [
                [y + ' MAE · pp', num(mae, 3)],
                ['2024–26 MAE · pp', num(data.scores[k], 3)],
                ['Test MAE · people/km²', num(A.errors[k].perkm, 3)],
                [
                  'Declines · ' + y,
                  (published ? year.down : rows.filter((r) => gain(r, y) < 0).length) +
                    ' / 100',
                ],
              ]
            : [
                [
                  'Country · ' + y,
                  num(published ? national.pop[index] : totals(rows, y), 0),
                ],
                [
                  'Annual change',
                  sign(
                    published
                      ? national.gain[index]
                      : totals(rows, y) - totals(rows, y - 1),
                    0,
                  ),
                ],
                ['Growth', sign(published ? national.rate[index] : growth(rows)) + '%'],
                [
                  'Residents / km²',
                  num(published ? national.density[index] : density(rows)),
                ],
              ],
        ),
      );
    }

    function drawPlace({ p, y, local, national, canton, index, growth, density }) {
      q('#focusName').textContent = p.municipality + ' · ' + y;
      q('#focusPop').textContent =
        num(pop(p, y), 0) +
        ' residents · ' +
        sign(published ? local.gain[index] : gain(p, y), 0) +
        ' in a year';
      q('#focusArea').textContent = p.canton + ' canton · ' + num(p.area) + ' km²';

      q('#compare').replaceChildren(
        table(
          ['Measure', 'Local', 'Canton', 'Country'],
          [
            [
              'Growth',
              ...(published
                ? [local, canton, national].map((a) => sign(a.rate[index]) + '%')
                : [[p], canton, rows].map((a) => sign(growth(a)) + '%')),
            ],
            [
              'Per km²',
              ...(published
                ? [local, canton, national].map((a) => num(a.density[index]))
                : [[p], canton, rows].map((a) => num(density(a)))),
            ],
          ],
        ),
      );
    }

    function drawTrend({
      p,
      y,
      m,
      k,
      modelYear,
      pred,
      err,
      risk,
      group,
      local,
      national,
      totals,
      index,
    }) {
      const yrs = Array.from({ length: 16 }, (_, i) => 2011 + i);
      if (ds) {
        const forecast = published
          ? modelYear.projection[p.code]
          : den(p, y - 1) * (1 + pred(p) / 100);
        q('#trend').replaceChildren(
          populate('#forecastTemplate', {
            name: data.models[k],
            forecast: sign(pred(p)) + '%',
            observed: sign(published ? local.rate[index] : rate(p, y)) + '%',
            error: sign(err(p)),
            projected: num(forecast),
            actual: num(den(p, y)),
          }),
        );
        q('#caption').textContent =
          'Decline probability ' + num(risk(p), 1) + '% · Density group ' + group(p);
      } else {
        const useD = ['density', 'delta'].includes(m),
          useG = m === 'gain';
        const series = (a) =>
          published
            ? (a === rows ? national : local)[
                useD ? 'density' : useG ? 'averageGain' : 'growthSince2011'
              ]
            : yrs
                .slice(useG ? 1 : 0)
                .map((t) =>
                  useD
                    ? totals(a, t) / total(a, 'area')
                    : useG
                      ? (totals(a, t) - totals(a, t - 1)) / a.length
                      : 100 * (totals(a, t) / totals(a, 2011) - 1),
                );
        q('#trend').replaceChildren(trend(series([p]), series(rows)));
        q('#caption').textContent =
          (useD
            ? 'Residents per km²'
            : useG
              ? 'Annual gain per municipality'
              : 'Growth since 2011 (%)') + ' · teal local, dashed national';
      }
    }

    function drawMap({ p, y, m, get, order }, format) {
      const cuts = {
        rate: [0, 1, 2, 3],
        gain: [0, 50, 100, 250],
        density: [75, 150, 300, 600],
        pop: [2000, 4000, 8000, 16000],
        delta: [0, 1, 3, 6],
        risk: [5, 10, 15, 20],
        error: [0.5, 1, 1.5, 2],
        group: [2, 3],
      }[m];
      const palette =
        m === 'group'
          ? ['#159589', '#d28a3e', '#645ba2']
          : ['gain', 'rate', 'delta'].includes(m)
            ? ['#e69354', '#cee7e6', '#7bc8bb', '#279987', '#00595a']
            : ['#dcebf4', '#a8d7e5', '#5ba8bf', '#257397', '#113e69'];
      const color = (r) => palette[cuts.filter((c) => get(r) >= c).length];
      q('#mapTitle').textContent = measures[m] + ' · ' + y;
      q('#shape').setAttribute('aria-label', measures[m] + ' across 100 municipalities');

      // Draw the chosen municipality last so its boundary stays visible.
      const svgTag = (tag) => document.createElementNS('http://www.w3.org/2000/svg', tag);
      const shapes = [...rows.filter((place) => place !== p), p].map((place) => {
        const region = svgTag('path');
        region.dataset.id = place.code;
        region.setAttribute('fill', color(place));
        region.setAttribute('fill-rule', 'evenodd');
        region.setAttribute('d', paths[place.code]);
        region.classList.toggle('selected', place === p);
        const title = svgTag('title');
        title.textContent = place.municipality + ' · ' + format(get(place));
        region.append(title);
        return region;
      });
      q('#shape').replaceChildren(...shapes);
      const legend = palette.map((tone, i) => {
        const range = i ? '≥' + cuts[i - 1] : '<' + cuts[0];
        const label = create('span', m === 'group' ? 'Group ' + (i + 1) : range);
        label.style.setProperty('--tone', tone);
        return label;
      });
      q('#legend').replaceChildren(...legend);
      q('#mapNote').textContent =
        p.municipality +
        ' · ' +
        format(get(p)) +
        (m === 'group'
          ? ''
          : ' · Rank ' +
            (published
              ? order.rank[p.code]
              : 1 + rows.filter((r) => get(r) > get(p)).length) +
            '/100');
    }

    function drawRanking({ p, m, get, ordered }, format) {
      q('#listTitle').textContent =
        m === 'group' ? 'Group members' : low ? 'Lowest values' : 'Highest values';
      q('#flip').hidden = m === 'group';
      q('#flip').textContent = low ? 'Highest first' : 'Lowest first';
      const top = (
          m === 'group' ? ordered.filter((r) => get(r) === get(p)) : ordered
        ).slice(0, 7),
        peak = Math.max(...top.map((r) => Math.abs(get(r))), 1e-8);

      const buttons = top.map((place) => {
        const button = placeButton(place);
        button.replaceChildren(
          create('span', place.municipality),
          create('b', format(get(place))),
        );
        button.classList.add('pick');
        button.classList.toggle('negative', get(place) < 0);
        button.setAttribute('aria-pressed', String(place === p));
        button.style.setProperty('--w', (100 * Math.abs(get(place))) / peak + '%');
        return button;
      });
      q('#rank').replaceChildren(...buttons);
    }

    function drawTables({
      p,
      y,
      ordered,
      index,
      current,
      local,
      national,
      totals,
      pred,
      miss,
      risk,
      group,
    }) {
      const yrs = Array.from({ length: 16 }, (_, i) => 2011 + i);
      q('#all').replaceChildren(
        table(
          [
            'Municipality',
            'Residents',
            'Gain',
            'Growth',
            'Per km²',
            'Δ per km²',
            ...(ds ? ['Forecast', 'Miss (pp)', 'Decline risk', 'Group'] : []),
          ],
          ordered.map((r) => [
            placeButton(r),
            num(pop(r, y), 0),
            sign(published ? current(r, 'gain') : gain(r, y), 0),
            sign(published ? current(r, 'rate') : rate(r, y)) + '%',
            num(den(r, y)),
            sign(published ? current(r, 'delta') : den(r, y) - den(r, y - 1)),
            ...(ds
              ? [sign(pred(r)) + '%', num(miss(r)), num(risk(r), 1) + '%', group(r)]
              : []),
          ]),
        ),
      );
      q('#history').replaceChildren(
        table(
          ['Year', 'Residents', 'Growth', 'Per km²', 'Country / km²'],
          yrs
            .reverse()
            .map((t) => [
              t,
              num(pop(p, t), 0),
              t === 2011 ? '—' : sign(published ? local.rate[t - 2011] : rate(p, t)) + '%',
              num(den(p, t)),
              num(
                published
                  ? national.density[t - 2011]
                  : totals(rows, t) / total(rows, 'area'),
              ),
            ]),
        ),
      );
      q('#audit').replaceChildren(
        table(
          ['Place', 'km²', 'Calculated', 'DF_X020', 'Since 2011'],
          ordered.map((r) => [
            r.municipality,
            num(r.area),
            num(den(r, y)),
            num(r.check[y - 2011]),
            sign(
              published
                ? published.local[r.code].since2011[index]
                : den(r, y) - den(r, 2011),
            ),
          ]),
        ),
      );
    }

    function drawNotes({ p, y, k, year }) {
      q('#method').textContent =
        engine +
        ' · ' +
        (liveSQL
          ? 'SQL supplies the map data. JavaScript sorts and draws the national view. The report below has its own filters.'
          : 'Source for the density calculation.');
      if (ds) ml(y, k, p);
      else {
        const grew = published
          ? year.up
          : rows.filter((place) => gain(place, y) > 0).length;
        const fell = published
          ? year.down
          : rows.filter((place) => gain(place, y) < 0).length;
        const same = published ? year.unchanged : rows.length - grew - fell;
        q('#extra').replaceChildren(
          create(
            'small',
            grew +
              ' grew · ' +
              fell +
              ' fell · ' +
              same +
              ' unchanged. Density uses total population divided by total area.',
          ),
        );
      }
      routeLessons(root);
    }
    function ml(y, k, p) {
      const f = A.features,
        e = A.errors[k],
        a = A.years[y],
        h = A.halves;
      const node = q('#extra'),
        open = [...node.querySelectorAll('details')].map((d) => d.open);
      node.replaceChildren(
        populate('#findingsTemplate', {
          baseMAE: num(f.test.base.mae, 3),
          densityMAE: num(f.test.density.mae, 3),
          averageMAE: num(data.scores.average, 3),
          modelScores: table(
            ['Method', 'Test MAE (pp)', 'MAE / km²'],
            (published
              ? published.modelOrder
              : Object.keys(data.models).sort((a, b) => data.scores[a] - data.scores[b])
            ).map((m) => [
              data.models[m],
              num(data.scores[m], 3),
              num(A.errors[m].perkm, 3),
            ]),
          ),
          linearScores: table(
            ['Linear regression', '2022–23', '2024', '2025', '2026', '2024–26'],
            ['base', 'density'].map((m) => [
              m === 'base' ? 'Rates only' : 'Rates + density',
              num(f.validation[m].mae, 3),
              ...[2024, 2025, 2026].map((t) => num(f.test[m].byyear[t], 3)),
              num(f.test[m].mae, 3),
            ]),
          ),
          year: y,
          pearson: num(a.r, 3),
          spearman: num(a.rank, 3),
          slope: sign(a.slope),
          densityHalves: table(
            [
              '2011 half',
              'Growth',
              'Median density 2011 → 2026',
              'Declines',
              data.models[k] + ' MAE',
            ],
            ['lower', 'upper'].map((t) => [
              t,
              num(h[t].mean, 1) + '%',
              num(h[t].start, 1) + ' → ' + num(h[t].end, 1),
              h[t].declines + ' / 150',
              num(e[t], 3) + ' pp',
            ]),
          ),
          model: data.models[k],
          correlation: num(e.correlation, 3),
          municipality: p.municipality,
          group: published
            ? published.years[y].measures.group[p.code]
            : A.local[p.code].group + 1,
          groupScores: table(
            [
              'Group',
              'Places',
              'Median / km²',
              'Mean growth',
              'Volatility (pp)',
              '2024–26 growth',
            ],
            A.clusters.map((c, i) => [
              i + 1,
              c.n,
              num(c.median, 1),
              num(c.growth) + '%',
              num(c.sd),
              num(c.future) + '%',
            ]),
          ),
          baseAUC: num(f.test.base.auc, 3),
          densityAUC: num(f.test.density.auc, 3),
          baseBrier: num(f.test.base.brier, 3),
          densityBrier: num(f.test.density.brier, 3),
        }),
      );
      node.querySelectorAll('details').forEach((d, i) => (d.open = !!open[i]));
    }
    const town = $('town') || $('place'),
      date = ds ? $('period') : $('year'),
      scope = $('region') || $('canton') || $('cant');
    function sync() {
      if (!saved) {
        if (town?.value && byCode.has(town.value)) city.value = town.value;
        else if (scope?.value && byCode.get(city.value).canton !== scope.value)
          city.value = rows.find((r) => r.canton === scope.value)?.code || city.value;
        if (date?.value) yr.value = date.value === 'test' ? '2026' : date.value;
        const selected = document.querySelector('#scores [aria-pressed=true]')?.dataset.key;
        if (ds && selected) model.value = selected;
      }
      render();
    }
    function choose(updateYear = true) {
      if (!saved && town?.options.length) {
        if (scope && scope.value && scope.value !== byCode.get(city.value).canton) {
          scope.value = '';
          scope.dispatchEvent(new Event('change'));
        }
        if (updateYear && date) date.value = yr.value;
        town.value = city.value;
        town.dispatchEvent(new Event(ds ? 'input' : 'change'));
      }
      render();
    }
    root.addEventListener('change', (ev) => {
      if (ev.target === measure) {
        low = false;
        render();
      } else if (ev.target === model) {
        if (!saved)
          document.querySelector('#scores [data-key="' + model.value + '"]')?.click();
        render();
      } else choose();
    });
    root.addEventListener('click', (ev) => {
      const hit = ev.target.closest('[data-id]');
      if (hit) {
        city.value = hit.dataset.id;
        choose();
      }
      if (ev.target === q('#flip')) {
        low = !low;
        render();
      }
    });
    if (!saved) {
      const observer = new MutationObserver(sync);
      for (const id of [
        'scores',
        'place',
        'town',
        'kpi',
        'kpis',
        'detail',
        'cluster',
        'summary',
      ])
        if ($(id)) observer.observe($(id), { childList: true, subtree: true });
      for (const event of ['change', 'input', 'click'])
        document.addEventListener(event, () => requestAnimationFrame(sync));
    }
    if (!data.standalone && parent !== window) {
      // Merge only validated fields while the underlying report builds its controls.
      let pending = {},
        waiting;
      function restore() {
        if (!saved && town && !town.options.length) {
          if (!waiting) {
            waiting = new MutationObserver(restore);
            waiting.observe(town, { childList: true, subtree: true });
          }
          return;
        }
        waiting?.disconnect();
        waiting = null;
        const s = pending;
        pending = {};
        if (s.lens) measure.value = s.lens;
        if (s.direction) low = s.direction === 'low';
        if (s.focusModel) {
          model.value = s.focusModel;
          if (!saved)
            document.querySelector('#scores [data-key="' + model.value + '"]')?.click();
        }
        if (s.focusYear) yr.value = s.focusYear;
        if (s.focusPlace) {
          city.value = s.focusPlace;
          choose(!!s.focusYear);
        } else {
          // A year alone must leave the report's geographic scope intact.
          if (s.focusYear && !saved && date) {
            date.value = yr.value;
            date.dispatchEvent(new Event(ds ? 'input' : 'change'));
          }
          render();
        }
      }
      addEventListener('message', (e) => {
        if (
          e.source !== parent ||
          e.data?.type !== 'comparison-init' ||
          (location.protocol !== 'file:' && e.origin !== location.origin)
        )
          return;
        const s = e.data.settings;
        if (!s || typeof s !== 'object') return;
        if (typeof s.lens === 'string' && Object.hasOwn(measures, s.lens))
          pending.lens = s.lens;
        if (s.direction === 'low' || s.direction === 'high')
          pending.direction = s.direction;
        if (byCode.has(s.focusPlace)) pending.focusPlace = s.focusPlace;
        if ([...yr.options].some((o) => o.value === s.focusYear))
          pending.focusYear = s.focusYear;
        if (
          ds &&
          typeof s.focusModel === 'string' &&
          Object.hasOwn(data.models, s.focusModel)
        )
          pending.focusModel = s.focusModel;
        if (Object.keys(pending).length) restore();
      });
      parent.postMessage(
        { type: 'comparison-ready' },
        location.protocol === 'file:' ? '*' : location.origin,
      );
    }
    sync();
  })().catch((err) => {
    console.error(err);
    document
      .getElementById('density-comparison')
      ?.insertAdjacentText(
        'beforebegin',
        'Comparison unavailable. Check the local data files.',
      );
  });
})();
