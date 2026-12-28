# Data Atlas · Sitebuilder

## v299 editorial and navigation rules

Keep one AGENTS.md and one SITEBUILDER.md at the Atlas root. The Atlas owns content, identifiers, examples, references, figures and the standalone preview. The sitebuilder owns the production templates, styling, routing and interactions. Preserve later sitebuilder fixes and merge by behaviour. Never copy a complete older site renderer over the current host.

For each chapter ending, first compare the proposed subject with existing explanations, case studies and tools. Keep a distinct extension only if it answers a new technical question. Limit each entry to two to five explanatory sentences and one first reference in a closed External resources disclosure. Explain where to begin. Place product documentation with the actual operation or directory entry. Check prerequisites, language, access and product identity. Do not equate retrieval failure with a dead link. Protect former fragments through supplementary_routes and further_aliases. Never point an old product bookmark at an unrelated new concept.

Before adding a case, identify the unresolved concept, the minimum input, the operation, the result the reader can check and what that result permits them to conclude. Prefer an inline illustration for one short contrast. Where a tool already demonstrates the point, use its output. Only add an Examples disclosure for a calculation or comparison that needs the space. Preserve Behind Data-Science.lu as visible content. Keep comparisons, uncertainty, denominators and dates explicit. Keep plots before other code in each group. A linked project calculation may remain available directly without repeating it on the chapter page.

Use one native selector for a mutually exclusive choice with many options. Use compact inline links for one to three code destinations and a closed Python examples list for four or more. Retain every original code anchor. Benchmark panels follow the ordinary closed Examples appearance. Explain the measurement in a sentence and link the method on its relevant words. Avoid a separate prompt, separator or second launch control.

## Required host merge for v299

1. Merge the assets and regenerate both catalogue consumers, static and dynamic. Preserve local changes. Keep the existing canonical paths, long SEO titles and publication dates. Run the existing directory generator on the Quarto project. Check actual desktop and phone menus after render, including the seven top-level Tools entries and technical Demo names. Do not add a footer link to All Atlas topics.
2. Use example_placement and the supplied text. Inline examples already appear in explanation paragraphs. Render narrative cases through the shared presenter. Do not reinsert retired illustrations, old product cards or additional example wrappers. Each recap has its own subjects and only one external link per subject. Time Series uses study_topics on the final topic. Use the existing chapter_end rendering rather than a second footer.
3. In both resolvers map the previous page and fragment via supplementary_routes before looking up a retired subject. Retain fragments for transfers to another recap. Resolve former items without a fragment to the specified core topic. The project-or-direct sample flag preserves code for old URLs, project links and the gallery. Suppress these samples on ordinary visits and unhide the sample and parent group before scrolling or restoring focus. Retain original example indices in runner data and rebuild example outputs. See example-groups.js, atlas-reader.js and website-changes/atlas/presentation.mjs.
4. Replace the stage tab row with the Stage selector and adjacent previous and next controls. Retain stagePanel0 through stagePanel7, restore the selected stage after a return from one of the 36 examples and preserve browser history. Resolve the nine tool_overview_html fragment links with the host resolver. Keep all four chart tasks, the three libraries per task and the original source URLs.
5. Merge the changes to the Data Exploration Tools toolbar and the population demos. Preserve tool, dataset, method, analysis, place, year, model, threshold and map state. Keep the SQL loading gate. Retain the three compact SQL views. Keep the two contextual links beneath the JS and Parquet reports. Rebuild generated reports from the corrected template without restoring old controls.
6. Review website-changes/atlas/v299-benchmark.patch against atlas/runtime/atlas-benchmark.js. Apply the related branch only. In atlas/runtime/atlas-render-parts.js render the method anchor through inline_links once. Merge the related-block assertions from atlas-benchmark_test.ts into the host test. Check the assembled paragraph contains exactly one link to parquet_dashboard_performance. No dangling middle dot. Keep the viewer closed until opened, preserve its size confirmation, IDs and data-viewer, and do not replace the publishing overview link. Give all 17 benchmark and lab summaries the ordinary disclosure appearance. Remove conflicting custom green summary and chevron rules in host styles.
7. Test a rendered desktop page and phone page for all seven affected chapter contexts. Confirm 14 endings, 69 entries and 69 closed resource blocks. Check Papermill (Jupyter) from the directory, a redirected old bookmark, an imported forecast subject, the project, a plot and both demos. The audit HTML is private and does not belong in the site.

Keep menu labels and H1s short. Use the full descriptive `seo.title` in the HTML title, including JavaScript for Data Visualisation and Web Publishing for Data Reports and CMS Integration. For Demos use `menu_title` (fallback `name`) in navigation and directory cards. Regenerate the Quarto menu before rendering. Replace legacy hand-written demo entries. Keep Luxembourg Population under Studies. Use **Examples** for cases and **Project · Luxembourg Population** for the eight-stage project. Write as a reference. Explain what each example shows and keep interaction optional. Preserve technical keys such as `worked_example`, existing `?exercise=` links, original source titles and terms for physical activity.

## Atlas integration

Merge into the current site branch. Retain newer host fixes, including editor behaviour, translations, routing, sharing and process timeouts. The ZIP is the Atlas source plus integration files. The host Quarto project owns the published templates and menus.

1. Update `assets/data_atlas/` from this release. Keep this single root guide. Remove obsolete tracked demo and study copies of SITEBUILDER.md after preserving any host additions. Never replay the old patches.
2. Merge `website-changes/atlas/presentation.mjs` into `atlas/`. Use `presentationFor(catalog, resolveTopic)` in static rendering. Pass your canonical route resolver. Load the same `example-groups.js` in the browser. Use `AtlasPresentation.context(catalog, resolveTopic, item => item.public_path)` for dynamic rendering. Call `ending(record, parentChapter, resourceBody)` once per chapter_end record. Supply the contents of the resource panel including product access, without a second heading or disclosure. Render the Time Series ending after its normal topic. Keep the existing date policy.
3. Use `narrative(worked_example)` for presentation=narrative. Remove any hardcoded linked role grids. Preserve other illustrations and the project selector. Generate code panels with `code(page, (example, index, group) => renderSnippet(example, index, group))` in the static template. Use `groupAtlasExamples` in the interactive template. Keep .claims, .exampleCode and data-tech attributes on details.fold. Apply `AtlasPresentation.orderPanels(pageElement,catalog)` per topic after inserting content.
4. Merge `website-changes/assets/atlas-presentation.css` after existing styles in both readers, adapting #content to the reader root. Load split-view.js in the reader before installing the examples controller. Merge the compact toolbar, risk selector and explorer footer changes from `website-changes/assets/atlas-examples.js`. Remove download creation in the static generator too. Keep one split toolbar per editor. For risk_groups, attach `AtlasPresentation.installGroups(header,example)` after the saved result and editor exist, using the .atlasSplit, .codehead, .snippet, .savedOutput and .interpretation structure of atlas-reader.js. Connect the selected source to Copy, Edit, Run and Reset. Keep the browser runtime and existing safety checks.
5. Apply both navbar replacements and both demo wrappers below. Run the menu generator **before** rendering. Validate the built output. A change to the Atlas sidebar alone cannot update the global navigation.
6. Compare the rendered hospital case, ds_machine_learning, data-science-further, Time Series and both demos with index.html at desktop and mobile widths. Run the supplied presentation and example-groups Node tests and quality-checks/verify-presentation.py on the package. Check both direct page loads and client-side navigation in the host.

## Chapter endings and examples

Use **Recap of <chapter name> and new adventures** at the end of each established major chapter or group with a `chapter_end` record. Keep the existing route and former Further Reading aliases. Use **Recap and new adventures** in its local menu. Keep the Time Series ending on the last topic. No additional public pages.

1. **Chapter recap** explains the method, assumptions, calculations or limits in technical language. Link relevant keywords in the prose. Each chapter needs its own explanation.
2. Place the single collapsed **Formula recap** here when `chapter_end.formula_numbers` is populated. These are one-based indices into the parent chapter’s `formula_summary.rows`. Use the original row ID and source link. Never append a second table after the previous lesson.
3. **Explore other Atlas chapters and Demos** explains the relationship with other methods and identifies a specific comparison available in a demo. Keep all query parameters and fragments.
4. **Subjects not currently covered in the DataAtlas** introduces the supplementary catalogue. Use distinct pale H2 bands with a teal left rule for the three sections, smaller uppercase teal H3 category headings with a fine horizontal rule, then indented H4 subject titles, short paragraphs and one closed External resources disclosure per subject. No category counts, extra Examples panels or link strips.

For narrative cases use the actual inputs, method, result and limits. Retain the contextual destinations on short phrases. Do not reproduce the old diagram as a row of linked headings or full-card targets. Preserve the hospital comparison, hospital trial denominators and uncertainty. Keep the population project calculations and all eight stages accessible.

Group samples by `example_groups`, preserving stable IDs and original indices. Show the question and short explanation above the light code and result panes. Use one compact toolbar, draggable and keyboard-adjustable divider, independent pane controls and full screen. Keep Setup closed, display the interpretation with the output and put unobtrusive data explorer references below. Keep files available to the runtime without download controls. Label saved outputs accurately. Never run a heavy engine merely by expanding a panel.

## Site menus and population demo sidebar

Merge the population sidebar and the outstanding site menus together. Keep local fixes, deployment settings and unrelated pages. This is the only integration guide. Remove any obsolete nested copies.

1. Merge changes to `Demo-Luxembourg-Population/demo.js`, `demo.css`, `source/compare.html` and `compare-parquet.html`. Keep both existing report routes and the shared split controls. Merge `website-changes/assets/population-demo.js` into `assets/population-demo.js` so the iframe uses the available height below the site navbar. Keep host-specific editor, sharing, notebook and timeout corrections. Scope legacy top-bar styling in population-demo-frame.css away from body.demoShell. Remove duplicate page titles and horizontal method bars. Keep one sidebar inside the frame.
2. Merge `website-changes/atlas/build-directories.mjs` into `atlas/build-directories.mjs`. Replace only stale navbar blocks in the host `_quarto.yml`. Use the marked blocks from `website-changes/atlas/tools-menu.yml` and `website-changes/atlas/directories.yml`. Keep each marker pair once. Remove duplicate hand-written menus, including stale overrides. Preserve existing unrelated navigation and translations. Regenerate localised menus through the host pipeline.
3. At the host root run `node atlas/build-directories.mjs` before Quarto reads its configuration. Render the site. Copy `website-changes/atlas/check-rendered-menus.py` into `atlas/` and run `python -B atlas/check-rendered-menus.py _site` against the English output. Resolve stale or duplicated output in the source. Check the actual desktop and phone dropdowns, directory cards and destinations. Check that the host displays both sidebar demos without a second header, clipped content or double scrolling. The catalogue and generated YAML alone do not prove integration.
4. Keep #present as the entry point. Workspace choices include Code and results (view=both), Examples (view=examples), Full report (view=result) and the method-specific source pane (view=code). Retain saved notebook controls and consent gates. Direct JavaScript method links without settings start split. Check all five methods in both demos, including sidebar collapse, mobile drawer, pane resizing, exit from full screen, browser Back, sharing and retained filters. Test the Python and SQL reports as well as edited JavaScript. Avoid reintroducing CSV exports when regenerating comparisons.

See [population demos and study](#population-demos-and-study), [JupyterLite](#rebuilding-reports-and-jupyterlite), [acceptance checks](#population-acceptance-checks), [benchmarks](#embedded-benchmark-behaviour) and the [demo template](#full-demo-template).

Keep the Atlas backend-free on [Quarto and GitHub Pages](https://quarto.org/docs/publishing/github-pages.html). This guide overrides historical notes and conflicting reader defaults.

## Reader and navigation contract

Use `site_tools_menu` for the main site’s seven Tools entries in order. Python, Databases, JS for dataviz, Git, Web Publishing, Home Assistant and Tool Directory. Keep subtopics in the Atlas sidebar. Leave the main Data Atlas destinations and the separate Demos and Studies menus intact.

After the essential explanation, use `reader_order` for chapter panels. Claims / Citations → Examples or Project → Plots — Luxembourg Population → Python — Luxembourg Population → More plots → More Python examples → SQL — Luxembourg Population → More SQL examples → More code — <language> → Tools → External resources. Omit empty panels. Close panels initially and respect explicit reader settings. Keep nested controls with their parent and open ancestors on direct links. Use the summary as the sole title. Keep all primary explanations and diagrams visible. Behind Data-Science.lu is the only expanded case, with one heading and no disclosure. Give a case real inputs, a result and a limit on its interpretation.

Introduce general languages and products at discipline level. In local Tools show the operation and its purpose, using `task_detail` where present. Keep package descriptions and `method_notes` in the directory. Render `operation_notes` beside the relevant code and `method_tools` as linked functions with settings, code and interpretation. Preserve the comparison with the same interval method and group order. Merge tool profiles into Tools. Keep outcomes in Examples.

For Project · Luxembourg Population, render one closed disclosure with a labelled Stage select and previous and next controls. Show the selected stage’s question, concept, calculation, interpretation and named data view. Support only bold and line breaks in those fields. Preserve keyboard navigation and all 36 example fragments under Calculations and code. Explain how the figures support the conclusion. Avoid extra titles, workflow labels, file lists and promotional rows. Use `data_views` and `data_view_names` for explorer links with `?tool=perspective&dataset=N`. Use `source_previews` as escaped text for scripts and archive contents. Keep source inputs available to the runtime. Never start a large runtime from a link or disclosure alone.

Keep the dark page header. Use a light background, readable dark text and restrained accents in embedded landscape and narrow diagrams, including internal heading bands. Preserve chart encodings and hotspots. Keep standalone social, Pinterest and share assets separate.

### Host integration

Merge the panel logic into `atlas/runtime/atlas-render-parts.js` and the file-control changes from `website-changes/assets/atlas-examples.js` into `atlas/runtime/atlas-examples.js`. Pass `explorer_views` through to each example. Preserve newer editor and timeout changes in the host. Copy the current generator into atlas/build-directories.mjs. Replace only the old Tools navbar entry with the marked block from website-changes/atlas/tools-menu.yml. Run `node atlas/build-directories.mjs` before Quarto. Keep both marker pairs. Merge the reader logic into static and interactive host templates, including the project data, method tools, nested links, disclosure ordering and updated SVG paths. Map explorer links to /demos/self-service-bi/ and keep their query. Preserve the existing sidebar and routing fixes. Verify the seven destinations, eight tabs, 36 example links, closed recaps, one source disclosure per Further Reading subject and light diagrams at desktop and mobile widths. Do not reapply old patches.

## Existing v295 integration baseline

Merge the changes into the host templates before rendering Quarto. Preserve working sitebuilder corrections. Historical patches describe older releases. Do not replay them over the current reader. Compare the rendered site with the package’s `index.html`.

1. Apply the hierarchy below to desktop, mobile, static HTML and dynamic navigation. The Atlas header and its eight main destinations stay intact. Retain the sequence Fundamentals → History → Data Disciplines / Overview → Comparing CS, DS and DE.
2. Run `node atlas/build-directories.mjs` at the host root before Quarto. The script updates the marked Tools and directory blocks in `_quarto.yml`. If either marker pair is absent, install the corresponding marked block in place of its legacy equivalent. The supplied `website-changes/atlas/directories.yml` shows the exact generated menu. Preserve other menu items and check the rendered menu text.
3. Publish `/data-atlas/home_assistant/`. Deploy `metadata/aliases/integrating_sensor_data.html` at the old path as index.html. Preserve search and hash. Resolve old Time Series fragment URLs using `section_topic_aliases` and the owning `study_topics` record. Keep the latter at the end of Time Series. Do not add a page.
4. Use the same chapter disclosure component for all 69 retained subjects, including the three Time Series entries. Put product access details and documentation inside the resource disclosure. Preserve free and paid labels, provider names and annotations. Render only populated columns. Avoid rendering supplementary examples or demo links twice when enhancing static HTML.
5. Check 14 chapter endings, 13 populated formula panels and 188 row links, the Tools chevrons, old Home Assistant bookmarks, the Data Science introduction and the forecasting notebook destination. Verify the 31 distinct demo configurations on rendered pages. Keep the existing large-runtime consent gates, publication dates, blog and IndexNow behaviour intact.

Use the catalogue’s `tools_navigation` to group existing records. In Tools, keep Overview, Python, Databases, JS for Data Visualisation, Git, Web Publishing, Home Assistant and Tool directory in that order. Databases opens `sql-overview` and contains SQL with its subtree, then DuckDB with its sections. JS for Data Visualisation opens `javascript_visualisation` and contains Intro (the same page), D3.js, Chart.js and Plotly.js, then Data Exploration Tools. Preserve section anchors. Render each page once. Group labels navigate and separate chevrons expand children.

Keep the Demos menu and cards in sync with `menu_title`. Use BI Dashboard Publishing, ML Forecasting & Validation and Data Exploration Tools. Keep the underlying demo paths and settings. Name the dataset on the page. Home Assistant uses `home_assistant` and demonstrates data collection, measurement units, missing observations and analysis. Name verified products with links to their technical documentation. Label simulated readings.

Use `inline_links` on relevant phrases, including a target chapter with a subject anchor. Distinguish `demo_context.placement` values. Place `prose` inside the technical explanation before any case. Group `example` links in the relevant optional case with descriptive text. Preserve every query string and fragment. Keep any `supplementary_examples` in the owning main chapter, never under a Further Reading subject. Show essential formulas inline. Close every formula recap by default and link each row label to its source. A direct row link opens its recap.

## Reader changes

Match the sitemap date using editorial.sitemap_lastmod_on when present and editorial.last_major_update_on otherwise. Omit the date and separator for an empty value. Use DD.MM.YYYY and regular 0.75rem text with sufficient contrast, right aligned where possible and below on mobile. Preserve heading focus for assistive technology and visible keyboard focus for all controls. Remove stale injected headings during hydration. Apply the same rules in translated wrappers.

Use `reading_order` for continuous reading, menu order and the first page. Resolve each ID once from the source records. Data Fundamentals opens the Atlas. History follows, then Data Disciplines / Overview, then Comparing CS, DS and DE. Keep the root overview in this position only. The site label opens Fundamentals and its chevron opens the eight links. Indent Overview like its siblings. Only expandable groups have arrows.

Use `worked_example.display` and section `collapsed` to distinguish optional cases from direct illustrations. Readers must understand the main text with all optional material closed. Keep the hospital case and Luxembourg project separate. Use the single project selector described above. Open a linked stage or example on arrival. Keep controls, safety warnings and Study findings visible.

Supplementary subjects belong only in the final section of the recap. Each subject has a visible title, two to five complete explanatory sentences and exactly one closed **External resources** disclosure. Use the same resource layout as the main chapters, even for one source. Keep a short illustration in the prose when useful. Omit example disclosures, standalone prompts, counts, tiled cards and related-subject strips. Retain the contextual terms in body_parts without separate calls to action. Link to these subjects from relevant main text. Keep every anchor stable.

For evidence, show `context` outside quotation marks. For `presentation: attributed_summary` show only that context and the linked source. Retain the source extract for verification. Show remaining quotations verbatim with their credit and no repeated type heading. Keep `highlight` cautions visible.

Use the shared `split-view.js` with the host component and keep the same controls on read-only examples. Embed with fullscreen permission. Use `browser_load_policy` and measure each deployed cold start. Show saved examples first. Never start a heavy report in a hidden frame.

Generate the HTML title from `seo.title`, the description from `seo.description` and structured data from `seo.json_ld`. Keep visible labels separate. Preserve dates, blog eligibility and the existing IndexNow state. Compare against the actual deployed content before normal incremental submission.

## Reading and navigation

- Replace the Data Atlas dropdown contents using [these eight links](website-changes/atlas/atlas-menu.html). Preserve all other site menus. Refresh the BI demo assets and Quarto source.
- Use the current Data Exploration Tools implementation at the existing demo path. Remove the obsolete preview folder and any job that copies a standalone index over the Quarto page. Keep existing host changes, tests and routes.
- From v288, also refresh the catalogue, generated HTML and `Demo-Luxembourg-Population/demo.js`. Keep full query strings before the fragment. Verify `?exercise=20#analyse` opens at the saved step after styles load and `?view=result#present` opens the report. Keep SQL activation explicit.
- Older navigation patches are historical references only. Compare against the current host and merge any outstanding requirements without reverting newer work.
- Run `node atlas/build-directories.mjs` before Quarto reads its configuration. Link the homepage and menu headings to `/demos/` and `/studies/`. Use the generated menus and overview pages.
- Use the catalogue titles and stable URLs. Publish all three demos. Preserve the active table’s fictional-data label, including direct links. Only Luxembourg Population remains in Studies. Remove Smart Building from generated listings, feed and sitemap. If previously public, redirect its old URL to `/data-atlas/home_assistant/`.
- Remove every “Explanation” and generic “Example” shortcut, repeated workflow rows, “Methods used here”, project banners and automatic diagram-link lists. Keep the workflow diagrams, accessible descriptions, project controls, code and examples.
- Use the supplied SVGs and matching hotspots. Omit diagram cards. Use inline_links only in explanatory prose and preserve their fragments.
- Link each `inline_links` phrase once in its lead, explanation or example. Use `target` and optional `anchor`. Render `demo_context` once beside the example or explanation, linking its phrases to `public_path` plus `settings`. Keep the technical sections and editor links on Data Exploration Tools.
- Check direct and scrolling views on desktop and phone, including Data Science, Git fragments and demo settings. These reading changes need no mass date update or indexing submission.
- Use transparent figure wrappers and SVG canvases in both layouts. Preserve white cards, chart areas and export backgrounds. Render `implementation_sections[].title` as a prominent H2, larger than card headings, with clear spacing above the figure. Apply the shared CSS to both readers. Check “Four projects, three disciplines” on desktop and mobile.

## Integrate the Python plot gallery in v286

- Mount the gallery once after the example on `/data-atlas/data_visualization_principles/#python-plot-gallery`. Link it from the Data Visualization menu, the page shortcuts and Matplotlib & Seaborn. Keep the existing routes, publication dates and blog entries. This navigation update adds no notification candidates.
- Use `plot_gallery` for placement and all `section="plot"` examples for the index. The reference uses the template `#atlas-plot-template` from `index.html`, `plot-gallery/gallery.js`, its CSS and thumbnails. Call `mountAtlasPlotGallery(host, pages, {asset, exampleURL: x => x.url + '#' + x.anchor})` with catalogue pages in reader order and an asset resolver for package-relative paths. Only load `plot-gallery/interactive.js` and `browser-labs/plotly-basic.min.js` when needed. Retain the Plotly notice. The standalone review file stays private.
- Keep **View source code** on every card and list row. Source, Setup, Copy and documentation use the original example. Assign each snippet its unique `example_anchor`. Link back to the gallery with the stable example ID and call `gallery.reveal(id)` on the returned component to focus that plot. Check that the original disclosure opens on direct links and that Back, reload, keyboard focus and mobile navigation work.
- Check all 75 plots, both animations and the hover plot on the built site.

## Refresh the clustering comparison in v285

Replace the two supplementary `clustering_comparison_*` sharing images, their SVG sources, alt text and `sample_data/clustering_comparison.py` together. Refresh cached copies. Check 18 panels on Social and 30 on Pinterest at `/data-atlas/clustering/#clustering-comparison`. Keep the main page images, linked credit, URLs and dates unchanged. This artwork refresh adds no IndexNow candidate.

## Integration from v284

- Keep existing routes and primary share images. For `example_links` on topics and sections, resolve `subject` to its canonical path and append `#` plus `anchor`. Use `example_anchor` once as the snippet ID. Open its parent code panel, focus the snippet and preserve Back, Forward and reload. Keep Setup and External resources closed. Resolve each example’s `method_links` to topics or Further Reading anchors.
- Render `rule_table` after the example guide with caption and header cells. For `inline_docs`, show the linked documentation under each listing even if a link recurs. Keep local-only instructions visible once. Stage the declared inputs and packages. Check saved plots, Copy, editing, Reset and browser execution on the host.
- Mount `sampling_design` under Sampling Methods with the bundled explorer scripts and styles. In Clustering, preserve `#clustering-comparison`, its two responsive layouts and the linked scikit-learn credit immediately beneath the figure. Resolve the five supplemental downloads in `body` against the Atlas asset root, including the Python source. Keep the external references and the algorithm key. Serve the full SVG at its own URL for zoom.
- Verify the new fragments, for example `/data-atlas/pandas_advanced/#code-regex-precedence`, plus both narrow and desktop layouts. Use the private v284 release notes for candidate notification URLs, subject to the deployment check in section 5.

## 1. Build from `infographics.json` alone

- Show only these eight items in the main site header’s Data Atlas menu, in order — Introduction & History, Data Disciplines, Data Science, Business Intelligence, Data Engineering, Statistics, Machine Learning, Shared methods. Every heading links directly to the first page in its group. Read the label and first target from `site_atlas_menu`. No intermediate lists. Keep the full sidebar.
- In the sidebar, put Data Fundamentals and A brief history of data under **Introduction to the world of Data**. Follow with **Data Disciplines**, starting with **Overview** linked to the existing `data_disciplines` page. Link every category heading to its first entry. Keep all stable URLs. Check desktop, mobile, keyboard navigation, active links, edits, resets and offline use.
- Use `reading_order` to order the records in `root_pages`, `chapters`, groups, landing pages (even without children), topics, chapter endings and the directory. Derive counts, menus, breadcrumbs and search. Keep one home per topic.
- Render initial HTML and JavaScript navigation identically, without duplication. Resolve `page_aliases`, `further_aliases`, legacy fragments and artwork `redirects` before scrolling. Preserve URLs, queries, anchors, focus and history.
- Omit Next and Related blocks. Place local Tools immediately before External resources. Resolve `tool_catalogue` links via `overview_id` and `lesson_id` plus `lesson_anchor`. Keep `directory_tool_ids` internal.
- Follow `display_preferences`. Keep External resources closed even on deep links. The supplementary list uses `gap.group_order`, plain subject rows and annotated readings without generated tool lists or parent links.
- Place inline `notes` by `after` (−1 means summary). Only `placement=claims` enters the closed Claims / Citations panel. Preserve verbatim italic quotes and linked bracketed credits.

- Use “Web Publishing” for the Tools group and landing page. Keep the existing `publishing-overview` route. Use `menu_title` for “Conversational AI and LLMs” and the full heading on the page. Refresh both reader SVG layouts and their hotspot coordinates together. Preserve existing download and sharing artwork.

## 2. Integrate the package

- Resolve assets under `/assets/data_atlas/`. Retain `/sample_data/` URLs. Merge applicable `website-changes/{assets,atlas,demos,de,fr}` into host source, preserving newer work. Exclude maintenance files, tests and review pages from publication.
- Follow `index.html`, `atlas-reader.js` and `atlas-reader.css`. Use `path` or `portrait.path` with matching accessible hotspots and `diagram_topic` overrides. Remove “Diagram links” sections. Keep comparisons visible at all widths, code dark and Setup closed.
- Keep `share_path`, `png_path`, `open_graph.image_path`, `pinterest.image_path` and the separate print PDF unchanged. Keep the named data views and inline sources. Omit Save code and automatic clipboard download fallbacks in both population demos. Keep Copy, the native editor and the size-labelled consent controls. For ML use explorer tables 11, 10 and 123. Omit file and artwork download lists. Do not add Save, Download or Export buttons to the two population demos. Retain native notebook controls.
- Render `implementation_sections` and `duckdb_sections` in order with anchors, subanchors, graphics, panels and `additional_panels`. Mount each explorer once with `atlas-explorers.js`, `atlas-explorers.css` and escaped configuration. Use `example-groups.js`, keeping original indices and placing each `example_ids` entry once.

## 3. Run browser examples

### Resizable code and results across the site

- Use one shared layout for every code and output pair across Atlas, Tools, Demos, Studies and embedded views. Include read-only pairs such as the population demos’ `.matchResult`.
- Start with code left and results right. On narrow screens stack results below code. Let readers drag the divider with mouse or touch, or use arrow keys on a focusable separator. Resize along the split axis.
- Give each pane a Hide/Show button. The remaining pane fills the space. Keep both controls reachable, always show at least one pane and restore the previous split when reopened.
- **Full screen** shows only this pair and its controls, including Run where available. Hide site and report navigation. Support Exit full screen and Escape. Use a viewport-filling fallback for restricted embeds.
- Resize editors, charts and tables in place. Preserve code, output, selections and scroll position. Never rerun code or fetch data on layout changes. Test editable and read-only pairs on desktop and phone, including full screen inside the host page.

Require **Load full demo (xx MB)** before loading a demo or code dependency set of 1 MB or more, even on direct links, scroll, expansion or reload. Keep the introduction, source and small examples available. Show the total file size for the selected package in decimal MB before HTTP compression. Recalculate after asset changes. Never preload, prefetch or precache these packages. Verify requests in a fresh browser before and after the click. Build from JSON. Never send the full catalogue or offline mirror to each hosted page.

Load lightweight panels on expansion and engines on Run or launch. Keep local bundles, licences, isolated workers, lab security policies and MIME types. Use public fixtures. Never execute URL code, live collectors or credential prompts.

| Official documentation | Integration |
| --- | --- |
| [Pyodide 0.27.7](https://pyodide.org/en/0.27.7/usage/downloading-and-deploying.html) · [Packages](https://pyodide.org/en/0.27.7/usage/loading-packages.html) | Use the `python_browser_runtime` worker only for `browser_runnable=true`. Stage `required_files` at declared paths and load `required_packages` before Setup, adding `sqlite3` for wearable sync. Reserve `browser-labs/python-exec.html` for its population lab. |
| [SQLite via sql.js](https://sql.js.org/) | Route by `dialect=SQLite` and `database` independently of Python flags. Preserve `browser-labs/sqlite.html`. |
| [DuckDB-Wasm](https://duckdb.org/docs/stable/clients/wasm/overview) · [Deployment](https://duckdb.org/docs/stable/clients/wasm/deploying_duckdb_wasm) | Reuse `Demo-Luxembourg-Population/load-engine.js` and adjacent `vendor/` including Parquet. Serve raw `.bin`. For `runner=duckdb-wasm`, use `duckdb/atlas-files.mjs` and `createRunner(db, con, atlasRoot)` with an absolute trailing-slash URL. Pass `duckdb_demo`, multi-statement SQL and Setup. |
| [MicroPython Wasm](https://github.com/micropython/micropython/blob/master/ports/webassembly/README.md) · [Hyparquet](https://github.com/hyparam/hyparquet) · [D3](https://d3js.org/) · [Chart.js](https://www.chartjs.org/docs/) · [Plotly](https://plotly.com/javascript/) | Preserve `browser-labs/` with `calculation.html` (MicroPython), `js-lab.html` (Hyparquet), `charts.html` (legacy redirect) and Python panels. Python maps need geographic Plotly with `europe_50m`. |

- Keep **D3.js, Chart.js and Plotly.js** as a dedicated Tools page. Move the library comparison and three examples there. Keep the existing JS for Visualisation URL for browser runtimes, Hyparquet and linked dashboards. Cross-link both pages and preserve old example links.
- Use the standard Atlas editor in three full-width rows, one per library. Place editable JavaScript and folded Setup on the left, live output on the right. Run updates the adjacent chart in place. Keep Copy, Reset example, errors and state independent. On phones place output immediately below the editor. No scroll-back buttons. Keep the task comparison and source listings.
- Keep `atlas-tool-block` markup in section bodies. Load `browser-labs/atlas-tools.js` once on these two pages, preserving sibling CSS and `chart-data/`. Use the supplied local D3, Chart.js and Plotly bundles once. Map `section_hotspots` in both layouts to local section anchors, using their labels. Resolve Atlas fragments and demo paths to hosted URLs. Preserve the saved starting charts, isolated timed workers, source data, accessible tables, licence notices and last valid result on error. Test keyboard, desktop, mobile and offline use. Use the new wide PNG for Open Graph and X, and the separate vertical PNG for Pinterest. Keep the SVG sources. Set the new Tools page’s sharing metadata, descriptive alt text and canonical URL independently of the JavaScript overview.

Hide Run for blocked examples. Preserve `browser_blockers` and show `browser_reason`. Copy and Run use current Setup then code. Reset cancels and restores only that example. Distinguish saved and live results. Retain saved output on failure and retry without switching engines.

## 4. Demos, studies and benchmarks

- Publish Luxembourg Population BI from `applied_project.demo_page`, Luxembourg Population DS/ML from `demo_pages` and studies from `study_pages` at their `public_path`. Preserve same-origin wrappers, `implementation_guides`, `implementation_anchors` and reciprocal links. Map `Demo-Luxembourg-Population/share-demo.mjs` to `/assets/population-share-demo.js`. Restore settings independently across five methods and reloads. Follow `Demo-Luxembourg-Population/README.md` for rebuilds.
- Stage three notebooks with `Demo-Luxembourg-Population/stage-jupyterlite.py` into an empty external folder. [Build JupyterLite](https://jupyterlite.readthedocs.io/en/latest/howto/content/files.html) with `--contents`, then run `website-changes/atlas/install-notebook-recovery.py` on the output. Launch on request, preserving drafts and originals. Avoid global PyArrow preload.
- Show the saved benchmark on expansion. Gate the actual run. Mount one `embed=atlas` frame for `#duckdb-benchmark` and `#clinic-performance`. Keep the clinic viewer at `/sample_data/clinic_benchmark.html`. Preserve measured workloads, two-decimal timings and Reset.

### Data Exploration Tools

- Use [the supplied Quarto source](website-changes/demos/self-service-bi/index.qmd) at `demos/self-service-bi/index.qmd`. Keep the existing `self_service_bi_demo` route `/demos/self-service-bi/`, Demos menu and overview card. Render one title and the shared site navigation with Demos active. The packaged HTML index is for offline use.
- Serve `demo.js`, `demo.css` and `assets/` together under `/assets/data_atlas/demos/self-service-bi/`. Keep the local workers, WebAssembly, licences and sharing data. Ask once per editor per page visit. Shared table data and licences load separately. Preserve the comparison, active technology, data origin and projection notes.
- Keep Tools → JS for Data Visualisation → Data Exploration Tools at `self_service_bi` after the three-library page. Link [Graphic Walker](https://github.com/Kanaries/graphic-walker), [Perspective](https://perspective-dev.github.io/guide/) and [Huey](https://github.com/rpbouman/huey) using `?tool=graphic-walker`, `?tool=perspective` and `?tool=huey`. Keep the `dataset` index on switches, sharing and reload. Return to `/data-atlas/self_service_bi/#bi-<slug>` even on localhost.
- Test menu, overview and guide entry on desktop and phone. At `?tool=huey&dataset=11`, click Load full demo and check 140 searchable tables in Datasources and only Places loaded in DuckDB (100 rows, 12 cantons, 690,959 residents). Change table, verify fictional labels, switch tools, edit fields, reset, reload and leave through the site menu.

### Population demos and study

Use this checklist for changes to the population reports or their deployment. A documentation-only refresh does not trigger a report rebuild. The [population README](Demo-Luxembourg-Population/README.md) supplies the source build order and prerequisites.

| Public route | Packaged entry |
| --- | --- |
| /demos/luxembourg-population/ | demos/luxembourg-population/index.html |
| /demos/luxembourg-population-ds-ml/ | demos/luxembourg-population-ds-ml/index.html |
| /studies/luxembourg-population/ | studies/luxembourg-population/index.html |

Preserve the BI .html redirect, queries and fragments. Serve the supplied same-origin HTML with one visible title, one sidebar and one Share control. Keep the complete `Demo-Luxembourg-Population/` tree beside the wrappers, including `ds/`, `vendor/`, data, source trees, report templates, notebook views, links.js, sections.css, demo.js and demo.css. Preserve the root split-view.js, shared dashboard helpers, all ten report views, 35 source previews, study assets and six landscape and portrait cards under /data-atlas/png/. Refresh caches as a unit. Retain source/rows.js for previews. Remove stale local.js, source/map.js and ds/source/inputs.js entries from old manifests. Keep the study independently usable.

**Delivery methods.** Default to #present. Keep the collapsible method rail at phone width, the explanation under How it works and all five fragments. Preserve the dataset description. Apply lens, focusPlace, focusYear, direction and focusModel independently once options exist. Missing or invalid settings must leave valid selections intact. Preserve the four-digit place code, query and fragment across methods, Back, reload and sharing. Forward both search and hash into the frame. Use `currentShareURL(location.href, demoFrame.contentWindow)` from share-demo.mjs for the host menu.

1. **#analyse** opens saved output at the introduction unless an example was requested. Keep the 21 DS/ML anchors. Check that the only #density-comparison is in #notebook-dashboard after the last numbered input, BI 28 and DS/ML 35. Offer live and saved views in #rightTools only here. Set data-session on #work to live or saved.
2. **#present** uses Quarto. Preserve raw HTML fences and map publication in both QMD sources. Python prepares BI measures, rankings, forecasts, errors, clusters, the 18 alert thresholds and both maps. JavaScript selects and draws prepared values. Rebuild Python outputs when options change.
3. **#compare-js** calculates from JSON. **#compare-parquet** uses Hyparquet and JavaScript. Keep the inputs distinct. Share one pending read of each DS/ML Parquet input between report and dashboard. Transfer decoded inputs once to the editor. Copy must include runnable inputs and dependencies.
4. **#explore** runs SQL only on request, including on deep links. Serve fixed-queries.js, SQL sources, standalone controller, data/density/facts.parquet, worker, compressed binary and signed extension together over HTTPS with correct MIME types. Serve the versioned .bin as raw bytes without a second Content-Encoding. Show the combined transfer estimate before activation. Retain saved tables until queries succeed. On failure keep results, Retry and a separate JS link. Leave the isolated edit sandbox intact. Keep the chapter SQL instance separate from the demos and benchmarks.
5. The BI activation in explore.js and DS/ML activation in ds/engine.js each call checkDensitySQL once per activation. The shared dashboard defines it. The publisher replaces only the marked dashboard region. Never inject a second call. Join forecasts in the DS/ML query and leave the engine idle after switching away.

In methods 02–05, keep Code and results in the wrapper. Bind Full report, Source files, Code editor and Report SQL to the existing frame. Preserve `view=examples`, `view=result`, `view=code` and `view=both`, keyboard support, filters and separate drafts. Keep generated example sections out of the report template. Test two edited files, method switching, Run, Reset file, Reset all files and Reset filters independently. SQL source views remain read-only. Retain Copy and manual text selection on clipboard failure. Omit download buttons.

**Reciprocal links.** Synchronise atlasGuides in demo.js with implementation_guides.bi and .ds. Update #tip documentation at load and on method or SQL status changes. Keep the desktop title shortcut, mobile Guide, measure and analysis shortcuts aligned with the active report. Resolve public links through public_path plus settings, offline links through demo_path plus settings. Preserve topic anchors, including Further Reading. Open Atlas links in a new tab with noopener and keep the original frame mounted. Check the density ratio, decline threshold and correlation targets, the DuckDB link before and after activation, and returns to `?topic=groups#compare-parquet` and `?topic=forecast#present`.

### Rebuilding reports and JupyterLite

For a data or code rebuild only, use a working copy of Demo-Luxembourg-Population with Python 3.11+ and its requirements.txt. Regenerate previews from actual sources. Run there in order.

```sh
python -B publish-density.py
python -B verify-notebooks.py
python -B verify-population.py
python -B verify-rebuild.py --check-shipped
```

The strict comparison requires the matching release environment including the Parquet writer (PyArrow 25.0.1 for the inherited files). Elsewhere run without --check-shipped and record that shipped-byte equivalence remains unverified. Check both temporary builds and two panel refreshes for repeatability, duplicate calls, injected validation and duplicate scripts. Confirm all 1,600 density comparisons, the two municipal mergers and the two-city comparison when changing years.

After notebook changes build Lite separately. From the Atlas root use fresh external directories. The staging script includes BI, DS/ML and the browser-labs population example. The lifecycle project is separate.

```sh
python -B Demo-Luxembourg-Population/stage-jupyterlite.py ../lite-input
jupyter lite build --contents ../lite-input --output-dir ../lite-site
python -B website-changes/atlas/install-notebook-recovery.py ../lite-site
```

- Run the recovery installer after every Lite build. Check the notebook startup hook and atlas-config-v232.js. Mount staged contents at the existing Lite root. Compare its file listings and bytes with staging, including tools/population, dashboard helpers, density sources, notebook views, check-annual.sql, map, areas, density checks, CSV, XML and the BI handoff. Preserve analyse.ipynb and ds/analyse.ipynb, sample_data and writable working and data folders. Keep staging out of public assets.
- Serve the Pyodide kernel and required packages on demand. BI imports PyArrow before pandas and reloads two nonempty buffered Parquet files. Avoid global PyArrow preload. DS/ML uses scikit-learn and browser JSON, including ../data/rows.json for independent startup. Produce public Parquet files with desktop Python. Keep the public SQL and Parquet methods enabled.
- Refresh the site and Lite service worker, jupyter-lite.json, api/contents/ and files/ together. Preserve browser workspaces, native notebook Save and Export and recovery in a fresh storage namespace. Never clear storage, grant global script trust or autorun a notebook from a link. If packages fail, offer saved results or local JupyterLab.
- On the deployed origin test both a clean and an edited profile. Check iframe permissions, restart kernels, run all cells and compare final dashboards with saved views. Start DS/ML independently and check 100 municipalities and 500 forecasts. Save and reopen a draft and open an original copy in another tab without disturbing the draft.

### Population acceptance checks

Use the following baselines for the bundled 2026 data. Keep raw precision for calculations and thresholds. Display comparable measures consistently and counts and years as integers.

- Test both routes with no fragment and all five modes on desktop and phone. Check seven SQL examples, cold cache, failed requests, retry, saved output, split controls and shared views. Restore `?lens=density&focusPlace=0204&focusYear=2026#compare-js` and the same place without lens. Change year, sort, model and measure.
- BI totals are 690,959 residents, +8,986 (+1.32%), 83 increases and 17 declines. Esch-sur-Alzette has 38,275 (+353). Differdange leads Esch canton by gain (+632). Contern grew 6.15% against a 4.13% forecast.
- Density in residents/km² is 267.15 nationally, 2,667.25 in Esch (rank 2) and 243.60 in Contern (229.49 in 2025). Check the expanded calculation and all 100 rows in both sort directions. Allow for the study’s display rounding.
- Growth test MAE in percentage points is 1.213 for the three-year average and 1.243 for linear regression. The separate prior-log-density regression gives 1.234. The 2026 average-model error is 1.228 over 100 forecasts. Pooled density MAE is 3.223 versus 3.376 residents/km². At 15%, the 300 test cases give 6 correct alerts, 16 false alarms, 39 missed declines and 239 correct non-alerts. For nearest neighbours in 2024 check Kehlen’s leading absolute error and signed residual of +5.31 points.
- The study uses its own HTML, study.css, study.js, population.js and logo. Keep the map polygons, 100-place ranking and single selector. No Atlas, notebook or database runtime is needed. Allow zoom and flexible width up to 1,310 px. Omit header.mast when the host supplies branding. Keep #showSource beside the date in main .title, site sharing and Share place without duplicate controls. Check the two footer links, #density, `?place=0204#local` and `?measure=density&place=0204#local`. Rate, gain and density changes must update the profile, chart, map and shared link. Test Lac de la Haute-Sûre, history and both rankings at 320 px.

### Embedded benchmark behaviour

Use one closed, keyboard-accessible details.atlasBenchmark per viewer with data-viewer and one summary. Use duckdb_benchmark.path under /assets/data_atlas/ for “Interactive benchmark — DuckDB-Wasm vs JavaScript”. Resolve benchmark.viewer and benchmark_link.viewer to the clinic viewer for “Interactive benchmark — Three million simulated visits”, including the publishing overview. Keep methodology and measured data accessible. Create a titled iframe only on first expansion, retain it on collapse and use ResizeObserver with a scrollable fallback. Only Run locally starts the benchmark. Keep Reset / stop, the standalone URLs, the real SQL editor and the simulated column scan distinct. Check all ten placements, deep links, reopening and saved results at 390 and 1,380 px. Display timings in milliseconds with two decimals, including trailing zeros.

### Full demo template

Use the [template checklist](templates/full-demo/README.md) for approved demos. Keep drafts unpublished and outside navigation, search and feeds. Replace sample titles, references, data, assets, metadata and the draft noindex setting before publication. Include only needed engines. Hide method navigation for one mode and show a full-width result when no source files exist. Keep one primary heading, same-origin frames and a visible Share action. Connect window.openDemoShare to the host adapter and forward the approved query and fragment.

Even one-mode demos need their own canonical URL, title, description, landscape card (1,200 × 630), large-image metadata, portrait Pin (1,000 × 1,500), alt text and destination copy. Use applied_project.demo_page.sharing.platforms for BI and demo_pages[].sharing.platforms for other demos. Match chapter share.platforms destinations and fields. Include crawlable metadata in the initial head. Verify public previews and reopen a shared link in a clean browser.

Use the shared platform grid. Keep platform metadata internal. Use one optional caption and one optional hashtag field in closed Details. Apply edits and intentional clearing across supported destinations. Preserve line breaks and append each hashtag once. Use direct links for LinkedIn and Facebook, title and URL together for Reddit, one Threads topic and the portrait for Pinterest. Omit platform selectors, per-platform editors, duplicate previews and supplementary paste or attachment actions. Preserve the report, layout and filters while excluding edits, private notebook data, credentials and browser storage. Verify generated demoSharing copies with `python -B metadata_release.py` from the Atlas root.

Only a genuinely new demo, materially changed results or methods, or new analytical functionality qualify for an announcement. Equivalent implementations, rebuilds, styling, documentation and technical maintenance keep their dates and generate no notifications. Review canonical additions, moves and removals separately.

## 5. Publish and verify

- Use `metadata/heads/` once and `metadata/introductions/` as fallback copy only. Never append fallback content to a rendered topic. Align canonical, Open Graph, X, JSON-LD and sitemap URLs. Merge `metadata/sitemap-atlas.xml` without aliases. Follow `date_display` and `blog_policy.card`. Filter eligible items before pagination. Keep one entry per item. Never use build dates.
- Initialise closed Sharing details from active `share` or `sharing` fields `text` and `preferred_hashtags`. Respect edits and clearing. Encode supported fields once, preserving public settings and excluding drafts. Keep Pinterest consent, native sharing and one action per service. Only Copy link uses the clipboard here.
- Refresh caches together. Keep the host validator and browser regression coverage. Compare the generated site with the catalogue, including pages, menus, links, assets, examples and controls. Check shared CSS, keyboard, mobile, history, deep links, gallery, demos and both reports. Atlas preparation covers offline checks and source-data reconstruction.
- Batch-test each runnable example in isolation through the real site controls before release. Verify actual output or charts, display-only presentation, editing, Copy, Run, Reset, Run All and error recovery. During fixes retest affected groups, including shared runtime changes. Run all when scope is uncertain.
- Announce the manual preview. Report passes, failures, blockers, unexpected skips and readiness for commit and push. Preserve unique assertions when consolidating tests.
- After verifying production, compare fingerprints of normalised teaching content against the last successfully processed deployment. Exclude rebuilds and maintenance. Preserve `indexnow-state`. Migrate against that baseline. Stop on missing state or unexplained spikes. Recover from verified history. [Notify IndexNow](https://www.indexnow.org/documentation) only of new or substantively changed pages, deletions and both ends of moves. Advance successes only, retry failures and verify zero submissions after an identical rebuild. Preserve Search Console.

## 6. Proposed demos · await approval

Offer all public datasets via one selector. Link from `browser_analytics`. Report blockers before changing headers or hosting.

- [Spark Rust](https://github.com/tomz/spark-rust) · [PySpark-compatible editor](https://pyspark-in-browser.sparkrust.org/) in `distributed_data_processing` using Spark Wasm and Pyodide.
- [chDB-Wasm](https://github.com/chdb-io/chdb-wasm) · [SQL shell](https://wasm.chdb.io/) in `analytical_architecture_performance`. Test single-threaded `chdb-wasm` on Pages before enabling.
