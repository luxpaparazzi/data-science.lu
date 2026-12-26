# Data Atlas v260 · Sitebuilder handoff

The page builder integrates this content into the existing static Quarto site. The package reader and generated fragments provide the reference output. The editorial manual belongs to the Atlas author. Technical integration must preserve the project objectives.

## v260 implementation and release checks

Preserve all 212 URLs, anchors and chapter order. Data Disciplines remains first. Data Fundamentals still opens the guide and contains the history page. No page was added or retired.

- Inside the reader use path or portrait.path with the matching hotspots, without adding a logo or second title. Use share_path and png_path only for standalone downloads. Keep the branded social and Pinterest sources and PNGs. Replace the cached assets at the existing paths.
- data_fundamentals uses the updated fundamentals explorer. Confirm the static units, column and ID selection, primary and foreign keys, one new loan and Reset. The missing-value comparison must show 21 °C and 14 °C. history_of_data has eleven hotspots and no explorer. Remove any hardcoded history quiz.
- Apply atlas-reader.js rendering changes in Quarto. Merge next_step.target and related into Related concepts. Preserve labels and anchor links. Omit duplicates already present in the topic and hide empty groups. Replace the Next section shortcut with Related when present. Preserve previous and next browsing arrows.
- Render practice_prompt as Example with the existing practice_link, including the 36 entries in Further Reading. Display the Python wheel explanation directly. Render tool overview exercise fields as implementations. Keep the legacy keys for interoperability and preserve source titles, scientific terms and the Swagger command Try it out.
- Publish the notebook source and saved views together. Use Example for navigation and preserve the exercise query parameter, data-exercise attributes and deep links. Do not change runtime code or recompute reports for a wording change.

1. Deploy infographics.json, derived fragments and the updated viewer, standalone, social and Pinterest assets together. Replace cached files at their existing paths. Keep the existing canonical paths. Keep the full print edition from v257. Reviews, history and quality checks stay outside public routes.
2. Load atlas-explorers.js once as an external classic script with defer. Keep atlas-explorers.css beside it. Copy both into the same public asset folder. The component resolves its stylesheet from the script URL and isolates styles in an open shadow root. No package installation, backend, worker, remote data or SQL engine is needed for the three simulations.
3. For each catalogue explorer, create one atlas-explorer element. Assign data-kind from explorer.kind and data-config using JSON.stringify(explorer) through setAttribute. Escape the whole attribute when templating raw HTML. Never accept configurations from URL input. The packaged atlas-reader.js shows the reference integration. Reuse an existing element when hydrating. Keep the static text and image present for readers without JavaScript.

| Catalogue location | Placement | Check |
| --- | --- | --- |
| duckdb → duckdb_sections with anchor duckdb-storage → explorer | After the body and before concept links | Switching queries highlights 2, 3 and 1 fields. The Ward A means are 30.00 and 60.00 years. |
| group_comparisons_reverse → explorer | After the explanation and before the workflow | Observed 63.00% and 77.00% become 75.00% and 65.00% with equal weights. |
| git_fundamentals → explorer | After the explanation and before the workflow | Commit immediately saves 2025. Reset, stage and commit saves 2026. |

4. Retain the actual DuckDB-Wasm examples, implementation links, benchmark and current theme preferences. Use the neutral resource name for the statistical test video and keep source_title verbatim for provenance. Replace the decorative art across every output, including the Tools overview and the nested DuckDB graphic records. Keep labels and figures meaningful at both widths.
5. Test direct loading, keyboard operation, narrow screens, switching pages and Back. The component must mount once and have no impact on the code editor or preferences. Run python -B quality-checks/verify-v260.py with CHROMIUM set, followed by the standing project checks. Repeat these scenarios in the generated Quarto site.

### Release record

Against v259 there are zero new URLs. The two Fundamentals pages remain New on their original creation date after substantive same-day changes. Keep prior dates, categories and blog eligibility. Other edits are maintenance. Do not treat template changes, artwork exports, related links or editorial terminology as mass updates. Compare against the last successful production manifest, inspect the candidate URLs before submitting and preserve the baseline. This package makes no submissions.

## Website patch for the shared renderer

The default-branch version of `atlas/runtime/atlas-render-parts.js` examined for the v257 handoff still built cards from all notes, repeated inline notes and added tool references, group counts and Topic backlinks to Further Reading. The catalogue alone cannot correct this. The focused diff in `website-changes/atlas/evidence-and-readings.patch` was checked against Git blob `f065e54059531f6b9435566038a2bf7f983b4068`.

From the website root, use `git apply --check` with that diff first. Apply it only to matching code. If your working tree has moved on, port the relevant changes, preserving intervening work. Keep one implementation in the static and hydrated readers. Load `website-changes/assets/atlas-evidence.css` after the theme, scoped to the Atlas. Confirm real links use the host route and fragment resolver. Keep the eight mini plots once each. If an equivalent renderer is already installed, compare outcomes before merging.

Copy `website-changes/atlas/evidence_test.mjs` to `atlas/` and run `node --test atlas/evidence_test.mjs` against the integrated module and current catalogue. It exercises only the shared rendering routines. The diff leaves unrelated website modules alone. The broader checklist below still applies. Recheck the full site after merging, especially topic links, browser history and the print download.

## Claims and original quotations

- The catalogue decides where the panel helps. Render one initially closed native `details` with the summary **Claims / Citations** only for pages with `notes[].placement` equal to `claims`. Display `claims_heading` and then the separate `claims_context` as ordinary Atlas prose. Keep each quotation in its own paragraph in source order. Never infer a panel from a reference list. Leave terminology in Data Disciplines intact when sources disagree.
- Each quotation has `quote: true`, verbatim text and exactly one entry in `sources`. Use the escaped text between typographic double quotation marks inside an italic element. On the following line keep the adjacent italic bracketed credit, with the entire escaped `label` linked to the supplied `url`, including its fragment. The label gives author, title and locator. Retain all of it on a phone. Make the brackets, link and quotation italic. Ensure theme styling cannot turn the credit upright. Never truncate names or silently join two passages.

```html
<span class="quotation">
  <em class="verbatim">“{escaped text}”</em>
  <small class="sourceNote"><em>[<a href="{escaped url}">{escaped label}</a>]</em></small>
</span>
```

- Place an `inline` note inside the indicated explanation paragraph. The value `after = -1` selects the summary. Other values select the original zero-based paragraph index. Preserve the 21 entries in `intro_paragraphs` as ordinary body text in static introductions, using the same index convention. Reuse an existing paragraph when already present. Unquoted text is Atlas guidance with an empty source list. Never append a bundle of credits to an existing paragraph. Link a `resource_links` target only on its named words, as on Open Data and SDMX. Escape text, labels and URLs. Keep internal flags hidden.
- Keep ordinary background material in the page’s Readings. Render each study topic reading as its own descriptive list item with a provider after the body. Preserve the study fragment. Keep product links, APIs, method references and courses distinct from quotations. Copy the supplied JSON-LD. Only the URL of each quoted passage belongs in `citation`. Omit that field elsewhere.
- Reject an incomplete citation in the build. Refer it back for source verification. Never turn a summary into direct speech. Use the same rule for future print material. Test the attribution and destination together.

## Acceptance on the merged website

Check at 390 and 1380 px, keyboard navigation, direct entry, Back, reload, search and hydration. This release has 10 panels with 16 passages, one inline quotation, 63 ordinary inline explanations, two functional links and four separate study readings. These totals describe this release alone. On Business Intelligence the opposing IBM and AWS positions have separate credits. On Data Analytics the authors’ words are separate from the Atlas explanation. On Hypothesis Testing the statement goes to PDF page 4 and the practical question about minutes is outside the quotation. Automated Reporting keeps the refresh example. Temporal visualisation gives date-axis advice once.

Run `python -B quality-checks/verify-v257.py` and `python -B quality-checks/verify-project.py --browser` in the package with Playwright, Pillow, PyMuPDF and CHROMIUM set. Repeat the checks against the actual hosted renderer before release. At the merged website root, run `node --test atlas/population-demo_test.js` with the existing `assets/population-study.js` present. The share-dialog test needs this site file. Also run the static rendering and benchmark tests identified in `website-changes/README.md`. The seven population wrapper tests passed locally when the existing study script was included. Confirm the full site after integration.

## Display preferences

Use the ordered display_preferences list for the sidebar, independently of sections and example languages. Map External resources to the existing hosted resource checkbox. Restore saved choices by name, ignoring retired choices. Default Tools from its section setting only on first use. These are preferences for automatic opening. A closed disclosure must remain accessible. Shell, HTML, HTTP and JavaScript stay available locally. Prefer the first task_label in the group as its summary and retain the actual language inside it. Keep Git under Git even when the code language is Shell. Do not alter section IDs, example indices, editor buffers, runner selection, file registration or share state. Never add a global checkbox solely because a new snippet uses a technology.

## Tools and DuckDB

1. Rebuild the static and hydrated readers from the same infographics.json. Keep the existing Tools routes and all six DuckDB anchors. The Tools overview now has five families plus the directory. Use the new hotspots for each orientation. DuckDB follows SQL. Show Query execution and Database comparison. Indent File access and Performance beneath DuckDB-Wasm.
2. Render each duckdb_sections heading once. Where graphic exists, immediately render its path, portrait.path at 680 px and below, image_alt and dimensions. Use graphic.png_path and graphic.share_path for the two downloadable files and graphic.social.image_path and graphic.pinterest.image_path for social and Pin downloads. Copy the nested assets too. Keep inline artwork distinct from the titled exports. Resolve package paths under /assets/data_atlas/. Preserve all paths in the offline edition.
3. Follow the graphic with the body, concept_links and example_ids in order. Resolve each concept_links target to its catalogue route and use label for link text. Avoid separate cards for these links. Support the scoped du-costs table, a horizontal scroll area for the table alone and the single inline benchmark. Use the same template for initial HTML and client navigation. Keep syntax highlighting, existing SQL runners, settings, reset and the two dashboard destinations. Keep Wasm loading under pagebuilder control.
4. Honour optional tool_catalogue.lesson_anchor after resolving lesson_id. Both the directory and Further Reading must take DuckDB-Wasm to /data-atlas/duckdb/#duckdb-wasm. Leave ordinary DuckDB links at the chapter start. Reload the artwork for the ten other revised lessons and update search and menu caches.
5. Check every fragment, including direct entry, back navigation and reload. Test desktop and phone layouts, the seven image sets and all four browser SQL examples. Run quality-checks/verify-v256.py from the package root with Playwright, Pillow and CHROMIUM set. Repeat the checks in the deployed template before publishing. The ZIP tests cover the bundled reader.

## Further Reading and tool references

The hosted reader previously added catalogue references to every article and generated a parent link below each card. The packaged reader added a From row and a Tools list. Use the same rules in both readers, the static generator and any cached article templates. The reference implementation is atlas-reader.js and atlas-reader.css. Keep both inline benchmark viewers.

1. In atlas/runtime/atlas-render-parts.js and its static equivalent, remove the per-topic branch that appends reference_url, tool.readings and feature_url. Only the full tool directory may list general product references. Main topics keep their own Tools sections. Render explicitly selected documentation from readings once, alongside the other readings. Hide empty resource columns. Keep provider names, access information, book chapters and relevant code documentation.
2. In every Further Reading article, omit the Tools table or disclosure, Tool references, Topic or From row, automatic parent link, related_lessons and related_topics lists. Never infer replacements from the directory. Keep lesson_id for ownership, navigation and validation only. Keep the existing 158 IDs, fragments and direct routes. Opening an article should reveal its External resources. Preserve examples, applications, study links outside these articles and all original readings.
3. Render the title and body, optional contextual link, product information where relevant, example or practice, and External resources. A context_link is a single explicit action at the end of the body. Link its label to target. A practice_link wraps only the first matching phrase inside practice_prompt and keeps the text unchanged. Escape each text segment and validate targets. Resolve an article to its containing page and fragment, a main topic to its canonical route. Never add a generic link footer.
4. Fifty product overviews now use product.tool_id, access, environment and optional application. Show the official product link and access once. Read the name and URL from tool_catalogue and preserve a separate Full topic link when available. Keep the Tools and technologies group. It contains learning material. directory_tool_ids is an internal reverse index for the full directory and section filters. Never render it inside an article. Combine these IDs with regular page tools.items in the directory. Avoid duplicate destinations.
5. For each nonempty group in gap.group_order, output a semantic h2.studyGroup containing only the group name. Omit counts entirely, including count spans and pseudo-elements. Keep chapter-specific headings such as Time Series Analysis & Forecasting. Use bold dark blue (#153952) on a pale blue band (#e1edf6) with a 5 px teal left border, 25 px type on desktop and 21 px at 700 px and below. Retain h3 for topic titles. Allow wrapping.
6. Rebuild static pages and the client reader together. Test direct navigation, reload and Back. Check SQL transactions and rollback, Linear programming, Network centrality, Apache Superset, DuckDB and both benchmark viewers at desktop and mobile widths. Verify the MariaDB FAQ appears only in the directory. Run quality-checks/verify-v254.py with CHROMIUM pointing to Chromium and repeat the same checks against hosted templates before release.

## Inline benchmarks and related links

Apply this to both the generated HTML and the client renderer. The reference implementation is in atlas-reader.js and atlas-reader.css. Adapt the selectors to the hosted article container. Deploy both benchmark viewers with their matching CSS, JavaScript and companion assets.

- Give each benchmark one closed native details element with class atlasBenchmark, a data-viewer path and a keyboard-accessible summary. Remove the separate launch button and repeated heading. Keep the comparison, methods and limitations visible.
- In DuckDB, resolve duckdb_benchmark.path under /assets/data_atlas/ and use id duckdb-benchmark. The summary reads “Interactive benchmark — DuckDB-Wasm vs JavaScript”.
- In Parquet and Dashboard Performance, use benchmark.viewer and id clinic-performance. In the seven related entries use benchmark_link.viewer. Use the same viewer in the publishing overview. Resolve these paths to /sample_data/clinic_benchmark.html. The summary reads “Interactive benchmark — Three million simulated visits”. Keep the methodology link and CSV downloads. Link to the DuckDB comparison in its lesson when referring to the population test.
- On first expansion only, create a titled iframe with embed=atlas in its query string. Retain the frame on collapse. Fit the frame to its content with ResizeObserver and provide a scrollable fallback. Use the saved results immediately. Only Run locally starts the SQL runtime. Preserve Reset / stop and keep the standalone viewer available to existing demo URLs.
- Route #duckdb-benchmark and #clinic-performance to the owning lesson, expand ancestors and the target, then scroll to the summary. Handle initial navigation and later fragment changes. These are also the print links on pages 359 and 379.
- Use ordinary descriptive links for navigation, source files and downloads. Show each destination once per context. Preserve different report modes and settings. Reserve buttons for actions. Keep visible keyboard focus.
- Run quality-checks/verify-v253.py with Python Playwright and CHROMIUM set to Chromium. Repeat on the hosted build at 390 and 1380 px. Check all ten panels, deep links, saved results, reopening, the quick run and reset. Run the website contract tests in the sitebuilder project.

## Workflows and navigation

Apply these rules to all Atlas routes and translated wrappers. The catalogue remains authoritative. Deploy its matching static fragments, reader, styles, demo files and runtime adapter together.

### Contextual workflows

Remove the lesson Workflow disclosure and its repeated nine-stage list from the desktop and mobile templates. Keep the nine-stage map on Data Disciplines and The Data Science Workflow, including their accessible text and existing links. Keep the separate eight-step applied project and dashboard guide intact.

For each contextual_workflow entry, resolve its one-based stage against workflow_map.stage_definitions. Use the stage label and target, followed by application as plain text. Link to the canonical target except on the target itself. Show the rows once below the concept explanation and before examples. Put Further Reading rows inside the collection, above the articles. Stack label and text on phones. Do not generate a second list from workflow_stages, expanded or the old navigator. Hydrate static content in place.

### Bidirectional implementation links

Use implementation_guides.bi and .ds in infographics.json. The matching demo.js and demo.css drive both Luxembourg Population pages. Rebuild the atlasGuides constant from this field if the source changes. The five fragments are #analyse, #present, #compare-js, #compare-parquet and #explore. Place documentation links in #tip after the How it works explanation at initial load and every method or SQL status change. Allow wrapping. Keep links available before and after DuckDB activation. The DuckDB link opens /data-atlas/duckdb/. Preserve current filters by opening linked material in a new tab.

After the workflow rows, resolve each implementation_links page_id to its public_path plus settings for the hosted site. Use demo_path plus settings inside the ZIP. Keep both demo variants clearly labelled and deduplicate only exact page and settings matches. Preserve example-specific URLs. Test all 32 pairs across both directions and all ten method views, including a direct load, method switch and SQL activation. Do not start a worker when following a theory link.

### Quiet dates and title focus

Use only the sitemap date. Resolve editorial.sitemap_lastmod_on when present, otherwise editorial.last_major_update_on. If absent or null, omit the complete date element and separator. Show Last updated: DD.MM.YYYY once in the reader, topic header and blog card. Keep the time element's datetime, XML and structured dates in ISO format. Preserve the catalogue's internal creation, provenance, status and chronological sorting. Never use a build date or infer a missing update date from creation. Do not surface archive, split or publication labels.

Use regular 0.75rem text with adequate contrast, right aligned on the title row where it fits and below on mobile. Keep heading focus for assistive technology. Suppress the inset outline only on static route headings with tabindex=-1. Preserve visible focus on all controls, links and expandable summaries. Remove stale injected headings when hydrating. Compare the 140 visible dates and 70 omissions with the 210 canonical sitemap records.

## Tools navigation

Use the Tools groups in infographics.json in order. Python, SQL, DuckDB, Git and Data Publishing & CMS Integration are siblings. The Tool directory follows them. DuckDB must be visible with SQL collapsed. Its existing lesson is the group landing_page (landing = duckdb). Render the full lesson even when infographics is empty. Do not skip empty groups with a landing page or repeat DuckDB as a child.

Render anchored duckdb_sections by menu_title, preserving the existing canonical /data-atlas/duckdb/ page. Keep Query execution, Database comparison, Python & Pandas and DuckDB-Wasm under DuckDB. Indent File access and Performance below DuckDB-Wasm. The anchors in order are duckdb-storage, duckdb-systems, duckdb-python-pandas, duckdb-wasm, duckdb-files and duckdb-performance. Use /data-atlas/duckdb/# plus the anchor on the hosted site and # plus the anchor offline. On click, direct URL, reload or history navigation expand the group and scroll to the requested heading. Do not create additional articles or dates for anchors.

Check the desktop sidebar, mobile menu, Tools overview, breadcrumbs and search. Use Tools → DuckDB and keep /data-atlas/duckdb/ canonical. Keep SQL Basics and SQL Advanced under SQL. Rebuild navigation from the catalogue and invalidate stale menu caches. For the next full print rebuild use the same hierarchy for the PDF index and bookmarks.



The hosted pagebuilder owns module loading. Use the ZIP reader as a reference and keep its bootstrap separate.

## 1. Render the chapter in catalogue order

Use infographics.json as the only editorial source. Render duckdb.heading, lead, concept artwork, explanation and duckdb_sections in source order. The main artwork uses 1500 × 570 and the narrow version 500 × 1400. Keep the introduction, diagram and comparison together. Use “Pandas” in this chapter’s visible prose. Keep imports, package names, commands, URLs and identifiers case-sensitive.

Use each duckdb_sections title, supplied graphic, body fragment, concept links and optional example_ids in that order. Render the title as a section heading. Sanitize the trusted build-time body fragment with the site's markup allowlist, preserving paragraphs, headings, tables, classes, spans, pre, code, emphasis and internal links. Resolve #browser_analytics through the Atlas route resolver. Resolve #duckdb-wasm to the existing subsection. Keep the two dashboard links in the contextual panel. Keep the two benchmark scales in the supplied graphic. Do not execute user HTML. Keep the explanatory tables legible in a narrow container. Use duckdb/reader.css as the scoped style reference and adapt #content to the host container.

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
