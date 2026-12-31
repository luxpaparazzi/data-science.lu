# Standalone applications · v324

Use one ID per view. The loader supplies markup, styles, inputs and event bindings. The original owner in units.json records provenance and the link base. The runtime never fetches that document. The v323 mapping in ../legacy/standalone.json is for migration only.

| ID or pair of IDs | Function |
| --- | --- |
| bi-analyse, ml-analyse | Saved analysis with a linked municipality dashboard |
| bi-population-dashboard, ml-population-dashboard | Dashboard alone |
| bi-present, ml-present | Published Python and Quarto results with filters |
| bi-compare-js, ml-compare-js | JavaScript using JSON |
| bi-compare-parquet, ml-compare-parquet | The same comparisons using Hyparquet |
| bi-explore, ml-explore | Saved results, then DuckDB on explicit activation |
| compose-generator | Validate the port, update commands and download YAML |
| directional-flows | Select town, time and direction and export CSV |
| commuting-map | Filter origins, switch rendering methods and inspect totals |
| weather | Seven views of the Findel data and CSV export |

## Start a view

Serve files under one same-origin static root over HTTP or HTTPS. Adjust the import path for your site. Open only the selected experience. The host element must be dedicated to the application. Bind the following to the host’s existing activation and teardown lifecycle.

```js
import { mount } from "./interactions/standalone/index.mjs"

let instance = await mount(container, "bi-compare-parquet", {hash: "year=2025"})
// Reset action
instance = await instance.reset()
// Navigation or close action
instance.destroy()
```

The mount helper creates an isolated application document using the small host.html and boot.mjs files. It keeps existing content until the new instance signals readiness. Handle a rejected promise with the host’s error message. The frame property exposes the live document to same-origin host tools. Set an accessible title via options.title. Avoid mounting two competing requests into one container.

For a separate report route use pageURL(id, hash). For your own empty document call await startPage(id) once. It owns that document’s body, event handlers and hash. For native integration use prepare(id) to obtain the parsed inputs, markup, styles and specification. See startPage for the complete binding order. Do not mount directly on the website document body. Article controls continue to use ../index.mjs.

## Sources and lifecycle

- bi-math.mjs exports measure, total, selectRows, selectPeers, comparePlaces and topTen. ml-math.mjs exports score, classify, profiles and residuals. density-math.mjs exports calc, gain, rate and selectMapData. compose-generator.mjs exports generate. directional-flows.mjs exports selectFlows.
- editor.mjs supplies reportEditor(id) for the two published views. It provides original HTML, CSS and JavaScript plus preview(frame, files, hash). Only pass a dedicated frame with sandbox="allow-scripts". Keep edited code isolated. Close discards the draft. The shared demo.js shows the integration.
- Keep the original application shell for method selection, source files, Python workers and sharing. Standalone report views expose applyCalculation for published Python output and activateSQL for live SQL. Use the existing host message protocol with same-origin and source checks. Keep deployment-specific CSP restrictions and test them before release.
- The catalogue owns exported fragments, data and fixtures through standalone_sources. build-review.py materialises them. Update the source before regenerating. Reusable behaviour lives in the modules. units.json lists dependencies, optional decoder and SQL activation files. Paths in inputs and dependencies are relative to this directory. Demo-Luxembourg-Population paths are relative to the release root.
- Staging includes the decoder, database worker, engine, extensions, licences and data. Network loading of the engine waits for user activation. Retain the site’s existing linked destinations, benchmark, samples and downloads. Staging is additive. Do not replace your website tree with it.

## Verify from the extracted ZIP root

```sh
python -B quality-checks/build-review.py --check
python -B quality-checks/stage-standalone.py ../atlas-runtime-v324
ATLAS_STANDALONE_ROOT=../atlas-runtime-v324 python -B quality-checks/verify-standalone.py
node quality-checks/verify-standalone.mjs
```

Choose a fresh output directory outside the release. On Windows set ATLAS_STANDALONE_ROOT in the environment first. Browser tests use Python Playwright and Chromium, with optional CHROMIUM executable path. The test server serves only the staged runtime when the variable is set. expected.json contains the original v323 readings. The test exercises municipality selection, density, SQL activation, downloads, weather views, reset, isolation and report drafts. Run verify-report-editor.py against the complete release to check the shared demo shell.
