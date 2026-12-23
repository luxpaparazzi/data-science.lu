function clock() {
  return performance.now();
}

// Each benchmark keeps an odd number of measured trials.
function median(times, engine) {
  const values = [];
  for (const trial of times) values.push(trial[engine]);
  function ascending(first, second) {
    return first - second;
  }
  values.sort(ascending);
  return values[Math.floor(values.length / 2)];
}
const sqlSetup = (n) => `CREATE OR REPLACE TABLE events AS
 SELECT (a%100)::INTEGER AS area, (b%12)::INTEGER AS mon,
 ((b*137+23)%550003)::INTEGER AS person,
 ((a*1171+b*167)%86400)::INTEGER AS seconds
 FROM (SELECT a, (a*69621+31)%2147483647 AS b FROM
 (SELECT (i*48271+17)%2147483647 AS a FROM range(${n}) t(i)))`;
export function sqlText(kind, end) {
  if (kind === 'population')
    return `SELECT canton AS k, sum(residents)::DOUBLE AS v FROM observations WHERE yr=${end} GROUP BY canton ORDER BY canton`;
  const agg = {
    sum: 'sum(seconds)',
    distinct: 'count(DISTINCT person)',
    p90: 'quantile_disc(seconds,0.9)',
  }[kind];
  return `SELECT area AS k, ${agg}::DOUBLE AS v FROM events WHERE mon<${end} GROUP BY area ORDER BY area`;
}
export async function measure(sizes, show, drillSizes = []) {
  const result = { browser: navigator.userAgent, cases: [], prep: [] };
  const start = clock();
  const w = new Worker('./analysis-worker.js');
  function js(kind, end, input) {
    return new Promise((ok, fail) => {
      w.onmessage = (e) => ok(e.data);
      w.onerror = fail;
      w.postMessage({ kind, end, input });
    });
  }
  try {
    const rows = await (await fetch('data/rows.json')).json();
    await js('seed', 0, rows);
    result.jsBoot = clock() - start;
    const boot = clock();
    const { connect } = await import('./query.js');
    const db = await connect((x) => show(x.phase, result));
    result.dbBoot = clock() - boot;
    result.saved = db.saved;
    async function bench(n, kind) {
      const times = [];
      for (let i = -2; i < 7; i++) {
        const end = kind === 'population' ? 2026 - ((i + 7) % 7) : 12 - ((i + 7) % 7);
        // Alternate which engine runs first. Exclude the two warm-up runs.
        function runJavaScript() {
          return js(kind, end);
        }
        async function runSQL() {
          const rows = await db.query(sqlText(kind, end));
          const pairs = [];
          for (const row of rows) pairs.push([row.k, row.v]);
          return pairs;
        }
        const op = [runJavaScript, runSQL];
        const answer = [],
          ms = [];
        for (const side of i % 2 ? [1, 0] : [0, 1]) {
          const t = clock();
          answer[side] = await op[side]();
          ms[side] = clock() - t;
        }
        if (JSON.stringify(answer[0]) !== JSON.stringify(answer[1]))
          throw Error(
            'Different results ' +
              kind +
              ' ' +
              end +
              ' ' +
              JSON.stringify(answer.map((a) => a.slice(0, 4))),
          );
        if (i >= 0) times.push({ end, js: ms[0], db: ms[1] });
      }
      result.cases.push({
        n,
        kind,
        times,
        js: median(times, 'js'),
        db: median(times, 'db'),
      });
      show(kind + ' · ' + n, result);
    }
    await bench(1600, 'population');
    for (const n of sizes) {
      show('Preparing ' + n, result);
      const a = clock();
      await js('prepare', n);
      const b = clock();
      await db.query(sqlSetup(n));
      const c = clock();
      result.prep.push({ n, js: b - a, db: c - b });
      for (const kind of ['sum', 'distinct', 'p90']) await bench(n, kind);
    }
    for (const n of drillSizes) {
      show('Building ordered history · ' + n, result);
      const a = clock();
      await js('ordered', n);
      const b = clock();
      await db.query(`CREATE OR REPLACE TABLE history AS
     SELECT floor(i*31536000.0/${n})::INTEGER AS stamp,
     (((i*48271+17)%2147483647)%86400)::INTEGER AS duration
     FROM range(${n}) t(i)`);
      result.prep.push({ n, kind: 'day', js: b - a, db: clock() - b });
      const times = [];
      for (let i = -2; i < 9; i++) {
        const end = [36, 85, 270, 125, 31, 310, 213, 167, 240, 45, 190][i + 2];
        const ops = [
          () => js('scan', end),
          () => js('seek', end),
          async () => {
            const [r] =
              await db.query(`SELECT count(*)::INTEGER AS n, sum(duration)::DOUBLE AS s
      FROM history WHERE stamp>=${end * 86400} AND stamp<${(end + 1) * 86400}`);
            return [r.n, r.s];
          },
        ];
        const answers = [],
          ms = [];
        for (let k = 0; k < 3; k++) {
          const side = (k + i + 3) % 3,
            t = clock();
          answers[side] = await ops[side]();
          ms[side] = clock() - t;
        }
        if (
          JSON.stringify(answers[0]) !== JSON.stringify(answers[1]) ||
          JSON.stringify(answers[0]) !== JSON.stringify(answers[2])
        )
          throw Error('Day mismatch ' + JSON.stringify(answers));
        if (i >= 0) times.push({ end, js: ms[0], seek: ms[1], db: ms[2] });
      }
      result.cases.push({
        n,
        kind: 'day',
        times,
        js: median(times, 'js'),
        db: median(times, 'db'),
        seek: median(times, 'seek'),
      });
      show('day · ' + n, result);
    }
    return result;
  } finally {
    w.terminate();
  }
}
