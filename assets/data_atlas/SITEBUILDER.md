# Data Atlas · Sitebuilder

Use **JS for Visualisation** and **Web Publishing** in all navigation and page headings. Keep both routes. Keep menu labels and H1s short. Use the full descriptive `seo.title` in the HTML title, including JavaScript for Data Visualisation and Web Publishing for Data Reports and CMS Integration. For Demos use `menu_title` (fallback `name`) in navigation and directory cards. Regenerate the Quarto menu before rendering. Replace legacy hand-written demo entries. Keep Luxembourg Population under Studies. Use **Examples** for example section headings, including the Luxembourg project. Write as a reference. Explain what each example shows and keep interaction optional. Preserve technical keys such as `worked_example`, existing `?exercise=` links, original source titles and terms for physical activity.

Keep v293 backend-free on [Quarto and GitHub Pages](https://quarto.org/docs/publishing/github-pages.html). This guide overrides historical notes and conflicting reader defaults.

## v293 · Reader changes

Use `reading_order` for continuous reading, menu order and the first page. Resolve each ID once from the source records. Data Fundamentals opens the Atlas. History follows, then Data Disciplines / Overview, then Comparing CS, DS and DE. Keep the root overview in this position only. The site label opens Fundamentals and its chevron opens the eight links. Indent Overview like its siblings. Only expandable groups have arrows.

Use `worked_example.display` and section `collapsed` to distinguish optional cases from direct illustrations. Readers must understand the main text with all optional material closed. Keep the hospital case and Luxembourg project separate. Combine the latter’s graphic, stage selector, files and destinations in one disclosure. Open a linked stage or example on arrival. Keep controls, safety warnings and Study findings visible.

In Further Reading use strong group headings, simple rows and separate closed Examples and External resources. Omit counts and duplicate topic indexes. For `context_link.inline`, link the final exact occurrence of `label` inside the body. Explain the destination in the sentence. Keep topic IDs and anchors.

For evidence, show `context` outside quotation marks. For `presentation: attributed_summary` show only that context and the linked source. Retain the source extract for verification. Show remaining quotations verbatim with their credit and no repeated type heading. Keep `highlight` cautions visible.

Use the shared `split-view.js` with the host component and keep the same controls on read-only examples. Embed with fullscreen permission. Use `browser_load_policy` and measure each deployed cold start. Show saved examples first. Never start a heavy report in a hidden frame.

Generate the HTML title from `seo.title`, the description from `seo.description` and structured data from `seo.json_ld`. Keep visible labels separate. Preserve dates, blog eligibility and the existing IndexNow state. Compare against the actual deployed content before normal incremental submission.

## Reading and navigation

- Replace the Data Atlas dropdown contents using [these eight links](website-changes/atlas/atlas-menu.html). Preserve all other site menus. Refresh the BI demo assets and Quarto source.
- From v289, replace the existing Self-Service BI demo as described in section 4. Remove the obsolete preview folder and any job that copies a standalone index over the Quarto page. Keep existing host changes, tests and routes.
- From v288, also refresh the catalogue, generated HTML and `Demo-Luxembourg-Population/demo.js`. Keep full query strings before the fragment. Verify `?exercise=20#analyse` opens at the saved step after styles load and `?view=result#present` opens the report. Keep SQL activation explicit.
- For earlier versions use [the update from v287](website-changes/atlas/from-v287.patch) if v287 is integrated. For older versions use [the cumulative patch](website-changes/atlas/v288-navigation.patch). Apply only one and preserve newer work.
- Run `node atlas/build-directories.mjs` before Quarto reads its configuration. Link the homepage and menu headings to `/demos/` and `/studies/`. Use the generated menus and overview pages.
- Use the catalogue titles and stable URLs. Publish all three demos. Preserve the active table’s fictional-data label, including direct links. Only Luxembourg Population remains in Studies. Remove Smart Building from generated listings, feed and sitemap. If previously public, redirect its old URL to `/data-atlas/integrating_sensor_data/`.
- Remove every “Explanation” and generic “Example” shortcut, repeated workflow rows, “Methods used here”, project banners and automatic diagram-link lists. Keep the workflow diagrams, accessible descriptions, project controls, code and examples.
- Use the supplied SVGs and matching hotspots. Render `diagram_choices` as linked questions after the explanation. For `choices_after: 0`, insert them after the first body paragraph. Preserve optional tasks and fragments.
- Link each `inline_links` phrase once in its lead, explanation or example. Use `target` and optional `anchor`. Render `demo_context` once beside the example or explanation, linking its phrases to `public_path` plus `settings`. Keep the technical sections and editor links on Visual Data Exploration Tools.
- Check direct and scrolling views on desktop and phone, including Data Science, Git fragments and demo settings. These reading changes need no mass date update or indexing submission.
- Use transparent figure wrappers and SVG canvases in both layouts. Preserve white cards, chart areas and export backgrounds. Render `implementation_sections[].title` as a prominent H2, larger than card headings, with clear spacing above the figure. Apply the shared CSS to both readers. Check “Four projects, three disciplines” on desktop and mobile.

## Integrate the Python plot gallery in v286

- Mount the gallery once after the example on `/data-atlas/data_visualization_principles/#python-plot-gallery`. Link it from the Data Visualization menu, the page shortcuts and Matplotlib & Seaborn. Keep the existing routes, publication dates and blog entries. This navigation update adds no notification candidates.
- Use `plot_gallery` for placement and all `section="plot"` examples for the index. The reference uses the template `#atlas-plot-template` from `index.html`, `plot-gallery/gallery.js`, its CSS and thumbnails. Call `mountAtlasPlotGallery(host, pages, {asset, exampleURL: x => x.url + '#' + x.anchor})` with catalogue pages in reader order and an asset resolver for package-relative paths. Only load `plot-gallery/interactive.js` and `browser-labs/plotly-basic.min.js` when needed. Retain the Plotly notice. The standalone review file stays private.
- Keep **View source code** on every card and list row. Source, Setup, Copy and documentation use the original example. Assign each snippet its unique `example_anchor`. Link back to the gallery with the stable example ID and call `gallery.reveal(id)` on the returned component to focus that plot. Check that the original disclosure opens on direct links and that Back, reload, keyboard focus and mobile navigation work.
- Check all 75 plots, both animations and the hover plot on the built site.

## Refresh the clustering comparison in v285

Replace the two supplementary `clustering_comparison_*` sharing images, their SVG sources, alt text and `sample_data/clustering_comparison.py` together. Refresh cached copies. Check 18 panels on Social and 30 on Pinterest at `/data-atlas/clustering/#clustering-comparison`. Keep the main page images, linked credit, URLs and dates unchanged. This artwork refresh adds no IndexNow candidate.

## Integration from v284

- Keep existing routes and primary share images. For `example_links` on topics, sections and Further Reading, resolve `subject` to its canonical path and append `#` plus `anchor`. Use `example_anchor` once as the snippet ID. Open its parent code panel, focus the snippet and preserve Back, Forward and reload. Keep Setup and External resources closed. Resolve each example’s `method_links` to topics or Further Reading anchors. A Further Reading `context_link.target` may point to a section such as `clustering-comparison` on Clustering.
- Render `rule_table` after the example guide with caption and header cells. For `inline_docs`, show the linked documentation under each listing even if a link recurs. Keep local-only instructions visible once. Stage the declared inputs and packages. Check saved plots, Copy, editing, Reset and browser execution on the host.
- Mount `sampling_design` under Sampling Methods with the bundled explorer scripts and styles. In Clustering, preserve `#clustering-comparison`, its two responsive layouts and the linked scikit-learn credit immediately beneath the figure. Resolve the five supplemental downloads in `body` against the Atlas asset root, including the Python source. Keep the external references and the algorithm key. Serve the full SVG at its own URL for zoom.
- Verify the new fragments, for example `/data-atlas/pandas_advanced/#code-regex-precedence`, plus both narrow and desktop layouts. Use the private v284 release notes for candidate notification URLs, subject to the deployment check in section 5.

## 1. Build from `infographics.json` alone

- Show only these eight items in the main site header’s Data Atlas menu, in order — Introduction & History, Data Disciplines, Data Science, Business Intelligence, Data Engineering, Statistics, Machine Learning, Shared methods. Every heading links directly to the first page in its group. Read the label and first target from `site_atlas_menu`. No intermediate lists. Keep the full sidebar.
- In the sidebar, put Data Fundamentals and A brief history of data under **Introduction to the world of Data**. Follow with **Data Disciplines**, starting with **Overview** linked to the existing `data_disciplines` page. Link every category heading to its first entry. Keep all stable URLs. Check desktop, mobile, keyboard navigation, active links, edits, resets and offline use.
- Use `reading_order` to order the records in `root_pages`, `chapters`, groups, landing pages (even without children), topics, `formula_summary.after_subject`, Further Reading and the directory. Derive counts, menus, breadcrumbs and search. Keep one home per topic.
- Render initial HTML and JavaScript navigation identically, without duplication. Resolve `page_aliases`, `further_aliases`, legacy fragments and artwork `redirects` before scrolling. Preserve URLs, queries, anchors, focus and history.
- Omit Next and Related blocks. Place local Tools before code. Resolve `tool_catalogue` links via `overview_id` and `lesson_id` plus `lesson_anchor`. Keep `directory_tool_ids` internal.
- Follow `display_preferences`. Keep External resources closed even on deep links. Further Reading uses `gap.group_order`, separate examples and annotated readings without generated tool lists or parent links.
- Place inline `notes` by `after` (−1 means summary). Only `placement=claims` enters the closed Claims / Citations panel. Preserve verbatim italic quotes and linked bracketed credits.

- Use “Web Publishing” for the Tools group and landing page. Keep the existing `publishing-overview` route. Use `menu_title` for “Conversational AI and LLMs” and the full heading on the page. Refresh both reader SVG layouts and their hotspot coordinates together. Preserve existing download and sharing artwork.

## 2. Integrate the package

- Resolve assets under `/assets/data_atlas/`. Retain `/sample_data/` URLs. Merge applicable `website-changes/{assets,atlas,demos,de,fr}` into host source, preserving newer work. Exclude maintenance files, tests and review pages from publication.
- Follow `index.html`, `atlas-reader.js` and `atlas-reader.css`. Use `path` or `portrait.path` with matching accessible hotspots and `diagram_topic` overrides. Remove “Diagram links” sections. Keep comparisons visible at all widths, code dark and Setup closed.
- Keep `share_path`, `png_path`, `open_graph.image_path`, `pinterest.image_path` and the separate print PDF unchanged. Group Example files and Artwork files as text links. Reserve Save/Download/Export buttons for Demos. Retain native notebook controls.
- Render `implementation_sections` and `duckdb_sections` in order with anchors, subanchors, graphics, panels and `additional_panels`. Mount each explorer once with `atlas-explorers.js`, `atlas-explorers.css` and escaped configuration. Use `example-groups.js`, keeping original indices and placing each `example_ids` entry once.

## 3. Run browser examples

### Resizable code and results across the site

- Use one shared layout for every code and output pair across Atlas, Tools, Demos, Studies and embedded views. Include read-only pairs such as the population demos’ `.matchResult`.
- Start with code left and results right. On narrow screens stack results below code. Let readers drag the divider with mouse or touch, or use arrow keys on a focusable separator. Resize along the split axis.
- Give each pane a Hide/Show button. The remaining pane fills the space. Keep both controls reachable, always show at least one pane and restore the previous split when reopened.
- **Full screen** shows only this pair and its controls, including Run where available. Hide site and report navigation. Support Exit full screen and Escape. Use a viewport-filling fallback for restricted embeds.
- Resize editors, charts and tables in place. Preserve code, output, selections and scroll position. Never rerun code or fetch data on layout changes. Test editable and read-only pairs on desktop and phone, including full screen inside the host page.

Require **Load full demo (xx MB)** before loading a demo or code dependency set of 1 MB or more, even on direct links, scroll, expansion or reload. Keep the introduction, source and small examples available. Show the total file size for the selected package in decimal MB before HTTP compression. Recalculate after asset changes. Never preload, prefetch or precache these packages. Verify requests in a fresh browser before and after the click. Build from JSON. Never send the full catalogue or offline mirror to each hosted page.

Load lightweight panels on expansion and engines on Run or launch. Keep local bundles, licences, isolated workers, lab security policies and MIME types. Use public fixtures. Never execute URL code, live collectors or credential prompts.

| Official documentation | Integration |
| --- | --- |
| [Pyodide 0.27.7](https://pyodide.org/en/0.27.7/usage/downloading-and-deploying.html) · [Packages](https://pyodide.org/en/0.27.7/usage/loading-packages.html) | Use the `python_browser_runtime` worker only for `browser_runnable=true`. Stage `required_files` at declared paths and load `required_packages` before Setup, adding `sqlite3` for wearable sync. Reserve `browser-labs/python-exec.html` for its population lab. |
| [SQLite via sql.js](https://sql.js.org/) | Route by `dialect=SQLite` and `database` independently of Python flags. Preserve `browser-labs/sqlite.html`. |
| [DuckDB-Wasm](https://duckdb.org/docs/stable/clients/wasm/overview) · [Deployment](https://duckdb.org/docs/stable/clients/wasm/deploying_duckdb_wasm) | Reuse `Demo-Luxembourg-Population/load-engine.js` and adjacent `vendor/` including Parquet. Serve raw `.bin`. For `runner=duckdb-wasm`, use `duckdb/atlas-files.mjs` and `createRunner(db, con, atlasRoot)` with an absolute trailing-slash URL. Pass `duckdb_demo`, multi-statement SQL and Setup. |
| [MicroPython Wasm](https://github.com/micropython/micropython/blob/master/ports/webassembly/README.md) · [Hyparquet](https://github.com/hyparam/hyparquet) · [D3](https://d3js.org/) · [Chart.js](https://www.chartjs.org/docs/) · [Plotly](https://plotly.com/javascript/) | Preserve `browser-labs/` with `calculation.html` (MicroPython), `js-lab.html` (Hyparquet), `charts.html` (legacy redirect) and Python panels. Python maps need geographic Plotly with `europe_50m`. |

- Keep **D3.js, Chart.js and Plotly.js** as a dedicated Tools page. Move the library comparison and three examples there. Keep the existing JS for Visualisation URL for browser runtimes, Hyparquet and linked dashboards. Cross-link both pages and preserve old example links.
- Use the standard Atlas editor in three full-width rows, one per library. Place editable JavaScript and folded Setup on the left, live output on the right. Run updates the adjacent chart in place. Keep Copy, Reset example, errors and state independent. On phones place output immediately below the editor. No scroll-back buttons. Keep the task comparison and source listings.
- Keep `atlas-tool-block` markup in section bodies. Load `browser-labs/atlas-tools.js` once on these two pages, preserving sibling CSS and `chart-data/`. Use the supplied local D3, Chart.js and Plotly bundles once. Map `section_hotspots` in both layouts to local section anchors, using their labels. Resolve Atlas fragments and demo paths to hosted URLs. Preserve the saved starting charts, isolated timed workers, source data, accessible tables, licence notices and last valid result on error. Test keyboard, desktop, mobile and offline use. Use the new wide PNG for Open Graph and X, and the separate vertical PNG for Pinterest. Keep the SVG sources. Set the new Tools page’s sharing metadata, descriptive alt text and canonical URL independently of the JavaScript overview.

Hide Run for blocked examples. Preserve `browser_blockers` and show `browser_reason`. Copy and Run use current Setup then code. Reset cancels and restores only that example. Distinguish saved and live results. Retain saved output on failure and retry without switching engines.

## 4. Demos, studies and benchmarks

- Publish Luxembourg Population BI from `applied_project.demo_page`, Luxembourg Population DS/ML from `demo_pages` and studies from `study_pages` at their `public_path`. Preserve same-origin wrappers, `implementation_guides`, `implementation_anchors` and reciprocal links. Map `Demo-Luxembourg-Population/share-demo.mjs` to `/assets/population-share-demo.js`. Restore settings independently across five methods and reloads. Follow `Demo-Luxembourg-Population/README.md` for rebuilds.
- Stage three notebooks with `Demo-Luxembourg-Population/stage-jupyterlite.py` into an empty external folder. [Build JupyterLite](https://jupyterlite.readthedocs.io/en/latest/howto/content/files.html) with `--contents`, then run `website-changes/atlas/install-notebook-recovery.py` on the output. Launch on request, preserving drafts and originals. Avoid global PyArrow preload.
- Show the saved benchmark on expansion. Gate the actual run. Mount one `embed=atlas` frame for `#duckdb-benchmark` and `#clinic-performance`. Keep the clinic viewer at `/sample_data/clinic_benchmark.html`. Preserve measured workloads, two-decimal timings and Reset.

### Self-Service BI & Visual Exploration

- Use [the supplied Quarto source](website-changes/demos/self-service-bi/index.qmd) at `demos/self-service-bi/index.qmd`. Keep the existing `self_service_bi_demo` route `/demos/self-service-bi/`, Demos menu and overview card. Render one title and the shared site navigation with Demos active. The packaged HTML index is for offline use.
- Serve `demo.js`, `demo.css` and `assets/` together under `/assets/data_atlas/demos/self-service-bi/`. Keep the local workers, WebAssembly, licences and sharing data. Ask once per editor per page visit. Shared table data and licences load separately. Preserve the comparison, active technology, data origin and projection notes.
- Keep Tools → Visual Data Exploration Tools at `self_service_bi` after the three-library page. Link [Graphic Walker](https://github.com/Kanaries/graphic-walker), [Perspective](https://perspective-dev.github.io/guide/) and [Huey](https://github.com/rpbouman/huey) using `?tool=graphic-walker`, `?tool=perspective` and `?tool=huey`. Keep the `dataset` index on switches, sharing and reload. Return to `/data-atlas/self_service_bi/#bi-<slug>` even on localhost.
- Test menu, overview and guide entry on desktop and phone. At `?tool=huey&dataset=11`, click Load full demo and check 140 searchable tables in Datasources and only Places loaded in DuckDB (100 rows, 12 cantons, 690,959 residents). Change table, verify fictional labels, switch tools, edit fields, reset, reload and leave through the site menu.

## 5. Publish and verify

- Use `metadata/heads/` once and `metadata/introductions/` as fallback copy only. Never append fallback content to a rendered topic. Align canonical, Open Graph, X, JSON-LD and sitemap URLs. Merge `metadata/sitemap-atlas.xml` without aliases. Follow `date_display` and `blog_policy.card`. Filter eligible items before pagination. Keep one entry per item. Never use build dates.
- Initialise closed Sharing details from active `share` or `sharing` fields `text` and `preferred_hashtags`. Respect edits and clearing. Encode supported fields once, preserving public settings and excluding drafts. Keep Pinterest consent, native sharing and one action per service. Only Copy link uses the clipboard here.
- Refresh caches together. Keep the host validator and browser regression coverage. Compare the generated site with the catalogue, including pages, menus, links, assets, examples and controls. Check shared CSS, keyboard, mobile, history, deep links, gallery, demos and both reports. Atlas preparation covers offline checks and source-data reconstruction.
- Batch-test each runnable example in isolation through the real site controls before release. Verify actual output or charts, display-only presentation, editing, Copy, Run, Reset, Run All and error recovery. During fixes retest affected groups, including shared runtime changes. Run all when scope is uncertain.
- Announce the manual preview. Report passes, failures, blockers, unexpected skips and readiness for commit and push. Preserve unique assertions when consolidating tests.
- After verifying production, compare fingerprints of normalised teaching content against the last successfully processed deployment. Exclude rebuilds and maintenance. Preserve `indexnow-state`. Migrate against that baseline. Stop on missing state or unexplained spikes. Recover from verified history. [Notify IndexNow](https://www.indexnow.org/documentation) only of new or substantively changed pages, deletions and both ends of moves. Advance successes only, retry failures and verify zero submissions after an identical rebuild. Preserve Search Console.

## 6. Proposed demos · await approval

Offer all public datasets via one selector. Link from `browser_analytics`. Report blockers before changing headers or hosting.

- [Spark Rust](https://github.com/tomz/spark-rust) · [PySpark-compatible editor](https://pyspark-in-browser.sparkrust.org/) in `distributed_data_processing` using Spark Wasm and Pyodide.
- [chDB-Wasm](https://github.com/chdb-io/chdb-wasm) · [SQL shell](https://wasm.chdb.io/) in `analytical_architecture_performance`. Test single-threaded `chdb-wasm` on Pages before enabling.
