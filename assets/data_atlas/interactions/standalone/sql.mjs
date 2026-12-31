import * as duckdb from "../../Demo-Luxembourg-Population/vendor/duckdb.js";
import { engineURL } from "../../Demo-Luxembourg-Population/load-engine.js";
export async function connect(update, study = false) {
  // Download only after the visitor requests SQL.
  const engine = await engineURL(update);
  update({ phase: "Starting DuckDB in the browser" });
  const worker = new Worker(
    new URL(
      "../../Demo-Luxembourg-Population/vendor/duckdb-browser-mvp.worker.js",
      import.meta.url,
    ),
  );
  window.addEventListener("pagehide", () => worker.terminate(), { once: true });
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
  try {
    try {
      await db.instantiate(engine.url);
    } finally {
      URL.revokeObjectURL(engine.url);
    }
    update({ phase: "Loading the Parquet extension" });
    const con = await db.connect();
    const repo = new URL(
      "../../Demo-Luxembourg-Population/vendor/extensions",
      import.meta.url,
    ).href.replaceAll("'", "''");
    await con.query("SET custom_extension_repository='" + repo + "'");
    await con.query("LOAD parquet");
    const facts = await fetch(
      new URL(
        "../../Demo-Luxembourg-Population/data/density/facts.parquet",
        import.meta.url,
      ),
    );
    if (!facts.ok) throw Error("Missing municipal facts");
    await db.registerFileBuffer(
      "facts.parquet",
      new Uint8Array(await facts.arrayBuffer()),
    );
    await con.query(
      "CREATE TABLE municipal_facts AS SELECT * FROM read_parquet('facts.parquet')",
    );
    if (study) {
      // The DS demo scores stored predictions. It never fits a model in SQL.
      update({ phase: "Reading profiles and forecasts" });
      for (const name of ["places", "backtest"]) {
        const path = name + ".parquet";
        const data = await fetch(
          new URL(
            "../../Demo-Luxembourg-Population/ds/" + path,
            import.meta.url,
          ),
        );
        if (!data.ok) throw Error("Missing " + path);
        await db.registerFileBuffer(
          path,
          new Uint8Array(await data.arrayBuffer()),
        );
        await con.query(
          "CREATE TABLE " +
            name +
            " AS SELECT * FROM read_parquet('" +
            path +
            "')",
        );
      }
    } else {
      update({ phase: "Preparing 1,600 observations" });
      // Register local bytes with DuckDB inside the browser.
      const file = await fetch(
        new URL(
          "../../Demo-Luxembourg-Population/data/population.parquet",
          import.meta.url,
        ),
      );
      if (!file.ok) throw Error("Missing population extract");
      await db.registerFileBuffer(
        "population.parquet",
        new Uint8Array(await file.arrayBuffer()),
      );
      await con.query(
        "CREATE TABLE wide AS SELECT * FROM read_parquet('population.parquet')",
      );
      // Turn 100 wide records into one row per municipality per year.
      await con.query(`CREATE TABLE observations AS
SELECT code, municipality, canton,
       substr(year_column, 2)::INTEGER AS yr, residents
FROM (UNPIVOT wide ON
      y2011, y2012, y2013, y2014, y2015, y2016, y2017, y2018,
      y2019, y2020, y2021, y2022, y2023, y2024, y2025, y2026
      INTO NAME year_column VALUE residents)`);
    }
    // Cache the promise immediately. Simultaneous controls can request the
    // same report before its first query returns. Failed queries can be retried.
    const results = new Map();
    async function execute(sql) {
      const table = await con.query(sql);
      return table.toArray().map((row) => row.toJSON());
    }
    function reportQuery(sql) {
      if (!results.has(sql)) {
        const pending = execute(sql).catch((error) => {
          results.delete(sql);
          throw error;
        });
        results.set(sql, pending);
      }
      return results.get(sql);
    }
    // Benchmarks replace tables and time repeated requests. Never cache those.
    return {
      query: execute,
      reportQuery,
      saved: engine.saved,
      close: () => worker.terminate(),
    };
  } catch (error) {
    worker.terminate();
    throw error;
  }
}
