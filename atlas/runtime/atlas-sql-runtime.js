export function isSampleDatabasePath(path) {
  return typeof path === "string" &&
    /^sample_data\/(?:[a-z0-9_]+\/)*[a-z0-9_]+\.sqlite$/.test(path);
}

export function executeSql(SQL, setup, code, database, maxRows = 1000) {
  const db = database ? new SQL.Database(Uint8Array.from(database)) : new SQL.Database();
  try {
    db.create_function("sqrt", (value) => value === null || value < 0 ? null : Math.sqrt(value));
    db.run(setup);
    const tables = [];
    for (const statement of db.iterateStatements(code)) {
      const columns = statement.getColumnNames();
      const values = [];
      let truncated = false;
      while (statement.step()) {
        if (columns.length) {
          if (maxRows !== null && values.length === maxRows) {
            truncated = true;
            break;
          }
          values.push(statement.get());
        }
      }
      if (columns.length) tables.push(truncated ? { columns, values, truncated } : { columns, values });
    }
    return { tables, message: tables.length ? "" : "Statement completed; no result rows were returned." };
  } catch (error) {
    return { tables: [], error: String(error.message || error) };
  } finally {
    db.close();
  }
}
