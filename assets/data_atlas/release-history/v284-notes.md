# v284 · Python implementations and method comparisons

Private release record against the complete v283 package. Editorial day 27.12.2026 in Luxembourg. No new standalone page, deletion, move, alias, redirect or primary sharing change. All 409 earlier examples and all 220 catalogue routes remain. The separate study and the two Luxembourg demos are unchanged. The separate print edition is unchanged and outside the archive.

## Teaching revisions

Twenty existing pages gain new instructional material. Fifteen topic cards use their updated date. The five Further Reading collections remain excluded from the blog. Keep one card per eligible topic. The dated rows below are candidates for the deployment comparison. Do not send this list directly to IndexNow. Compare the deployed teaching content with the last successfully processed state as described in SITEBUILDER.md.

| Stable ID and canonical URL | Blog | Learning outcome |
| --- | --- | --- |
| [sampling_methods](https://www.data-science.lu/data-atlas/sampling_methods/) | updated | Compare group proportions and sample means across seven sampling designs. |
| [decision_trees_ensemble](https://www.data-science.lu/data-atlas/decision_trees_ensemble/) | updated | Compare a random forest with sequential boosting and evaluate two boosting implementations on a fixed test split. |
| [classification_thresholds_roc](https://www.data-science.lu/data-atlas/classification_thresholds_roc/) | updated | Calculate false and true positive rates from a confusion matrix and locate the corresponding thresholds on an ROC curve. |
| [generalization_optimization](https://www.data-science.lu/data-atlas/generalization_optimization/) | updated | Compare how three learning rates affect convergence during gradient descent. |
| [clustering](https://www.data-science.lu/data-atlas/clustering/) | updated | Compare ten clustering configurations on six reproducible datasets. |
| [natural_language_processing](https://www.data-science.lu/data-atlas/natural_language_processing/) | updated | Compare whitespace splitting with tokenisation in spaCy and NLTK. |
| [numpy](https://www.data-science.lu/data-atlas/numpy/) | updated | Draw a reproducible sample with specified probabilities in NumPy. |
| [pandas_sampling](https://www.data-science.lu/data-atlas/pandas_sampling/) | updated | Compare stratified, cluster, weighted and systematic sampling in pandas. |
| [pandas_advanced](https://www.data-science.lu/data-atlas/pandas_advanced/) | updated | Classify text with ordered rules and fill missing values using group medians. |
| [web_api_data_import](https://www.data-science.lu/data-atlas/web_api_data_import/) | updated | Extract headings from an HTML document using Beautiful Soup and CSS selectors. |
| [matplotlib_seaborn](https://www.data-science.lu/data-atlas/matplotlib_seaborn/) | updated | Compare grouped estimates, distributions and faceted plots with nine Python examples. |
| [scipy](https://www.data-science.lu/data-atlas/scipy/) | updated | Calculate a quantile and verify it against the cumulative probability in SciPy. |
| [statsmodels](https://www.data-science.lu/data-atlas/statsmodels/) | updated | Reconstruct an observed value from a fitted value and its residual in statsmodels. |
| [scikit_learn](https://www.data-science.lu/data-atlas/scikit_learn/) | updated | Compare grid search and random search on the same stratified validation folds. |
| [python_package_development](https://www.data-science.lu/data-atlas/python_package_development/) | updated | Test the output of a randomised sampling function with pytest. |
| [data-preparation-further](https://www.data-science.lu/data-atlas/data-preparation-further/) | excluded | Investigate a flagged column before changing its values. |
| [python-further](https://www.data-science.lu/data-atlas/python-further/) | excluded | Check how the order of regular expressions changes the category assigned to a name. |
| [machine-learning-further](https://www.data-science.lu/data-atlas/machine-learning-further/) | excluded | Compare hard cluster assignments with mixture probabilities. |
| [stat-further](https://www.data-science.lu/data-atlas/stat-further/) | excluded | Relate the area under a density curve to the cutoff for a specified probability. |
| [data-visualization-further](https://www.data-science.lu/data-atlas/data-visualization-further/) | excluded | Distinguish variation in individual observations from uncertainty in a group mean. |

## Supporting edits

The remaining pages receive short clarifications, links or tool guidance. Their dates, card status and summaries stay unchanged. There are no additional notification candidates in this group.

| Stable ID | Changes |
| --- | --- |
| data_cleaning | short clarification, Further Reading links, direct Python example links |
| feature_engineering | short clarification, Further Reading links, direct Python example links |
| feature_preparation | direct Python example links |
| exploratory_data_analysis | local tool application, Further Reading links |
| descriptive_statistics | Further Reading links, direct Python example links |
| distribution_shape | short clarification, direct Python example links |
| covariance_correlation | direct Python example links |
| probability_distribution_functions | short clarification, direct Python example links |
| chi_square_tests | short clarification, related methods, structured related links, Further Reading links, direct Python example links |
| regression_inference | direct Python example links |
| regression_diagnostics | short clarification, related methods, structured related links, Further Reading links, direct Python example links |
| multivariate_visualization | short clarification, Further Reading links, direct Python example links |
| visualizing_uncertainty | short clarification, Further Reading links, direct Python example links |
| time_series_visualization | short clarification, Further Reading links, direct Python example links |
| model_evaluation | annotated resources, local tool application, direct Python example links |
| density_based_clustering | Further Reading links, direct Python example links |
| hierarchical_clustering | short clarification, Further Reading links, direct Python example links |
| time_series_decomposition | annotated resources, local tool application |
| time_series_forecasting | annotated resources, local tool application |
| python_basics | direct Python example links |
| python_advanced | direct Python example links |

The directory is derived from the catalogue. It includes Beautiful Soup, NLTK, fg-data-profiling, Prophet, PyCaret and Yellowbrick. The 13 collections have 171 entries, including automated data profiling. Sweetviz is an alternative reading. The scoped discussion reserved XLSTAT for a future concrete operation. There is no separate Seaborn or SciPy chapter creation.

## Reader and integration

- 32 new listings include 20 text results and 12 plots. Each has an independent Setup or an independent script. The reader has 99 direct links to 32 stable code fragments and 27 links from listings to the methods. Preserve original code indices. Keep the new rule table visible within the regular-expression example and documentation beneath every listing.
- The seven-design sampling control uses the 200 shipped visits and the Python row IDs for the first draw. Later draws use a repeatable JavaScript sequence. The two cluster designs compare the same pair on each draw.
- The supplemental clustering comparison is under the existing Clustering heading. Its six generated samples each contain 360 observations. Ten configurations include two linkage rules from one estimator class. Use the linked scikit-learn credit beneath the figure. Preserve the full SVG and PNG, Social, Pinterest and Python source links. Existing share cards stay in place.
- Use current SITEBUILDER.md for the hosted template and browser workers. No external publication, host build, Search Console action or IndexNow request was performed.

## Checks and boundaries

The new listings ran locally. A separate Chromium harness executed the 22 browser-enabled additions in Pyodide 0.27.7, including all 60 clustering fits. The nine Seaborn listings and the spaCy comparison use local execution. XGBoost produced ROC AUC 0.496 locally and 0.497 in Pyodide across versions. The text notes this. Saved outputs are available without running a worker.

The release comparison, metadata rebuild, editorial tests, example validation, group tests, output cache and fallback checks, reader, project, navigation, Further Reading, explorer and v284 checks cover the package. External targets for the additions were checked separately. No full crawl of older resources, hosted worker integration, social-network submission, notebook rebuild or fresh print rendering is claimed. Regression fixtures now account for the existing Self-Service BI recommendation, explorer kinds, two-decimal temperature displays and one new reading. The original v271 audit stays intact.

Use the reviewed CSV alongside the prior package. The v284 browser test requires Playwright and Chromium, with CHROMIUM optionally pointing at the browser executable.

```sh
python -B metadata_release.py --previous ../data_atlas_v283.zip --review release-history/v284-release.csv
python -B quality-checks/verify-project.py --browser
python -B quality-checks/verify-v284.py
```
