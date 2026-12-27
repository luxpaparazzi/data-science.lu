// Exercise the selector independently of the DOM against published Python values.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {selectMapData} = require('./density-view.js');
let comparisons = 0;
for (const ds of [false, true]) {
  const page = fs.readFileSync(path.join(__dirname, ds ? 'ds' : '', 'present.html'), 'utf8');
  const data = JSON.parse(page.split('id="density-data">')[1].split('</script>')[0]);
  const index = new Map(data.rows.map(row => [row.code, row]));
  const focus = index.get('0204');
  const raw = {...data, published: null};
  for (const [year, table] of Object.entries(data.published.years)) {
    const metrics = Object.keys(table.measures);
    if (ds) metrics.push('error');
    for (const metric of metrics) {
      const models = metric === 'error' ? Object.keys(data.models) : ['average'];
      for (const model of models) {
        for (const low of [false, true]) {
          const args = [index, focus, Number(year), metric, model, low];
          const live = selectMapData(raw, ...args);
          const baked = selectMapData(data, ...args);
          assert.deepEqual(live.ordered.map(r => r.code), baked.ordered.map(r => r.code));
          for (const row of data.rows) {
            assert(Math.abs(live.get(row) - baked.get(row)) < 1e-8, metric);
            comparisons++;
          }
          if (ds) assert(Math.abs(live.mae - baked.mae) < 1e-9);
        }
      }
    }
  }
}
console.log('Verified', comparisons, 'map values and positions in both sort directions.');
