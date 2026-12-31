# Integrating the seven Atlas experiences

Start with [placements.csv](placements.csv) for a readable inventory or [placements.json](placements.json) for the generator. [index.mjs](index.mjs) imports only the requested controller. All required source files are already unpacked. Do not extract scripts from preview HTML.

The [16 standalone applications](standalone/README.md) have a separate loader. Their IDs do not add pages or article placements. Use the staging and verification commands there.

## What to read

| Experience | Reusable source | Additional input or implementation |
|---|---|---|
| Responsive design | [controller](responsive/controller.mjs) | [inputs](responsive/config.json), [CSS](responsive/simulator.css), [CSS examples](responsive/examples/) |
| ROC | [controller](roc/controller.mjs) | [Python worker](roc/worker.js), [Python listing](roc/example.py), [population](inputs/population.json) |
| Plotly comparison | [controller](plotly/controller.mjs) | [Python](plotly/python.py), [JavaScript](plotly/javascript.js), saved steps in config.json |
| SQLRooms | [React component](sqlrooms/PopulationRoom.jsx) | [table initialisation and checks](sqlrooms/controller.mjs), same population file |
| Frameworks | [controller](frameworks/controller.mjs) | [toolkits and labels](frameworks/config.json), 81 examples in examples/, nine isolated styles in styles/ |
| Hugging Face | [controller](hugging-face/controller.mjs) | [model and API configuration](hugging-face/config.json), 13 separate files under examples/ including space/ |
| Smart Home & IoT | [controller](iot/controller.mjs) | [configuration](iot/config.json), 21 Python sources in examples/, [recorded outputs](iot/outputs.json) |

Each unit has config.json and expected.json. Each placement has a separate fragment under its unit’s fragments/ folder. These files are readable implementation references. They may include the opening graphic and text already present in the topic. Use the relevant portion once. Map local fragment links through the unit and anchor pair to the correct page and section. Resolve images relative to the fragment. Scope repeated IDs and label associations per instance. Use the website’s normal resources and disclosures. Preserve language variants.

## Responsive design and older controls

For an isolated comparison, import mount from responsive/controller.mjs. Call mount(host, config, config.markup, styles) on an empty div, using parsed config.json and the text of simulator.css. Call the returned cleanup function before removing the div. The markup is also exported under fragments/. Use dimensions(inputs) for device calculations and expected.json for the initial readings. Adapt the controls and avoid duplicating the full article in production. The CSS is scoped for the reference simulator.

Read [legacy bindings](legacy/README.md) independently of the placement list. These restore access to controls already in the reader.

## Ownership and loading

The supplier maintains editorial data in atlas-content.json. The placement array and unit records there take precedence. The files listed here are generated views of that content, except for the reusable logic and runtime dependencies. The host may adapt the logic and styling. Keep local corrections. The sitebuilder owns final DOM, styles, runtime integration and publication.

The placement key is the value of data-atlas-interaction. Match by ID, never by ordinal or label. The section field is a zero-based implementation_sections index. An empty anchor means the unit opening. The fragment and config paths start at the supplied root. The preview field is an offline reference. The host_label omits the offline transfer size. Preserve the subject’s static output and show any required load action before loading a large dependency.

The optional reader below resolves a single placement. Its default asset resolver is relative to index.mjs. Supply a resolver for a different public asset root, or import an individual controller and pass its configuration from your existing generator. A reading requires only its fragment. The helper only returns data and module functions. It does not create UI.

```js
import { createReader } from "./interactions/index.mjs";

const reader = createReader();
const item = await reader.placement("classification_thresholds_roc--roc");
const point = item.controller.summarize(item.config, item.population, 10);
```

Use one reader per release so inputs are shared. Its clear() method drops the configuration cache. Failure clears the failed request for retry. Keep per-view state and worker lifetimes separate. If the production generator uses topic-sized payloads, resolve these records at build time and send just the selected record. Avoid shipping the full catalogue or the review document to the client.

## Behaviour and tests

### ROC

The summary function checks the rates independently. The teaching implementation uses Python. The worker accepts the configured setup and body with VALUE as the threshold in percent. Pass the text of runtime/python-worker.gz.b64 to pythonRunner(config, population, engine) on activation, or use the existing Python runtime. Call run(10) and pass the returned data and layout to Plotly. For a reader edit, pass a complete Python input including Setup as the second argument. Keep editable runs in the host’s isolated execution environment. Call dispose() when leaving. Use the host’s Plotly library. The compressed Plotly reference in runtime/ is solely for offline testing. At 10% expect 9 detections and 40 false alarms. At 12% expect 5 and 19. Keep the curve fixed and move the point.

### Plotly

Call mount(Plotly, element, config, language) with python or javascript. Use two different elements. The returned function disposes the chart. The saved Python steps and JavaScript calculation must agree for all seven windows. The first three-day mean is 15. The source JavaScript listing includes its standalone dependency setup. Reuse an existing Plotly instance in production.

### SQLRooms

Use PopulationRoom.jsx with the automatic React JSX transform. Pass mountRoom(element, bundles, initializationQuery(config, population)) the site’s compatible DuckDB-Wasm bundles. The query creates the three columns expected by the component. Each row uses January counts for 2025 and 2026. Compare the output against compare(config, population, trend). The component runs the actual SQL. Keep the table limited to five after computing totals. The reference app payload is unnecessary in a host build. The separate build check used SQLRooms room-store and duckdb 0.29.0, React 19 and Apache Arrow 17. Keep library licences and the existing demo.

### Frameworks

Use select(config, index, view) to get the relative example and stylesheet paths. Load individual files as needed. Feed result(example, css, {framework, report}) into the site’s output pane. Both switches are independent. outputDocument(parts, theme) provides optional isolated output for a sandboxed result frame. Apply only the relevant toolkit stylesheet inside the result. Inspect the files array for Setup and teaching code. Read examples by key such as 0layout. Keep frameworkCss and reportCss out of copied markup. The underlying data is Differdange for 2016, 2019, 2022 and 2025. All 81 combinations have saved output. The comparison and recap areas use the supplied toolkit, report and formula records.

### Hugging Face

Use memory(billions) for raw weight estimates in decimal GB and bill(config, hourlyRate, minutes, days) for the illustrated tariff. These are illustrative estimates. dataset(config) makes a live request only on explicit action. inference(config).run(task, text) supports sentiment and generation. Cache the pipeline per task. The first run may download a large model. Display the configured size before a request, preserve the saved result, handle denied requests and call dispose() when appropriate. Keep the model revision pinned. The examples/space files teach a separate deployment and do not require a backend on the Atlas site.

### Smart Home & IoT

| Anchor | Action | Interface |
|---|---|---|
| s5 | Compatibility | routes(config, {device, receiver, search}) returns matching routes and details |
| s6 | Outage | outage(config, conditionIndex) returns availability for four paths |
| s19 | Retention | planner(config, intervalSeconds, bytes, days) returns daily rows and decimal storage |
| s29 | History | history(config, until, authorised) excludes the end boundary and returns no rows for an invalid token |
| s31 | Tariff | tariff(config, key) supplies complete, missing, reset and replay cases |

The other IoT records use reading or python. For a Python placement, createReader supplies code and output. For the planner and request example, saved contains the original setup and code result. Keep the simulated HTTP response distinct from the example request string. Use the saved SQLite result unless the chosen Python runtime supports sqlite3. The four tariff scenarios have separate source and output files.

## Source and release checks

The reference/ folders contain separated, formatted offline UI scripts and styles. They are for tracing behaviour or adapting event handling. The globals named __ATLAS_*__ denote JSON inputs filled by the generator. The worker and controller entry points are directly usable without those placeholders. Do not install the reference styles globally. The runtime/ directory contains pinned or compiled offline dependencies. Do not initialise them from the site shell.

Run these from the release root. Node checks use built-in modules. The last check requires Python Playwright and Chromium. Set CHROMIUM to the browser executable if necessary.

```sh
python -B quality-checks/build-review.py --check
python -B quality-checks/verify-v320.py
node quality-checks/verify-interactions.mjs
python -B quality-checks/verify-interactions-browser.py
python -B quality-checks/verify-portable.py
```

The retained v320 check protects the earlier editorial placements while testing the current contract. Only the supplier regenerates outputs with build-review.py without --check. See SITEBUILDER.md for the full integration and repository rules.
