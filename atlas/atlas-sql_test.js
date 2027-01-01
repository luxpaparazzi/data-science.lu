import test from "node:test";
import assert from "node:assert/strict";
import initSqlJs from "sql.js";
import { readFile } from "node:fs/promises";
import { sqlSetup } from "./test-fixtures/atlas-sql-data.js";
import { sqliteCode } from "./test-fixtures/atlas-sql-code.js";
import { executeSql, isSampleDatabasePath } from "./runtime/atlas-sql-runtime.js";
import { atlasPages } from "./runtime/atlas-catalog-deltas.js";
import { readCatalogue } from "./catalogue.js";

const SQL = await initSqlJs();

test("example toolbar keeps interpretations and runtime hints with saved and live results", async () => {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const controller = await readFile("atlas/runtime/atlas-examples.js", "utf8");
    const split = await readFile("atlas/runtime/split-view.js", "utf8");
    await page.route("https://atlas.invalid/atlas-examples.js", (route) =>
      route.fulfill({ contentType: "text/javascript", body: controller }));
    await page.setContent(`<div class="atlas-view"><div id="content">
      <div><div class="snippet" data-browser-runnable="true" data-runtime-size="12">
        <div class="codehead"><b>Python sample</b><button class="copycode" data-code="0">Copy</button></div>
        <pre><code>print(1)</code></pre><div class="savedOutput"><pre>saved</pre></div>
        </div><p class="interpretation">Python interpretation</p></div>
      <div><div class="snippet"><div class="codehead"><b>Listing</b>
        <button class="copycode" data-code="1">Copy</button></div><pre><code>text</code></pre>
        <pre class="registration-check"><code>SELECT COUNT(*) FROM registered_data;</code></pre>
        <div class="atlas-example-result"><div class="savedOutput"><pre>listing saved</pre></div>
        <p class="interpretation">Listing interpretation</p></div></div></div>
      <div><div class="snippet"><div class="codehead"><b>Local</b>
        <button class="copycode" data-code="2">Copy</button></div><pre><code>local</code></pre></div>
        <p class="interpretation">Local requirements</p></div>
      <div><div class="snippet" data-browser-runnable="true" data-runtime-size="12">
        <div class="codehead"><b>Second Python</b><button class="copycode" data-code="3">Copy</button></div>
        <pre><code>print(3)</code></pre><div class="savedOutput"><pre>second saved</pre></div></div></div>
      <div><div class="snippet" data-runtime-size="20">
        <div class="codehead"><b>Registration</b><button class="copycode" data-code="4">Copy</button></div>
        <pre><code>registerFile()</code></pre><pre class="registration-check"><code>SELECT COUNT(*) FROM registered_data;</code></pre>
        <div class="atlas-example-result"><div class="savedOutput"><pre>saved rows</pre></div>
        <p class="interpretation">Registration interpretation</p></div></div></div>
    </div></div>`);
    await page.addStyleTag({ content: await readFile("atlas/runtime/split-view.css", "utf8") });
    await page.addStyleTag({ content: await readFile("atlas/runtime/atlas-presentation.css", "utf8") });
    await page.addStyleTag({ content: await readFile("atlas/runtime/atlas-example-styles.css", "utf8") });
    await page.evaluate(() => {
      window.Worker = class {
        constructor(url) { this.url = String(url); }
        postMessage() {
          if (!this.url.includes("python-worker")) return;
          setTimeout(() => {
            if (window.failNextRun) {
              window.failNextRun = false;
              this.onmessage({ data: { type: "startup-error", error: "test failure" } });
              return;
            }
            this.onmessage({ data: { type: "ready" } });
            this.onmessage({ data: { type: "packages", packages: ["pandas"] } });
            this.onmessage({ data: { stdout: ["live"], stderr: [], value: "", figures: [] } });
          }, 10);
        }
        terminate() {}
      };
    });
    await page.addScriptTag({ content: split });
    await page.addScriptTag({ url: "https://atlas.invalid/atlas-examples.js" });
    await page.evaluate(() => {
      const examples = [
        { language: "Python", title: "Python sample", code: "print(1)", browser_runnable: true,
          required_packages: ["pandas"], interpretation: "Python interpretation" },
        { language: "Text", title: "Listing", code: "text", interpretation: "Listing interpretation" },
        { language: "Text", title: "Local", code: "local", requirements: "Local requirements" },
        { language: "Python", title: "Second Python", code: "print(3)", browser_runnable: true,
          required_packages: ["numpy"] },
        { language: "JavaScript", title: "Registration", id: "duckdb-registration",
          runner: "duckdb-register-csv", browser_runnable: true, code: "registerFile()",
          registration_check: "SELECT COUNT(*) FROM registered_data;", interpretation: "Registration interpretation" },
      ];
      window.createAtlasExamplesController(document)(document,
        (copy) => examples[Number(copy.dataset.code)], { results: {} }, { results: {} });
    });
    const python = page.locator(".snippet").first();
    const pane = python.locator(".paneOutput");
    const run = python.getByRole("button", { name: "Run Python example: Python sample" });
    const info = python.getByRole("button", { name: "Example information" });
    assert.match(await pane.innerText(), /saved[\s\S]*Python interpretation/);
    assert.match(await python.locator(".atlas-run-tooltip").innerText(), /Python: 12 MB; Packages: pandas/);
    assert.equal(await run.evaluate((node) => getComputedStyle(node).backgroundColor), "rgb(0, 110, 100)");
    assert.equal(await run.innerText(), "Run");
    assert.equal(await info.count(), 1);
    const toggle = python.locator(".views > button").first();
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    await toggle.click();
    await run.click();
    await page.waitForFunction(() => document.querySelector(".paneOutput")?.textContent.includes("live"));
    assert.match(await pane.innerText(), /live[\s\S]*Python interpretation/);
    assert.equal(await run.getAttribute("aria-describedby"), null);
    assert.equal(await info.count(), 1);
    assert.equal(await python.locator(".atlas-run-hint").getAttribute("data-pending"), null);
    const second = page.locator(".snippet").nth(3);
    assert.match(await second.locator(".atlas-run-tooltip").textContent(), /Downloads on first Run: Packages: numpy$/);
    await python.locator("textarea.atlas-code-editor").fill("print(2)");
    await python.getByRole("button", { name: "Reset example" }).click();
    assert.match(await pane.innerText(), /saved[\s\S]*Python interpretation/);
    await page.evaluate(() => { window.failNextRun = true; });
    await run.click();
    await page.waitForFunction(() => document.querySelector(".atlas-run-notice")?.textContent.includes("test failure"));
    assert.match(await pane.innerText(), /saved[\s\S]*Python interpretation/);
    assert.equal(await python.locator(".atlas-run-hint").getAttribute("data-pending"), "");
    assert.match(await second.locator(".atlas-run-tooltip").textContent(), /Python: 12 MB; Packages: numpy/);
    const listing = page.locator(".snippet").nth(1);
    assert.match(await listing.locator(".paneOutput").innerText(), /listing saved[\s\S]*Listing interpretation/);
    assert.equal(await listing.locator(".paneCode > .registration-check").innerText(), "SELECT COUNT(*) FROM registered_data;");
    const registration = page.locator(".snippet").nth(4);
    assert.equal(await registration.locator(".paneCode > .registration-check").innerText(), "SELECT COUNT(*) FROM registered_data;");
    assert.match(await registration.locator(".paneOutput").innerText(), /saved rows[\s\S]*Registration interpretation/);
    assert.notEqual(await registration.getByRole("button", { name: "Register CSV and check rows" })
      .evaluate((node) => getComputedStyle(node).backgroundColor), "rgb(0, 110, 100)");
    assert.match(await page.locator(".snippet").nth(2).locator("..").innerText(), /Local requirements/);
    assert.equal(await page.locator(".snippet").nth(2).locator(".paneOutput .interpretation").count(), 0);
    await page.setViewportSize({ width: 1280, height: 800 });
    const bar = python.locator(".atlas-bar");
    assert.equal(await bar.getAttribute("role"), "group");
    assert.deepEqual(await bar.locator("button:visible").evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-label"))),
      ["Reset example", "Copy code", "Run Python example: Python sample", "Example information",
        "Hide code", "Hide results", "Full screen"]);
    const rows = await bar.locator(":scope > b, button:visible").evaluateAll((nodes) =>
      new Set(nodes.map((node) => Math.round(node.getBoundingClientRect().top + node.offsetHeight / 2))).size);
    assert.equal(rows, 1, "desktop toolbar stays on one line");
    assert.equal(await page.locator(".snippet .codehead, .snippet a[download]:not(.exampleSources a)").count(), 0);
    assert.equal(await python.getByRole("button", { name: "Example information" }).isVisible(), true);
    await page.close();
  } finally {
    await browser.close();
  }
});

test("catalogue queries run repeatedly against fresh supplied databases", async () => {
  const catalogue = await readCatalogue();
  const databases = new Map();
  for (const page of atlasPages(catalogue)) {
    for (const example of page.examples || []) {
      if (example.language !== "SQL" || example.dialect !== "SQLite") continue;
      assert.ok(isSampleDatabasePath(example.database), `Invalid database path: ${example.database}`);
      if (!databases.has(example.database)) {
        databases.set(example.database, await readFile(`assets/data_atlas/${example.database}`));
      }
      const database = databases.get(example.database);
      const first = executeSql(SQL, example.setup || "", example.code, database);
      assert.equal(first.error, undefined, `${page.name}: ${example.title}: ${first.error}`);
      const second = executeSql(SQL, example.setup || "", example.code, database);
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

test("SQLite database paths allow nested sample data without path traversal", () => {
  for (const path of ["sample_data/studio_passes.sqlite", "sample_data/weather/weather.sqlite"]) {
    assert.ok(isSampleDatabasePath(path), path);
  }
  for (const path of ["sample_data/../weather.sqlite", "sample_data//weather.sqlite",
    "sample_data/%2e%2e/weather.sqlite", "sample_data\\weather.sqlite", "/sample_data/weather.sqlite"]) {
    assert.equal(isSampleDatabasePath(path), false, path);
  }
});

test("updated catalogue statistics produce the expected sample results", async () => {
  const catalogue = await readCatalogue();
  const expected = new Map([
    ["Check the prepared series", [[2011, 2026, 100, 1600, 16, 0, 0]]],
    ["Benchmark Contern against the country", [["Contern", 6.15, 4.83]]],
    ["Month, quarter and previous-year comparison", [[800, 1550, 7450, 7250], [900, 2450, 8350, 8250]]],
  ]);
  let checked = 0;
  for (const page of atlasPages(catalogue)) {
    for (const example of page.examples || []) {
      if (example.language !== "SQL" || !expected.has(example.title)) continue;
      const database = await readFile(`assets/data_atlas/${example.database}`);
      const result = executeSql(SQL, example.setup || "", example.code, database);
      assert.equal(result.error, undefined);
      assert.deepEqual(result.tables[0].values, expected.get(example.title));
      checked++;
    }
  }
  assert.equal(checked, expected.size);
  const grouped = atlasPages(catalogue).flatMap((page) => page.examples || [])
    .find((example) => example.id === "lu-sql-basics-5");
  assert.ok(grouped);
  const groupedResult = executeSql(SQL, grouped.setup || "", grouped.code,
    await readFile(`assets/data_atlas/${grouped.database}`));
  assert.equal(groupedResult.error, undefined);
  assert.equal(groupedResult.tables[0].values.length, 7);
  assert.ok(groupedResult.tables[0].values.every((row) => row[1] >= 8));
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

test("saved result generation retains every row", () => {
  const result = executeSql(SQL, "", `
    WITH RECURSIVE numbers(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM numbers WHERE n < 1100)
    SELECT n FROM numbers;
  `, undefined, null);
  assert.equal(result.tables[0].values.length, 1100);
  assert.equal(result.tables[0].truncated, undefined);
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
