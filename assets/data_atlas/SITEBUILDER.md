# Atlas v301 · Demos and Studies catalogue migration

Read the repository-root AGENTS.md first. The sitebuilder owns the Quarto site, production styling, main navigation, generator, runtime and tests. Work from the read-only assets/data_atlas/ directory. Preserve uncommitted changes and newer fixes. This is a schema migration for existing pages. No new public routes, editorial revisions, blog entries, publication date changes or IndexNow submissions are requested.

## Owner-approved change to the website baseline

The old sitebuilder rule to combine applied_project.demo_page with demo_pages applied through catalogue schema 48. With schema 49 the owner has moved BI into demo_pages. Update that single standing rule in the website's root AGENTS.md to read “Use demo_pages for all Demos, study_pages for all Studies and directory_pages for overview metadata. Generate navigation and cards from the same ordered records. Resolve project references by ID.” Retain other project rules. Keep release instructions out of that file.

## How to read infographics.json

Load assets/data_atlas/infographics.json once in the existing pre-render workflow. For each directory, use the same validated array for the generated menu, directory cards and route checks. Do not separately insert BI or sort by name. Do not parse the sample HTML to discover content.

| Overview | Metadata object | Records in display order | Public route |
| --- | --- | --- | --- |
| Demos | directory_pages.demos | demo_pages | /demos/ |
| Studies | directory_pages.studies | study_pages | /studies/ |

### Directory metadata

- id is the stable overview identifier. title supplies the H1. menu_title supplies the top-level label. overview_label labels the first dropdown entry, for example “All demos”.
- public_path is the overview route. source_path identifies the private local overview relative to the Atlas directory. Never replace the public Quarto overview with this file.
- collection is the exact top-level key to read. Accept demo_pages for demos and study_pages for studies. Fail on missing arrays or an unexpected pairing.
- seo.title, seo.description and seo.canonical_url supply the English head. Keep the existing site-owned social cards, translations, language fallbacks and alternate URLs for the overview pages. Overview metadata is separate from individual entries.

### Shared card and page fields

| Field | Website use |
| --- | --- |
| id | Stable key for lookup, dependencies, tests and deduplication checks. Never derive it from a label. |
| name | Full human-readable item name. Use as fallback only when reading a legacy entry without menu_title. |
| menu_title | Short visible title for the dropdown and card H2. It may differ from the detail page headline. |
| directory_description | Required short card paragraph. Preserve punctuation and numbers. Do not substitute SEO text in schema 49. |
| dataset_note | Optional supporting line. Omit the element and its reserved space when absent. Preserve data credits and fictional-data notices. |
| public_path | Public directory-style URL for navigation, cards and shared destinations. Resolve through the existing base-path and locale helper, including localhost. |
| source_path | Relative local entry point for offline links and host integration. Replaces demo_path on both record types. Never expose it as the public route. |
| open_graph.image_path | Preview file relative to assets/data_atlas/. For example png/luxembourg_population_social.png resolves through the publisher to /assets/data_atlas/png/luxembourg_population_social.png on the current site. Check the actual emitted file. |
| open_graph.image_alt, width, height | Image alternative text and intrinsic size, currently 1200 × 630. Preserve the full aspect ratio. |
| seo | Detail page title, description, canonical URL and keywords. Keep these separate from menu and overview labels. |
| open_graph, twitter, pinterest, sharing | Detail-page metadata, social assets and sharing defaults. Use the existing publishing and share adapters. Do not use Pinterest as the visible card image or preload it. |

Treat labels, descriptions, footer text and alt text as plain text. Escape attributes and HTML text exactly once. Use semantic links, headings and keyboard focus. A complete card is one anchor containing an image, H2, paragraph and optional small footer. Keep rendering and CSS shared. The surrounding layout may differ by section. Preserve legitimate page-level introductions, host-only menu items such as Testing, translations and unrelated edits.

### Reference logic for the site-owned generator

```js
const seenIds = new Set()
const seenPaths = new Set()
for (const [section, key] of [['demos', 'demo_pages'], ['studies', 'study_pages']]) {
  const overview = catalogue.directory_pages[section]
  if (overview.collection !== key || !Array.isArray(catalogue[key])) {
    throw new Error('Invalid collection for ' + section)
  }
  const entries = catalogue[key].map(item => {
    if (!item.id || seenIds.has(item.id) || seenPaths.has(item.public_path)) {
      throw new Error('Duplicate or missing entry ' + item.id)
    }
    seenIds.add(item.id)
    seenPaths.add(item.public_path)
    return {
      id: item.id, label: item.menu_title, href: item.public_path,
      description: item.directory_description, note: item.dataset_note,
      image: item.open_graph.image_path, alt: item.open_graph.image_alt,
      width: item.open_graph.width, height: item.open_graph.height
    }
  })
  // Pass overview and entries to the existing menu and card templates.
  // Apply site-specific URL resolution and escaping at output time.
}
```

Validate required strings, source files, images, destination prefixes and references before writing outputs. Report record ID and offending field on failure. Never silently drop an invalid row. For older inputs only, normalise the legacy project record and demo_path once at the input boundary if backwards compatibility is needed. Never concatenate a legacy BI record into schema 49.

### Relationships and detail pages

- applied_project retains its educational stages and files. Its related_demos lists the two population demo IDs. A study's related_demos resolves against the same demo index. Neither list defines directory membership.
- Resolve demo study_id against study_pages and builds_on against demo_pages when present. Resolve contextual page_id links by ID, preserving query settings and fragments. The project ID and BI demo ID are different.
- Preserve optional demo asset_path, default_mode, modes, workflow, notebook and tool_guides. Mode values may be paths or structured guide settings. Keep the study method and related links. The catalogue supplies routes, metadata and source references. Detail-page bodies, executable reports and their assets remain in the referenced directories.
- Search the maintained generator, runtime adapters, static and dynamic link resolvers, metadata generators, tests and fixtures for the old nested access, demo_path and positional assumptions such as demo_pages[0] being DS/ML. Use stable IDs for item-specific lookups. Keep original settings, public URLs, redirects and saved views.

### Private HTML examples and acceptance

Open quality-checks/directory-examples/Demos.html and Studies.html locally for visual inspiration. They demonstrate the shared data mapping using the approved Navy layout. Both are generated snapshots with embedded images and links to public pages. The separate demos/index.html and studies/index.html provide local offline links. Do not publish these reference files, copy their header or import author scripts. The production implementation belongs in the existing site workflow.

Generate before Quarto reads its navigation configuration. Update only the generated regions or use the existing template hooks. Do not overwrite entire index.qmd files. Verify a temporary fixture with a renamed, reordered, added and removed item updates both menu and cards without editing either overview manually. Check the absence of a footer on the study, distinct SEO and card titles, local image loading, keyboard, mobile, localised routes and return links. Use the consolidated site validation once. Verify these entries in order on desktop and phone.

| Menu | Label | Public route |
| --- | --- | --- |
| Demos | BI Dashboard Publishing | /demos/luxembourg-population/ |
| Demos | ML Forecasting & Validation | /demos/luxembourg-population-ds-ml/ |
| Demos | Data Exploration Tools | /demos/self-service-bi/ |
| Studies | Luxembourg Population | /studies/luxembourg-population/ |

Integrate all three demos inside the main website shell with working navigation and return links on localhost and production. Keep the Data Exploration Tools guide in the Atlas. The interactive demo must open from its existing Demos entry. Avoid duplicate headers and share controls.

Apply the root import rules to rendered output too. Use catalogue and metadata inputs, educational assets, data, approved demos, studies, labs, licences and their dependencies. Exclude root reader, blog and comparison files, author scripts, instructions, internal previews, templates/, website-changes/, quality-checks/ and release-history/ from automatic publication. Match root exclusions only at the root. Review demo assets selectively. Trace existing consumers before replacing dependencies. Never bulk-copy the Atlas or install supplied patches. Keep production CSS, JavaScript, components and tests site-owned. Leave the offline reader and supplier QA to the author.

## Existing integration behaviour to preserve

- Use example_placement and worked_example.display. Keep inline illustrations inline and narrative cases in the shared presenter. Show Behind Data-Science.lu directly. Use chapter_end with one collapsed formula recap where applicable and study_topics on the final Time Series topic. Keep one closed External resources disclosure per supplementary subject.
- Resolve supplementary_routes before retired subjects in both resolvers. Preserve fragments and further_aliases. Keep project-or-direct examples available from old links, gallery and project. Reveal ancestors before focus or scrolling. Preserve stagePanel0 through stagePanel7, stage selection on return, browser history and all original example anchors.
- Render tool_overview_html links through the normal resolver. Preserve the four chart tasks, three libraries per task and source URLs. Use one native selector for many choices, inline links for up to three code destinations and a closed list for larger groups.
- Style benchmark and lab summaries like other closed examples. Render the inline_links method anchor to parquet_dashboard_performance exactly once. Keep the publishing overview link, size confirmation, viewer ID and data-viewer. Remove dangling separators. Keep the viewer unloaded until requested.
- Check affected routes, redirects, project links, gallery and responsive layout against the catalogue. Never give visitors downloadable code samples, bundles or companion SQL. Preserve inline source, Copy, explorer links, runtime files and approved image sharing.

## Earlier runtime changes if still outstanding

1. Read infographics.json and refresh the affected static pages, client data, highlighted snippets, runnable flags and results together. Keep the existing IDs, original indices, anchors, URLs, dates and blog eligibility. Do not repair supplied code or expected results locally. Report the example ID, runtime, expected and actual output together if they disagree.
2. Check the revised STATEC diagnostics, Pandas pivot and melt, PyArrow, Polars scan, DuckDB Parquet totals and updated saved results. Check newly enabled Python examples through the website worker, including PyArrow, Seaborn, statsmodels and pytest. Preserve the existing package loader, exact file paths, assertion strength and browser load consent. Regenerate stale caches from current sources. The catalogue now uses Pyodide output for the fixed-split XGBoost result.
3. Include these checks in the same consolidated integration workflow. Test each new or changed runnable example through the website. Include affected dependants of a shared change. Reuse valid results for unchanged inputs. Retry only the affected scope after a fix. Follow the root manual for progress, manual preview and commit readiness. Leave Git operations to the owner.

## Technical reference for affected components

Use only the sections relevant to the change. These describe behaviour to preserve. They do not request additional rebuilds, data preparation or repeat tests.

After the essential explanation, use `reader_order` for chapter panels. Claims / Citations → Examples or Project → Plots — Luxembourg Population → Python — Luxembourg Population → More plots → More Python examples → SQL — Luxembourg Population → More SQL examples → More code — <language> → Tools → External resources. Omit empty panels. Close panels initially and respect explicit reader settings. Keep nested controls with their parent and open ancestors on direct links. Use the summary as the sole title. Keep all primary explanations and diagrams visible. Behind Data-Science.lu is the only expanded case, with one heading and no disclosure. Give a case real inputs, a result and a limit on its interpretation.

Introduce general languages and products at discipline level. In local Tools show the operation and its purpose, using `task_detail` where present. Keep package descriptions and `method_notes` in the directory. Render `operation_notes` beside the relevant code and `method_tools` as linked functions with settings, code and interpretation. Preserve the comparison with the same interval method and group order. Merge tool profiles into Tools. Keep outcomes in Examples.

For Project · Luxembourg Population, render one closed disclosure with a labelled Stage select and previous and next controls. Show the selected stage’s question, concept, calculation, interpretation and named data view. Support only bold and line breaks in those fields. Preserve keyboard navigation and all 36 example fragments under Calculations and code. Explain how the figures support the conclusion. Avoid extra titles, workflow labels, file lists and promotional rows. Use `data_views` and `data_view_names` for explorer links with `?tool=perspective&dataset=N`. Use `source_previews` as escaped text for scripts and archive contents. Keep source inputs available to the runtime. Never start a large runtime from a link or disclosure alone.

Keep the dark page header. Use a light background, readable dark text and restrained accents in embedded landscape and narrow diagrams, including internal heading bands. Preserve chart encodings and hotspots. Keep standalone social, Pinterest and share assets separate.

For evidence, show `context` outside quotation marks. For `presentation: attributed_summary` show only that context and the linked source. Retain the source extract for verification. Show remaining quotations verbatim with their credit and no repeated type heading. Keep `highlight` cautions visible.

Keep the gallery at /data-atlas/data_visualization_principles/#python-plot-gallery. Derive entries from plot_gallery and section=plot. Keep original Setup, View source code, Copy, documentation, animation and hover behaviour. Resolve example_links to the canonical subject and fragment. Preserve rule_table, inline_docs, sampling_design, the clustering comparison and section hotspots.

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
- Keep `atlas-tool-block` markup in section bodies. Load `browser-labs/atlas-tools.js` once on these two pages, preserving sibling CSS and `chart-data/`. Use the supplied local D3, Chart.js and Plotly bundles once. Map `section_hotspots` in both layouts to local section anchors, using their labels. Resolve Atlas fragments and demo paths to hosted URLs. Preserve the saved starting charts, isolated timed workers, source data, accessible tables, licence notices and last valid result on error. Test keyboard, desktop and mobile use. Use the new wide PNG for Open Graph and X, and the separate vertical PNG for Pinterest. Keep the SVG sources. Set the new Tools page’s sharing metadata, descriptive alt text and canonical URL independently of the JavaScript overview.

Hide Run for blocked examples. Preserve `browser_blockers` and show `browser_reason`. Copy and Run use current Setup then code. Reset cancels and restores only that example. Distinguish saved and live results. Retain saved output on failure and retry without switching engines.

### Demos and studies

### Data Exploration Tools

- Serve `demo.js`, `demo.css` and `assets/` together under `/assets/data_atlas/demos/self-service-bi/`. Keep the local workers, WebAssembly, licences and sharing data. Ask once per editor per page visit. Shared table data and licences load separately. Preserve the comparison, active technology, data origin and projection notes.
- Keep Tools → JS for Data Visualisation → Data Exploration Tools at `self_service_bi` after the three-library page. Link [Graphic Walker](https://github.com/Kanaries/graphic-walker), [Perspective](https://perspective-dev.github.io/guide/) and [Huey](https://github.com/rpbouman/huey) using `?tool=graphic-walker`, `?tool=perspective` and `?tool=huey`. Keep the `dataset` index on switches, sharing and reload. Return to `/data-atlas/self_service_bi/#bi-<slug>` even on localhost.
- Test menu, overview and guide entry on desktop and phone. At `?tool=huey&dataset=11`, click Load full demo and check 140 searchable tables in Datasources and only Places loaded in DuckDB (100 rows, 12 cantons, 690,959 residents). Change table, verify fictional labels, switch tools, edit fields, reset, reload and leave through the site menu.

### Population integration

Use one collapsible sidebar for each population demo. Keep report and editor at the top. Preserve method, workspace, dataset, place, year, model, threshold, map and filter state independently. Keep the three compact SQL views and the two contextual links beneath the JavaScript and Parquet reports. Retain the same-origin dependencies for all ten reports, source previews, study, licences, workers and shared dashboard controls. Preserve the BI .html redirect with queries and fragments. Refresh dependent caches together.

**Delivery methods.** Default to #present. Keep the collapsible method rail at phone width, the explanation under How it works and all five fragments. Preserve the dataset description. Apply lens, focusPlace, focusYear, direction and focusModel independently once options exist. Missing or invalid settings must leave valid selections intact. Preserve the four-digit place code, query and fragment across methods, Back, reload and sharing. Forward both search and hash into the frame. Use `currentShareURL(location.href, demoFrame.contentWindow)` from share-demo.mjs for the host menu.

1. **#analyse** opens saved output at the introduction unless an example was requested. Keep the 21 DS/ML anchors. Check that the only #density-comparison is in #notebook-dashboard after the last numbered input, BI 28 and DS/ML 35. Offer live and saved views in #rightTools only here. Set data-session on #work to live or saved.
2. **#present** uses Quarto. Preserve raw HTML fences and map publication in both QMD sources. Python prepares BI measures, rankings, forecasts, errors, clusters, the 18 alert thresholds and both maps. JavaScript selects and draws prepared values. Rebuild Python outputs when options change.
3. **#compare-js** calculates from JSON. **#compare-parquet** uses Hyparquet and JavaScript. Keep the inputs distinct. Share one pending read of each DS/ML Parquet input between report and dashboard. Transfer decoded inputs once to the editor. Copy must include runnable inputs and dependencies.
4. **#explore** runs SQL only on request, including on deep links. Serve fixed-queries.js, SQL sources, standalone controller, data/density/facts.parquet, worker, compressed binary and signed extension together over HTTPS with correct MIME types. Serve the versioned .bin as raw bytes without a second Content-Encoding. Show the combined transfer estimate before activation. Retain saved tables until queries succeed. On failure keep results, Retry and a separate JS link. Leave the isolated edit sandbox intact. Keep the chapter SQL instance separate from the demos and benchmarks.
5. The BI activation in explore.js and DS/ML activation in ds/engine.js each call checkDensitySQL once per activation. The shared dashboard defines it. The publisher replaces only the marked dashboard region. Never inject a second call. Join forecasts in the DS/ML query and leave the engine idle after switching away.

In methods 02–05, keep Code and results in the wrapper. Bind Full report, Source files, Code editor and Report SQL to the existing frame. Preserve `view=examples`, `view=result`, `view=code` and `view=both`, keyboard support, filters and separate drafts. Keep generated example sections out of the report template. Test two edited files, method switching, Run, Reset file, Reset all files and Reset filters independently. SQL source views remain read-only. Retain Copy and manual text selection on clipboard failure. Omit download buttons.

**Reciprocal links.** Synchronise atlasGuides in demo.js with implementation_guides.bi and .ds. Update #tip documentation at load and on method or SQL status changes. Keep the desktop title shortcut, mobile Guide, measure and analysis shortcuts aligned with the active report. Resolve public links through public_path plus settings, offline links through source_path plus settings. Preserve topic anchors, including Further Reading. Open Atlas links in a new tab with noopener and keep the original frame mounted. Check the density ratio, decline threshold and correlation targets, the DuckDB link before and after activation, and returns to `?topic=groups#compare-parquet` and `?topic=forecast#present`.

### JupyterLite when affected

Use the maintained website build and recovery workflow. Preserve staged content paths, original copies, browser drafts and on-demand loading. Check a fresh profile and a profile with saved changes.

- Serve the Pyodide kernel and required packages on demand. BI imports PyArrow before pandas and reloads two nonempty buffered Parquet files. Avoid global PyArrow preload. DS/ML uses scikit-learn and browser JSON, including ../data/rows.json for independent startup. Produce public Parquet files with desktop Python. Keep the public SQL and Parquet methods enabled.
- Refresh the site and Lite service worker, jupyter-lite.json, api/contents/ and files/ together. Preserve browser workspaces, native notebook Save and Export and recovery in a fresh storage namespace. Never clear storage, grant global script trust or autorun a notebook from a link. If packages fail, offer saved results or local JupyterLab.
- On the deployed origin test both a clean and an edited profile. Check iframe permissions, restart kernels, run all cells and compare final dashboards with saved views. Start DS/ML independently and check 100 municipalities and 500 forecasts. Save and reopen a draft and open an original copy in another tab without disturbing the draft.

### Population acceptance checks

Use the following baselines for the bundled 2026 data. Keep raw precision for calculations and thresholds. Display comparable measures consistently and counts and years as integers.

- Test both routes with no fragment and all five modes on desktop and phone. Check seven SQL examples, cold cache, failed requests, retry, saved output, split controls and shared views. Restore `?lens=density&focusPlace=0204&focusYear=2026#compare-js` and the same place without lens. Change year, sort, model and measure.
- BI totals are 690,959 residents, +8,986 (+1.32%), 83 increases and 17 declines. Esch-sur-Alzette has 38,275 (+353). Differdange leads Esch canton by gain (+632). Contern grew 6.15% against a 4.13% forecast.
- Density in residents/km² is 267.15 nationally, 2,667.25 in Esch (rank 2) and 243.60 in Contern (229.49 in 2025). Check the expanded calculation and all 100 rows in both sort directions. Allow for the study’s display rounding.
- Growth test MAE in percentage points is 1.213 for the three-year average and 1.243 for linear regression. The separate prior-log-density regression gives 1.234. The 2026 average-model error is 1.228 over 100 forecasts. Pooled density MAE is 3.223 versus 3.376 residents/km². At 15%, the 300 test cases give 6 correct alerts, 16 false alarms, 39 missed declines and 239 correct non-alerts. For nearest neighbours in 2024 check Kehlen’s leading absolute error and signed residual of +5.31 points.
- The study uses its own HTML, study.css, study.js, population.js and logo. Keep the map polygons, 100-place ranking and single selector. No Atlas, notebook or database runtime is needed. Allow zoom and flexible width up to 1,310 px. Omit header.mast when the host supplies branding. Keep #showSource beside the date in main .title, site sharing and Share place without duplicate controls. Check the two footer links, #density, `?place=0204#local` and `?measure=density&place=0204#local`. Rate, gain and density changes must update the profile, chart, map and shared link. Test Lac de la Haute-Sûre, history and both rankings at 320 px.

### Embedded benchmark behaviour

Use one closed, keyboard-accessible details.atlasBenchmark per viewer with data-viewer and one summary. Use duckdb_benchmark.path under /assets/data_atlas/ for “Interactive benchmark — DuckDB-Wasm vs JavaScript”. Resolve benchmark.viewer and benchmark_link.viewer to the clinic viewer for “Interactive benchmark — Three million simulated visits”, including the publishing overview. Keep methodology and measured data accessible. Create a titled iframe only on first expansion, retain it on collapse and use ResizeObserver with a scrollable fallback. Only Run locally starts the benchmark. Keep Reset / stop, the standalone URLs, the real SQL editor and the simulated column scan distinct. Check all ten placements, deep links, reopening and saved results at 390 and 1,380 px. Display timings in milliseconds with two decimals, including trailing zeros.

### Publishing

- Use `metadata/heads/` once and `metadata/introductions/` as fallback copy only. Never append fallback content to a rendered topic. Align canonical, Open Graph, X, JSON-LD and sitemap URLs. Merge `metadata/sitemap-atlas.xml` without aliases. Follow `date_display` and `blog_policy.card`. Filter eligible items before pagination. Keep one entry per item. Never use build dates.
- Initialise closed Sharing details from active `share` or `sharing` fields `text` and `preferred_hashtags`. Respect edits and clearing. Encode supported fields once, preserving public settings and excluding drafts. Keep Pinterest consent, native sharing and one action per service. Only Copy link uses the clipboard here.
- Preserve existing IndexNow state. Follow the website baseline for deployment. No submission is requested by this handoff.
