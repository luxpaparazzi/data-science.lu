# Data Atlas · Sitebuilder

Keep v283 backend-free on [Quarto and GitHub Pages](https://quarto.org/docs/publishing/github-pages.html). This guide overrides historical notes and conflicting reader defaults.

## 1. Build from `infographics.json` alone

- Follow `ordering` and `placement_policy` through `root_pages`, `chapters`, groups, landing pages (even without children), topics, `formula_summary.after_subject`, Further Reading and the directory. Derive counts, menus, breadcrumbs and search. Keep one home per topic.
- Render initial HTML and JavaScript navigation identically, without duplication. Resolve `page_aliases`, `further_aliases`, legacy fragments and artwork `redirects` before scrolling. Preserve URLs, queries, anchors, focus and history.
- Resolve `contextual_workflow` once against `workflow_map.stage_definitions`. Merge `next_step` into `related` without duplicates. Place local Tools before code. Resolve `tool_catalogue` links via `overview_id` and `lesson_id` plus `lesson_anchor`. Keep `directory_tool_ids` internal.
- Follow `display_preferences`. Keep External resources closed even on deep links. Further Reading uses `gap.group_order`, separate examples and annotated readings without generated tool lists or parent links.
- Place inline `notes` by `after` (−1 means summary). Only `placement=claims` enters the closed Claims / Citations panel. Preserve verbatim italic quotes and linked bracketed credits.

- Use “Online publishing” for the Tools group and landing page. Keep the existing `publishing-overview` route. Use `menu_title` for “Conversational AI and LLMs” and the full heading on the page. Refresh both reader SVG layouts and their hotspot coordinates together. Preserve existing download and sharing artwork.

## 2. Integrate the package

- Resolve assets under `/assets/data_atlas/`. Retain `/sample_data/` URLs. Merge applicable `website-changes/{assets,atlas,demos,de,fr}` into host source, preserving newer work. Exclude maintenance files, tests and review pages from publication.
- Follow `index.html`, `atlas-reader.js` and `atlas-reader.css`. Use `path` or `portrait.path` with matching accessible hotspots and `diagram_topic` overrides. Remove “Diagram links” sections. Keep comparisons visible at all widths, code dark and Setup closed.
- Keep `share_path`, `png_path`, `open_graph.image_path`, `pinterest.image_path` and the separate print PDF unchanged. Group Example files and Artwork files as text links. Reserve Save/Download/Export buttons for Demos. Retain native notebook controls.
- Render `implementation_sections` and `duckdb_sections` in order with anchors, subanchors, graphics, panels and `additional_panels`. Mount each explorer once with `atlas-explorers.js`, `atlas-explorers.css` and escaped configuration. Use `example-groups.js`, keeping original indices and placing each `example_ids` entry once.

## 3. Run browser examples

Load panels on expansion and engines on Run or launch. Keep local bundles, licences, isolated workers, lab security policies and MIME types. Use public fixtures. Never execute URL code, live collectors or credential prompts.

| Official documentation | Integration |
| --- | --- |
| [Pyodide 0.27.7](https://pyodide.org/en/0.27.7/usage/downloading-and-deploying.html) · [Packages](https://pyodide.org/en/0.27.7/usage/loading-packages.html) | Use the `python_browser_runtime` worker only for `browser_runnable=true`. Stage `required_files` at declared paths and load `required_packages` before Setup, adding `sqlite3` for wearable sync. Reserve `browser-labs/python-exec.html` for its population lab. |
| [SQLite via sql.js](https://sql.js.org/) | Route by `dialect=SQLite` and `database` independently of Python flags. Preserve `browser-labs/sqlite.html`. |
| [DuckDB-Wasm](https://duckdb.org/docs/stable/clients/wasm/overview) · [Deployment](https://duckdb.org/docs/stable/clients/wasm/deploying_duckdb_wasm) | Reuse `Demo-Luxembourg-Population/load-engine.js` and adjacent `vendor/` including Parquet. Serve raw `.bin`. For `runner=duckdb-wasm`, use `duckdb/atlas-files.mjs` and `createRunner(db, con, atlasRoot)` with an absolute trailing-slash URL. Pass `duckdb_demo`, multi-statement SQL and Setup. |
| [MicroPython Wasm](https://github.com/micropython/micropython/blob/master/ports/webassembly/README.md) · [Hyparquet](https://github.com/hyparam/hyparquet) · [D3](https://d3js.org/) · [Chart.js](https://www.chartjs.org/docs/) · [Plotly](https://plotly.com/javascript/) | Preserve `browser-labs/` with `calculation.html` (MicroPython), `js-lab.html` (Hyparquet), `charts.html` (charts) and Python panels. Python maps need geographic Plotly with `europe_50m`. |

Hide Run for blocked examples. Preserve `browser_blockers` and show `browser_reason`. Copy and Run use current Setup then code. Reset cancels and restores only that example. Distinguish saved and live results. Retain saved output on failure and retry without switching engines.

## 4. Demos, studies and benchmarks

- Publish Luxembourg Population BI from `applied_project.demo_page`, Luxembourg Population DS/ML from `demo_pages` and studies from `study_pages` at their `public_path`. Preserve same-origin wrappers, `implementation_guides`, `implementation_anchors` and reciprocal links. Map `Demo-Luxembourg-Population/share-demo.mjs` to `/assets/population-share-demo.js`. Restore settings independently across five methods and reloads. Follow `Demo-Luxembourg-Population/README.md` for rebuilds.
- Stage three notebooks with `Demo-Luxembourg-Population/stage-jupyterlite.py` into an empty external folder. [Build JupyterLite](https://jupyterlite.readthedocs.io/en/latest/howto/content/files.html) with `--contents`, then run `website-changes/atlas/install-notebook-recovery.py` on the output. Launch on request, preserving drafts and originals. Avoid global PyArrow preload.
- Mount one `embed=atlas` frame on first expansion for `#duckdb-benchmark` and `#clinic-performance`. Keep the clinic viewer at `/sample_data/clinic_benchmark.html`. Preserve measured workloads, two-decimal timings and Reset.

- Publish the `demo_pages` entry with id `self_service_bi_demo` in Demos → Self-Service BI. Copy `demos/self-service-bi/` intact to `/demos/self-service-bi/`. Keep its own index, relative assets and licence notices. Load only the chosen editor. Allow local scripts, srcdoc, blob workers and WebAssembly. No CDN or query service is required.
- Place Tools → Self-Service BI after JavaScript. Keep the subsection links [Graphic Walker](https://github.com/Kanaries/graphic-walker) (`graphic-walker`), [Perspective](https://perspective-dev.github.io/guide/) (`perspective`) and [Huey](https://github.com/rpbouman/huey) (`huey`). Map each to `/demos/self-service-bi/?tool=<slug>` and back to `/data-atlas/self_service_bi/#bi-<slug>`. Preserve `dataset`, resolve reader links to public paths and label mixed implementation lists “Interactive demos”.
- Test the published routes and return links, including hard reloads. Check inputs with `quality-checks/verify-bi-inputs.py` (Pandas, NumPy and PyArrow). Run `quality-checks/verify-v282.py` with Playwright Chromium. Check 690,959 residents for 2026, switching editors, changing fields and Reset. Keep table indices stable. The supplied views include projections documented in the picker.

## 5. Publish and verify

- Include `metadata/heads/` and `metadata/introductions/` once before JavaScript. Align canonical, Open Graph, X, JSON-LD and sitemap URLs. Merge `metadata/sitemap-atlas.xml` without aliases. Follow `date_display` and `blog_policy.card`. Filter eligible items before pagination. Keep one entry per item. Never use build dates.
- Initialise closed Sharing details from active `share` or `sharing` fields `text` and `preferred_hashtags`. Respect edits and clearing. Encode supported fields once, preserving public settings and excluding drafts. Keep Pinterest consent, native sharing and one action per service. Only Copy link uses the clipboard here.
- Refresh caches together. Run relevant `quality-checks/` and host tests. Verify keyboard, mobile, history, deep links, editors, failures, Run All and both reports.
- After verifying production, compare fingerprints of normalised teaching content against the last successfully processed deployment. Exclude rebuilds and maintenance. Preserve `indexnow-state`. Migrate against that baseline. Stop on missing state or unexplained spikes. Recover from verified history. [Notify IndexNow](https://www.indexnow.org/documentation) only of new or substantively changed pages, deletions and both ends of moves. Advance successes only, retry failures and verify zero submissions after an identical rebuild. Preserve Search Console.

## 6. Proposed demos · await approval

Offer all public datasets via one selector. Link from `browser_analytics`. Report blockers before changing headers or hosting.

- [Spark Rust](https://github.com/tomz/spark-rust) · [PySpark-compatible editor](https://pyspark-in-browser.sparkrust.org/) in `distributed_data_processing` using Spark Wasm and Pyodide.
- [chDB-Wasm](https://github.com/chdb-io/chdb-wasm) · [SQL shell](https://wasm.chdb.io/) in `analytical_architecture_performance`. Test single-threaded `chdb-wasm` on Pages before enabling.
