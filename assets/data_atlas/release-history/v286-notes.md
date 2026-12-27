# Python plot gallery · v285 to v286

## Reader changes

| Location | v285 | v286 |
| --- | --- | --- |
| Data Visualization Principles | The searchable gallery was a separate preview. | The existing page includes a searchable gallery after its worked example. Navigation, subject search and the Plot gallery shortcut lead to the same section. |
| Matplotlib & Seaborn | Nine example links could wrap within words. | The links wrap as phrases and a shortcut opens the gallery. |
| Plot examples across nine chapters | 12 of 75 listings had direct anchors. | All 75 have direct anchors and a route back to their own card. The 63 added anchors include six examples that also needed an ID. |
| Gallery and List | The figure opened a combined view. | View source code opens the Python listing directly. Figure switches back to the result. The original listing remains editable in its chapter. |

Search covers chart types, subjects, functions, input names, keywords and plot numbers. The integrated reader shows six cards or twelve rows per page. The source view loads no chart library. The thumbnail set covers 72 saved SVGs and three stored Plotly results. The three interactive results use the existing local Plotly library. The optional generator runs reviewed Python locally and is separate from the reader and host build.

For authoring, `python -B plot-gallery/build_thumbnails.py --output ../preview-check` rebuilds all 75 WebP previews outside the package. Compare them with `plot-gallery/thumbs/`. For a trusted interactive example, use `python -B plot-gallery/build_interactive.py --check` with the versions listed in the script. Neither command is required to read or host the gallery.

## Release classification

Maintenance of discovery, navigation and source access. All 220 editorial records, previous code, documentation, datasets, analytical results, artwork, primary sharing metadata and canonical routes are retained. The change adds no page, material teaching revision, move, deletion, blog entry or notification candidate. The separate print edition is unchanged. Check the generated Quarto pages and production URLs during host integration. No publication is included in this package.

## Affected catalogue records

The identifiers below give the original locations of the 75 plot listings, together with the gallery host. Each owns its existing publication history.

| ID | Listing count | New anchors | Placement |
| --- | ---: | ---: | --- |
| `scientific_problem_formulation` | 1 | 1 | Original listings |
| `ds_machine_learning` | 1 | 1 | Original listings |
| `scientific_evaluation_interpretation` | 1 | 1 | Original listings |
| `kpis_performance_measurement` | 1 | 1 | Original listings |
| `reports_dashboards_analytical_exploration` | 1 | 1 | Original listings |
| `bi_stack` | 1 | 1 | Original listings |
| `comparative_analysis_benchmarking` | 1 | 1 | Original listings |
| `segmentation_cohort_analysis` | 2 | 2 | Original listings |
| `diagnostic_analysis_business_drivers` | 1 | 1 | Original listings |
| `decision_analysis_business_cases` | 1 | 1 | Original listings |
| `wearables_fitness_data` | 1 | 1 | Original listings |
| `exploratory_data_analysis` | 1 | 1 | Original listings |
| `descriptive_statistics` | 1 | 1 | Original listings |
| `distribution_shape` | 1 | 1 | Original listings |
| `robust_statistics` | 1 | 1 | Original listings |
| `covariance_correlation` | 1 | 1 | Original listings |
| `probability_distribution_functions` | 3 | 3 | Original listings |
| `probability_distributions` | 2 | 2 | Original listings |
| `sampling_methods` | 1 | 1 | Original listings |
| `sampling_distributions_standard_error` | 1 | 1 | Original listings |
| `large_numbers_clt` | 2 | 2 | Original listings |
| `bootstrapping_confidence_intervals` | 1 | 1 | Original listings |
| `hypothesis_testing` | 1 | 1 | Original listings |
| `statistical_power_effect_size` | 1 | 1 | Original listings |
| `linear_regression` | 1 | 1 | Original listings |
| `regression_diagnostics` | 1 | 1 | Original listings |
| `data_visualization_principles` | 0 | 0 | gallery |
| `visual_encoding` | 1 | 1 | Original listings |
| `scales_axes` | 1 | 1 | Original listings |
| `colour_accessibility` | 1 | 1 | Original listings |
| `misleading_visualizations` | 1 | 1 | Original listings |
| `multivariate_visualization` | 1 | 1 | Original listings |
| `visualizing_uncertainty` | 1 | 1 | Original listings |
| `geographical_visualization` | 1 | 1 | Original listings |
| `visualization_stack` | 1 | 1 | Original listings |
| `interactive_visualization` | 2 | 2 | Original listings |
| `visual_communication_storytelling` | 1 | 1 | Original listings |
| `ml_features_training` | 1 | 1 | Original listings |
| `logistic_regression` | 1 | 1 | Original listings |
| `distance_measures_knn` | 1 | 1 | Original listings |
| `decision_trees_ensemble` | 1 | 1 | Original listings |
| `model_evaluation` | 1 | 1 | Original listings |
| `classification_thresholds_roc` | 2 | 1 | Original listings |
| `generalization_optimization` | 2 | 1 | Original listings |
| `clustering` | 2 | 1 | Original listings |
| `hierarchical_clustering` | 1 | 1 | Original listings |
| `dimensionality_reduction` | 1 | 1 | Original listings |
| `nonlinear_dimensionality_reduction` | 1 | 1 | Original listings |
| `large_language_models` | 1 | 1 | Original listings |
| `time_intelligence` | 1 | 1 | Original listings |
| `trend_time_series_analysis` | 1 | 1 | Original listings |
| `matplotlib_seaborn` | 15 | 6 | shortcut |
| `statsmodels` | 1 | 1 | Original listings |
