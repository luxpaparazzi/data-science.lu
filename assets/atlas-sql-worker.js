importScripts("sql-wasm.js");

const ready = Promise.all([
  initSqlJs({ locateFile: (file) => new URL(file, self.location.href).href }),
  import("./atlas-sql-runtime.js"),
]);

self.onmessage = async ({ data: { setup, code } }) => {
  try {
    const [SQL, { executeSql }] = await ready;
    self.postMessage(executeSql(SQL, setup, code));
  } catch (error) {
    self.postMessage({ tables: [], error: `SQLite could not start: ${error.message || error}` });
  }
};
