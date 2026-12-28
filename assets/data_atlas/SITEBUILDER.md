# Data Atlas integration

Use the website’s root AGENTS.md and existing Quarto generator. Read assets/data_atlas/infographics.json directly. Preserve host fixes, routes, templates, caching and analytics. The repository owns navigation and production code. Keep the standalone reader, editorial manual and checks private. Integrate affected components selectively. Do not overwrite newer host fixes or edit the host manual.

## Saved examples and Git

- Display complete saved results when the reader opens a method or example. Never gate a saved document by file size. Apply browser_load_policy to optional runtimes only. Keep the saved view through startup or failure. Show the specific action and size for starting the live engine.
- Serve the supplied population demo assets together, including both saved-sql.js files. The shared demo.js opens the selected publication directly. Preserve the host wrappers, URL state and existing fixes. Check the BI and DS/ML saved notebooks, Quarto and SQL previews with cache disabled. No JupyterLite or DuckDB activation until requested. Include the Plotly saved chart and all grouped totals in the exploration preview.
- Publish sample_data/git-lab/ intact, including its MIT licence. Treat it as a static example asset. For git_lab entries, show the original shell listing with saved_text, then the existing browser_action disclosure even though browser_runnable is false. Use the complete destination including #example-id in a titled iframe on opening, with a separate link. Remove the frame on close. The lab owns its command editor and worker. Do not implement a second parser or execute the local shell listing. Supplied saved_text takes precedence. Use atlas/runtime/atlas-git-output.json only if output is missing and the upstream source matches exactly. Retain the simulated remote label. Verify the Tools link on the Git overview and both chapters.
- During implementation use focused checks. For a functional update, run the host’s normal final validation once when the entire implementation and focused checks are complete. It includes the render. Keep the author checks separate.

## Browser controls

Use the existing editor, Setup, Copy, Reset, output and worker components. Resolve files from the Atlas asset root. Opening the selected view loads its complete saved content and display assets immediately. Defer optional engines, live editors and execution-only inputs until explicit activation, including on deep links. Keep source and saved results available when loading fails. Ignore reader_python, which belongs to the standalone reader.

### Decide which controls to show

Classify samples by language, dialect, runner and flag. An explicit browser_runnable=false always disables direct execution of the listing. Resolve browser_action separately. An absent flag has no global default.

- Python requires explicit true. For SQL, use sql.js with the named SQLite database when dialect is SQLite and the flag is true or absent. Use the declared DuckDB runner for DuckDB SQL. Never infer execution rights from a missing flag on shell, HTML, HTTP or other languages.
- The unflagged Hyparquet sample lu-browser-analytics-2 is a tested browser example, not permission to evaluate JavaScript. Preserve its source, guide and interpretation. Only an existing trusted reader for the original packaged Parquet operation may run it. Otherwise leave it as a listing. Never add a generic JavaScript Run button. The registration check below is a separate fixed operation.
- Reconcile the 548 browser examples as 468 Python, 73 SQLite (65 with no flag), six DuckDB SQL and one Hyparquet example. This inventory does not imply 548 editable Run buttons. Derive controls and counts from records. Treat numbers here as checks only.

### Runtime integration

- For eligible Python, stage required_files at the declared relative paths including sample_data/. Preserve binary bytes and nested directories. Load required_packages in the worker. The tested Pyodide 0.27.7 distribution includes DuckDB 1.1.2. For existing-254, serve sample_data/python/ with the wheel and licence. Setup imports the wheel from the worker filesystem.
- For runner duckdb-wasm, use duckdb_demo to register the input before running editable SQL. The Parquet queries use atlas_population.parquet. For duckdb-register-csv, offer “Register CSV and check rows” only on the original duckdb-registration sample. Register population_annual.csv as atlas_annual.csv via the trusted adapter and execute registration_check. Expect 1,600 rows and 690,959 residents in 2026. Hide the action during edits and restore on Reset. Never evaluate pasted JavaScript.
- Render browser_action even when browser_runnable is false. Use label and the supplied destination. For mode example, resolve the ID to its chapter and example_anchor. For link, open the fixed packaged path including any fragment. For embed, create a titled iframe only after the user opens it and provide a separate link. Restrict resource paths to supplied local files. Never execute edited markup or shell commands. Honour #server and #browser in the clinic benchmark. Label both as recorded timings.
- Keep each companion_to exercise next to its full local source. Preserve five independent exercises and the links to token-temperature and api-weather. Verify 586 examples across 226 canonical pages, including the 548 browser examples above, one fixed check, two HTML previews and 13 Git labs paired with local shell listings and 22 other local sources. Check inputs, error recovery and Reset after switching samples.

## Public demo routes

The owner has replaced the former BI canonical and sharing URL in the repository guidance. Use these paths for public pages, canonical and sharing URLs, with existing language prefixes preserved.

- /demos/luxembourg-population/ → /demos/business_intelligence/
- /demos/luxembourg-population-ds-ml/ → /demos/machine_learning/

Move the maintained Quarto wrappers to the matching routes. Use demo_pages.public_path and source_path for their respective purposes. Keep IDs, Demo-Luxembourg-Population/ runtime assets, the Data Exploration Tools demo and /studies/luxembourg-population/ unchanged. Update generated menus, cards, embedded navigation, notebook links, translations, search, sharing, canonical metadata, hreflang, sitemap and route tests together. Preserve language choice and the established fallback where no translation exists.

Keep the old URLs as redirect-only entries through the existing publisher, including old index.html links and /demos/luxembourg-population.html. Preserve the entire query and fragment, avoid duplicate indexed pages and test direct loads, old bookmarks and shared report states. The supplied offline redirects do not replace host redirects. Retire obsolete wrapper sources only once replacements work. Preserve publication dates and incremental IndexNow history.

## Navigation and content

- Follow reading_order, root_pages and chapters. Under Introduction to the world of Data, show Example Projects after history-of-data. Use project_order and include the Luxembourg Population landing page plus Weather, Healthcare, Smart Home & Energy Consumption and Wearables & Fitness once each. Keep existing canonical URLs. Render project_sections with inline paragraph links, followed by the project’s sibling downloads and chapter_examples grouped by chapter_id. Resolve downloads from the Atlas root. Link declared data inputs and open packaged HTML reports in their viewers. Keep educational code inline with Copy. Never add source bundles, companion SQL or code downloads. Preserve hashes and queries. Resolve each example_id to its anchor. Open ancestor disclosures before scrolling. Check both directions on desktop and mobile.
- Use example_boxes in catalogue order in both static and dynamic views, independently of the legacy population example_groups, with a linked green project legend, worked_example and its widgets, then problems and collapsible groups using example_ids. Keep null projects separate. Count IDs and show each sample once. Never merge equal language headings across problems. Use also_used_in for links. Preserve plots, gallery, guided steps, demo roles, density results and implementation sections. Show code and results side by side and stack on mobile.
- Preserve concept_intro, concept_figure and hotspots. Serve sample_data including density.csv and weather/ and refresh the worker manifest. Use each SQLite database as declared. Use the saved synthetic response for api-weather and keep observed station series separate. api-weather-live is for the reader’s own machine only. Its website action opens api-weather. Never contact Open-Meteo from the website or build. Open dashboard on demand with a new-tab link. Keep it outside Demos. Check the dashboard’s 2022 and 2026 comparison.
- Generate menus and cards from demo_pages and study_pages, with overview metadata from directory_pages. Preserve the two Luxembourg Population demos and the independent Data Exploration Tools demo. Preserve the eight-stage applied_project walkthrough, its original indices and demo_role links independently of the five Example Projects. Never derive menu entries from the walkthrough.
- Render tools.intro, columns and items in order. Respect group_title, reference_url, tool_id and tool_catalogue. Omit absent choose_when columns. Include parent_introductions and tool_introductions even without tables. Keep free options first and retain reasons, providers and editions for readings, books, youtube and courses. Keep citations separate.

## Image discovery

Use the supplied primary ImageObject. Merge metadata/sitemap-atlas.xml image entries by seo.canonical_url into the public sitemap while keeping other URLs. Preserve social cards. Keep /data-atlas/png/ publicly accessible. Link pinterest.image_url with a crawlable anchor and disable prefetch. Assign preview src only on request. The network check applies to Atlas topic pages, including in-reader navigation. Retain the Blog’s required thumbnails and explicit sharing-directory image controls. Verify all 226 image associations and zero Pinterest PNG requests on load, scroll or resize before explicit action with cache disabled. Confirm that activating a link fetches the correct PNG. Preserve publication dates, blog history and incremental IndexNow state.
