import test from "node:test";
import assert from "node:assert/strict";
import { loadPyodide } from "pyodide";
import initSqlJs from "sql.js";
import { executePython } from "./runtime/atlas-python-runtime.js";
import { executeSql } from "./runtime/atlas-sql-runtime.js";
import { sharedPythonSetup } from "./test-fixtures/atlas-shared-python-data.js";
import { sqlSetup } from "./test-fixtures/atlas-sql-data.js";
import { readFile } from "node:fs/promises";
import { sampleFileNames } from "./runtime/atlas-python-samples.js";
import { atlasPages } from "./runtime/atlas-catalog-deltas.js";
import { Worker } from "node:worker_threads";
import { readCatalogue } from "./catalogue.js";

test("declared and edited sample files are selected and validated", () => {
  const available = ["data.csv", "patient_tools.py", "data.txt", "project/config.toml", "Demo-Luxembourg-Population/data/rows.json"];
  const declared = [{ path: "sample_data/patient_tools.py", access: "local" }];
  assert.deepEqual(sampleFileNames('open("sample_data/data.csv")', declared, available), ["patient_tools.py", "data.csv"]);
  assert.deepEqual(sampleFileNames('base = "sample_data/"', [], available), available);
  assert.deepEqual(sampleFileNames("print('edited')", declared, available, true), ["patient_tools.py", "data.csv", "data.txt", "project/config.toml", "Demo-Luxembourg-Population/data/rows.json"]);
  assert.deepEqual(sampleFileNames('open("sample_data/project/config.toml")', declared, available), ["patient_tools.py", "project/config.toml"]);
  assert.throws(() => sampleFileNames("", [{ path: "sample_data/../data.csv" }], available), /Invalid sample file path/);
  assert.throws(() => sampleFileNames("", [{ path: "sample_data/project/../data.csv" }], available), /Invalid sample file path/);
  assert.throws(() => sampleFileNames("", [{ path: "sample_data/missing.csv" }], available), /not available/);
  assert.deepEqual(sampleFileNames("", [{ path: "Demo-Luxembourg-Population/data/rows.json" }], available), ["Demo-Luxembourg-Population/data/rows.json"]);
  assert.throws(() => sampleFileNames("", [{ path: "Demo-Luxembourg-Population/data/../rows.json" }], available), /Invalid sample file path/);
  assert.deepEqual(sampleFileNames('open("sample_data/new.csv", "w")', declared, available), ["patient_tools.py"]);
});

test("demo data files are staged at their declared paths", async () => {
  const worker = new Worker(new URL("./atlas-build-worker.js", import.meta.url));
  try {
    const result = await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.postMessage({
        code: 'import json\nwith open("Demo-Luxembourg-Population/data/rows.json") as file:\n    print(len(json.load(file)))',
        requiredFiles: [{ path: "Demo-Luxembourg-Population/data/rows.json", access: "local" }],
      });
    });
    assert.equal(result.error, undefined);
    assert.deepEqual(result.stdout, ["100"]);
  } finally {
    await worker.terminate();
  }
});

test("nested sample files are staged for Python examples", async () => {
  const worker = new Worker(new URL("./atlas-build-worker.js", import.meta.url));
  try {
    const result = await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.postMessage({
        code: 'import tomllib\nwith open("sample_data/patient_project/pyproject.toml", "rb") as file:\n    print(tomllib.load(file)["project"]["name"])',
        requiredFiles: [{ path: "sample_data/patient_project/pyproject.toml", access: "local" }],
      });
    });
    assert.equal(result.error, undefined);
    assert.ok(result.stdout[0]);
  } finally {
    await worker.terminate();
  }
});

test("bundled helper is staged and its declared dependencies are loaded", async () => {
  const worker = new Worker(new URL("./atlas-build-worker.js", import.meta.url));
  try {
    const result = await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.postMessage({
        code: 'import sys\nsys.path.append("sample_" + "data")\nfrom patient_tools import mean_days\nprint(mean_days([2, 4, 6]))',
        requiredFiles: [{ path: "sample_data/patient_tools.py", access: "local" }],
        requiredPackages: ["numpy"],
      });
    });
    assert.equal(result.error, undefined);
    assert.deepEqual(result.stdout, ["4.0"]);
  } finally {
    await worker.terminate();
  }
});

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

test("web import examples run against the browser sample adapter", async () => {
  const catalog = await readCatalogue();
  const examples = atlasPages(catalog).find((page) => page.id === "web_api_data_import").examples;
  const ready = loadPyodide();
  const runnable = examples.filter((entry) => entry.browser_runnable);
  assert.ok(runnable.length > 0);
  for (const example of runnable) {
    const files = Object.fromEntries(await Promise.all(example.required_files.map(async ({ path }) =>
      [path.startsWith("sample_data/") ? path.slice("sample_data/".length) : path, await readFile(`assets/data_atlas/${path}`)])));
    const result = await executePython(ready, `${example.setup}\n\n${example.code}`, files,
      example.required_files, example.required_packages);
    assert.equal(result.error, undefined, example.title);
    assert.ok(example.saved_text, `Missing expected output: ${example.title}`);
    assert.equal(result.stdout.join("\n").trim(), example.saved_text.trim(), example.title);
  }
});

test("v326 browser examples stage their files beside __file__ and match the saved output", async () => {
  const ids = ["raspberry_pi-sample-35", "iot_data_pipelines-sample-30", "iot_data_pipelines-sample-29"];
  const examples = atlasPages(await readCatalogue()).flatMap((page) => page.examples || [])
    .filter((entry) => ids.includes(entry.id));
  assert.equal(examples.length, ids.length);
  const ready = loadPyodide();
  for (const example of examples) {
    assert.equal(example.browser_runnable, true, example.id);
    const files = Object.fromEntries(await Promise.all(example.required_files.map(async ({ path }) =>
      [path.slice("sample_data/".length), await readFile(`assets/data_atlas/${path}`)])));
    const result = await executePython(ready, `${example.setup}\n\n${example.code}`, files,
      example.required_files, example.required_packages);
    assert.equal(result.error, undefined, example.id);
    assert.equal(result.stdout.join("\n").trim(), example.saved_text.trim(), example.id);
  }
});

test("the population reshape preserves keyed values in Pyodide", async () => {
  const catalog = await readCatalogue();
  const example = atlasPages(catalog).flatMap((page) => page.examples || [])
    .find((entry) => entry.id === "lu-pandas-advanced-1");
  assert.ok(example);
  const files = { "population_annual.csv": await readFile("assets/data_atlas/sample_data/population_annual.csv") };
  const result = await executePython(loadPyodide(), `${example.setup}\n\n${example.code}`, files,
    example.required_files, example.required_packages);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.stdout, ["Shapes: (100, 16) (1600, 3)", "All keyed values agree"]);
});

test("Plotly figures are captured as real interactive output", async () => {
  const result = await executePython(loadPyodide(),
    "import numpy as np\nimport plotly.express as px\npx.scatter(x=np.array([1, 2]), y=np.array([3, 4])).show()");
  assert.equal(result.error, undefined);
  assert.deepEqual(JSON.parse(result.interactiveFigures[0]).data[0].x, [1, 2]);
  assert.deepEqual(JSON.parse(result.interactiveFigures[0]).data[0].y, [3, 4]);
});

test("archived Python and SQLite examples query the same fictional cohort records", async () => {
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

test("the catalogue cleaning example flags a missing municipality-year", async () => {
  const catalogue = await readCatalogue();
  const example = atlasPages(catalogue).flatMap((page) => page.examples || [])
    .find((item) => item.id === "lu-data-cleaning-2");
  assert.ok(example);
  const result = await executePython(loadPyodide(), `import pandas as pd
df = pd.DataFrame({"code": ["A", "A", "A", "B", "B"],
                   "year": [2020, 2021, 2023, 2020, 2021],
                   "gain": [None, 1, 1, None, 1]})
${example.code}`);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.stdout, ["Missing at start: 2", "Missing later: 1"]);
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
