import test from "node:test";
import assert from "node:assert/strict";
import initSqlJs from "sql.js";
import { readFile } from "node:fs/promises";
import { sqlSetup } from "../archive/atlas-sql-data.js";
import { sqliteCode } from "../archive/atlas-sql-code.js";
import { executeSql } from "./runtime/atlas-sql-runtime.js";
import { atlasPages } from "./runtime/atlas-catalog-deltas.js";

const SQL = await initSqlJs();

test("catalogue queries run repeatedly against fresh supplied databases", async () => {
  const catalogue = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
  const databases = new Map();
  for (const page of atlasPages(catalogue)) {
    for (const example of page.examples || []) {
      if (example.language !== "SQL") continue;
      assert.match(example.database, /^sample_data\/[a-z0-9_]+\.sqlite$/);
      if (!databases.has(example.database)) {
        databases.set(example.database, await readFile(`assets/data_atlas/${example.database}`));
      }
      const database = databases.get(example.database);
      const first = executeSql(SQL, "", example.code, database);
      assert.equal(first.error, undefined, `${page.name}: ${example.title}: ${first.error}`);
      const second = executeSql(SQL, "", example.code, database);
      assert.equal(second.error, undefined, `${page.name}: ${example.title}: ${second.error}`);
      if (!/\brandom\s*\(/i.test(example.code)) {
        assert.deepEqual(second, first, `${page.name}: ${example.title}`);
      } else {
        assert.deepEqual(second.tables.map((table) => table.columns), first.tables.map((table) => table.columns));
      }
      assert.ok(first.tables.length, `${page.name}: ${example.title} has no result table`);
    }
  }
});

test("updated catalogue statistics produce the expected sample results", async () => {
  const catalogue = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
  const expected = new Map([
    ["Apply training statistics to held-out rows", [[5, 0], [6, -0.991], [7, 1.103]]],
    ["Mean, median, variance and standard deviation", [[4, 2.828, 8, 3.5]]],
    ["Sample covariance and Pearson correlation", [[9.8, 0.957]]],
    ["Estimate standard errors for a mean and a binary proportion", [[1.1547, 0.2041]]],
  ]);
  let checked = 0;
  for (const page of atlasPages(catalogue)) {
    for (const example of page.examples || []) {
      if (example.language !== "SQL" || !expected.has(example.title)) continue;
      const database = await readFile(`assets/data_atlas/${example.database}`);
      const result = executeSql(SQL, "", example.code, database);
      assert.equal(result.error, undefined);
      assert.deepEqual(result.tables[0].values, expected.get(example.title));
      checked++;
    }
  }
  assert.equal(checked, expected.size);
});

test("archived fictional data supports joins, aggregates and history", () => {
  const result = executeSql(SQL, sqlSetup, `
    SELECT c.CustomerID, COUNT(o.OrderID) AS orders
    FROM Customer c LEFT JOIN Orders o ON c.CustomerID = o.CustomerID
    GROUP BY c.CustomerID ORDER BY c.CustomerID;
    SELECT CustomerKey FROM DimCustomer
    WHERE CustomerID = 42 AND ValidFrom <= '2026-01-01'
      AND (ValidTo > '2026-01-01' OR ValidTo IS NULL);
  `);
  assert.deepEqual(result.tables.map((table) => table.values), [[[42, 2], [43, 1], [44, 0]], [[101]]]);
});

test("each run starts fresh, honors edited archived data and reports SQL errors", () => {
  const setup = `${sqlSetup}\nINSERT INTO customers VALUES (45,'West');`;
  assert.deepEqual(executeSql(SQL, setup, "SELECT COUNT(*) FROM customers;").tables[0].values, [[4]]);
  assert.deepEqual(executeSql(SQL, sqlSetup, "SELECT COUNT(*) FROM customers;").tables[0].values, [[3]]);
  assert.match(executeSql(SQL, sqlSetup, "SELECT missing_column FROM customers;").error, /missing_column/);
});

test("empty queries retain their columns alongside other result sets", () => {
  const result = executeSql(SQL, sqlSetup, "SELECT id FROM customers WHERE id = 0; SELECT COUNT(*) AS n FROM customers;");
  assert.deepEqual(result.tables, [
    { columns: ["id"], values: [] },
    { columns: ["n"], values: [[3]] },
  ]);
});

test("large result sets are capped and clearly marked", () => {
  const result = executeSql(SQL, sqlSetup, `
    WITH RECURSIVE numbers(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM numbers WHERE n < 1100)
    SELECT n FROM numbers;
  `);
  assert.equal(result.tables[0].values.length, 1000);
  assert.equal(result.tables[0].truncated, true);
});

test("archived SQLite adaptations keep sample statistics and date comparisons meaningful", () => {
  const statistics = executeSql(SQL, sqlSetup, sqliteCode("Mean, median, variance and standard deviation", ""));
  assert.equal(statistics.tables[0].values[0][0], 5.4);
  assert.equal(statistics.tables[0].values[0][3], 5);
  assert.ok(Math.abs(statistics.tables[0].values[0][2] - 7.3) < 1e-10);
  const time = executeSql(SQL, sqlSetup, sqliteCode("Month, quarter and previous-year comparison", ""));
  assert.deepEqual(time.tables.map((table) => table.values), [[[64, 64]], [[140]]]);
});

test("archived cleaning example distinguishes invalid numbers from implausible ages", () => {
  const result = executeSql(SQL, sqlSetup, sqliteCode("Data cleaning — type conversion, duplicates and invalid ages", ""));
  assert.deepEqual(result.tables[0].values.filter((row) => row[0] >= 99), [
    [99, -4, 1], [100, null, 1], [101, 130, 1],
  ]);
});
