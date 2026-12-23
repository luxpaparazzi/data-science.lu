# Pagebuilder · Luxembourg Population · v223

## v223 · From a demo to its Atlas lesson

- Deploy both demo entry pages with the full `Demo-Luxembourg-Population/` folder. Refresh `demo.css`, `demo.js` and all ten saved reports together. Show the method once, with implementation details in the guide, notebook instructions under setup and interactive results at the top. Do not wrap either demo in another title or banner.
- Keep the Atlas shortcut in the title row on phones and desktops. It follows the active method. The link beside the map follows the selected measure. The DS/ML analysis tabs also link to their matching lesson. The full lifecycle remains in the guide.
- Open lessons in a separate tab with `target="_blank" rel="noopener"`. If the host embeds a demo, allow the report frame to open links. Keep the report mounted when a lesson opens so returning to the demo preserves filters, code and position. Leave the isolated code runner sandbox unchanged.
- Production uses `https://www.data-science.lu/data-atlas/<lesson>/`. Preserve the fragment of each Further Reading URL. For a local file or a test server, keep the packaged reader and its catalogue beside the demo directory. Links then resolve to `index.html#<lesson-or-topic>`. Preserve the wrapper's asset base. When regenerating reports, include the updated `density-view.js` via `publish-density.py` and keep `ds/panel.html` and `ds/present.js` together.
- Check every method on each demo. Select Esch-sur-Alzette and Residents / km², open the lesson on ratios and return to the same selection. In DS/ML change the map to Decline probability and follow the alert threshold link. In the lower analysis choose Correlation and verify the link changes to Correlation and covariance. Follow an Atlas link back to the DS/ML clustering report and check the active topic.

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
| Demo | Luxembourg Population (BI) | `/demos/luxembourg-population/` | `demos/luxembourg-population/index.html` |
| Demo | Luxembourg Population (DS/ML) | `/demos/luxembourg-population-ds-ml/` | `demos/luxembourg-population-ds-ml/index.html` |
| Studies | Luxembourg Population | `/studies/luxembourg-population/` | `studies/luxembourg-population/index.html` |

1. Keep the existing BI route and its `.html` redirect. Preserve query strings and fragments. The new DS/ML demo starts with the BI data. The public study is an independent JavaScript article. Its only technical links belong in the footer. Leave the tabs, code, notebooks, benchmarks and model controls in Demo.
2. Copy `Demo-Luxembourg-Population/` intact, including `ds/`, `source/`, `vendor/`, `data/` and both sets of reports. The supplied routes expect this folder alongside `demos/` and `studies/`. If the assets live under `/data-atlas/`, set each demo’s `base` to `/data-atlas/` plus its `asset_path`, and remove the dynamic base adjustment. When adding the host navigation use root-relative links. Resolve BI report links to the public DS/ML route too. Keep the study’s CSS, scripts and logo beside its HTML. Exclude `templates/` from publication.
3. Read `applied_project.demo_page` for BI, `demo_pages[]` for DS/ML and `study_pages[]` for studies in `infographics.json`. Use `public_path` for site links and `demo_path` for package previews. On lessons with `population_demo`, resolve `page_id` to its demo, append `settings` unchanged and display `label` beside the existing project link. Keep `project_files`, `publishing_demo.groups` and the 36-step Atlas navigation. The original full notebook lives under `lifecycle/`.
4. Both demos default to `#present`. Preserve `#analyse`, `#present`, `#compare-js`, `#compare-parquet` and `#explore`, plus the public query settings. Keep the existing split controls, source previews and one Share button. If embedded, use a same-origin frame and forward both search and hash on arrival. Use `currentShareURL(location.href, demoFrame.contentWindow)` from `share-demo.mjs` when opening the host share menu. Copy the full view URL, excluding edits.
5. Keep the page’s initial SEO, canonical, Open Graph and Twitter metadata. Publish all six `png/luxembourg_population*` cards under `/data-atlas/png/`. Use each record’s `sharing.platforms` and its own Pinterest image. A municipal study link such as `?place=0302#local` must reopen Contern. Use the study’s national preview for every selection. Include all three canonical URLs in the site sitemap.

## Density integration for v213

1. Keep the three menu entries above. Deploy the two demo folders and the study together. Replace all ten report HTML files, both notebooks, and the study HTML, JavaScript and CSS together. Invalidate cached copies including population.js. No new route, runtime API or database is required. Leave the existing host routing and redirects in place.
2. Keep the embedded comparison and its data in every result document. Jupyter’s saved view and Quarto use Python-prepared densities. JavaScript uses JSON. Hyparquet decodes the municipal fact table. DuckDB starts on demand and calculates density in SQL, joining forecasts for DS/ML. Keep data/density/facts.parquet accessible over HTTP. Preserve the offline fallback and existing vendor folder. All modes share the rendering code. Each demo retains its detailed exercises below the common comparison.
3. For live JupyterLite keep density.py next to the BI notebook, data/rows.json, data/map.json, data/density/areas.json and both DF_X010.csv and DF_X020.csv in data/density/. Keep ds/density_analysis.py, ds/summary.json and ds/backtest.json with the DS notebook. Preserve the original directory layout. Do not convert municipality codes to numbers. Use the same scikit-learn version as the published run when retraining. The live notebook displays native Python outputs. The saved view carries the compact interactive map.
4. The study is independent. Serve its updated local population.js with the article. Preserve `?place=0204#local` and the `#density` anchor. Keep the map polygons for display only. Do not calculate areas from them or use DF_X020 as the displayed density.
5. On future releases follow the README rebuild order. Publish only after all 1,600 comparisons pass. Recheck the two-city story before changing years. The two mergers are already handled in the data build.

## Runtime

- **JupyterLite** — Start with saved outputs. In `#rightTools` offer the existing live and saved switch only for `#analyse`. Open the appropriate `notebook` on request, preserving its directory. BI needs `sample_data/` and a writable `data/`. DS/ML needs `ds/analyse.ipynb` with `../data/rows.json` already present. A user can start directly in DS/ML. Keep native cells, Save and Export. Set `data-session` on `#work` to `live` or `saved`. Never auto-run code from a link. Keep Pyodide for individual Atlas examples. If a browser package fails, offer saved results or local JupyterLab.
- **DuckDB** — Use HTTPS and a single origin. Serve JavaScript modules, workers, the signed Parquet extension and WebAssembly with the proper MIME types. Serve the versioned `.bin` as raw binary without another Content-Encoding. Keep the engine lazy. JavaScript remains available if SQL fails. Leave the isolated edit preview sandbox unchanged.
- **Studies** — No Python service, SQL engine, notebook or Atlas runtime. Keep working native sharing and copy links. Retain the report’s single local selector and municipal map.

## Acceptance checks

- Reopen a link with lens=density, focusPlace=0204 and focusYear=2026, switch between the five modes and check Esch-sur-Alzette in second place with 2,667.25 residents per km². The public study rounds to one decimal.
- Check all three study measures and the local 2026 forecast. Contern shows +4.13% estimated and +6.15% observed.
- Confirm the three-year average scores 1.213 pp and the regression with prior log density scores 1.234 pp. This is a separate comparison alongside the original seven methods. Keep the 2024–26 period distinct from the 2022–23 validation.


- In every demo mode, Contern should show 243.60 residents/km² for 2026 and the country 267.15. Switch to 2025 in interactive views and check 229.49 for Contern. Expand the calculation, check 100 rows and change the sort order.
- Check the DS three-year average against 3.223 residents/km² for the pooled test. Linear regression gives 3.376. The original growth errors below retain their percentage-point units.
- In the study, open the 100-place ranking and choose Esch-sur-Alzette. Its density rank should be 2, with a January 2026 value of 2,667.2. Test the yearly history and reopen the share link at phone width.

- Visit both demo URLs without a fragment, then open all five tabs on desktop and phone. Confirm one heading and no duplicate toolbar. Switch code panes and reopen a shared link.
- BI must show 690,959 residents, +8,986 (+1.32%), 83 increases and 17 declines for 2026. Verify Contern at +6.15% before and after activating SQL.
- DS/ML must show test MAE of 1.213 percentage points for the three-year average and 1.243 for linear regression. Confirm 6 correct alerts and 16 false alarms at 15%. Load SQL, change the year and check agreement.
- Restart both live notebooks in a clean browser and run all cells. Compare with the saved outputs. Verify study sharing and the two footer links. Check the original BI bookmark and an Atlas link to `?topic=groups#compare-parquet`.


## Existing Atlas integration

Keep the Atlas Python and SQLite runners, lesson layout, Tools tutorial links, shared artwork, grouped walkthrough, additional examples and blog eligibility rules unchanged. Use the current catalogue and metadata heads together. Keep the simulated benchmark separate from the real population results. See the package’s AGENTS.md for the standing publishing rules.


### v220 · Technical implementation guides

Deploy both demo entry pages with their matching Demo-Luxembourg-Population folder, including ds, source previews, demo.js and demo.css. Refresh cached assets together. Each existing Workflow & Data Atlas panel shows the implementation for the current method. On mobile the Guide button opens the same content. Keep the report source and method selector in sync across all five fragments. No new routes or changes to the public study are required.


### v221 · Sharing metadata

Use each destination’s own fields from share.platforms for Atlas lessons and sharing.platforms for demos and studies. The small demoSharing blocks are generated copies. Preserve line breaks. Append the supplied hashtags once, adding # to each bare tag. For Facebook, offer Copy caption using facebook.caption and facebook.hashtags alongside URL sharing. For Reddit, use reddit.title and offer Copy post using reddit.body and reddit.hashtags. Keep the v220 technical headings. Use /demos/luxembourg-population/ for the BI canonical and share URL.

For the public study, omit the entire standalone header.mast when the site menu supplies branding. Keep #showSource inside main .title beside the comparison date. Do not wrap it in a separate toolbar or reserve an empty row above the study. Deploy the updated HTML and study.css together.
