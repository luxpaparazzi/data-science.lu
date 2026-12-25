# Data Atlas v250.1 · DuckDB integration

The existing Tools → SQL → DuckDB topic has a new analytical database explanation, Python comparison, three interactive DuckDB-Wasm examples and a browser benchmark. Keep its existing ID and URL. The hosted pagebuilder owns module loading. The ZIP reader is an executable reference. Do not copy its page bootstrap into the hosted page.

## 1. Render the chapter in catalogue order

Use infographics.json as the only editorial source. Render duckdb.heading, lead, concept artwork, explanation and duckdb_sections in source order. The main artwork uses 1540 × 526 and the narrow version 400 × 717. Keep the introduction, diagram and comparison together. Use “Pandas” in this chapter’s visible prose. Keep imports, package names, commands, URLs and identifiers case-sensitive.

Each duckdb_sections entry contains a title, an authored body fragment and optional example_ids. Render the title as a section heading. Sanitize the trusted build-time body fragment with the site's markup allowlist, preserving paragraphs, headings, tables, classes, spans, pre, code, emphasis and internal links. Resolve #browser_analytics through the Atlas route resolver. Do not execute user HTML. Keep the explanatory tables legible in a narrow container. Use duckdb/reader.css as the scoped style reference and adapt #content to the host container.

For each example_ids list, render the referenced examples directly under its section. Keep each example's original catalogue index and ID. Do not render a second generic example list. Keep the Python and JavaScript sections separate. The SQL IDs appear in this order.

| ID | duckdb_demo | Data required | Expected values |
|---|---|---|---|
| lu-duckdb-2 | csv | sample_data/population_annual.csv | Luxembourg 213766, Esch 197314, Capellen 56562 |
| lu-duckdb-1 | parquet | Demo-Luxembourg-Population/data/population.parquet | Luxembourg 3205, Esch 2223, Capellen 1049 |
| lu-duckdb-3 | check | Both files | rows_checked 100, places 100, mismatches 0 |

After these sections, show duckdb_benchmark, the BI demonstration link, the next topic, related content, tools and external resources once. Preserve the existing DuckDB full-topic and Further Reading overview links. Include the same explanatory text in the canonical static output and hydrate in place.

## 2. Highlight and edit code

Render examples[].code and setup as the authoritative copyable strings. Use highlighted and setuphtml only when decoded text matches the source. Keep Python, nested SQL in triple quotes, JavaScript and SQL colour distinctions. Palette classes dk, ds, dn, dfn and dc mark keywords, strings, numbers, functions and comments. Keep the existing hosted editor with one scrolling layer. Update highlighting on edits, resize and reset. Copy plain text including current setup. Prevent double registration of controllers.

duckdb-python is a local Python example that uses duckdb and pandas. Keep its import and DataFrame construction in the collapsed setup. It requires a Python installation with both packages. Do not enable the Pyodide runner for it. duckdb-registration illustrates the host's async file access and must not run independently. Its variables come from the host. The three SQL examples use dialect DuckDB and runner duckdb-wasm. Route by these two fields plus duckdb_demo before any generic SQL action. Do not send them to SQLite. Do not enable unrelated examples by matching their language alone.

## 3. Connect the existing host loader

Deploy duckdb/atlas-files.mjs and both data files relative to the Atlas asset root. Use an absolute root with a trailing slash. If the site publishes sample_data separately, map that path explicitly or preserve the copy under the asset root. Resolve paths from the asset root, never from the canonical lesson permalink. Serve .mjs as JavaScript. Reuse the version-matched assets under Demo-Luxembourg-Population/vendor and the decompression rules in its SITEBUILDER.md. Avoid an external CDN or a second version of the engine.

On the first explicit Run SQL, the pagebuilder should obtain a dedicated, ready AsyncDuckDB instance and its connection, with the matching Parquet extension loaded. The dashboard query wrapper is not a raw db or con. Do not attach editable examples to a database with private data. Use one runner per instance and serialize SQL actions.

```js
// Inside the host's first-use handler after its loader has resolved db and con.
const atlasRoot = new URL('/assets/data_atlas/', location.origin);
const helper = await import(new URL('duckdb/atlas-files.mjs', atlasRoot));
const run = helper.createRunner(db, con, atlasRoot);

// Inside the Run SQL handler. Reuse run on subsequent requests.
const rows = await run(example.duckdb_demo, editor.value);
```

The helper loads only required data files and registers each once in the virtual file system. For check, submit both statements as a unit and show the final table. Keep the temporary table step. Direct mixed file scans failed in the bundled worker during testing. The editor must support multi-statement SQL. The standalone reader supplies a local HTTP adapter in duckdb/standalone.mjs. The hosted site must use its own loader instead.

Show saved_rows as “Saved result” before first use, then “Browser result” only on successful execution. Render columns and cells as text. Bound displayed rows, indicate truncation and handle empty results. Hide stale values on edits or failures. Reset only the current block. On failure allow retry, release failed workers and recreate the runner after a new engine starts. Release resources on teardown. Keep the offline saved view functional without HTTP.

## 4. Integrate the existing browser benchmark

Resolve duckdb_benchmark.path relative to the Atlas asset root. Link the full benchmark and mount the same benchmark.html in a titled, lazy disclosure, without duplicating its controls or fetching the SQL engine at page load. Deploy benchmark.html, benchmark.css and benchmark.js together with their unchanged companion scripts, worker, saved measurements and vendor tree. Preserve the BI demo’s existing benchmark links. Keep local measurements separate from the saved runs. Run locally starts the selected test, Reset / stop restores the saved measurements.

The SQL time measures the complete worker request, not just the database kernel. The local-server startup includes population data preparation for the demo. This is separate from generating synthetic histories. Use the same workload, record count, setup mode and interaction count across the chart, table and totals. Only show binary search on time-sorted ranges. Base the crossover on the selected measurements. Do not place a universal speed claim or threshold in the UI.

## 5. Acceptance checks

- Open the canonical URL directly, navigate from SQL and reload on desktop and phone. Confirm heading, table alignment, both artwork sizes, correct syntax colours and a single copy of each example.
- Confirm no runtime download on initial display. Run check first. Run the other two examples, edit the CSV filter to 2025 and expect 210561 for Luxembourg. Test repeated execution, copy and independent reset. Test a failed request and retry.
- At five million ordered events and 50 requests with full setup, the saved totals are 456.70 ms for a full scan, 2589.10 ms for SQL and 181.70 ms for binary search. Switch to binary search and verify no SQL crossover. With both engines ready, 50 SQL requests total 200.00 ms. Test the quick local benchmark and confirm result parity.
- Keep the existing publication date and single blog entry. This is a substantive same-day revision. Include normalized lesson prose, examples and benchmark interpretation in semantic review. Exclude syntax markup, styles and generated outputs. When changing the field list, migrate the previous successful baseline before comparing. Only DuckDB qualifies relative to v249. Relative to v250 this is formatting only, with no qualifying change. Compare against production before notification, hold unexpected mass changes and never force a site-wide submission.

## Numerical presentation in comparisons

Show comparable decimal measures with a consistent number of decimal places across charts, tables, labels and explanatory text. For DuckDB timings always use exactly two decimal places in milliseconds, including trailing zeros. Keep counts and years as integers. Format at display time only. Preserve raw measurements, downloaded data, executable code, source precision, calculations and thresholds. Formatting alone changes no publication date, blog entry or IndexNow eligibility.
