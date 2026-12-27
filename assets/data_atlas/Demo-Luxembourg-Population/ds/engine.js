// Only the DuckDB report includes this adapter. The report controller draws
// the same charts from these rows as it draws from the other published methods.
let run, statements;

async function sqlResults(model, period, cutoff) {
  statements = queries(model, period, cutoff);
  if (!run) {
    publishQueries();
    return null;
  }

  // The connection reuses identical SQL. A new cutoff changes only classSQL.
  const { scoreSQL, errorSQL, classSQL, profileSQL } = statements;
  const [scores, ranked, [alerts], clusters] = await Promise.all([
    run(scoreSQL), run(errorSQL), run(classSQL), run(profileSQL),
  ]);
  if (scores.length !== 7 || ranked.length !== 100 || !alerts || clusters.length !== 3)
    throw Error('Unexpected shape of the model results.');
  publishQueries();
  return { scores, ranked, alerts, clusters };
}

function publishQueries() {
  if (parent !== window)
    parent.postMessage(
      { type: 'ds-queries', active: !!run, statements },
      location.protocol === 'file:' ? '*' : location.origin,
    );
}

// The parent supplies a fixed key. It never supplies executable SQL.
function attachSQL() {
  const button = el('activate');
  // The linked map can restore the model before SQL is loaded.
  for (const m of summary.models) {
    const option = node('button', m.label);
    option.dataset.key = m.key;
    el('scores').append(option);
  }
  if (location.protocol === 'file:' || typeof DecompressionStream !== 'function') {
    button.hidden = true;
    el('message').textContent = location.protocol === 'file:'
      ? 'Open this page over HTTP or HTTPS to run SQL.'
      : 'Running SQL requires a browser that can decompress gzip streams.';
  }
  let activation;
  async function activate() {
    if (button.hidden) throw Error(el('message').textContent);
    button.disabled = true;
    button.textContent = 'Starting SQL…';
    let db;
    try {
      const { connect } = await import('../query.js');
      db = await connect((info) => {
        el('message').textContent =
          info.phase +
          (info.size ? ' · ' + Math.round((100 * info.done) / info.size) + '%' : '');
      }, true);
      await window.checkDensitySQL(db.query);
      const rows = await db.query(`SELECT code, municipality, population, gain, observed,
       predicted, residual, cluster, pc1, pc2, mean, volatility, momentum,
       outlier, declineProbability, nextAverage
FROM places`);
      if (rows.length !== 100) throw Error('Unexpected municipality count.');
      places = rows.slice();
      places.sort((a, b) => a.municipality.localeCompare(b.municipality));
      byCode = new Map(places.map((p) => [p.code, p]));
      prepareReport();
      run = db.reportQuery;
      await draw();
      el('message').textContent = 'DuckDB SQL active · Scoring saved forecasts from Parquet.';
      button.hidden = true;
      el('firstView').hidden = true;
      el('ready').hidden = false;
      return run;
    } catch (error) {
      db?.close();
      run = null;
      activation = null;
      button.disabled = false;
      button.textContent = 'Retry SQL';
      el('message').textContent = 'SQL could not start. The saved result is still available.';
      throw error;
    }
  }
  window.activateSQL = () => (activation ??= activate());
  el('activate').onclick = () => window.activateSQL().catch(console.warn);
  window.runDemoPair = async (key) => {
    const pairs = window.demoQueries.ds;
    if (typeof key !== 'string' || !Object.hasOwn(pairs, key)) throw Error('Unknown example.');
    if (!run) throw Error('Load DuckDB first.');
    return run(pairs[key]);
  };
  window.runLesson = async (key) => {
    if (!run) throw Error('Load DuckDB first.');
    if (typeof key !== 'string' || !Object.hasOwn(statements, key)) throw Error('Unknown query.');
    return run(statements[key]);
  };
}
