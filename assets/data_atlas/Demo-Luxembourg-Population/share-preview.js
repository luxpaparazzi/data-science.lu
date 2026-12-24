const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('en-GB');
const rows = window.lessonRows;
const national = measure(rows, 2026);
$('pop').textContent = fmt(national.pop);
$('gain').textContent = '+' + fmt(national.change);
$('rate').textContent = '+' + national.growth.toFixed(2) + '%';
const tokenTags = {
  const: 'em',
  return: 'em',
  function: 'em',
  total: 'i',
  measure: 'i',
  100: 'u',
};
for (const part of measure
  .toString()
  .split(/\b(100|total|measure|function|const|return)\b/)) {
  if (Object.hasOwn(tokenTags, part)) {
    const token = document.createElement(tokenTags[part]);
    token.textContent = part;
    $('snippet').append(token);
  } else $('snippet').append(part);
}
for (let year = 2011; year <= 2026; year++) {
  const bar = document.createElement('i');
  bar.style.height = (100 * total(rows, year)) / national.pop + '%';
  $('trend').append(bar);
}
const ranked = [];
for (const place of rows) {
  const metrics = measure([place], 2026);
  ranked.push([place.municipality, metrics.change]);
}
function largestGainFirst(left, right) {
  return right[1] - left[1];
}
ranked.sort(largestGainFirst);
for (const [town, change] of ranked.slice(0, 5)) {
  const row = document.createElement('div');
  const value = document.createElement('b');
  value.textContent = '+' + fmt(change);
  row.append(document.createElement('span'), document.createElement('i'), value);
  row.firstChild.textContent = town;
  row.children[1].style.width = (change / ranked[0][1]) * 100 + '%';
  $('ranking').append(row);
}
const gains = ranked.filter((r) => r[1] > 0).length;
const losses = ranked.filter((r) => r[1] < 0).length;
$('finding').textContent =
  '2025–2026 · ' +
  gains +
  ' municipalities gained residents, ' +
  losses +
  ' lost residents.';
