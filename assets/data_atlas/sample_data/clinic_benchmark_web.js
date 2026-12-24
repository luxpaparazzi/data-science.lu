const $ = id => document.getElementById(id);

function plot(action, rows) {
  const title = action === 'Drill' ? ['Visit ID', 'Minutes'] : [action === 'Open' ? 'Clinic' :
    'Month', 'Visits', 'Mean (min)'];
  const chart = $('chart');
  chart.replaceChildren();
  const header = chart.createTHead().insertRow();
  for (const label of [...title, 'Wait']) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    header.append(th);
  }
  const body = chart.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
    const bar = document.createElement('progress');
    bar.max = 50;
    bar.value = values[values.length - 1];
    bar.setAttribute('aria-label', 'Mean minutes');
    row.insertCell().append(bar);
  }
}
const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
async function measure(value, action, mode) {
  if (document.hidden) throw Error('Keep this tab visible. Reload and retry.');
  const start = performance.now();
  const r = await fetch('/run/' + value + '/' + action + '/' + mode, {
    cache: 'no-store'
  });
  if (!r.ok) throw Error('Please use one tab. Reload and restart.');
  const rows = await r.json();
  plot(action, rows);
  await frame();
  await frame();
  const duration = performance.now() - start;
  $('progress').value++;
  return [duration.toFixed(3), JSON.stringify(rows)];
}
$('run').onclick = async () => {
  $('run').disabled = true;
  const lines = ['source,action,run,no_cache_ms,cached_ms'];
  const reference = new Map();
  try {
    const response = await fetch('/order.json');
    if (!response.ok) throw Error('The benchmark order is unavailable.');
    const order = await response.json();
    for (const [run, name, value] of order) {
      for (const action of ['Open', 'Filter', 'Drill']) {
        $('heading').textContent = name + ' · ' + action;
        $('status').textContent = 'Round ' + run + ' of 5 · ' + name + ' · ' + action;
        await frame();
        const [miss, a] = await measure(value, action, 'query');
        const [hit, b] = await measure(value, action, 'cached');
        if (a !== b || (reference.has(action) && reference.get(action) !== a))
          throw Error('The sources returned different rows.');
        reference.set(action, a);
        lines.push([name, action, run, miss, hit].join(','));
      }
    }
    $('save').href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], {
      type: 'text/csv'
    }));
    $('save').download = 'clinic_browser_results.csv';
    $('save').hidden = false;
    $('status').textContent = 'Complete. All 180 responses agree with their reference results.';
  } catch (e) {
    $('status').textContent = e.message;
  }
};
