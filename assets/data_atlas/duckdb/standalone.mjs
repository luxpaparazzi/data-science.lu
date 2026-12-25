// Adapter for this ZIP's HTTP reader only. The sitebuilder owns its hosted loader.
import * as duck from '../Demo-Luxembourg-Population/vendor/duckdb.js';
import {engineURL} from '../Demo-Luxembourg-Population/load-engine.js';
import {createRunner} from './atlas-files.mjs';
export async function start() {
  const root = new URL('../',import.meta.url);
  const vendor = new URL('Demo-Luxembourg-Population/vendor/',root);
  const engine = await engineURL(()=>{});
  const worker = new Worker(new URL('duckdb-browser-mvp.worker.js',vendor));
  const db = new duck.AsyncDuckDB(new duck.VoidLogger(),worker);
  try {
    await db.instantiate(engine.url);
    const con = await db.connect();
    const repo = new URL('extensions',vendor).href.replaceAll("'", "''");
    await con.query("SET custom_extension_repository='" + repo + "'");
    await con.query('LOAD parquet');
    return {run:createRunner(db,con,root), stop:()=>worker.terminate()};
  } catch (error) {
    worker.terminate();
    throw error;
  } finally { URL.revokeObjectURL(engine.url); }
}
