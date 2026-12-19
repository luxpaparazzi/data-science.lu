import test from "node:test";
import assert from "node:assert/strict";
import { loadPyodide } from "pyodide";
import initSqlJs from "sql.js";
import { executePython } from "./runtime/atlas-python-runtime.js";
import { executeSql } from "./runtime/atlas-sql-runtime.js";
import { sharedPythonSetup } from "./runtime/atlas-shared-python-data.js";
import { sqlSetup } from "./runtime/atlas-sql-data.js";
import { readFile } from "node:fs/promises";

test("sample files support local, web and Parquet examples on fresh runs", async () => {
  const ready = loadPyodide();
  const files = Object.fromEntries(await Promise.all(
    ["data.csv", "data.txt", "sales.parquet"].map(async (name) =>
      [name, await readFile(`assets/data_atlas/sample_data/${name}`)]),
  ));
  const first = await executePython(ready, `import pandas as pd
from urllib.request import urlopen
local = pd.read_csv("sample_data/data.csv")
with urlopen("http://www.Data-Science.lu/sample_data/data.txt") as response:
    print("Web:", response.status, response.read().decode().splitlines()[0])
print("CSV:", len(local))
print("Parquet:", len(pd.read_parquet("sample_data/sales.parquet")))
open("sample_data/data.csv", "w").write("changed")
`, files);
  assert.equal(first.error, undefined);
  assert.deepEqual(first.stdout, ["Web: 200 Load the records", "CSV: 6", "Parquet: 6"]);
  const second = await executePython(ready,
    'import pandas as pd\nprint("CSV:", len(pd.read_csv("sample_data/data.csv")))', files);
  assert.equal(second.error, undefined);
  assert.deepEqual(second.stdout, ["CSV: 6"]);
});

test("Plotly figures are captured as real interactive output", async () => {
  const result = await executePython(loadPyodide(),
    "import plotly.express as px\npx.scatter(x=[1, 2], y=[3, 4]).show()");
  assert.equal(result.error, undefined);
  assert.deepEqual(JSON.parse(result.interactiveFigures[0]).data[0].x, [1, 2]);
});

test("Python and SQLite query the same fictional cohort records", async () => {
  const pyodide = loadPyodide();
  const setup = sharedPythonSetup("Segmentation and Cohort Analysis", "Compute cohort retention against month zero");
  const python = await executePython(pyodide, `${setup}
print(activity.groupby("cohort_month").customer_id.nunique().to_dict())`);
  assert.equal(python.error, undefined);
  assert.deepEqual(python.stdout, ["{'2026-01': 2, '2026-02': 1}"]);

  const SQL = await initSqlJs();
  const sql = executeSql(SQL, sqlSetup, `
    SELECT cohort_month, COUNT(DISTINCT customer_id)
    FROM activity GROUP BY cohort_month ORDER BY cohort_month;
  `);
  assert.deepEqual(sql.tables[0].values, [["2026-01", 2], ["2026-02", 1]]);

  const monthlySetup = sharedPythonSetup("Time Intelligence", "Year-to-date and year-over-year totals");
  const monthlyPython = await executePython(pyodide, `${monthlySetup}
import json
print(json.dumps([[day.strftime("%Y-%m-%d"), value] for day, value in zip(df.date, df.revenue)]))`);
  assert.equal(monthlyPython.error, undefined);
  const monthlySql = executeSql(SQL, sqlSetup, "SELECT month, revenue FROM monthly_sales ORDER BY month;");
  assert.deepEqual(JSON.parse(monthlyPython.stdout[0]), monthlySql.tables[0].values);
});

test("default plots are rendered compactly without shrinking their labels", async () => {
  const result = await executePython(loadPyodide(), `import matplotlib.pyplot as plt
fig, ax = plt.subplots(1, 2)
ax[0].bar(["A", "B", "C"], [8000, 10000, 0])
ax[0].set_title("Net benefit (€)")
ax[1].bar(["A", "B"], [80, 50])
ax[1].set_title("ROI (%) · C has zero cost")
fig.canvas.draw()
assert ax[0].title.get_window_extent().x1 < ax[1].title.get_window_extent().x0
plt.show()`);
  assert.equal(result.error, undefined);
  assert.equal(result.figures.length, 1);
  const png = Buffer.from(result.figures[0], "base64");
  assert.ok(png.readUInt32BE(16) <= 460);
  assert.ok(png.readUInt32BE(20) <= 300);
});
