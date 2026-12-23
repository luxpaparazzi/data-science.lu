import * as duckdb from './vendor/duckdb.js';
import { engineURL } from './load-engine.js';
export async function connect(update) {
  // Download only after the visitor requests SQL.
  const engine = await engineURL(update);
  update({ phase: 'Starting DuckDB in the browser' });
  const worker = new Worker(
    new URL('./vendor/duckdb-browser-mvp.worker.js', import.meta.url),
  );
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
  try {
    try {
      await db.instantiate(engine.url);
    } finally {
      URL.revokeObjectURL(engine.url);
    }
    update({ phase: 'Loading the Parquet extension' });
    const con = await db.connect();
    const repo = new URL('./vendor/extensions', import.meta.url).href.replaceAll("'", "''");
    await con.query("SET custom_extension_repository='" + repo + "'");
    await con.query('LOAD parquet');
    update({ phase: 'Preparing 1,600 observations' });
    // Register local bytes with DuckDB inside the browser.
    const file = await fetch('./data/population.parquet');
    if (!file.ok) throw Error('Missing population extract');
    await db.registerFileBuffer(
      'population.parquet',
      new Uint8Array(await file.arrayBuffer()),
    );
    await con.query(
      "CREATE TABLE wide AS SELECT * FROM read_parquet('population.parquet')",
    );
    // Turn 100 wide records into one row per municipality per year.
    const selects = [];
    for (let year = 2011; year <= 2026; year++) {
      const annualRows = `SELECT code, municipality, canton,
      ${year} AS yr, y${year} AS residents FROM wide`;
      selects.push(annualRows);
    }
    await con.query('CREATE TABLE observations AS ' + selects.join(' UNION ALL '));
    // Each call from calculate.js runs one of the displayed SQL statements.
    async function query(sql) {
      const table = await con.query(sql);
      const records = [];
      for (const row of table.toArray()) {
        records.push(row.toJSON());
      }
      return records;
    }
    return { query, saved: engine.saved };
  } catch (error) {
    worker.terminate();
    throw error;
  }
}
