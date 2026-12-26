# Data Atlas v254 · Sitebuilder instructions

## v254 · Further Reading and tool references

The hosted reader previously added catalogue references to every article and generated a parent link below each card. The packaged reader added a From row and a Tools list. Use the same rules in both readers, the static generator and any cached article templates. The reference implementation is atlas-reader.js and atlas-reader.css. Keep all v253 benchmark behaviour.

1. In atlas/runtime/atlas-render-parts.js and its static equivalent, remove the per-topic branch that appends reference_url, tool.readings and feature_url. Only the full tool directory may list general product references. Main topics keep their own Tools sections. Render explicitly selected documentation from readings once, alongside the other readings. Hide empty resource columns. Keep provider names, access information, book chapters and relevant code documentation.
2. In every Further Reading article, omit the Tools table or disclosure, Tool references, Topic or From row, automatic parent link, related_lessons and related_topics lists. Never infer replacements from the directory. Keep lesson_id for ownership, navigation and validation only. Keep the existing 158 IDs, fragments and direct routes. Opening an article should reveal its External resources. Preserve examples, applications, study links outside these articles and all original readings.
3. Render the title and body, optional contextual link, product information where relevant, example or practice, and External resources. A context_link is a single explicit action at the end of the body. Link its label to target. A practice_link wraps only the first matching phrase inside practice_prompt and keeps the text unchanged. Escape each text segment and validate targets. Resolve an article to its containing page and fragment, a main topic to its canonical route. Never add a generic link footer.
4. Fifty product overviews now use product.tool_id, access, environment and optional application. Show the official product link and access once. Read the name and URL from tool_catalogue and preserve a separate Full topic link when available. Keep the Tools and technologies group. It contains learning material. directory_tool_ids is an internal reverse index for the full directory and section filters. Never render it inside an article. Combine these IDs with regular page tools.items in the directory. Avoid duplicate destinations.
5. For each nonempty group in gap.group_order, output a semantic h2.studyGroup containing only the group name. Omit counts entirely, including count spans and pseudo-elements. Keep chapter-specific headings such as Time Series Analysis & Forecasting. Use bold dark blue (#153952) on a pale blue band (#e1edf6) with a 5 px teal left border, 25 px type on desktop and 21 px at 700 px and below. Retain h3 for topic titles. Allow wrapping.
6. Rebuild static pages and the client reader together. Test direct navigation, reload and Back. Check SQL transactions and rollback, Linear programming, Network centrality, Apache Superset, DuckDB and both benchmark viewers at desktop and mobile widths. Verify the MariaDB FAQ appears only in the directory. Run quality-checks/verify-v254.py with CHROMIUM pointing to Chromium and repeat the same checks against hosted templates before release.

### Publication review for v254

All changes are resource curation, crosslinks, presentation, integration or checks. No new or substantively updated topics, changed calculations, new exercises, moved pages or deleted URLs. Preserve dates, summaries, blog, sitemap and canonical URLs. No IndexNow submission is due from this release. Preserve independent pending production changes. The print edition excludes Further Reading and is unchanged.

## v253 · Inline benchmarks and related links

Apply this to both the generated HTML and the client renderer. The reference implementation is in atlas-reader.js and atlas-reader.css. Adapt the selectors to the hosted article container. Deploy both benchmark viewers with their matching CSS, JavaScript and companion assets.

- Give each benchmark one closed native details element with class atlasBenchmark, a data-viewer path and a keyboard-accessible summary. Remove the separate launch button and repeated heading. Keep the comparison, methods and limitations visible.
- In DuckDB, resolve duckdb_benchmark.path under /assets/data_atlas/ and use id duckdb-benchmark. The summary reads “Interactive benchmark — DuckDB-Wasm vs JavaScript”.
- In Parquet and Dashboard Performance, use benchmark.viewer and id clinic-performance. In the seven related entries use benchmark_link.viewer. Use the same viewer in the publishing overview. Resolve these paths to /sample_data/clinic_benchmark.html. The summary reads “Interactive benchmark — Three million simulated visits”. Keep the methodology link and CSV downloads. Link to the DuckDB comparison in its lesson when referring to the population test.
- On first expansion only, create a titled iframe with embed=atlas in its query string. Retain the frame on collapse. Fit the frame to its content with ResizeObserver and provide a scrollable fallback. Use the saved results immediately. Only Run locally starts the SQL runtime. Preserve Reset / stop and keep the standalone viewer available to existing demo URLs.
- Route #duckdb-benchmark and #clinic-performance to the owning lesson, expand ancestors and the target, then scroll to the summary. Handle initial navigation and later fragment changes. These are also the print links on pages 359 and 379.
- Use ordinary descriptive links for navigation, source files and downloads. Show each destination once per context. Preserve different report modes and settings. Reserve buttons for actions. Keep visible keyboard focus.
- Run quality-checks/verify-v253.py with Python Playwright and CHROMIUM set to Chromium. Repeat on the hosted build at 390 and 1380 px. Check all ten panels, deep links, saved results, reopening, the quick run and reset. Run the website contract tests in the sitebuilder project.

### Release audit against v252

All 210 catalogue entries are unchanged. No new or substantively changed lessons, measurements or conclusions. No publication date, blog, sitemap lastmod, structured date or IndexNow updates arise from this work. Preserve pending changes since the last successful production deployment. Earlier release decisions below refer only to their named baselines.

## Retained v252 integration requirements

Apply these rules to all Atlas routes and translated wrappers. The catalogue remains authoritative. Deploy its matching static fragments, reader, styles, demo files and runtime adapter together.

### Contextual workflows

Remove the lesson Workflow disclosure and its repeated nine-stage list from the desktop and mobile templates. Keep the nine-stage map on Data Disciplines and The Data Science Workflow, including their accessible text and existing links. Keep the separate eight-step applied project and dashboard guide intact.

For each contextual_workflow entry, resolve its one-based stage against workflow_map.stage_definitions. Use the stage label and target, followed by application as plain text. Link to the canonical target except on the target itself. Show the rows once below the concept explanation and before examples. Put Further Reading rows inside the collection, above the articles. Stack label and text on phones. Do not generate a second list from workflow_stages, expanded or the old navigator. Hydrate static content in place.

### Bidirectional implementation links

Use implementation_guides.bi and .ds in infographics.json. The matching demo.js and demo.css drive both Luxembourg Population pages. Rebuild the atlasGuides constant from this field if the source changes. The five fragments are #analyse, #present, #compare-js, #compare-parquet and #explore. Place documentation links in #tip after the How it works explanation at initial load and every method or SQL status change. Allow wrapping. Keep links available before and after DuckDB activation. The DuckDB link opens /data-atlas/duckdb/. Preserve current filters by opening linked material in a new tab.

After the workflow rows, resolve each implementation_links page_id to its public_path plus settings for the hosted site. Use demo_path plus settings inside the ZIP. Keep both demo variants clearly labelled and deduplicate only exact page and settings matches. Preserve exercise-specific URLs. Test all 32 pairs across both directions and all ten method views, including a direct load, method switch and SQL activation. Do not start a worker when following a theory link.

### Quiet dates and title focus

Use only the sitemap date. Resolve editorial.sitemap_lastmod_on when present, otherwise editorial.last_major_update_on. If absent or null, omit the complete date element and separator. Show Last updated: DD.MM.YYYY once in the reader, topic header and blog card. Keep the time element's datetime, XML and structured dates in ISO format. Preserve the catalogue's internal creation, provenance, status and chronological sorting. Never use a build date or infer a missing update date from creation. Do not surface archive, split or publication labels.

Use regular 0.75rem text with adequate contrast, right aligned on the title row where it fits and below on mobile. Keep heading focus for assistive technology. Suppress the inset outline only on static route headings with tabindex=-1. Preserve visible focus on all controls, links and expandable summaries. Remove stale injected headings when hydrating. Compare the 140 visible dates and 70 omissions with the 210 canonical sitemap records.

### Publication review

Against v251, DuckDB is the only major update. Preserve creation on 25.12.2026 and use 26.12.2026 for the new browser query and explanation. Keep a single updated blog entry. No new or removed canonical pages. The contextual links summarise existing methods. Navigation, styling, date formatting, generated files and documentation alone have no publication effect. Keep the full sitemap and existing Google Search Console integration.

Compare page-level teaching fields against the last successful production deployment on indexnow-state. Preserve pending changes and migrate the prior baseline before changing field selection. Review new substantive exercises and results. Exclude generated markers, context navigation, link targets, style and labels. Do not hash the catalogue or a complete lesson. Hold unexpected mass changes for diagnosis. Submit only qualifying URLs after successful deployment. This ZIP does not deploy or notify search engines.

## Tools navigation

Use the Tools groups in infographics.json in order. Python, SQL, DuckDB, Git and Data Publishing & CMS Integration are siblings. The Tool directory follows them. DuckDB must be visible with SQL collapsed. Its existing lesson is the group landing_page (landing = duckdb). Render the full lesson even when infographics is empty. Do not skip empty groups with a landing page or repeat DuckDB as a child.

Render anchored duckdb_sections by menu_title, preserving the existing canonical /data-atlas/duckdb/ page. Keep Columnar storage, Database systems, Python & Pandas and DuckDB-Wasm under DuckDB. Indent Atlas files and Performance below DuckDB-Wasm. The anchors in order are duckdb-storage, duckdb-systems, duckdb-python-pandas, duckdb-wasm, duckdb-files and duckdb-performance. Use /data-atlas/duckdb/# plus the anchor on the hosted site and # plus the anchor offline. On click, direct URL, reload or history navigation expand the group and scroll to the requested heading. Do not create additional articles or dates for anchors.

Check the desktop sidebar, mobile menu, Tools overview, breadcrumbs and search. Use Tools → DuckDB and keep /data-atlas/duckdb/ canonical. Keep SQL Basics and SQL Advanced under SQL. Rebuild navigation from the catalogue and invalidate stale menu caches. The PDF index and bookmarks must show DuckDB at SQL's level and DuckDB-Wasm underneath.



The hosted pagebuilder owns module loading. Use the ZIP reader as a reference and keep its bootstrap separate.

## 1. Render the chapter in catalogue order

Use infographics.json as the only editorial source. Render duckdb.heading, lead, concept artwork, explanation and duckdb_sections in source order. The main artwork uses 1540 × 526 and the narrow version 400 × 717. Keep the introduction, diagram and comparison together. Use “Pandas” in this chapter’s visible prose. Keep imports, package names, commands, URLs and identifiers case-sensitive.

Each duckdb_sections entry contains a title, an authored body fragment and optional example_ids. Render the title as a section heading. Sanitize the trusted build-time body fragment with the site's markup allowlist, preserving paragraphs, headings, tables, classes, spans, pre, code, emphasis and internal links. Resolve #browser_analytics through the Atlas route resolver. Resolve #duckdb-wasm to the existing subsection. Keep the two dashboard links in the contextual panel. Preserve the chart bar widths and colours with scoped CSS or safe numeric presentation attributes. Do not execute user HTML. Keep the explanatory tables legible in a narrow container. Use duckdb/reader.css as the scoped style reference and adapt #content to the host container.

For each example_ids list, render the referenced examples directly under its section. Keep each example's original catalogue index and ID. Do not render a second generic example list. Keep the Python and JavaScript sections separate. The SQL IDs appear in this order.

| ID | duckdb_demo | Data required | Expected values |
|---|---|---|---|
| duckdb-patients | patients | Setup SQL in the editor | North 35.00, South 55.00 |
| lu-duckdb-2 | csv | sample_data/population_annual.csv | Luxembourg 213766, Esch 197314, Capellen 56562 |
| lu-duckdb-1 | parquet | Demo-Luxembourg-Population/data/population.parquet | Luxembourg 3205, Esch 2223, Capellen 1049 |
| lu-duckdb-3 | check | Both files | rows_checked 100, places 100, mismatches 0 |

After these sections, show duckdb_benchmark, the next topic, related content, tools and external resources once. Preserve the existing DuckDB full-topic and Further Reading overview links. Include the same explanatory text in the canonical static output and hydrate in place.

## 2. Highlight and edit code

Render examples[].code and setup as the authoritative copyable strings. Use highlighted and setuphtml only when decoded text matches the source. Keep Python, nested SQL in triple quotes, JavaScript and SQL colour distinctions. Palette classes dk, ds, dn, dfn and dc mark keywords, strings, numbers, functions and comments. Keep the existing hosted editor with one scrolling layer. Update highlighting on edits, resize and reset. Copy plain text including current setup. Prevent double registration of controllers.

duckdb-python is a local Python example that uses duckdb and pandas. Keep its import and DataFrame construction in the collapsed setup. It requires a Python installation with both packages. Do not enable the Pyodide runner for it. duckdb-registration illustrates the host's async file access and must not run independently. Its variables come from the host. The four SQL examples use dialect DuckDB and runner duckdb-wasm. Route by these two fields plus duckdb_demo before any generic SQL action. Do not send them to SQLite. Do not enable unrelated examples by matching their language alone.

## 3. Connect the existing host loader

Deploy duckdb/atlas-files.mjs and both data files relative to the Atlas asset root. Use an absolute root with a trailing slash. If the site publishes sample_data separately, map that path explicitly or preserve the copy under the asset root. Resolve paths from the asset root, never from the canonical lesson permalink. Serve .mjs as JavaScript. Reuse the version-matched assets under Demo-Luxembourg-Population/vendor and the decompression rules in its SITEBUILDER.md. Avoid an external CDN or a second version of the engine.

On the first explicit Run SQL, the pagebuilder should obtain a dedicated, ready AsyncDuckDB instance and its connection, with the matching Parquet extension loaded. The dashboard query wrapper is not a raw db or con. Do not attach editable examples to a database with private data. Use one runner per instance and serialize SQL actions.

```js
// Inside the host's first-use handler after its loader has resolved db and con.
const atlasRoot = new URL('/assets/data_atlas/', location.origin);
const helper = await import(new URL('duckdb/atlas-files.mjs', atlasRoot));
const run = helper.createRunner(db, con, atlasRoot);

// Inside the Run SQL handler. Reuse run on subsequent requests.
// Supply getSetupDraft from the host Setup editor, including edits in its iframe.
const setup = getSetupDraft(example.id) ?? example.setup ?? '';
const rows = await run(example.duckdb_demo, editor.value, setup);
```

Open the patients SQL editor by default with an active Run SQL button. The JS handler passes both the current setup and query, unchanged, to the helper. It recreates the temporary table on each run. Keep the Python comparison copyable and omit a disabled Run button. Provide an adjacent link to #duckdb-wasm. The file registration snippet is explanatory JavaScript. Keep the runnable browser SQL distinct.

For all four demos retain the original catalogue index when filtering by example_ids, even if a section contains only part of a language group. Do not execute SQL twice. Show the patient result beside its query on wide screens and below on phones. Format average_age with two decimals and preserve integer counts. Render the interpretation full width below the editor in dark text on a light panel. Hide the original explanation after edits until reset. Keep controls keyboard accessible.

The helper loads only required data files and registers each once in the virtual file system. For check, submit both statements as a unit and show the final table. Keep the temporary table step. Direct mixed file scans failed in the bundled worker during testing. The editor must support multi-statement SQL. The standalone reader supplies a local HTTP adapter in duckdb/standalone.mjs. The hosted site must use its own loader instead.

Show saved_rows as “Saved result” before first use, then “Browser result” only on successful execution. Render columns and cells as text. Bound displayed rows, indicate truncation and handle empty results. Hide stale values on edits or failures. Reset only the current block. On failure allow retry, release failed workers and recreate the runner after a new engine starts. Release resources on teardown. Keep the offline saved view functional without HTTP.

## 4. Integrate the existing browser benchmark

Resolve duckdb_benchmark.path relative to the Atlas asset root. Mount benchmark.html once in the inline disclosure described above, without duplicating its controls or fetching the SQL engine at page load. Deploy benchmark.html, benchmark.css and benchmark.js together with their unchanged companion scripts, worker, saved measurements and vendor tree. Preserve the BI demo’s existing benchmark links. Keep local measurements separate from the saved runs. Run locally starts the selected test, Reset / stop restores the saved measurements.

The SQL time measures the complete worker request, not just the database kernel. The local-server startup includes population data preparation for the demo. This is separate from generating synthetic histories. Use the same workload, record count, setup mode and interaction count across the chart, table and totals. Only show binary search on time-sorted ranges. Base the crossover on the selected measurements. Do not place a universal speed claim or threshold in the UI.

## 5. Acceptance checks

- Open the canonical URL directly, navigate from Tools with SQL collapsed and reload on desktop and phone. Confirm heading, table alignment, both artwork sizes, correct syntax colours and a single copy of each example.
- Confirm no runtime download on initial display. Run check first. Run the CSV and Parquet queries. Run patients, change AVG to MAX and expect 40 and 60. Reset and verify 35.00 and 55.00. Then edit the CSV filter to 2025 and expect 210561 for Luxembourg. Test repeated execution, copy and independent reset. Test a failed request and retry.
- At five million ordered events and 50 requests with full setup, the saved totals are 456.70 ms for a full scan, 2589.10 ms for SQL and 181.70 ms for binary search. Switch to binary search and verify no SQL crossover. With both engines ready, 50 SQL requests total 200.00 ms. Test the quick local benchmark and confirm result parity.
- Run quality-checks/verify-v252.py with Python Playwright and CHROMIUM set to the Chromium executable. Repeat on the hosted templates after integration. Check that the second build reports no further editorial changes.

## Numerical presentation in comparisons

Show comparable decimal measures with a consistent number of decimal places across charts, tables, labels and explanatory text. For DuckDB timings always use exactly two decimal places in milliseconds, including trailing zeros. Keep counts and years as integers. Format at display time only. Preserve raw measurements, downloaded data, executable code, source precision, calculations and thresholds. Formatting alone changes no publication date, blog entry or IndexNow eligibility.
