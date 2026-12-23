// Use classic scripts for local files. The optional SQL worker still loads over HTTP(S).
async function initialisePopulationMap() {
  const offline = location.protocol === 'file:';

  const $ = (id) => document.getElementById(id);
  const fmt = (x) => x.toLocaleString('en-US'),
    signed = (x) => (x > 0 ? '+' : '') + fmt(x);
  const percent = (x) => (x > 0 ? '+' : '') + x.toFixed(2) + '%';
  const show = (n, k) => (k === 'rate' ? percent(n) : k === 'gain' ? signed(n) : fmt(n));
  const labels = { gain: 'Net change', rate: 'Growth rate', pop: 'Residents' };
  let currentSQL,
    run,
    shape,
    places,
    view = 'overview',
    low = false,
    zoom = false,
    seq = 0,
    exportRows;
  function options(id, rows, selected) {
    const el = $(id);
    el.replaceChildren();
    for (const row of rows) el.add(new Option(row[1], row[0]));
    if (rows.some((r) => r[0] === selected)) el.value = selected;
  }
  function reset(hash = '') {
    const query = new URLSearchParams(hash);
    view = ['map', 'detail'].includes(query.get('page')) ? query.get('page') : 'overview';
    low = query.get('order') === 'low';
    zoom = query.get('zoom') === '1';
    $('year').value = query.get('year') || '2026';
    if (!$('year').value) $('year').value = '2026';
    $('metric').value = query.get('metric') || 'gain';
    if (!$('metric').value) $('metric').value = 'gain';
    const selected = places.find(r => r.code === query.get('code'));
    $('region').value = selected ? selected.canton : (query.get('region') || '');
    if (!$('region').value) $('region').value = '';
    refresh(query.get('code') || '');
  }
  function choose(code) {
    const area = places.find((x) => x.code === code);
    if (area) $('region').value = area.canton;
    refresh(area?.code || '');
  }
  function refresh(code = $('town').value) {
    draw(code).catch((error) => {
      console.error(error);
      $('status').hidden = false;
      $('status').textContent = 'The query failed. Reload the page to retry.';
    });
  }
  async function draw(code) {
    const request = ++seq,
      region = $('region').value,
      year = +$('year').value,
      k = $('metric').value;
    // The canton defines the peers used for ranking.
    const peers = [];
    const towns = [['', 'All municipalities']];
    for (const place of places) {
      if (region && place.canton !== region) continue;
      peers.push(place);
      towns.push([place.code, place.municipality]);
    }
    options('town', towns, code);
    code = $('town').value;
    const name = code
      ? peers.find((r) => r.code === code).municipality
      : region
        ? 'Canton of ' + region
        : 'Luxembourg';
    history.replaceState(
      null,
      '',
      '#' +
        new URLSearchParams({
          page: view,
          year,
          region,
          code,
          metric: k,
          order: low ? 'low' : 'high',
          zoom: zoom ? 1 : 0,
        }),
    );
    const { ranked, trend, winners, rankSQL, trendSQL, leadersSQL } = await calculate(
      run,
      peers,
      code,
      year,
      k,
      region,
      low,
    );
    if (request !== seq) return;
    currentSQL = { rankSQL, trendSQL, leadersSQL };
    // Keep the lesson in sync with the SQL used by this report.
    if (parent !== window) {
      if(offline)parent.postMessage({type:'offline-filters',params:location.hash.slice(1)},'*');
      parent.postMessage(
        {
          type: 'atlas-queries',
          rankSQL,
          trendSQL,
          leadersSQL,
          active: !!run,
          code,
          year,
          k,
          region,
          low,
        },
        offline ? '*' : location.origin,
      );
    }
    $('sql').textContent = [rankSQL, trendSQL, leadersSQL].join(';\n\n') + ';';
    $('winners').hidden = !winners;
    if (winners) {
      $('winnerTitle').textContent = 'Canton leaders · ' + labels[k] + ' · ' + year;
      $('winnerRows').replaceChildren();
      for (const r of winners) {
        const tr = document.createElement('tr');
        const button = document.createElement('button');
        button.dataset.id = r.code;
        button.textContent = r.municipality;
        for (const value of [r.canton, button, show(r.score, k)]) {
          const cell = document.createElement('td');
          cell.append(value);
          tr.append(cell);
        }
        $('winnerRows').append(tr);
      }
    }
    const position = year - 2011,
      pop = trend[position].pop,
      prior = trend[position - 1].pop,
      gain = pop - prior;
    const rate = (gain * 100) / prior;
    // The baseline has no previous year, so detail starts at index 1.
    const historyRows = [];
    for (let i = 1; i < trend.length; i++) {
      const yearRow = Object.assign({}, trend[i]);
      yearRow.prior_pop = trend[i - 1].pop;
      yearRow.gain = yearRow.pop - yearRow.prior_pop;
      yearRow.rate = (100 * yearRow.gain) / yearRow.prior_pop;
      historyRows.push(yearRow);
    }
    const selected = [];
    let gained = 0, declined = 0, added = 0, lost = 0;
    let rank = 0;
    for (const place of ranked) {
      if (place.gain > 0) { gained++; added += place.gain; }
      if (place.gain < 0) { declined++; lost -= place.gain; }
      if (!code || place.code === code) selected.push(place);
      if (place.code === code) rank = ranked.indexOf(place) + 1;
    }
    const totals = (title, value, sub, cls = '') =>
      `<article>${title}<b class="${cls}">${value}</b>${sub}</article>`;
    const color = gain < 0 ? 'neg' : 'pos';
    $('kpi').innerHTML =
      totals('Residents', fmt(pop), '1 January ' + year) +
      totals('Net change', signed(gain), 'Since ' + (year - 1), color) +
      totals('Annual growth', percent(rate), 'From ' + fmt(prior), color) +
      (code
        ? totals(
            'Canton rank',
            rank + ' / ' + ranked.length,
            (low ? 'Lowest ' : 'Highest ') + labels[k].toLowerCase(),
          )
        : totals('Gained residents', gained + ' / ' + ranked.length, 'Municipalities'));
    const unchanged = ranked.length - gained - declined;
    const national = places.reduce((sum, r) => sum + r['y' + year], 0);
    const previous = places.reduce((sum, r) => sum + r['y' + (year - 1)], 0);
    const comparisonScope = region ? 'Canton of ' + region : 'Luxembourg';
    $('summary').textContent =
      comparisonScope + ' · ' + gained +
      (gained === 1 ? ' municipality gained residents, ' : ' municipalities gained residents, ') +
      declined + ' lost residents and ' + unchanged + (unchanged === 1 ? ' was' : ' were') + ' unchanged. ' +
      'Gains of ' + fmt(added) + ' and losses of ' + fmt(lost) +
      ' give a net change of ' + signed(added - lost) + '.' +
      (region ? ' ' + name + ' accounts for ' + (pop * 100 / national).toFixed(2) +
        '% of residents nationwide. National growth was ' +
        percent(100 * (national - previous) / previous) + '.' : '');
    $('scope').textContent = name + ' · ' + year;
    $('panels').className = 'grid ' + view;
    for (const b of $('tabs').children) b.classList.toggle('on', b.value === view);
    $('drill').textContent =
      view === 'detail'
        ? '← Back to report'
        : code
          ? 'View local history →'
          : 'View annual totals →';
    $('direction').textContent = k === 'gain'
      ? (low ? 'Show gains' : 'Show losses') : (low ? 'Show highest' : 'Show lowest');
    const rankName = k === 'gain' ? (low ? 'Largest losses' : 'Largest gains') :
      (low ? 'Lowest ' : 'Highest ') + labels[k].toLowerCase();
    $('rankTitle').textContent = rankName + ' · ' + (region || 'national');
    $('maptitle').textContent = labels[k] + ' · ' + year;
    const dict = new Map();
    for (const place of ranked) dict.set(place.code, place);
    const bins =
      k === 'rate'
        ? [-1, 0, 1, 2, 4]
        : k === 'gain'
          ? [-20, 0, 50, 100, 300]
          : [2000, 5000, 10000, 20000, 50000];
    const palette =
      k === 'pop'
        ? ['#e3eef1', '#c4e5e3', '#80ccc3', '#33a39a', '#087875', '#123f55']
        : ['#b74929', '#f1a37c', '#e4eee7', '#9edbd0', '#36aa9b', '#006864'];
    function fill(n) {
      return palette[bins.filter((v) => n >= v).length];
    }
    const tick = (n) => (k === 'pop' ? n / 1000 + 'k' : n + (k === 'rate' ? '%' : ''));
    $('legend').innerHTML = palette
      .map(
        (col, i) =>
          `<span><i style="background:${col}"></i>${!i ? '&lt; ' + tick(bins[0]) : i === 5 ? '≥ ' + tick(bins[4]) : tick(bins[i - 1]) + ' to &lt; ' + tick(bins[i])}</span>`,
      )
      .join('');
    const tip = (r) =>
      r.municipality + ' · ' + show(r[k], k) + ' · ' + fmt(r.pop) + ' residents';
    const base = code ? tip(dict.get(code)) : 'Select a municipality to update the report.';
    $('hover').textContent = base;
    const map = $('map');
    map.setAttribute('viewBox', '0 0 ' + shape.width + ' 608');
    const sorted = places
      .slice()
      .sort((a, b) => Number(a.code === code) - Number(b.code === code));
    map.innerHTML = sorted
      .map((r) => {
        const row = dict.get(r.code);
        return `<path d="${shape.paths[r.code]}" fill="${row ? fill(row[k]) : '#dae3e9'}" fill-rule="evenodd" class="${code === r.code ? 'sel' : ''}" data-id="${r.code}" role="button" aria-label="${row ? tip(row) : r.municipality}" tabindex="0"><title>${row ? tip(row) : r.municipality}</title></path>`;
      })
      .join('');
    const bounds = [];
    for (const node of map.children) {
      const key = node.dataset.id,
        r = dict.get(key);
      node.onmouseenter = node.onfocus = () =>
        ($('hover').textContent = r
          ? tip(r)
          : node.getAttribute('aria-label') + ' · Switch canton');
      node.onmouseleave = node.onblur = () => ($('hover').textContent = base);
      node.onclick = () => choose(code === key ? '' : key);
      node.onkeydown = (e) => {
        if (['Enter', ' '].includes(e.key)) {
          e.preventDefault();
          node.onclick();
        }
      };
      if (zoom && region && r && view !== 'detail') bounds.push(node.getBBox());
    }
    $('zoom').disabled = !region;
    $('zoom').textContent = zoom && region ? 'Full map' : 'Fit canton';
    if (bounds.length) {
      // Fit the complete canton with a six-unit margin on every side.
      let left = Infinity,
        topEdge = Infinity,
        right = -Infinity,
        bottom = -Infinity;
      for (const box of bounds) {
        left = Math.min(left, box.x - 6);
        topEdge = Math.min(topEdge, box.y - 6);
        right = Math.max(right, box.x + box.width + 6);
        bottom = Math.max(bottom, box.y + box.height + 6);
      }
      map.setAttribute('viewBox', [left, topEdge, right - left, bottom - topEdge].join(' '));
    }
    // Keep the full set for the map and totals. Restrict only the bar chart.
    const leaders = ranked.filter(r =>
      k !== 'gain' || (low ? r.gain < 0 : r.gain > 0)
    ).slice(0, 10);
    const max = Math.max(1e-8, ...leaders.map(r => Math.abs(r[k])));
    $('rankingNote').textContent = leaders.length
      ? 'Top ' + leaders.length + ' · Select a bar to open that municipality. Ties use municipal codes.'
      : 'No municipalities match this ranking for the selected year.';
    $('bars').innerHTML = leaders
      .map(
        (r) =>
          `<button data-id="${r.code}" class="${code === r.code ? 'chosen' : ''}"><span>${r.municipality}</span><i style="width:${(100 * Math.abs(r[k])) / max}%;background:${r[k] < 0 ? '#c45b33' : '#098478'}"></i><b>${show(r[k], k)}</b></button>`,
      )
      .join('');
    let top = 0;
    for (const yearRow of trend) top = Math.max(top, yearRow.pop);
    $('caption').textContent = 'Choose a year to compare it with the previous January.';
    $('trend').innerHTML = trend
      .map(
        (r) =>
          `<button ${r.yr === 2011 ? 'disabled' : ''} data-year="${r.yr}" title="${r.yr} · ${fmt(r.pop)}" class="${r.yr === year ? 'on' : ''}"><i style="height:${(100 * r.pop) / top}%"></i><span>’${String(r.yr).slice(-2)}</span></button>`,
      )
      .join('');
    const detail = view === 'detail';
    $('tableTitle').textContent = detail
      ? 'Year-by-year comparison · ' + name
      : 'Municipalities · ' + year;
    $('note').textContent = detail
      ? 'Select a year to update the cards. The first comparison uses 2011 as the baseline.'
      : 'Choose a name to drill through to its full annual history.';
    const headers = [
      detail ? 'Year' : 'Municipality',
      'Previous',
      'Residents',
      'Change',
      'Growth (%)',
    ];
    $('head').innerHTML =
      '<tr>' + headers.map((t) => '<th>' + t + '</th>').join('') + '</tr>';
    const list = detail ? historyRows.reverse() : selected;
    $('rows').innerHTML = list
      .map(
        (r) =>
          `<tr class="${r.yr === year ? 'chosen' : ''}"><td><button ${detail ? 'data-year="' + r.yr + '"' : 'data-open="' + r.code + '"'}>${detail ? r.yr : r.municipality}</button></td><td>${fmt(r.prior_pop)}</td><td>${fmt(r.pop)}</td><td>${signed(r.gain)}</td><td>${percent(r.rate)}</td></tr>`,
      )
      .join('');
    exportRows = [['Municipality or scope', 'Year'].concat(headers.slice(1))];
    for (const row of list) {
      exportRows.push([
        row.municipality || name,
        row.yr || year,
        row.prior_pop,
        row.pop,
        row.gain,
        row.rate.toFixed(4),
      ]);
    }
    $('status').hidden = true;
    $('firstView').hidden = true;
    $('report').hidden = false;
  }
  $('winners').ontoggle = () => {
    if (run && $('winners').open && parent !== window)
      parent.postMessage({ type: 'atlas-leaders' }, location.origin);
  };
  $('winnerLink').onclick = () => {
    $('winners').open = true;
    $('winners').scrollIntoView({ block: 'start' });
    $('winnerTitle').focus({ preventScroll: true });
  };
  $('tabs').onclick = (e) => {
    if (e.target.value) {
      view = e.target.value;
      refresh();
    }
  };
  $('drill').onclick = () => {
    view = view === 'detail' ? 'overview' : 'detail';
    refresh();
  };
  $('year').onchange = $('metric').onchange = () => refresh();
  $('region').onchange = () => refresh('');
  $('town').onchange = () => choose($('town').value);
  $('direction').onclick = () => {
    low = !low;
    refresh();
  };
  $('zoom').onclick = () => {
    zoom = !zoom;
    refresh();
  };
  $('reset').onclick = () => reset();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.year) {
      $('year').value = b.dataset.year;
      refresh();
    }
    if (b.dataset.id) {
      choose(b.dataset.id);
      if (b.closest('#winners')) $('scope').scrollIntoView();
    }
    if (b.dataset.open) {
      view = 'detail';
      choose(b.dataset.open);
      window.scrollTo(0, 0);
    }
  });
  $('export').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob(['\ufeff' + exportRows.map((r) => r.join(',')).join('\r\n')], {
        type: 'text/csv',
      }),
    );
    link.download = 'selection.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const mb = (n) => (n / 1e6).toFixed(2) + ' MB';
  function update({ phase, done, size, seconds }) {
    $('meter').hidden = false;
    const bar = $('progress');
    if (size) {
      bar.max = size;
      bar.value = done;
      phase +=
        ' · ' + mb(done) + ' / ' + mb(size) + ' · ' + Math.floor((100 * done) / size) + '%';
      if (seconds) phase += ' · about ' + seconds + ' s left to transfer';
    } else bar.removeAttribute('value');
    $('message').textContent = phase;
  }

  // Keep the verified connection available for comparisons during this visit.
  let readyQuery;
  async function switchMode(useSQL) {
    const b = $('activate');
    run = useSQL ? readyQuery : null;
    await window.checkDensitySQL(run);
    await draw($('town').value);
    $('activeMode').textContent = useSQL ? 'DuckDB SQL mode' : 'JavaScript mode';
    $('hint').textContent = 'Both engines are ready. Switching keeps your selection.';
    $('reason').textContent = useSQL
      ? 'SQL now calculates the rankings and trends from Parquet. JavaScript draws the charts. Open Canton leaders below to compare all 12 cantons.'
      : 'JavaScript now calculates the figures from JSON. The SQL preview follows your filters.';
    $('costNote').hidden = true;
    $('winnerLink').hidden = !useSQL;
    $('message').textContent = 'The two datasets match across all 1,600 observations.';
    $('sqlHeading').textContent = useSQL
      ? 'Active SQL and measure definitions'
      : 'Equivalent SQL and measure definitions';
    b.textContent = useSQL ? 'Switch to JavaScript' : 'Switch to DuckDB SQL';
    b.disabled = false;
  }
  const loadLabel = 'Load DuckDB SQL · 9.18 MB engine';
  if (offline) {
    $('activate').hidden = true;
    $('activeMode').textContent = 'Offline · JavaScript';
    $('hint').textContent = 'The map, rankings and filters use the saved population data.';
    $('reason').textContent = 'DuckDB SQL requires HTTP or HTTPS for the browser worker. The SQL below is a preview.';
    $('costNote').hidden = true;
  } else if (typeof DecompressionStream !== 'function') {
    $('activate').hidden = true;
    $('costNote').textContent =
      'This browser cannot unpack DuckDB. The JavaScript map and its filters remain available.';
    $('reason').textContent =
      'Use a browser with gzip stream support to run the SQL examples.';
  }
  $('activate').textContent = loadLabel;
  $('activate').onclick = async () => {
    const b = $('activate');
    b.disabled = true;
    b.textContent = 'Starting SQL…';
    try {
      if (readyQuery) {
        await switchMode(!run);
        return;
      }
      update({ phase: 'Loading the SQL client' });
      // Only this explicit action imports the database client.
      const { connect } = await import('./query.js');
      const db = await connect(update);
      const check = await db.query(
        'SELECT code, yr, residents FROM observations ORDER BY code, yr',
      );
      const match = new Map(places.map((r) => [r.code, r]));
      if (
        check.length !== 1600 ||
        check.some((r) => match.get(r.code)?.['y' + r.yr] !== r.residents)
      )
        throw Error('Snapshots differ');
      // draw() passes this function to calculate.js instead of using local.js.
      readyQuery = db.query;
      await switchMode(true);
      $('meter').hidden = true;
    } catch (e) {
      console.warn(e);
      run = null;
      readyQuery = null;
      refresh();
      b.disabled = false;
      b.textContent = 'Retry SQL';
      $('meter').hidden = true;
      $('message').textContent =
        'SQL could not start. All filters still work in JavaScript mode.';
    }
  };
  try {
    if (offline) {
      // file:// cannot fetch JSON in most browsers. Use the same records as classic scripts.
      await Promise.all(['map', 'rows'].map(name => new Promise((resolve, reject) => {
        const file = document.createElement('script');
        file.src = 'source/' + name + '.js';
        file.onload = resolve;
        file.onerror = reject;
        document.head.append(file);
      })));
      shape = window.lessonMap;
      places = window.lessonRows;
    } else {
      const requests = await Promise.all(
        ['map', 'rows'].map((name) => fetch('./data/' + name + '.json')),
      );
      if (requests.some((r) => !r.ok)) throw Error('Missing data');
      const sizes = requests.map((r) => Number(r.headers.get('content-length')));
      const known = requests.every(
        (r, i) => sizes[i] > 0 && !r.headers.get('content-encoding'),
      );
      let totalBytes = 0;
      for (const size of sizes) totalBytes += size;
      const bar = document.createElement('progress'),
        label = document.createElement('div');
      bar.setAttribute('aria-label', 'Map and data download');
      bar.style.width = '100%';
      $('status').replaceChildren(label, bar);
      const start = performance.now();
      let received = 0;
      function showTransfer() {
        label.textContent =
          'Loading map and observations · ' + Math.round(received / 1000) + ' KB';
        if (!known) return;
        bar.max = totalBytes;
        bar.value = received;
        const elapsed = (performance.now() - start) / 1000;
        if (received && elapsed > 0.5 && received < totalBytes) {
          label.textContent +=
            ' · about ' + Math.ceil((elapsed * (totalBytes - received)) / received) + ' s left';
        }
      }
      showTransfer();
      [shape, places] = await Promise.all(
        requests.map(async (response) => {
          const reader = response.body.getReader(),
            chunks = [];
          while (true) {
            const part = await reader.read();
            if (part.done) break;
            chunks.push(part.value);
            received += part.value.byteLength;
            showTransfer();
          }
          return JSON.parse(await new Blob(chunks).text());
        }),
      );
    }
    places.sort((a, b) => a.municipality.localeCompare(b.municipality));
    if (places.length !== 100 || places.some((r) => !shape.paths[r.code]))
      throw Error('Map and observations differ');
    options(
      'year',
      Array.from({ length: 15 }, (_, i) => [String(2026 - i), 2026 - i]),
    );
    const names = new Set();
    for (const place of places) names.add(place.canton);
    const choices = [['', 'All cantons']];
    for (const canton of Array.from(names).sort()) choices.push([canton, canton]);
    options('region', choices);
    window.onhashchange = () => reset(location.hash.slice(1));
    window.onhashchange();
  } catch (e) {
    console.error(e);
    $('status').innerHTML =
      'Unable to load the map data. Check the static files or <a href="compare-parquet.html">open the lighter report</a>.';
  }

  // Run only the dashboard's own filter-bound SQL. The parent supplies a name,
  // never a statement. Reuse the verified connection without changing the map.
  window.runLesson = async (name) => {
    if (!run) throw Error('Load DuckDB SQL on the map first.');
    const index = ['rankSQL', 'trendSQL', 'leadersSQL'].indexOf(name);
    if (index < 0) throw Error('Choose a live query.');
    return run(currentSQL[name]);
  };
}
initialisePopulationMap();
