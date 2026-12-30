# Luxembourg Population

Open **Code and results** to compare a calculation with its report. In the Quarto BI view use **Jump to section** above the workspace to align ranking or municipality details with Python. **Full report** keeps the selection when you open **Code editor**, **Report SQL** or **Source files**. The report controls can cover a different scope from the national map.

The script build-sections.py builds the saved SQL rows with SQLite using the published values. Browser checks run the same four queries on Parquet in DuckDB-Wasm. The two JavaScript methods share the calculation functions. Use Copy complete example to include the data and helpers. For DS/ML, separate the 2026 error over 100 forecasts from 300 test outcomes over 2024–26.

For the additional release checks, set CHROMIUM and CHROMIUM_PATH to the Chromium executable if needed. Run `node verify-map.cjs`, `python -B verify-javascript.py`, `python -B verify-sql.py` and `python -B ../quality-checks/verify-v261.py`. The browser tests need Playwright and Node.js.

## Quarto publication

Python computes BI indicators and rankings, DS/ML scores, residuals, cluster summaries and all 18 alert thresholds, plus the maps in both reports. JS selects, formats and draws saved results. New published options require a rebuild. For a temporary calculation over HTTP, choose Edit Python, edit the BI ranking limits or the ML score calculation and press Run. A worker runs the supplied source and data locally. Reset restores the saved tables. Edit report layout opens an isolated HTML, CSS and JavaScript preview with saved data. Neither action recompiles Quarto, changes the narrative or retrains a model. Keep both QMD sources, indicators.py, ds/evaluation.py, quarto_metrics.py, the publishers and the shared dashboard in sync. From Demo-Luxembourg-Population run `python -B publish-density.py` and `python -B verify-rebuild.py --check-shipped` for source changes. The supplied HTML is ready to serve.

Keep the method explanation in the outer demo page. Show saved rows for 05 before activation. Publish all 35 source previews with the regenerated reports and refresh the browser cache. Verify the DS/ML 15% threshold and the BI map for a matching year and municipality.

The package contains two teaching workflows and a public article. The official series is [STATEC LUSTAT DF_X021](https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile). All comparisons use 1 January. Local records are already included. See [SITEBUILDER.md](../SITEBUILDER.md#population-demos-and-study) for site integration.

## Open the pages

- [Interactive Dashboards & Reporting](../demos/business_intelligence/index.html) follows the source through validation, dimensional modelling, KPIs, ranking, drill-down, reporting and publication.
- [Machine Learning & Forecasting](../demos/machine_learning/index.html) starts with the municipal records from BI. Compare growth profiles, unusual changes, one-year forecasts and warnings of population decline.
- [Where is Luxembourg growing?](../studies/luxembourg-population/index.html) is the reader-facing study with a map and municipal histories.
- [Full Atlas walkthrough](lifecycle/analyse.html) preserves all 36 original examples. The two shorter notebooks have their own numbered steps.

Open the extracted files directly. The five tabs display saved or interactive results. SQL execution, a live notebook and the browser benchmark require hosting. For a local SQL test run `python -m http.server 8000 --bind 127.0.0.1` from the **package root**, then open [the BI demo](http://127.0.0.1:8000/demos/business_intelligence/) or [the DS/ML demo](http://127.0.0.1:8000/demos/machine_learning/). SQL activates only after the visitor requests it. No build is needed for reading.

## Reading or rerunning the notebooks

Start at the introduction in the Jupyter tab. Each example explains what to compute before showing the code and its result. BI reconciles the counts and supplies the municipal histories. DS/ML uses those histories to evaluate forecasts on later years. The last example in each notebook builds the interactive comparison.

To rerun, keep the full demo directory together. Use the BI folder as the working directory for BI and its ds subfolder for DS/ML. Restart the kernel and run all cells. Each final cell uses notebook_dashboard.py and density-view.js to produce a self-contained population-dashboard.html in its own folder. Rerunning replaces this generated file. If your notebook viewer restricts interactive HTML, open the file in a browser. The preceding static maps need no JS. The dashboard filters computed values and never retrains models.

## Common comparison

All five methods expose a compact map, linked local profile, ranked lists, annual history, unrounded density audit and links to the Atlas. The first reporting year is 2012 for BI. DS/ML uses the three held-out years 2024–26. The 2011 baseline is included in history. The notebooks build up to the view. Other methods show the comparison above the details. Python prepares density values for the notebook and Quarto. JS calculates on JSON. Hyparquet decodes the embedded facts and predictions. The SQL map appears after activation. DuckDB divides residents by area on demand. A shared client view renders these results and calculates display summaries.

The DS extension is exploratory. The original seven methods remain fixed. A separate linear and logistic comparison adds lagged log density to the same three prior growth rates. Validation uses 2022–23 and testing 2024–26. These years have already been inspected, so an independent future period is needed to confirm any advantage. The two halves are fixed from 2011 density. Each municipality has equal weight. Repeated years are dependent. Treat correlations as descriptive. The three density profiles use only pre-test features. They differ from the original growth profiles. Reported density forecasts are conversions of growth forecasts.

## What changes in tabs 03–05?

In 03 JavaScript reads JSON. In 04 Hyparquet decodes Parquet once for the same calculations. The editor uses those exact rows. In 05 the saved SQL examples open without a worker. Choose **Load DuckDB and run SQL** over HTTP or HTTPS to run both examples. Open **Full report** to explore the results. JavaScript connects DuckDB to the controls and draws charts. The Python notebook trains the models.

## Comparable results

| Method | BI | DS/ML |
| --- | --- | --- |
| Jupyter | Validate imports, totals, rankings, history and the export using Python and SQLite. | Derive features, fit models and save local profiles and predictions with scikit-learn. |
| Quarto | Compute 15 annual comparisons at national and canton level and show each place’s history. | Recompute test errors and correct alerts in Python before embedding the results. |
| 03 · JS + JSON | Filter and aggregate the municipal JSON in the browser. | Recalculate scores and residuals using the JSON exports. |
| 04 · JS + Parquet | Decode the same wide records using Hyparquet. | Decode the profile and prediction columns before applying the same scoring functions. |
| 05 · SQL + Parquet (DuckDB-Wasm) | Use SQL to calculate annual totals, rank places and identify canton leaders. | Query saved predictions and profiles using SQL. Compare engines in release tests. |

The five routes answer the same substantive questions in each demo. The notebook shows its work in cells and tables before exposing the same controls as the four reports. The map and query viewer illustrate additional presentation options. Source edits affect a temporary preview only. Training happens in the DS/ML notebook. The browser reports query its outputs.

The BI fact table has 100 municipalities on 16 dates. Keep four-digit identifiers, including leading zeroes. Reconcile with the published country and 12 canton totals before comparing years. The 2011 baseline gives 15 annual changes. Sum headcounts first to calculate a national rate. Use a simple mean of municipal errors for the separate task of forecasting a typical municipality. Use municipal code to resolve ties.

## Method coverage and limits

| Question | Evidence and methods |
| --- | --- |
| How did size and growth differ? | Compare levels, annual and long-run changes, national share, rates, distribution, Pearson correlations with and without the largest place, and the 1.5 IQR rule. |
| Do similar growth histories form groups? | Standardise average growth, variability and change in pace. Compare K-means partitions, Ward clustering, DBSCAN and a Gaussian mixture. Use silhouette, adjusted Rand index and PCA to inspect stability and overlap. |
| How much predictive information was available? | Use three prior annual rates. Compare previous-year and three-year rules with linear and ridge regression, a shallow tree, random forest and nearest neighbours. Check MAE by year, residuals, size groups, elastic net and permutation sensitivity. |
| Can an alert help? | Compare logistic regression with a no-decline baseline. Review precision, recall, confusion counts, ROC AUC, class weights, a support vector machine and naïve Bayes. Set the initial threshold on validation. |
| What happens next? | Illustrate the next annual rate with a three-year rule, using historical errors for context. Recheck against future observations. A short retrospective backtest provides limited evidence about future reliability. |

There are 1,200 usable municipality-years with three lagged changes. Train through 2021, validate in 2022–23, refit through 2023 and test one year ahead in 2024–26. Each prediction uses only previous observed rates. Keep full-period descriptive features out of the prediction inputs. The 500-row export contains both validation and test predictions. The reported test covers 300 cases. Municipalities can share annual shocks.

These counts describe every municipality in the extract. Sampling examples stay in the Atlas. Annual observations cannot show within-year seasonality. No age, nationality, intervention, service-demand outcome or demographic flow is observed. No causal inference or service-capacity estimate follows from these counts alone. There is little history to evaluate a long-range sequence model. The supplementary comparisons are exploratory.

## Density sources and audit

The build reads local CSV copies of [DF_X010 1.0, areas](https://lustat.statec.lu/rest/data/LU1,DF_X010,1.0/.?format=csvfilewithlabels) and [DF_X020 1.1, official densities](https://lustat.statec.lu/rest/data/LU1,DF_X020,1.1/A.?format=csvfile) under `data/density/`. The English labels in the first export are required. The S01 measure and SSL municipality rows retain raw hectare precision. Map Luxembourg-City to Luxembourg and Redange to Redange/Attert. Combine Grosbous and Wahl, then Bous and Waldbredimus, using each original unit once. The result is a fixed geography for this series, totalling 2,586.36 km². Review this mapping if administrative units change.

Divide counts by km² and compare unrounded results with DF_X020. The audit in `data/density/validation.csv` includes the signed difference. A missing key, duplicate, or absolute discrepancy of 0.000001 residents/km² or greater stops the build. Run without Python optimisation. Population forecasts are converted to density using the previous year's observed density and the predicted annual growth rate. DF_X020 never enters a forecast. The selected-year error and pooled score use 100 and 300 observations respectively.

## Reading and editing source files

Open a report’s source pane to follow the calculation. BI uses `indicators.py` for the rankings and DS/ML uses `ds/evaluation.py` to check the forecasts. Both workflows keep the structure in `panel.html`, styling in `present.css`, interaction in `present.js` and the Quarto entry point in `present.qmd`. The shared dashboard uses `density-view.html`, `density-view.css` and `density-view.js`. Open **Calculation source and data** to see the active formula and expand the matching setup or verification code.

For JS examples, **Run** sends the preview to a temporary worker. The report continues to display the published results. **Reset file** restores the selected code. **Reset all files** restores every edited file in the current method, including helpers that affect another example. **Reset filters** changes the report selection only. A dot marks an edited file. Switching methods preserves independent drafts until the page reloads. Use **Save example** to keep a complete runnable edit. Share links carry public report controls and exclude drafts. The SQL tabs show the current read-only queries after DuckDB activation.

When adding an example, state the question, unit, time window and comparison before the calculation. Use descriptive names and explain why a transformation matters. Follow each calculation with a labelled result and a short interpretation. Put repetitive loading, import and display work in Setup or a separate helper. Keep setup visible where it is the subject of the example. Give each language its own source file or clearly labelled pane. Generate the offline bundles and syntax-highlighted previews from those sources. Never hand-edit generated previews. Recheck that the displayed code, downloaded file and executed calculation agree.

## Rebuild this edition

Use the existing Python environment in `requirements.txt`. The saved models were checked with Python 3.12, pandas 2.2.3, NumPy 2.3.5, PyArrow 25.0.1 and scikit-learn 1.8.0. Fitted results can vary with software versions. Review labels, narrative and tests before switching data releases.

Run from `Demo-Luxembourg-Population/` with the full Atlas directory in place. The publication step refreshes notebooks, exports, HTML and the public study. Keep a separate copy of any unpublished notebook edits.

1. For a new snapshot, run `python -B prepare.py`, `python -B build-atlas-data.py` and `python -B density.py`. Check the 100 municipal codes, totals and boundaries. Refresh the [ACT geometry](https://data.public.lu/fr/datasets/limites-administratives-du-grand-duche-de-luxembourg/) with `python -B prepare-map.py` only if its input changes.
2. Run `python -B publish-density.py`. It synchronises the shared Atlas examples, executes all three notebooks, regenerates density facts and model results, builds the reports and previews from those fresh exports, then refreshes the study. It runs the Python cells of both Quarto documents directly. For a native Quarto render, run `quarto render present.qmd` in each workflow directory, then run `python -B publish-reports.py` from the demo root to attach the shared panels.
3. For front-end changes alone, run `python -B render-brief.py --skip-previews`, `python -B source/build-comparisons.py`, `python -B ds/publish.py` and `python -B publish-reports.py` in order. `ds/publish.py` refreshes the previews for both demos once. Running either publisher independently without flags also refreshes both sets of previews. Rebuild the notebooks as well after any change to the shared dashboard. Keep `links.js` with the wrappers and preserve `source/`, `ds/source/` and `notebook-views/`. The demo and browser benchmark use local assets.
4. Run `python -B verify-population.py` and `python -B verify-notebooks.py`. They check the ten saved views, 35 source previews, notebook outputs, public routes and numerical results. Then run `python -B verify-rebuild.py`. It builds the reports twice in a temporary copy, refreshes the panels twice more and compares all ten files byte for byte. In the release environment add `--check-shipped` to compare against the distributed files as well. A different PyArrow version can change Parquet bytes even with identical rows. The test also introduces duplicate calls and scripts in the copy and confirms that the publisher refuses to write those changes. Test direct links, editing, both reset actions, method switching and all seven SQL lessons on desktop and phone. For JupyterLite staging and browser checks follow [SITEBUILDER.md](../SITEBUILDER.md#population-demos-and-study).
5. Run `CHROMIUM=/path/to/chromium python artwork/render.py` for the six sharing images. Verify artwork, labels, descriptions and page heads. Keep `atlas-content.json` and `atlas-offline.js` synchronised. Run `python -B metadata_release.py` in the Atlas root.
6. Keep the Hyparquet reader (1.35.3), DuckDB-Wasm (1.33.1-dev57.0), worker, engine manifest, packed binary and matching v1.5.4 MVP Parquet extension together. Licences are under `vendor/`. The optional benchmark illustrates simulated service records separately from the municipal data.

## Prevent duplicate work

The activation handlers in explore.js and ds/engine.js each issue one density query over 1,600 observations. Identical report queries share a pending result. The benchmark bypasses this cache. Browser tests compare results against JavaScript, including the order of every local residual.

Keep each startup call in its source file. The panel publisher replaces the marked dashboard block and leaves the controller untouched. It runs `report_checks.py` on both sources and all ten proposed reports before writing the eight dashboard updates. Run `python -B report_checks.py` on its own for a quick check of the saved reports and wrappers. When adding a method, extend these checks and the isolated rebuild test.

The published study and demos contain only public data. None of their filters restrict access.

## Saved reports

Serve the selected notebook and published reports directly. The SQL reports show the saved default state before DuckDB is activated. After changing report inputs or presentation, publish both reports, then run `python -B build-saved-sql.py` with Playwright and Chromium. This captures the default report and map from each actual SQL run into its local saved-sql.js. Use `CHROMIUM` to select the browser executable. Check the saved and live states with verify-sql.py, which uses `CHROMIUM_PATH`. The output is bundled data for this demo only.
