'use strict';
const byId = (id) => document.getElementById(id);
const clinic = byId('clinic'),
  month = byId('month');
const rows = JSON.parse(byId('extract').textContent);
const names = ['', 'January', 'February', 'March', 'April', 'May'];

function sums(group) {
  // Combine waiting times before dividing so every visit has equal weight.
  let visits = 0;
  let minutes = 0;
  for (const record of group) {
    visits += record.visits;
    minutes += record.total_minutes;
  }
  return {
    visits,
    minutes,
    mean: minutes / visits
  };
}
const all = sums(rows);
const fmt = (n) => n.toLocaleString('en-GB', {
  maximumFractionDigits: 1
});

function update() {
  const c = clinic.value,
    m = Number(month.value);
  const cohort = rows.filter((r) => !c || r.clinic === c);
  const current = cohort.filter((r) => !m || r.month === m);
  const result = sums(current),
    delta = result.mean - all.mean;
  const scope = c ? 'Clinic ' + c : 'All clinics';
  byId('mean').textContent = fmt(result.mean) + ' min';
  byId('scope').textContent = scope + ' · ' + (names[m] || 'Jan–May');
  byId('visits').textContent = result.visits;
  byId('duration').textContent = fmt(result.minutes) + ' total minutes';
  byId('difference').textContent =
    (delta > 0 ? '+' : delta < 0 ? '−' : '') + fmt(Math.abs(delta)) + ' min';
  byId('guided').textContent =
    c === 'B' && !m ?
    'See B in April →' :
    c === 'B' && m === 4 ?
    'See all visits →' :
    'Explore Clinic B →';
  const means = [];
  for (let monthNumber = 1; monthNumber < names.length; monthNumber++) {
    const monthlyRows = [];
    for (const record of cohort) {
      if (record.month === monthNumber) monthlyRows.push(record);
    }
    means.push(sums(monthlyRows).mean);
  }
  byId('explanation').textContent = m ?
    c === 'B' && m === 4 ?
    'April at Clinic B averaged 38 minutes across 16 visits. Review appointment times and types before changing staffing.' :
    names[m] +
    ' averaged ' +
    fmt(result.mean) +
    ' minutes. Across all five months, ' +
    (c ? scope : 'all clinics') +
    ' averaged ' +
    fmt(sums(cohort).mean) +
    ' minutes.' :
    'April had the longest mean wait at ' +
    fmt(means[3]) +
    ' minutes. The monthly figures alone cannot explain the increase.';
  byId('heading').textContent = 'Monthly mean wait · ' + scope;
  byId('chartnote').textContent = m ?
    names[m] + ' is highlighted. Other months remain for comparison.' :
    'Average minutes per visit from January to May.';

  const desc = means.map((v, i) => names[i + 1] + ' ' + fmt(v) + ' minutes').join(', ');
  drawChart(means, m, all.mean, desc);
  byId('shown').textContent =
    current.length +
    ' of ' +
    rows.length +
    ' rows · ' +
    scope +
    ' · ' +
    (names[m] || 'January–May');
  const rowsBody = byId('records');
  rowsBody.replaceChildren();
  for (const record of current) {
    addRow(rowsBody, record.clinic, [names[record.month], record.visits,
      fmt(record.total_minutes), fmt(record.total_minutes / record.visits)]);
  }
  const footer = byId('total');
  footer.replaceChildren();
  addRow(footer, 'Selection', [result.visits, fmt(result.minutes), fmt(result.mean)], 2);
}

function addRow(parent, label, values, span = 1) {
  const row = parent.insertRow();
  const heading = document.createElement('th');
  heading.textContent = label;
  heading.scope = 'row';
  heading.colSpan = span;
  row.append(heading);
  for (const value of values) row.insertCell().textContent = value;
}

function drawChart(means, month, reference, description) {
  const chart = byId('chart');
  chart.replaceChildren();
  const y = value => 190 - value * 4;

  function add(tag, attributes, text = '') {
    const item = document.createElementNS(chart.namespaceURI, tag);
    for (const [name, value] of Object.entries(attributes)) item.setAttribute(name, value);
    item.textContent = text;
    chart.append(item);
  }
  add('desc', {
    id: 'chartdesc'
  }, description + '. Reference mean 26.5 minutes.');
  for (let tick = 0; tick <= 40; tick += 10) {
    add('path', {
      class: 'gridline',
      d: `M32 ${y(tick)} H418`
    });
    add('text', {
      class: 'tick',
      x: 23,
      y: y(tick) + 4
    }, tick);
  }
  for (const [index, value] of means.entries()) {
    const colour = month === index + 1 ? 'active' : month ? 'faded' : 'bar';
    add('rect', {
      class: colour,
      x: 49 + index * 76,
      y: y(value),
      height: 4 * value,
      width: 44,
      rx: 3
    });
  }
  for (const style of ['reference-back', 'reference']) {
    add('path', {
      class: style,
      d: `M32 ${y(reference)} H418`
    });
  }
  for (const [index, value] of means.entries()) {
    const x = 71 + index * 76;
    const selected = month === index + 1;
    const close = Math.abs(value - reference) <= 6;
    const at = close ? Math.max(y(value), y(reference)) + 23 : y(value) - 8;
    const inside = at > y(value) && (!month || selected);
    add('text', {
      class: inside ? 'value inbar' : 'value',
      x,
      y: at
    }, fmt(value));
    add('text', {
      class: selected ? 'label chosen' : 'label',
      x,
      y: 212
    }, names[index + 1].slice(0, 3));
    if (selected) add('path', {
      class: 'underline',
      d: `M${x-16} 218h32`
    });
  }
}

function select(c, m) {
  clinic.value = c;
  month.value = m;
  update();
}
clinic.onchange = month.onchange = update;
byId('reset').onclick = () => select('', '');
byId('guided').onclick = function showNextSelection() {
  if (clinic.value !== 'B' || (month.value && month.value !== '4')) select('B', '');
  else if (month.value) select('', '');
  else select('B', '4');
};
update();
