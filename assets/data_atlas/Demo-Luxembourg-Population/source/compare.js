function $(id) {
  return document.getElementById(id);
}
function num(value) {
  return value.toLocaleString('en-US');
}
function sign(value) {
  if (value > 0) return '+';
  return '';
}
function pct(value) {
  return sign(value) + value.toFixed(2) + '%';
}
function delta(value) {
  return sign(value) + num(value);
}
function tone(value) {
  if (value < 0) return 'neg';
  return 'pos';
}

const years = [];
for (let year = 2011; year <= 2026; year++) years.push(year);

function options(id, values, selected) {
  const menu = $(id);
  menu.replaceChildren();
  for (const pair of values) {
    const option = new Option(pair[1], pair[0]);
    menu.add(option);
    if (pair[0] === selected) menu.value = selected;
  }
}
let data,
  visible,
  sort = 'pop',
  dir = -1;
function restore() {
  const q = new URLSearchParams(location.hash.slice(1));
  sort = Object.hasOwn(columns(), q.get('sort')) ? q.get('sort') : 'pop';
  dir = q.get('dir') === '1' ? 1 : -1;
  $('year').value = q.get('year') || '2026';
  const chosen = data.find(row => row.code === q.get('place'));
  $('cant').value = chosen ? chosen.canton : (q.get('canton') || '');
  $('rank').value = q.get('rank') === 'gain' ? 'change' : (q.get('rank') || 'change');
  draw(q.get('place') || '');
}
function selectPlace(k) {
  $('cant').value = k ? data.find((r) => r.code === k).canton : '';
  draw(k);
}
function draw(code = $('place').value) {
  const y = +$('year').value || 2026,
    c = $('cant').value,
    mode = $('rank').value || 'change';
  $('year').value = y;
  $('rank').value = mode;
  $('cant').value = c;
  const peers = selectPeers(data, c);
  const towns = [['', 'All municipalities']];
  for (const place of peers) towns.push([place.code, place.municipality]);
  options('place', towns, code);
  code = $('place').value;
  const rows = selectRows(peers, code);
  let scope = 'Luxembourg';
  if (c) scope = 'Canton of ' + c;
  if (code) scope = rows[0].municipality;
  history.replaceState(
    null,
    '',
    '#' + new URLSearchParams({ year: y, canton: c, place: code, rank: mode, sort, dir }),
  );
  if(parent!==window && location.protocol==='file:')
    parent.postMessage({type:'offline-filters',params:location.hash.slice(1)},'*');
  $('path').innerHTML =
    (c ? '<button id="country">Luxembourg</button> / ' : '') +
    (code ? '<button id="back">Canton of ' + c + '</button> / ' : '') +
    scope;
  if (c) $('country').onclick = () => selectPlace('');
  if (code) $('back').onclick = () => draw('');
  const m = measure(rows, y),
    national = measure(data, y),
    share = (m.pop / national.pop) * 100;
  const card = (title, val, sub, cls = '') =>
    '<article><small>' +
    title +
    '</small><strong class="' +
    cls +
    '">' +
    val +
    '</strong><small>' +
    sub +
    '</small></article>';
  $('kpis').innerHTML =
    card('Residents · ' + y, num(m.pop), num(m.prior) + ' in ' + (y - 1)) +
    card('Net change', delta(m.change), 'Residents in one year', tone(m.change)) +
    card(
      'Annual growth',
      pct(m.growth),
      'National ' + pct(national.growth),
      tone(m.change),
    ) +
    card(
      'National share',
      share.toFixed(2) + '%',
      rows.length === 1 ? '1 municipality' : rows.length + ' municipalities',
    );
  // Keep the chart scale consistent across the full date range.
  const values = [];
  let top = 0;
  for (const year of years) {
    const residents = total(rows, year);
    values.push(residents);
    top = Math.max(top, residents);
  }
  const read = (i) =>
    ($('readout').textContent = years[i] + ' · ' + num(values[i]) + ' residents');
  read(y - 2011);
  $('trend').replaceChildren();
  years.forEach((t, i) => {
    const b = document.createElement('button');
    b.title = t + ' · ' + num(values[i]);
    b.setAttribute('aria-label', b.title);
    b.className = y === t ? 'active' : '';
    b.innerHTML = '<i style="height:' + (100 * values[i]) / top + '%"></i>';
    b.onmouseenter = b.onfocus = () => read(i);
    b.onmouseleave = b.onblur = () => read(y - 2011);
    if (i)
      b.onclick = () => {
        $('year').value = t;
        draw();
      };
    else b.disabled = true;
    $('trend').append(b);
  });
  const stats = comparePlaces(peers, y);
  visible = selectRows(stats, code);
  // The text and ranking describe the same comparison group.
  let up = 0, down = 0, gains = 0, losses = 0;
  for (const place of stats) {
    if (place.change > 0) { up++; gains += place.change; }
    if (place.change < 0) { down++; losses -= place.change; }
  }
  const context = code
    ? scope + ' changed by ' + pct(100 * (m.pop / values[0] - 1)) +
      ' from 2011 to ' + y + '. The canton changed by ' +
      pct(measure(peers, y).growth) + ' in the last year. Across this canton, '
    : '';
  $('summary').textContent = context + up +
    (up === 1 ? ' municipality gained residents, ' : ' municipalities gained residents, ') +
    down + ' lost residents and ' + (stats.length - up - down) +
    ((stats.length - up - down) === 1 ? ' was' : ' were') + ' unchanged from ' +
    (y - 1) + ' to ' + y + '. Gains of ' + num(gains) + ' and losses of ' +
    num(losses) + ' give a net change of ' + delta(gains - losses) + '.';
  const key = mode === 'loss' ? 'change' : mode;
  const ranked = topTen(stats, mode);
  $('rankTitle').textContent = code ? 'Canton comparison' : 'Municipalities';
  $('hint').textContent =
    'Top ' +
    ranked.length +
    ' in ' +
    (c ? 'the canton of ' + c : 'the country') +
    ' · Select a bar to drill down. Ties use municipal codes.';
  let max = 1e-8;
  for (const place of ranked) max = Math.max(max, Math.abs(place[key]));
  $('ranking').innerHTML =
    ranked
      .map(
        (r) =>
          '<button data-code="' +
          r.code +
          '" aria-pressed="' +
          (code === r.code) +
          '"><span>' +
          r.municipality +
          '</span><i><em class="' +
          (r[key] < 0 ? 'down' : '') +
          '" style="width:' +
          (Math.abs(r[key]) * 100) / max +
          '%"></em></i><b>' +
          format(r, key) +
          '</b></button>',
      )
      .join('') || 'No matching municipalities for this year.';
  $('detail').textContent = 'Municipality detail · ' + visible.length;
  table();
}
function format(row, key) {
  const value = row[key];
  if (key === 'growth') return pct(value);
  if (key === 'change') return delta(value);
  if (typeof value === 'number') return num(value);
  return value;
}
function columns() {
  const year = Number($('year').value);
  return {
    municipality: 'Municipality',
    canton: 'Canton',
    prior: year - 1,
    pop: year,
    change: 'Change',
    growth: 'Growth (%)',
  };
}
function table() {
  const cols = columns();
  function compareRows(a, b) {
    if (typeof a[sort] === 'string') return dir * a[sort].localeCompare(b[sort]);
    return dir * (a[sort] - b[sort]) || a.code.localeCompare(b.code);
  }
  visible.sort(compareRows);
  let headings = '';
  for (const key of Object.keys(cols)) {
    let label = cols[key];
    if (sort === key) label += dir === 1 ? ' ↑' : ' ↓';
    headings += '<th><button data-sort="' + key + '">' + label + '</button></th>';
  }
  $('head').innerHTML = '<tr>' + headings + '</tr>';
  let body = '';
  for (const row of visible) {
    let cells = '';
    for (const key of Object.keys(cols)) {
      let value = format(row, key);
      if (key === 'municipality')
        value = '<button data-code="' + row.code + '">' + value + '</button>';
      cells += '<td>' + value + '</td>';
    }
    body += '<tr>' + cells + '</tr>';
  }
  $('body').innerHTML = body;
}
document.onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.code) {
    selectPlace(b.dataset.code);
    window.scrollTo(0, 0);
  }
  if (b.dataset.sort) {
    const k = b.dataset.sort;
    if (k === sort) dir = -dir;
    else if (typeof visible[0][k] === 'string') dir = 1;
    else dir = -1;
    sort = k;
    draw();
  }
};
$('csv').onclick = () => {
  const cols = columns();
  const lines = [Object.values(cols).join(',')];
  for (const row of visible) {
    const values = [];
    for (const key of Object.keys(cols)) {
      if (key === 'growth') values.push(row.growth.toFixed(4));
      else values.push(row[key]);
    }
    lines.push(values.join(','));
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }),
  );
  a.download = 'population-' + $('year').value + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('place').onchange = () => ($('place').value ? selectPlace($('place').value) : draw(''));
$('year').onchange = $('rank').onchange = () => draw();
$('cant').onchange = () => draw('');
$('reset').onclick = () => {
  sort = 'pop';
  dir = -1;
  history.replaceState(null, '', '#');
  restore();
};
async function start() {
  // The selected loader supplies exactly the same shape of data.
  data = await readSnapshot();
  $('status').textContent = 'REPORT_FORMAT';
  if (data.length !== 100 || total(data, 2026) !== 690959)
    throw Error('Unexpected release');
  data.sort((a, b) => a.municipality.localeCompare(b.municipality));
  // 2011 supplies the baseline for the first change in 2012.
  const reportingYears = [];
  for (let year = 2026; year >= 2012; year--) reportingYears.push([String(year), year]);
  options('year', reportingYears);
  const cantons = new Set();
  for (const place of data) cantons.add(place.canton);
  const choices = [['', 'All cantons']];
  for (const canton of Array.from(cantons).sort()) choices.push([canton, canton]);
  options('cant', choices);
  restore();
  window.onhashchange = restore;
  document.querySelector('main').hidden = false;
}
start().catch((e) => {
  $('status').textContent =
    'Could not load data. Use the offline HTML or serve the public folder over HTTP.';
  console.error(e);
});
