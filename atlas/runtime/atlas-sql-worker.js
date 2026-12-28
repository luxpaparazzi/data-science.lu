importScripts("sql-wasm.js");

const ready = Promise.all([
  initSqlJs({ locateFile: (file) => new URL(file, self.location.href).href }),
  import("./atlas-sql-runtime.js"),
]);
ready.then(() => self.postMessage({ type: "ready" }), (error) =>
  self.postMessage({ type: "startup-error", error: String(error) }));

const databases = new Map();

self.onmessage = async ({ data: { setup, code, database } }) => {
  try {
    const [SQL, { executeSql, isSampleDatabasePath }] = await ready;
    if (!isSampleDatabasePath(database)) throw new Error("Invalid sample database path");
    if (!databases.has(database)) {
      const response = await fetch(new URL(`/${database}`, self.location.origin));
      if (!response.ok) throw new Error(`Could not load ${database}: HTTP ${response.status}`);
      databases.set(database, new Uint8Array(await response.arrayBuffer()));
    }
    self.postMessage(executeSql(SQL, setup, code, databases.get(database)));
  } catch (error) {
    self.postMessage({ tables: [], error: `SQLite could not start: ${error.message || error}` });
  }
};
