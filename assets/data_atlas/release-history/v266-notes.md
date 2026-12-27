# v266 - Sensor integration: API to model
Baseline: v265. Same existing integrating_sensor_data route, materially expanded.
Existing one-day Smart Building and the v265 wearable topics remain intact.
No new route, no production deployment, no notifications. Reciprocal crosslinks
are maintenance. The 217 canonical records and sitemap dates are unchanged.
Same-day revision retains the v263 creation record and one New blog entry.

- Five new local-fixture Python examples (seven total on this topic), real request
  builders and local optional collectors. Two interactive custom-element
  simulations and a new 42-day synthetic dataset and forecast plot.
- 3 / 0 / 1 inserts on first / retry / catch-up, 1,006 of 1,008 known hourly
  intervals, 643 / 168 / 168 training/calibration/test rows, 0.122 vs 0.112 kWh
  baseline/Ridge MAE, 0.195 kWh review threshold, 9 test flags, 1.201 kWh score.
- Clean bundle verification, all seven displayed outputs, mocked contracts,
  failed-request checkpoint, transaction rollback, units, weather parsing,
  feature/model output and scoring guard passed. Volume/replay DOM-contract
  checks passed. Metadata comparison: one editorial decision. 400 examples,
  152 grouping checks, 11 editorial tests; project file and hotspot checks passed.
- Inkscape-rendered artwork visually inspected. Chromium launcher exists but
  binary absent; actual browser/hosted Python runs not verified. DuckDB's
  optional local query was cross-checked from the saved Parquet using Pandas,
  not executed in DuckDB. Live endpoints not used. No keys required for default.
- Print unchanged, not embedded in ZIP per active project instructions.
  Separate implementation review is not published content.
