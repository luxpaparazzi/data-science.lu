# Luxembourg Population - Analytics technology comparison

## v201 · Readable JavaScript

The population examples now show how each municipality is selected, measured and ranked. Run previews changes in isolation. From the demo directory run `python source/build-comparisons.py` and `python build-source.py` after changing the lessons. Render the Quarto report again when its script changes.


Start at index.html. The first four examples can be viewed from the extracted folder. The fifth uses browser modules, a worker, WebAssembly and same-origin data files. For all five, use ordinary static hosting. For a local preview only, open a terminal in the extracted folder, run python -m http.server 8000 --bind 127.0.0.1 and visit http://127.0.0.1:8000/. No Python service, database server or hosted notebook is needed for publication. The hosting platform must allow same-origin workers, WebAssembly and JavaScript.

## Shared Atlas data

Run `python build-atlas-data.py` from this folder to rebuild the annual CSV, SQLite database and SQL script in the parent sample_data folder. Keep the complete Atlas directory together. The municipal series contains 100 municipalities over 16 years. Filter to a single year before adding the counts. The Parquet dashboard uses [Hyparquet](https://github.com/hyparam/hyparquet) to read 100 wide records with 16 year columns. JavaScript computes growth. The optional DuckDB-Wasm view uses SQL.

## Reader routes

- index.html#analyse displays the full notebook with the saved outputs inline. For local execution use the packaged analyse.ipynb and keep sample_data/ beside it for local execution in JupyterLab. The widget requires a kernel.
- index.html#present pairs the business report with its source. present.qmd calculates the findings in Python from municipalities.json. present.js handles the controls and present.css defines the appearance.
- index.html#compare-js and #compare-parquet share their dashboard logic. The build inlines JSON or the reader and Parquet file into each HTML. The buttons show the loading, filtering, measurement and ranking functions used in those builds.
- index.html#explore opens the SQL dashboard. Open explore.html directly for the widest view and bookmarkable filters. The embedded panel has its own URL state. The map can select a municipality even outside the current canton. Select the same area again to return to its peers. The ranking and map retain the canton as comparison context. The first year is a baseline. Annual comparisons start in 2012 because 2010 lacks a municipal observation. Drill-through shows all 15 comparisons. The CSV button exports the current table.

## Rebuild

Use Python 3.12 and pip install -r requirements.txt. Rerun analyse.ipynb from the project directory. Install Quarto CLI for both publication views. Save the executed notebook with outputs. Run these commands from this folder in order.

    quarto render analyse.ipynb --to html --embed-resources --no-execute --toc --toc-depth=2 -M echo:true -M code-fold:false -M toc-title:"Analysis stages" -M pagetitle:"Open Data to Decision Making"
    quarto render present.qmd

The second command runs Python with Jupyter and builds a self-contained HTML page. Use python render-brief.py to render and refresh the source preview in one step.

    python prepare.py
    python prepare-map.py
    python source/build-comparisons.py
    python build-source.py

The builds target the saved 2026 release. Review all narrative, time bounds, municipality keys, comparisons and assertions before changing the release. The SQL demo uses a wide Parquet file with one row per municipality. query.js uses a worker to load and reshape it, then calculate.js queries 1,600 observations. The national snapshot is present in HTML. Ordinary JavaScript loads the map and rows immediately. Only Load DuckDB SQL fetches the optional SQL components. The browser reads the 9.18 MB compressed engine only. Browsers without DecompressionStream keep the JavaScript map and saved benchmark results. The progress bar estimates engine transfer time from bytes received. Startup, extension loading and the first SQL query are separate phases. A versioned Cache API entry can survive page reloads. Storage is best effort. Later slicers query memory. The two modes check all 1,600 observations before switching. For this dataset the JSON demo is the lightest choice.

## SQL comparison

The map calls calculate.js whenever a filter changes. Before activation, local.js ranks JSON records and sums annual totals. The SQL previews follow filters but do not execute. On activation explore.js imports query.js, connects to a worker, registers the Parquet file and verifies 1,600 values. It passes db.query to calculate.js. The Promise.all branch executes three queries and returns rows for JavaScript to draw.

- rank.sql compares each municipality to its previous year and sorts peers.
- trend.sql totals each year for the selected place, canton or country.
- leaders.sql ranks all cantons independently and returns the leader in each.

The three downloads are generated statements for the active selection. To use them separately, first create the observations table as shown in query.js. The SQL Run button repeats one active query and previews the first five rows. Editing a JavaScript calculation changes its local preview only. Read-only setup modules run as part of the application.

The Quarto source preview is read-only. Rebuild it with python build-source.py.

## Data and runtimes

- https://www.data-science.lu/data-atlas/data_analytics_lifecycle/
- STATEC LUSTAT DF_X021 https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile
- Code list https://lustat.statec.lu/rest/dataflow/LU1/DF_X021/1.1?references=all
- ACT boundaries, CC0 https://data.public.lu/fr/datasets/limites-administratives-du-grand-duche-de-luxembourg/ . The 2023 commune geometry is projected to Luxembourg coordinates and reused for all years. Verify current boundaries before reuse for other time series.
- https://duckdb.org/docs/stable/clients/wasm/deploying_duckdb_wasm . DuckDB-Wasm 1.33.1-dev57.0 with the matching v1.5.4 wasm_mvp Parquet extension. Keep the module, worker, engine and signed extension together. The MVP build uses one worker and does not require multithreaded cross-origin isolation.
- https://github.com/hyparam/hyparquet version 1.35.3. The bundled readers and runtime licences are under vendor/. No CDN or online tile server is required.

See SITEBUILDER.md for integration. All files here contain public material. Browser filters do not enforce permissions.

When upgrading the engine run python pack-engine.py /path/to/duckdb-mvp.wasm with the upstream engine outside this folder after updating the matching runtime components. Publish engine.json with the generated .bin. Do not change the bytes of either file. When replacing the data refresh the firstView snapshot in explore.html and check its figures against the new extract. After changing any teaching source run python build-source.py.


## Query benchmark

Open benchmark.html to see measured results or run a test over HTTP. The benchmark reuses the demo runtime. Its SQL files load only when the reader explicitly starts a measurement. Compare the day query first with the full scan and then with binary search. The real population case is separate from simulated service records. The query source is measure.js and analysis-worker.js. Raw timings are in trial1.json (grouped tests) and trial2.json to trial4.json (ordered day filters). Each run includes the real population check.

## Reading views · v190

Use one notebook pane. Pair only the Quarto report with its source. Serve both frames from the same origin for linked navigation.

## v193 · Demo maintenance

## v200 · Demo sharing artwork and metadata

Use infographics.json → applied_project.demo_page. Copy the demo head metadata into the initial public page HTML. Set canonical and og:url to the real demo route without filters. Keep the full current settings URL for sending and copying. The social card is a national example for every selection.

Publish png/luxembourg_population_social.png (1200 × 630) and png/luxembourg_population_pinterest.png (1000 × 1500) under /data-atlas/. Use the portrait for Pinterest. Use the supplied alt text. Use sharing.platforms for the selected destination. Reserve sharing.text and preferred_hashtags for generic fallback. Leave Copy link URL-only. Do not display hashtags in the demo or blog.
 
To refresh, capture share-preview.html in a browser at the two export sizes with device scale 1. It reads source/rows.js and source/measure.js. Verify both images in compare.html#luxembourg_population and review dates and captions after data changes.

## v199 · One Share button

1. The demo now owns #shareDemo in index.html. Remove the old extra share action. Preserve this button on all tabs and when code is hidden. It uses device sharing or a copy-link dialog without a host adapter.
2. To reuse the normal site menu, connect the existing button once after the same-origin frame loads. Adapt the frame and menu names to the host. For a direct page use window instead of demoFrame.contentWindow.

```js
import { currentShareURL } from "./Demo-Luxembourg-Population/share-demo.mjs";
const demo = demoFrame.contentWindow;
demo.openDemoShare = ({ title, text, platforms }, trigger) => openStandardShareMenu({
  title, text, platforms, trigger, url: currentShareURL(location.href, demo)
});
```

3. Use this link for every destination including Copy link. Forward the public query and hash to the embedded demo on arrival. Preserve report filters, tab, layout and selected Quarto file. Exclude edited code and notebook contents.
4. For the live notebook set demoFrame.contentDocument.getElementById('work').dataset.session to 'live' or 'saved' on each switch. On ?session=live#analyse open the published notebook in JupyterLite without executing cells. The saved view can restore a numbered exercise. A recipient uses their own browser storage.
5. Check that sharing restores the mode, layout, report page and controls. The map opens with its JavaScript calculation. DuckDB activation remains optional. Keep the workspace height defined in demo.css and omit duplicate Atlas bars above the dashboard.

## v199 · Quarto source buttons

The four filenames switch the read-only source pane. Keep the report mounted. Do not convert these buttons to downloads. Deploy the whole source/ folder including all four highlighted previews. Refresh them using python build-source.py when files change.

## v197 · Quarto

Deploy present.html as a static report. Keep present.qmd, present.js, present.css and municipalities.json as the editable originals. Run python render-brief.py to rebuild with Quarto and Jupyter. Python prepares the rankings and comparisons before publication. The browser only draws and switches the results. The source preview is read-only. The Quarto visual editor is available in [RStudio](https://quarto.org/docs/visual-editor/) and [VS Code](https://quarto.org/docs/tools/vscode/).

## v195 · Notebook controls

Remove the standalone .ipynb download button from the host and demo. Keep analyse.ipynb available to JupyterLite. Use its built-in Save and Export options. Keep the introduction once and preserve all other modes’ downloads.

## v193 · Demo integration

- Replace the demo folder and retain your live JupyterLite integration. Keep the saved and live controls in #rightTools. Remove the obsolete source/analyse.ipynb.html preview and any injected notebook source pane or duplicate notice.
- Keep one introduction per tab. Use the divider arrows for Quarto, JavaScript, Parquet and DuckDB. Let demo.css size #work and #codePanel. Remove host height caps and clipping on the editor. On mobile the arrows switch panes.
- Forward the public URL settings to the demo as described in v197.
- Verify that hiding and restoring code preserves filters, SQL and edits. The Atlas link explains the eight stages of the analysis.

## Live notebooks (pagebuilder implementation)

1. Deploy [JupyterLite](https://jupyterlite.readthedocs.io/) with its Pyodide kernel on static HTTPS hosting. Keep the existing direct Pyodide runner for individual Atlas code blocks. Do not inject a custom cell editor.
2. On #analyse show analyse.html immediately. Add **Open live notebook** in the result toolbar. Only on request, open analyse.ipynb in JupyterLite’s Notebook interface in that pane. Keep **Saved view** available. Use native cells, Run and Shift+Enter. Do not auto-run code or redirect exercise shortcuts into the live frame.
3. Publish analyse.ipynb beside sample_data/ with luxembourg_population.csv, lustat_population.xml and area_names.csv. Verify [kernel file access](https://jupyterlite.readthedocs.io/en/stable/reference/contents.html) and [compatible packages](https://jupyterlite.readthedocs.io/en/stable/howto/pyodide/packages.html). Keep the file tree intact.
4. In a fresh browser restart the kernel and run all 42 code cells in order. Check 690,959 residents and a gain of 8,986, plots, scikit-learn, SQLite, ipywidgets and the PyArrow Parquet round trip. Flag unsupported steps and offer saved results or local JupyterLab. Never label saved output as a successful run.

Keep the packaged introduction once. JupyterLite normally stores notebooks in IndexedDB for this site and browser profile. Clearing site data can remove edits. Use only JupyterLite’s built-in Save and Export actions.

## Demo layout

Copy the entire demo folder. Keep the five tabs directly above the panes and the compact toolbar inside each pane. Keep Python visible before saved outputs. Preserve demo.css, notebook.css, source/source.css and present.css. Offer present.qmd, present.css, present.js and municipalities.json together. The generated present.html remains self-contained.

## Sharing checklist for every demo

Even a single-mode demo needs its own sharing images, alt text and destination copy in `infographics.json`. Use `applied_project.demo_page.sharing.platforms` for Luxembourg Population and `demo_pages[].sharing.platforms` for additional demos. Match all chapter `share.platforms` destinations and their fields. Replace sample metadata before publication.

Pass `platforms` through the standard Share menu. Choose the selected destination’s text, title or description, attach its permitted hashtags once and respect empty lists. Use one Threads topic and the portrait for Pinterest. Where prefill is unavailable, offer copyable text. Copy link stays URL-only. Preserve the active report, layout and filters in the URL. Exclude edits, notebook contents and browser storage. Test a reopened link and run `python metadata_release.py` from the Atlas root before release.
