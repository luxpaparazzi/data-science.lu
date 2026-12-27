# Population demo integration · v261

### Population demos

Deploy the complete Demo-Luxembourg-Population tree with both public wrappers in demos. Use the same origin. Keep the existing five fragments and both existing public URLs. Serve the supplied HTML. If rebuilding, run `python -B publish-density.py` once from the demo directory. It rebuilds the notebooks, report tables, previews, example sections and study inputs. Preserve the raw HTML fences in both QMD files and the map publication step. Refresh wrappers, panels, JS, CSS and vendor assets together.

- In 01 preserve saved outputs and the optional JupyterLite launch. Stage both notebooks with stage-jupyterlite.py. The last output follows cell 28 for BI and 35 for DS/ML. Keep the existing 21 DS/ML example anchors.
- In 02–05 leave Code and results in the outer page. Keep Full report, Source files, Code editor and Report SQL bound to the existing frame. The `view=examples`, `view=result`, `view=code` and `view=both` parameters describe the selected layout. Preserve filters, focus fields, fragment, draft isolation and keyboard controls. Include sections.css. Keep the generated examples region out of the report template.
- In 03 and 04 transfer each decoded input once to the editor. Verify that copied and saved files include all inputs and dependencies. Keep JSON and Parquet as distinct input paths. No source/inputs.js fallback is required.
- In 05 serve fixed-queries.js, the SQL files, the standalone controller and ds/engine.js with the matching Parquet assets, worker, compressed binary and extension. Use the combined transfer estimate shown in the wrapper and SQL report. Require activation before large reports even on deep links. Preserve the dataset sentence and serve the shared split-view.js from the Atlas root. Show saved output until the queries succeed. In case of failure preserve the tables, offer Retry and a separate JS link. Remove stale local.js, source/map.js and ds/source/inputs.js from old deployment manifests. Keep source/rows.js for share previews.
- Check Esch-sur-Alzette in 2026 at 38,275 residents, a gain of 353. Differdange leads the Esch canton ranking with 632 more residents. For DS/ML check the three-year average in 2026 at 1.228 percentage points over 100 forecasts. At 15% the 300 test cases give 6 correct alerts, 16 false alarms, 39 missed declines and 239 correct non-alerts. For nearest neighbours in 2024, Kehlen must lead the absolute errors with a signed residual of +5.31 percentage points.
- Test the published origin with a cold cache, a failed engine request, retry and an edited notebook workspace. Run both notebooks end to end in the deployed JupyterLite environment. The local browser could open, edit and restore them, but the external Pyodide module did not load there. The Python execution check used an in-process IPython kernel.

## v256 · Tools and DuckDB

See the [current integration checklist](../SITEBUILDER.md) for the four local interactions. Keep the existing DuckDB-Wasm demo, real SQL runtime and benchmark separate from the simulated column selection. Apply the three editorial decisions only against the verified deployment history.

Follow the [current integration checklist](../SITEBUILDER.md) for all nested artwork, concept links and the DuckDB-Wasm fragment. Preserve the existing browser runner and report routes.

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

Keep the 212 Atlas routes and their editorial dates. Refer to the current release record in the root SITEBUILDER.md for demo and navigation changes.

## Retained v252 integration requirements

Apply these rules to all Atlas routes and translated wrappers. The catalogue remains authoritative. Deploy its matching static fragments, reader, styles, demo files and runtime adapter together.

### Contextual workflows

Remove the lesson Workflow disclosure and its repeated nine-stage list from the desktop and mobile templates. Keep the nine-stage map on Data Disciplines and The Data Science Workflow, including their accessible text and existing links. Keep the separate eight-step applied project and dashboard guide intact.

For each contextual_workflow entry, resolve its one-based stage against workflow_map.stage_definitions. Use the stage label and target, followed by application as plain text. Link to the canonical target except on the target itself. Show the rows once below the concept explanation and before examples. Put Further Reading rows inside the collection, above the articles. Stack label and text on phones. Do not generate a second list from workflow_stages, expanded or the old navigator. Hydrate static content in place.

### Bidirectional implementation links

Use implementation_guides.bi and .ds in infographics.json. The matching demo.js and demo.css drive both Luxembourg Population pages. Rebuild the atlasGuides constant from this field if the source changes. The five fragments are #analyse, #present, #compare-js, #compare-parquet and #explore. Place documentation links in #tip after the How it works explanation at initial load and every method or SQL status change. Allow wrapping. Keep links available before and after DuckDB activation. The DuckDB link opens /data-atlas/duckdb/. Preserve current filters by opening linked material in a new tab.

After the workflow rows, resolve each implementation_links page_id to its public_path plus settings for the hosted site. Use demo_path plus settings inside the ZIP. Keep both demo variants clearly labelled and deduplicate only exact page and settings matches. Preserve example URLs. Test all 32 pairs across both directions and all ten method views, including a direct load, method switch and SQL activation. Do not start a worker when following a theory link.

### Quiet dates and title focus

Use only the sitemap date. Resolve editorial.sitemap_lastmod_on when present, otherwise editorial.last_major_update_on. If absent or null, omit the complete date element and separator. Show Last updated: DD.MM.YYYY once in the reader, topic header and blog card. Keep the time element's datetime, XML and structured dates in ISO format. Preserve the catalogue's internal creation, provenance, status and chronological sorting. Never use a build date or infer a missing update date from creation. Do not surface archive, split or publication labels.

Use regular 0.75rem text with adequate contrast, right aligned on the title row where it fits and below on mobile. Keep heading focus for assistive technology. Suppress the inset outline only on static route headings with tabindex=-1. Preserve visible focus on all controls, links and expandable summaries. Remove stale injected headings when hydrating. Compare the 143 visible dates and 69 omissions with the 212 canonical sitemap records.

### Publication review

Against v251, DuckDB is the only major update. Preserve creation on 25.12.2026 and use 26.12.2026 for the new browser query and explanation. Keep a single updated blog entry. No new or removed canonical pages. The contextual links summarise existing methods. Navigation, styling, date formatting, generated files and documentation alone have no publication effect. Keep the full sitemap and existing Google Search Console integration.

Compare page-level teaching fields against the last successful production deployment on indexnow-state. Preserve pending changes and migrate the prior baseline before changing field selection. Review new substantive examples and results. Exclude generated markers, context navigation, link targets, style and labels. Do not hash the catalogue or a complete lesson. Hold unexpected mass changes for diagnosis. Submit only qualifying URLs after successful deployment. This ZIP does not deploy or notify search engines.

# v252 · DuckDB and browser benchmark

Show Tools → DuckDB immediately after SQL. Nest DuckDB-Wasm as an anchor in the existing lesson. The new patient SQL demo is the only substantive change relative to v251.

Follow [the current sitebuilder instructions](../SITEBUILDER.md). Keep the existing demo runtime and saved measurements. Publish the revised benchmark page, script and stylesheet together. The main DuckDB lesson uses a separate database instance for editable SQL. Load each runtime only when requested. Preserve deployment-based publication review and the existing demo dates.

# Sitebuilder · v242 release

Replace the BI analyse.ipynb and analyse.html together for the updated Atlas labels. Keep project IDs, computations, outputs and dashboard state intact.

the Time Series chapter links to the current DS/ML forecast results with ?topic=forecast#present. Preserve both demo routes and all five methods. These ten reports and the 36 shared project links are unchanged from v239. Refresh the Atlas routes and examples as described in ../website-changes/README.md. No notebook data migration is needed.

## Earlier notebook integration

## Notebook and chart updates

Follow the [website integration checklist](../website-changes/README.md). Replace the BI and lifecycle notebooks and saved HTML views. Rebuild JupyterLite with the staged files below. Check the shared examples for distribution shape, sampling means and visual encoding against the Atlas. Keep existing editorial dates and the print edition.

## Quarto publication

Python computes BI indicators and rankings, DS/ML scores, residuals, cluster summaries and all 18 alert thresholds, plus the maps in both reports. JS selects, formats and draws saved results. New options require a Python rebuild. Keep both QMD sources, indicators.py, ds/evaluation.py, quarto_metrics.py, the publishers and the shared dashboard in sync. From Demo-Luxembourg-Population run `python -B publish-density.py` and `python -B verify-rebuild.py --check-shipped` for source changes. The supplied HTML is ready to serve.

Keep the method explanation in the outer demo page. Show saved rows for 05 before activation. Publish all 35 source previews with the regenerated reports and refresh the browser cache. Verify the DS/ML 15% threshold and the BI map for a matching year and municipality.

## Deploy the Atlas and rebuild JupyterLite together

1. Install the complete v235 Atlas asset tree under `assets/data_atlas/`. Keep `website-changes/` outside public assets. Its README covers the existing host integration. Preserve later website edits. Replace both notebooks, both saved HTML views, the ten reports including those views, dashboard code, source files, data and offline catalogue together.
2. Regenerate navigation, search, topic routes, static heads, sitemap, share previews and the print download from this release. Serve `/data-atlas/apache_arrow_pyarrow_parquet/` directly with the matching canonical URL. Place the topic between Data Structures and Storage Formats and Big Data. Publish the two infographic orientations, example pair, downloadable SVG and PNG, 1200 × 630 social card and 1000 × 1500 Pinterest card at the catalogue paths. Keep the existing six benchmark links.
3. Match the root reader in `index.html`. Render the primary `population_demo` plus each optional `population_demo_links[]` entry. Resolve page IDs against `applied_project.demo_page` and `demo_pages`, retaining query before fragment. Link to BI `?exercise=22#analyse` and DS/ML `?exercise=13#analyse`. Show the optional catalogue tool `lesson_id` alongside its vendor link. Keep `tutorial_id` for Further Reading. Append each topic’s `related_lessons[]` beside its existing parent topic. Verify the backlinks from DuckDB, DuckDB-Wasm, Hyparquet, PyArrow and both saved and live notebooks. Keep the PyArrow conversion and the DuckDB query in separate disclosures. The query reads the published 19-column population.parquet. The BI municipalities.parquet is a separate six-column brief.
4. Rebuild the live notebook distribution separately. Replacing the demo HTML alone leaves JupyterLite serving the previous notebooks. From this folder, use a fresh path for each build. With the site's existing JupyterLite environment and configuration, run these commands or pass equivalent arguments to its build job.

```sh
python stage-jupyterlite.py ../lite-input-v235
jupyter lite build --contents ../lite-input-v235 --output-dir ../lite-site-v235
python ../website-changes/atlas/install-notebook-recovery.py ../lite-site-v235
```

Run the last command after each Lite build, from this extracted demo folder. In a merged source tree use the equivalent installer in the website’s atlas/ directory. It creates atlas-config-v232.js for the notebook entry point and preserves the normal workspace. If the startup hook changes, review the new distribution before releasing it. Mount the contents at the root of the existing Lite distribution. Deploy its generated output to the current Lite route. Keep `analyse.ipynb` and `ds/analyse.ipynb` at their exact paths. Use all 26 demo inputs plus both files in tools/population/ staged by stage-jupyterlite.py. Keep the adjacent browser-labs/population directory available at build time. This includes the dashboard helpers, all three density-view sources, notebook_views.py, notebook-views/, check-annual.sql, map and area inputs, CSV, XML and the BI handoff for a direct DS/ML start. Check the generated contents listings and served file bytes against staging. Allow writes in the notebook working folders and data directory. Exclude staging folders from Atlas assets.

5. Keep the Pyodide kernel and package assets available, including PyArrow for BI and scikit-learn for DS/ML. **Do not preload PyArrow globally.** BI imports it before pandas, writes buffered Parquet bytes and verifies both files. DS/ML uses JSON in the browser to conserve memory. Build the public DS/ML Parquet assets with desktop Python. Keep the public Parquet and SQL methods enabled. No Python server is required.
6. Refresh the site and Lite caches together, including the service worker, `jupyter-lite.json`, `api/contents/` and `files/`. Existing browser workspaces may retain edited copies. Keep native Save and Export. Check **Download original** in the saved view and **Open original copy** after opening the live notebook. The latter uses a fresh storage name in a new tab. Edit and save a cell, open the original, then return to the existing tab and check the draft survived. Never clear browser storage, force global script trust or auto-run a notebook.

## Build and check both demos

Use the [README build order](README.md) from this folder. Install the dependencies in requirements.txt in the release environment. The build uses Python 3.11 or later. Run the full publication command only in the working source copy.

```sh
python -B publish-density.py
python -B verify-notebooks.py
python -B verify-population.py
python -B verify-rebuild.py --check-shipped
```

- Publish both wrappers and links.js with all report templates, styles, scripts, notebooks and data. Keep source, ds/source, notebook-views and vendor intact. Generate all 35 source previews from the shipped files. Leave executable dashboard assets and source previews at the paths used by the demo.
- The BI SQL activation belongs in explore.js and DS/ML activation in ds/engine.js. Each calls checkDensitySQL once. The publisher replaces the marked dashboard region. Never add a validation call by replacing an existing activation line. The shared dashboard defines the function. Each activation runs one density query. Switching from SQL to a different method must leave that engine idle. DS/ML Parquet shares one pending read of each input between the report and dashboard.
- The release checks cover all ten views and reject duplicated source calls, script imports and injected validation. The rebuild verifier works on a temporary copy and compares both complete builds and two additional panel refreshes byte for byte. Run it before publishing regenerated reports.
- Try **Run**, **Reset file** and **Reset all files** with two edited files. Confirm a method switch preserves drafts while a reset affects only the selected file or method. **Reset filters** only changes selections. Save code before reloading. The SQL source views are read-only.

### Notebook reading order and calculation methods

- Replace both saved `analyse.html` files, both `analyse.ipynb` files and the shared dashboard scripts together. The former saved-view script mounted a dashboard before the first BI cell and the first DS/ML heading. Remove any such injection. Keep the existing final-cell mount inside the last input section, after its Python. Clear cached HTML as well as JS because each saved view contains an embedded controller.
- Visit `#analyse` without `exercise`, first directly and then by changing methods. Expect an introduction and In [1] first. Check that the only `#density-comparison` lives inside `#notebook-dashboard` in the last input section, In [28] for BI and In [35] for DS/ML. Keep explicit example links working. The separate Quarto report has its own presentation order.
- Use the supplied desktop labels, mobile choices and active method explanation. In 03 JS calculates from JSON. In 04 Hyparquet decodes Parquet and JS calculates. In 05 JS loads DuckDB-Wasm on request, and SQL runs on Parquet after activation. All three use a JS interface. Keep saved rows distinct from live SQL. Keep the existing fragment names and use one toolbar.
- The strict release comparison requires the build environment used to serialize the shipped Parquet files, including PyArrow 25.0.1. In a different environment, run the verifier without `--check-shipped` to check two fresh builds against each other. Review any changes in output before publication.

## Release checks on the host

- Check a clean profile and one that opened v231. Confirm each notebook opens at the introduction. Start DS/ML independently. Restart each kernel and run all cells. Expect 28 BI and 25 DS/ML code cells, no errors and a working final dashboard. BI must reload both non-empty Parquet files. DS/ML must validate 100 municipality and 500 backtest records. Save and reopen a copy.
- In both dashboards select Esch-sur-Alzette, density and 2026. Expect 2,667.25 residents per km² and rank 2 of 100. Switch to 2025 and reverse the sort. In DS/ML also change model and measure. Check both example links and return links, phone and desktop layouts, method switching, refresh and shared URLs. Check the saved notebook remains available when Lite is offline.
- The package was tested with a local copy of the Lite environment. Verify deployed response paths, cache updates, saved edits and the host’s iframe policy after publishing.

## Integration details for existing routes


## v223 · From a demo to its Atlas topic

- Deploy both demo entry pages with the full `Demo-Luxembourg-Population/` folder. Refresh `demo.css`, `demo.js` and all ten saved reports together. Show the method once, with implementation details in the guide, and a visible introduction before the first notebook cell. Keep the interactive dashboard at the end of both notebooks. The four report modes can lead with the results. Do not wrap either demo in another title or banner.
- Keep the Atlas shortcut in the title row on phones and desktops. It follows the active method. The link beside the map follows the selected measure. The DS/ML analysis tabs also link to their matching topic. The full lifecycle remains in the guide.
- Open topics in a separate tab with `target="_blank" rel="noopener"`. If the host embeds a demo, allow the report frame to open links. Keep the report mounted when a topic opens so returning to the demo preserves filters, code and position. Leave the isolated code runner sandbox unchanged.
- Production uses `https://www.data-science.lu/data-atlas/<topic>/`. Preserve the fragment of each Further Reading URL. For a local file or a test server, keep the packaged reader and its catalogue beside the demo directory. Links then resolve to `index.html#<lesson-or-topic>`. Preserve the wrapper's asset base. When regenerating reports, include the updated `density-view.html`, `density-view.css` and `density-view.js` via `publish-density.py` and keep `ds/panel.html` and `ds/present.js` together.
- Check every method on each demo. Select Esch-sur-Alzette and Residents / km², open the topic on ratios and return to the same selection. In DS/ML change the map to Decline probability and follow the alert threshold link. In the lower analysis choose Correlation and verify the link changes to Correlation and covariance. Follow an Atlas link back to the DS/ML clustering report and check the active topic.

## v214 update from v213

Deploy the shared demo.css and demo.js together for both demos. Keep the existing HTML structure and tab fragments. At 980 px or narrower a method selector replaces the tabs. Guide contains workflow links, related pages and report shortcuts. Share stays beside it. On larger screens the result has priority in the split view, with the arrows retaining full-width report and code views.

Replace the DS/ML social and Pinterest PNGs in png/ at their current URLs. Refresh their caches and the two demo assets. The study, BI sharing images, measurements and site routes are unchanged. The updated artwork sources are under Demo-Luxembourg-Population/artwork/. To rebuild only the DS/ML pair set ONLY_CARD=ds_ml when running render.py.

## Release checklist for a fresh installation

1. Deploy the population demo folder, both route wrappers, the study folder, the catalogue, offline catalogue and all six Luxembourg PNGs together. Invalidate cached HTML, JS, CSS, PNG and Parquet responses. Keep the existing menu structure. There is no new service to run.
2. Keep the viewport declaration on all pages. Allow zoom. Let the study use the full available width up to 1,310 px. Do not set a minimum width, fixed height or desktop scale. Keep the study in the normal page scroll. If embedding, resize the outer frame as details open. Keep the demo code/results switch on phones and the two-pane option on larger screens.
3. Preserve the original query and hash. Also pass through lens, direction, focusPlace, focusYear and focusModel. These carry the compact comparison when changing tabs and reopening shared links. The study uses place and measure. Keep the built-in result frame and its messages on one origin.
4. Use each record’s open_graph and twitter landscape card (1200 × 630) and pinterest portrait (1000 × 1500). Keep the current asset names and publish at /data-atlas/png/. Use the matching alt text per destination. Test all three share previews and refresh platform caches after deployment.
5. On a 320 px phone, select Lac de la Haute-Sûre, change to Density, expand the yearly history and both 100-place comparisons, then select a municipality and reopen Share place. The selector and charts must fit. Under 621 px the study tables use labelled rows. Keep technical tables scrollable inside their own containers.

## Compact public study

Replace the study HTML, study.css and study.js together. Keep population.js and the local logo alongside them. Use the full available content width, up to 1,310 px, without a separate article title, cover or sidebar. Keep the study styles isolated from host styles. Keep the site-wide share control and the municipality-specific Share place button. Omit the separate Share study button.

Preserve the optional measure parameter (rate, gain or density) alongside the four-digit place and fragment. Test `?measure=density&place=0204#local` for Esch-sur-Alzette, rank 2. Selecting a municipality or ranking entry must update the profile, chart and map. Check both list directions. The three measures use the existing study data. Keep the three routes below. Replace the demo files as a unit for this release.

## Menu and routes

Replace the existing population item under **Demo** with the two items below, in order. Add **Studies** as a separate top-level menu. Use the existing site navigation and mount each supplied page once. Keep its own heading.

| Menu | Label | Public route | File in the package |
| --- | --- | --- | --- |
| Demo | Interactive Dashboards & Reporting | `/demos/luxembourg-population/` | `demos/luxembourg-population/index.html` |
| Demo | Machine Learning & Forecasting | `/demos/luxembourg-population-ds-ml/` | `demos/luxembourg-population-ds-ml/index.html` |
| Studies | Luxembourg Population | `/studies/luxembourg-population/` | `studies/luxembourg-population/index.html` |

1. Keep the existing BI route and its `.html` redirect. Preserve query strings and fragments. The new DS/ML demo starts with the BI data. The public study is an independent JS article. Its only technical links belong in the footer. Leave the tabs, code, notebooks, benchmarks and model controls in Demo.
2. Copy `Demo-Luxembourg-Population/` intact, including `ds/`, `source/`, `vendor/`, `data/` and both sets of reports. The supplied routes expect this folder alongside `demos/` and `studies/`. If the assets live under `/data-atlas/`, set each demo’s `base` to `/data-atlas/` plus its `asset_path`, and remove the dynamic base adjustment. When adding the host navigation use root-relative links. Resolve BI report links to the public DS/ML route too. Keep the study’s CSS, scripts and logo beside its HTML. Exclude `templates/` from publication.
3. Read `applied_project.demo_page` for BI, `demo_pages[]` for DS/ML and `study_pages[]` for studies in `infographics.json`. Use `public_path` for site links and `demo_path` for package previews. On topics with `population_demo`, resolve `page_id` to its demo, append `settings` unchanged and display `label` beside the existing project link. Keep `project_files`, `publishing_demo.groups` and the 36-step Atlas navigation. The original full notebook lives under `lifecycle/`.
4. Both demos default to `#present`. Preserve `#analyse`, `#present`, `#compare-js`, `#compare-parquet` and `#explore`, plus the public query settings. Keep the existing split controls, source previews and one Share button. If embedded, use a same-origin frame and forward both search and hash on arrival. Use `currentShareURL(location.href, demoFrame.contentWindow)` from `share-demo.mjs` when opening the host share menu. Copy the full view URL, excluding edits.
5. Keep the page’s initial SEO, canonical, Open Graph and Twitter metadata. Publish all six `png/luxembourg_population*` cards under `/data-atlas/png/`. Use each record’s `sharing.platforms` and its own Pinterest image. A municipal study link such as `?place=0302#local` must reopen Contern. Use the study’s national preview for every selection. Include all three canonical URLs in the site sitemap.

## Density integration for v213

1. Keep the three menu entries above. Deploy the two demo folders and the study together. Replace all ten report HTML files, both notebooks, and the study HTML, JS and CSS together. Invalidate cached copies including population.js. No new route, runtime API or database is required. Leave the existing host routing and redirects in place.
2. Keep the embedded comparison and its data in every result document. Jupyter’s saved view and Quarto use Python-prepared densities. JS uses JSON. Hyparquet decodes the municipal fact table. DuckDB starts on demand and calculates density in SQL, joining forecasts for DS/ML. Keep data/density/facts.parquet accessible over HTTP. Preserve offline saved rows, the separate JS link and the existing vendor folder. All modes share the rendering code. For both analyse.html pages the final dashboard follows all numbered examples and their code. Preserve the final output position when applying host styles.
3. For live JupyterLite stage the complete file set above, including the shared helpers, data/rows.json, data/map.json, data/density/areas.json and both DF_X010.csv and DF_X020.csv in data/density/. Keep ds/density_analysis.py, ds/summary.json and ds/backtest.json with the DS notebook. Preserve the original directory layout. Do not convert municipality codes to numbers. Use the same scikit-learn version as the published run when retraining. The final Python cell builds the interactive view and saves population-dashboard.html in the working folder. Provide write access in both folders. If a viewer blocks iframe output, open that HTML file separately. Retain the native map cells. Never enable untrusted scripts globally.
4. The study is independent. Serve its updated local population.js with the article. Preserve `?place=0204#local` and the `#density` anchor. Keep the map polygons for display only. Do not calculate areas from them or use DF_X020 as the displayed density.
5. On future releases follow the README rebuild order. Publish only after all 1,600 comparisons pass. Recheck the two-city story before changing years. The two mergers are already handled in the data build.

## Runtime

- **JupyterLite** — Start with saved outputs. In `#rightTools` offer the existing live and saved switch only for `#analyse`. Open the appropriate `notebook` on request, preserving its directory. BI needs `sample_data/` and a writable `data/`. DS/ML needs `ds/analyse.ipynb` with `../data/rows.json` already present. A user can start directly in DS/ML. Keep native cells, Save and Export. Set `data-session` on `#work` to `live` or `saved`. Never auto-run code from a link. Keep Pyodide for individual Atlas examples. If a browser package fails, offer saved results or local JupyterLab.
- **DuckDB** — Use HTTPS and a single origin. Serve JS modules, workers, the signed Parquet extension and WebAssembly with the proper MIME types. Serve the versioned `.bin` as raw binary without another Content-Encoding. Keep the engine lazy. The separate JS methods remain available if SQL fails. Leave the isolated edit preview sandbox unchanged.
- **Studies** — No Python service, SQL engine, notebook or Atlas runtime. Keep working native sharing and copy links. Retain the report’s single local selector and municipal map.

## Acceptance checks

- Reopen a link with lens=density, focusPlace=0204 and focusYear=2026, switch between the five modes and check Esch-sur-Alzette in second place with 2,667.25 residents per km². The public study rounds to one decimal.
- Check all three study measures and the local 2026 forecast. Contern shows +4.13% estimated and +6.15% observed.
- Confirm the three-year average scores 1.213 pp and the regression with prior log density scores 1.234 pp. This is a separate comparison alongside the original seven methods. Keep the 2024–26 period distinct from the 2022–23 validation.


- In every demo mode, Contern should show 243.60 residents/km² for 2026 and the country 267.15. Switch to 2025 in interactive views and check 229.49 for Contern. Expand the calculation, check 100 rows and change the sort order.
- Check the DS three-year average against 3.223 residents/km² for the pooled test. Linear regression gives 3.376. The original growth errors below retain their percentage-point units.
- In the study, open the 100-place ranking and choose Esch-sur-Alzette. Its density rank should be 2, with a January 2026 value of 2,667.2. Test the yearly history and reopen the share link at phone width.

- Visit both demo URLs without a fragment, then open all five tabs on desktop and phone. Confirm one heading and no duplicate toolbar. Switch code panes and reopen a shared link.
- BI must show 690,959 residents, +8,986 (+1.32%), 83 increases and 17 declines for 2026. Verify Contern at +6.15% in JS and after activating SQL.
- DS/ML must show test MAE of 1.213 percentage points for the three-year average and 1.243 for linear regression. Confirm 6 correct alerts and 16 false alarms at 15%. Load SQL, change the year and check agreement.
- Restart both live notebooks in a clean browser and run all cells. Compare with the saved outputs. Verify study sharing and the two footer links. Check the original BI bookmark and an Atlas link to `?topic=groups#compare-parquet`.


## Existing Atlas integration

Follow the [Atlas renderer checklist](../website-changes/README.md) for the updated example groups and Reset controls. Retain Tools tutorial links, shared artwork and blog eligibility rules. Use the current catalogue and metadata heads together. Keep the simulated benchmark separate from the real population results. See the package’s AGENTS.md for the standing publishing rules.


### v220 · Technical implementation guides

Deploy both demo entry pages with their matching Demo-Luxembourg-Population folder, including ds, source previews, demo.js and demo.css. Refresh cached assets together. Each existing Workflow & Data Atlas panel shows the implementation for the current method. On mobile the Guide button opens the same content. Keep the report source and method selector in sync across all five fragments. No new routes or changes to the public study are required.


### v221 · Sharing metadata

Use share.text for Atlas topics and sharing.text for demos and studies, with preferred_hashtags. Pass the caption and tags through the host adapter. Keep one optional caption and one optional hashtag field in collapsed Details. Remove the platform selector, per-platform editors and duplicate previews. Rebuild every applicable outgoing message on edit or clearing. The small demoSharing blocks are generated copies. Preserve line breaks. Append the supplied hashtags once, adding # to each bare tag. Use direct URL sharing for LinkedIn and Facebook. Send Reddit the title and public link in a single action. Preserve the original platform grid and Copy link. Keep extra copy, text-post and attachment controls out of the panel. Match the shared menu rules in website-changes/README.md. Keep the v220 technical headings. Use /demos/luxembourg-population/ for the BI canonical and share URL.

For the public study, omit the entire standalone header.mast when the site menu supplies branding. Keep #showSource inside main .title beside the comparison date. Do not wrap it in a separate toolbar or reserve an empty row above the study. Deploy the updated HTML and study.css together.


## Publication history and IndexNow

Follow the v246 rules in the Atlas AGENTS.md and website-changes/README.md. Only a genuinely new demo, materially changed results, methods or new analytical functionality justify an announcement. Rebuilding reports or notebooks, switching equivalent implementations, styling and technical fixes alone keep existing dates and produce zero notifications. Check canonical additions, moves and removals separately.

## Numerical presentation in comparisons

Show comparable decimal measures with a consistent number of decimal places across charts, tables, labels and explanatory text. For DuckDB timings always use exactly two decimal places in milliseconds, including trailing zeros. Keep counts and years as integers. Format at display time only. Preserve raw measurements, downloaded data, executable code, source precision, calculations and thresholds. Formatting alone changes no publication date, blog entry or IndexNow eligibility.
