# Luxembourg Population

The package contains two teaching workflows and a public article. The official series is [STATEC LUSTAT DF_X021](https://lustat.statec.lu/rest/data/LU1,DF_X021,1.1/A.?format=csvfile). All comparisons use 1 January. Local records are already included. See [SITEBUILDER.md](SITEBUILDER.md) for site integration.

## Open the pages

- [Luxembourg Population (BI)](../demos/luxembourg-population/index.html) follows the source through validation, dimensional modelling, KPIs, ranking, drill-down, reporting and publication.
- [Luxembourg Population (DS/ML)](../demos/luxembourg-population-ds-ml/index.html) starts with the municipal records from BI. Compare growth profiles, unusual changes, one-year forecasts and warnings of population decline.
- [Where is Luxembourg growing?](../studies/luxembourg-population/index.html) is the reader-facing study with a map and municipal histories.
- [Full Atlas walkthrough](lifecycle/analyse.html) preserves all 36 original exercises. The two shorter notebooks have their own numbered steps.

Open the extracted files directly. The five tabs display saved or interactive results. SQL execution, a live notebook and the browser benchmark require hosting. For a local SQL test run `python -m http.server 8000 --bind 127.0.0.1` from the **package root**, then open [the BI demo](http://127.0.0.1:8000/demos/luxembourg-population/) or [the DS/ML demo](http://127.0.0.1:8000/demos/luxembourg-population-ds-ml/). SQL activates only after the visitor requests it. No build is needed for reading.

## Common comparison in v213

All five saved views expose a compact map, linked local profile, ranked lists, annual history, unrounded density audit and links to the Atlas. The first reporting year is 2012 for BI. DS/ML uses the three held-out years 2024–26. The 2011 baseline is included in history. Details below this view keep the native workflow. Python prepares density values for the notebook and Quarto. JavaScript calculates on JSON. Hyparquet decodes the embedded facts and predictions. DuckDB divides residents by area on demand. A shared client view renders these results and calculates display summaries.

The DS extension is exploratory. The original seven methods remain fixed. A separate linear and logistic comparison adds lagged log density to the same three prior growth rates. Validation uses 2022–23 and testing 2024–26. These years have already been inspected, so an independent future period is needed to confirm any advantage. The two halves are fixed from 2011 density. Each municipality has equal weight. Repeated years are dependent. Treat correlations as descriptive. The three density profiles use only pre-test features. They differ from the original growth profiles. Reported density forecasts are conversions of growth forecasts.

## Comparable results

| Method | BI | DS/ML |
| --- | --- | --- |
| Jupyter | Validate imports, totals, rankings, history and the export using Python and SQLite. | Derive features, fit models and save local profiles and predictions with scikit-learn. |
| Quarto | Compute 15 annual comparisons at national and canton level and show each place’s history. | Recompute test errors and correct alerts in Python before embedding the results. |
| JavaScript | Filter and aggregate the municipal JSON in the browser. | Recalculate scores and residuals using the JSON exports. |
| Parquet | Decode the same wide records using Hyparquet. | Decode the profile and prediction columns before applying the same scoring functions. |
| DuckDB-Wasm | Use SQL to calculate annual totals, rank places and identify canton leaders. | Query two Parquet tables and compare the results with JavaScript for the active selection. |

The five routes answer the same substantive questions in each demo. The notebook shows its work in cells and tables. The four reports expose controls. The map and query viewer illustrate additional presentation options. Source edits affect a temporary preview only. Training happens in the DS/ML notebook. The browser reports query its outputs.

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

These counts describe every municipality in the extract. Sampling exercises stay in the Atlas. Annual observations cannot show within-year seasonality. No age, nationality, intervention, service-demand outcome or demographic flow is observed. No causal inference or service-capacity estimate follows from these counts alone. There is little history to evaluate a long-range sequence model. The supplementary comparisons are exploratory.

## Density sources and audit

The build reads local CSV copies of [DF_X010 1.0, areas](https://lustat.statec.lu/rest/data/LU1,DF_X010,1.0/.?format=csvfilewithlabels) and [DF_X020 1.1, official densities](https://lustat.statec.lu/rest/data/LU1,DF_X020,1.1/A.?format=csvfile) under `data/density/`. The English labels in the first export are required. The S01 measure and SSL municipality rows retain raw hectare precision. Map Luxembourg-City to Luxembourg and Redange to Redange/Attert. Combine Grosbous and Wahl, then Bous and Waldbredimus, using each original unit once. The result is a fixed geography for this series, totalling 2,586.36 km². Review this mapping if administrative units change.

Divide counts by km² and compare unrounded results with DF_X020. The audit in `data/density/validation.csv` includes the signed difference. A missing key, duplicate, or absolute discrepancy of 0.000001 residents/km² or greater stops the build. Run without Python optimisation. Population forecasts are converted to density using the previous year's observed density and the predicted annual growth rate. DF_X020 never enters a forecast. The selected-year error and pooled score use 100 and 300 observations respectively.

## Rebuild this edition

Use the existing Python environment in `requirements.txt`. The saved models were checked with Python 3.12, pandas 2.2.3, NumPy 2.3.5 and scikit-learn 1.8.0. Fitted results can vary with software versions. Review labels, narrative and tests before switching data releases.

1. From this folder, run `python prepare.py` to validate the local STATEC file and rebuild `data/rows.json` and `data/population.parquet`. Run `python build-atlas-data.py` for the parent Atlas CSV, SQLite and SQL exports. Only rerun `python prepare-map.py` when changing the boundary input. The [ACT geometry](https://data.public.lu/fr/datasets/limites-administratives-du-grand-duche-de-luxembourg/) is the 2023 edition (CC0), used consistently for every year.
2. Run `python density.py` to validate the series and regenerate the area lookup and audit. Run `analyse.ipynb` from this folder, save outputs and regenerate its saved HTML. Keep the adjacent `sample_data/` intact. Render `present.qmd` with Quarto and Jupyter. Its Python cells read the brief and the wide data. Refresh both dashboard bundles with `python source/build-comparisons.py` and all previews with `python build-source.py`.
3. In `ds/` run `python build-notebook.py` and `python -B publish.py`. The first executes `analyse.py` as notebook cells, exports the notebook with saved outputs and checks the JSON and Parquet pairs. The second runs the report cell, embeds its output, and builds the three dashboard variants and their source views. Use `quarto render present.qmd` for a native Quarto render.
4. In ds/ run python density_analysis.py to refresh the exploratory comparisons. From the demo folder run `python publish-density.py` last, after all HTML and notebook exports. It adds the density panels, executed notebook cells and source examples to all ten reports, and runs the study refresh script. The script checks the published numbers before refreshing the study snapshot. Keep the study headline, text, map, annual chart, comparisons and both social cards consistent.
5. Run CHROMIUM=/path/to/chromium python artwork/render.py for all six sharing images. Verify the social and portrait versions, labels, descriptions and page heads. Keep infographics.json and atlas-offline.js synchronised. Run python metadata_release.py in the Atlas root.
6. Keep the local Hyparquet reader (1.35.3), DuckDB-Wasm (1.33.1-dev57.0), worker, engine manifest, packed binary and matching v1.5.4 MVP Parquet extension together. Licences are under `vendor/`. The optional benchmark illustrates simulated service records separately from the municipal data.

The published study and demos contain only public data. None of their filters restrict access.


Run `python verify-population.py` from this folder to check the packaged data, BI rankings, forecast errors, alert counts, delivery payloads, notebook status and canonical sharing metadata.
