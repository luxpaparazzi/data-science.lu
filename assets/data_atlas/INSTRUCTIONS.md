# Data-Science.lu — ongoing project instructions

## Dependencies and workflow
Discuss any proposed new runtime, build or hosting dependency or change to the opening workflow with the user and obtain explicit agreement before implementation. Explain the impact on offline use first. Never require a server for local viewing.

Maintain and deliver the Data Atlas files and complete ZIP export only. The site owner manages the website repository and integration; do not make GitHub commits, branches or pull requests unless directly requested. Use the catalogue as the canonical source and regenerate the offline copy for file:// viewing, with readable multiline formatting. Do not add a separate code approval mechanism, hashes, review manifests or reviewed-code snapshots. Keep browser compatibility and dependency metadata because these describe technical runtime requirements, not approval status. Test code and explain limitations without duplicating it.

## External reference sites and learning goals

Make Data-Science.lu the starting point for exploring the data world. Help readers understand the question, read the visual, interpret the result and decide what to explore next. Keep the essential explanation on the Atlas page. Link to a focused external lesson, worked example or experiment for depth.

Whenever creating or substantively revising an Atlas topic, review the full list in `infographics.json` under `external_reference_sites`. Consult every relevant site before finalizing the explanation, diagram, examples, External resources and Go further. Check the actual destination and any interactive controls. If a relevant site is unavailable, record that limitation in the review and use a verified alternative.

Choose a link only when it adds a specific insight or exercise. Use the exact lesson or section URL, a descriptive title and a short cue about what to explore. Avoid generic homepages, repeated coverage and quotas. Keep the reference list editorial. It must not automatically populate reader-facing links or image maps. Preserve the existing resource categories and free or paid labels.

Add future sites the owner recommends for deeper learning to the JSON list, deduplicating by site and retaining each site's strengths. Regenerate the offline copy and the reference guide. Continue consulting relevant official documentation and established book and course sources alongside this list.

## Purpose and editorial structure
Build a coherent English-language educational reference library, not a collection of unrelated slides. Prioritize conceptual accuracy, concise practical explanations and quick revision. The current focus is DataCamp Associate Data Scientist in Python; Git, package development and web/API import are useful supplementary topics, not asserted exam requirements. Distinguish course content from official exam objectives.

Data Analytics is the umbrella for Data Analysis / Business Analytics, Business Intelligence and Data Science in our editorial model. Data Engineering supports them from outside that umbrella. Data Science does not necessarily require ML. BI supplies consistent semantic information; Data Analysis investigates business questions; DS develops and validates statistical/model-based solutions. DS outputs may return through DE. Systems, users and data stewards create/maintain source data; system/database engineering supplies infrastructure. Grey arrows denote data/output flows (not reporting lines). This is an editorial framework, not a universal taxonomy. Preserve the approved original diagram when available.

Keep the 11 chapters: Data Analytics; Data Preparation & Exploration; Statistics; Data Visualization; Data Analysis & Business Analytics; Data Science; Machine Learning; Data Modelling; Data Engineering; Business Intelligence; Tools. Shared concepts have one primary home and optional `also_in` references. Discipline introductions belong exclusively to their own chapter. Group genuinely shared topics rather than duplicating files. Statistics and ML are transversal methods; keep their detailed treatment in dedicated chapters. Experimental design belongs to Statistics. AI includes ML and other approaches; DL is within ML, and learning paradigms apply to DL too.

## SVG design
- Real editable SVG, 1600 units wide for originals and 400 for portraits, variable height; no rasterized text or full-page PNG wrapped in SVG. Prefer live text/tspan for mathematics where feasible; outlines only where necessary for mathematical typesetting.
- For standalone downloads match the existing navy rounded header, 39 px original title, logo block, light background, rounded panels, consistent spacing and discipline colors. Use existing template and logo, never invent a replacement. Data Analysis green #298342; BI teal #157C81; DS indigo #303E80; DE blue #205E9C; Data Analytics slate #35465B with orange dashed umbrella.
- Consistent body and heading typography; original code 22 px monospace with syntax highlighting. Shorten long lines rather than shrinking individual sections. Logo lettering at least normal body-text size. No unnecessary whitespace, internal design commentary, redundant labels or repeated branding.
- Keep formulas readable: symbolic formula followed by written equivalent where helpful, explicit multiplication and operator spacing, then a smaller numerical example. Explain symbols and assumptions; use consistent notation, sample vs population, known SE vs estimated SE. Do not duplicate common formulas unnecessarily.
- Use meaningful, consistent datasets and numerical examples. Prefer medical or neutral examples, not automotive. For comparative charts keep distributions, axes and thresholds consistent; discrete probabilities use bars, continuous probabilities use areas under density. Avoid unnecessary axes; rotate useful y-axis labels. Verify every calculation and plot. Keep labels clear of arrows and other elements.
- Statistics pages are mathematical refreshers, not SQL tutorials. Put implementation examples in the viewer below the graphic. Tools pages naturally include code. Keep examples practical and concise.

## Files and optimization
Use stable snake_case filenames and chapter directories. Preserve existing IDs, redirects and filenames unless deliberately migrating. Keep standalone shareable SVGs under `sharable-infographs/` with logo and CSS embedded; viewer assets may use shared root logo/CSS only with a compatible embedding strategy (HTML img blocks external SVG resources; object or inline SVG can work). Do not break offline use. Avoid repeated embedded large raster logos, redundant path outlines and brute-force markup; use reusable CSS classes, defs and sensible precision. Keep source generators when available. Never delete originals without approval.

## Catalogue and learning resources
Maintain `infographics.json` as the source of truth: ordered chapters/infographics, unique IDs, names, relative paths, share_path, also_in, redirects, examples, map_links and percentage hotspots. Add a relevant DataCamp lesson name and direct URL per infographic where verified, plus course name/link. Mark supporting rather than direct matches honestly. Up to three relevant LinkedIn lessons from completed courses; assume all lessons watched when course completed, with evidence `course_completed` and watch_status `assumed_watched`. Use actual export, not guessed history. Match course and lesson titles exactly to the current English platform outline, including punctuation. Verify each direct lesson URL against the lesson and its course contents. Check the chapter and numbered exercise on DataCamp and the video entry on LinkedIn Learning. Exclude SEO suffixes, course overviews and redirects to unrelated lessons. Verify subject fit separately for each Atlas topic. When replacing a lesson, never transfer viewing history across courses. Add relevant resources to each follow-up topic. Verify URLs and distinguish course, lesson, channel and search links; do not fabricate links. No forced resource when no suitable match exists.

## Reader and release checks for v6
Keep Data Disciplines first. Keep Python libraries together as adjacent Tools topics. Link Git only to relevant version control material.
Keep the toolbar fixed and all topics in continuous scroll order. Preserve horizontal keyboard navigation, chapter resources, breadcrumbs and standalone downloads.
Place clickable regions only on deliberately selected SVG labels that directly teach or name a related chapter topic. Recheck percentage coordinates after layout edits. Keep the Tools examples copyable and format SQL for readability. Include commented Python and SQL where useful. Skip code for purely conceptual topics.
Validate every target and both SVG paths against infographics.json. Verify both HTML files by double-clicking after extraction and also test hosted access.

## Navigation
Only Tools uses three levels. Its groups are Python, SQL and Git. All other chapters list topics directly and open their overview on click. Match breadcrumb depth to the menu. Preserve SVG and 2000 px PNG downloads.

## Version 11
Each chapter except Tools ends with its own Go further page without artwork or downloads. Choose only useful follow-up topics. Preserve Tools as the only third-level menu. Use the same centred maximum width for all topics, 68rem on wide screens. Map links to enclosing cards where unambiguous. Otherwise enlarge the transparent target and highlight it on hover and keyboard focus. Check for overlaps.

## Version 12
Tools and its three group headings open their own introductions. Keep the chapter and group landing pages in the reading order. In Tools, end each of Python, SQL and Git with its own collapsible Go further page. Finish Tools with Other tools, a sibling of the three groups. Include only alternatives without dedicated Atlas coverage, with a specific use case and starter resource. Never add a generic Tools follow-up. Show SVG and PNG controls only on graphics. Keep docs entries with name and URL attached to each example in the catalogue. Render each snippet’s deduplicated documentation links immediately below its code inside the matching technology section. Keep dialect and library names visible. Never regroup by domain or add nested documentation controls. Identify SQL dialect differences.

## Version 13
Keep SQL examples multiline, with indented projections, subqueries and window functions. Lead with direct links to the relevant functions and clauses in the official SQLite documentation. Use exact section anchors where available. Group the database and companion SQL downloads separately under Files, after all dialects and tutorials. Leave code actions to the host platform. Include a specific course or chapter on each Go further topic only when it directly teaches the technique.

## Version 15
For readings and Wikipedia, use the published article heading and, for a section link, append › and the exact section heading. Place the publication or platform in the provider field. Verify the destination after redirects, the fragment in the delivered page, and the subject in that section. Prefer a standalone article or a verified section over a topic directory. Keep an interactive tool or a focused article at its opening when that is the most useful entry point. Do not invent anchors.

Use “External resources” for lessons, books with chapter and section references, and up to two relevant YouTube videos. Use the exact published YouTube title, preserving punctuation and capitalization. Check the video ID and playback status. Confirm the specific teaching point against the description, chapter markers or transcript for each Atlas placement. Replace tangential matches. Link to a verified chapter timestamp when it saves substantial searching. Keep the platform outside the title. Use the exact chapter number and title from the cited edition, followed by the exact section heading when applicable. Use › for nested headings and / for separate headings. For entries without pages, verify the full path in the detailed contents and link to that chapter when available. Keep Atlas summaries out of the heading. Cite a range only if the cited edition explicitly confirms the full span or the pages have been checked directly. If only the starting page is verified, use that single page. Never infer an ending from the next heading. If no page is verified, omit `pages` and keep the chapter and section without a qualification. Under Go further, keep only practical one-sentence reminders. Place resources under each topic without a shared reading footer or second heading.

## Approved responsive behaviour from version 17

Both HTML viewers must work directly from disk. Keep one portrait SVG per original for display only. Do not generate or package portrait PNGs. Set the portrait paths, dimensions, name and percentage hotspots in infographics.json. Check text bounds and preserve every relationship when rearranging dense diagrams. Keep links to related topics outside the downloadable artwork.

Auto selects portrait when the viewport is portrait, the reading pane is taller than wide or its width is at most 45rem. Preserve the manual layout override for viewing only. Use relative CSS sizing for containers.

Compare the two SVGs directly. Fit both complete drawings initially. Reading size allows a portrait width in centimetres. Calibrate using the measured line after a change in display or browser zoom. Arrow keys change pairs. Review flags use local browser storage when available.

Choose Go further topics that build on chapter evidence and teach a concrete additional technique useful in professional practice. Check existing infographics and examples for duplication. Name the technique precisely and define its practical application in one or two short sentences. Use a direct chapter, section, specific lesson, exercise or video that actually teaches it. No generic link lists, tangential book sections or filler to meet a topic count.

## Portrait layout in version 29
Use the landscape SVG as the source for both orientations. Preserve wording, colours, formulas, data, diagrams and reading order. Keep graphs and examples inside their topic. Keep comparison columns together. Stack independent panels and keep shared comparisons aligned within the reader width. Check both orientations with compare.html and test the reader after rotation.

## Stable paths and landscape downloads

Never include release numbers, dates or build IDs in directory names. Preserve the same directory tree across releases, including the archive root. Only the ZIP filename may carry a release suffix. Use portrait/ only for display SVGs. Never create portrait/png/ or any portrait PNG, and do not store portrait download fields. Keep the chapter directories, png/ and sharable-infographs/ stable. Update the JSON catalogue, embedded catalogue and comparison viewer together.

Always download the landscape original for the current topic. Resolve SVG from the top-level share_path and PNG from the top-level png_path. Never use the display edition or a portrait filename for downloads. Hide both controls on pages without artwork. Before release, check the archive for versioned directories and stale paths. Test both links in automatic, portrait and landscape modes after navigation and rotation.

## Reader content

Match each calculation and diagram to short snippets using the illustrated inputs, units and conventions. Separate calculations from plotting. Avoid unrelated examples and full scripts. Check numerical results against the artwork.
Use one responsive row of Videos, Readings and Courses; stack columns on narrow displays. Within each category list free resources first, then narrow, pale green “free” and pale orange “paid” bars with small, quiet vertical labels beside their respective lists without a separator line followed by subscription/paid entries. Omit empty categories and empty price sections. Classify DataCamp and LinkedIn Learning lessons as Courses with course and lesson titles and provider in parentheses. Merge books with readings, preserve sections and page numbers, link legitimate free editions and identify providers in parentheses. Label links with the actual destination. Choose relevant Wikipedia articles, DataCamp and LinkedIn lessons, and Packt chapters only where useful. Style Go further as distinct cards, with resources per topic.

## Reader controls
Place related links as centred, subtly outlined buttons directly below the graphic, prefixed with “related: ”. Group examples by technology in collapsed sections with only the section name and native disclosure arrow. Keep the navigation checkboxes for default expansion and save preferences locally. Keep each example associated with its own setup after grouping. Keep external resources separate from code documentation. Each collapsible section has one toggle at the top and no footer button. Make Go further collapsible per chapter. Place Open by default directly beneath the Atlas title, before search. Only SQL, Python and Git are selectable. Put packaging examples under Python. Go further and External resources always start collapsed. Ignore obsolete preferences. Keep compare.html for standalone testing only and omit its navigation button. Include concise plotting examples alongside calculations for quantitative charts. Use the illustrated data wherever available and label simulated data.

Use the section name alone on each disclosure in both states. Keep documentation immediately below its snippet with a minimal gap. Format each documentation link as function or topic (package or platform). Use middle dots only between links in this row.

Use the same small, muted, regular-weight style for “Documentation:” and “related:”. Identify SQLite in the SQL code header. Give collapsed headers a slightly stronger tint and weight to mark section endings. Do not insert a horizontal divider before them.

For Go further, start with a small practical task readers can try after the chapter. Lead with an accessible example, tutorial or interactive exercise. Keep deeper theory optional.

For SQL only, use compact aligned documentation rows under each snippet in this order: SQLite, SQL Server, MariaDB, PostgreSQL, Tutorials, Files. Skip empty rows. Store each link’s group and display label explicitly. Show the dialect once per row. Separate links within rows with middle dots. Label cross-dialect reference pages by subject when syntax differs. Keep W3Schools in Tutorials.

Place plot snippets in Plotting with Python after Python coding and before SQL queries, controlled by the same Python preference. Include imports, runnable example inputs and an explicit display call. Verify that each plot creates a figure when executed independently.

## Code example titles
Start with the exact concept, formula, chart or procedure named in the graphic. Add the specific calculation or plotted feature when needed. Distinguish calculations from plots. Avoid standalone example numbers, chapter titles repeated without detail and vague verbs. Check the heading against both the graphic and the code. The renderer adds the technology.

## Documentation for every example
Check each snippet independently, including plot blocks. Match each link to the exact operation and its receiver, distinguishing module functions from methods on arrays, Series, DataFrames and grouped objects. Use official package names such as scikit-learn even when the import is sklearn. Link to the exact method anchor where available, including plotting methods. Check HTTP destinations after redirects and confirm every fragment exists. For SQL, document the SQLite query first and retain other dialect links only for matching functions or clauses. Link the operations that teach the calculation, chart or workflow to their official function, method or command pages. Verify imports, aliases and receiver types. Use function (package) separated by middle dots. Omit incidental setup, print calls, broad indexes and unrelated tutorials. Use a focused language section for syntax. Keep links immediately beneath their own example.
Separate SQL by dialect. Use local names and distinguish alternatives from exact equivalents. Omit irrelevant dialects. Keep only tutorials that teach the specific operation.
Before release verify destinations, anchors, duplicates, coverage and rendered placement. Both hosted readers fetch infographics.json. Local readers use its generated offline copy.

## Formula and chart coverage
Inventory every formula, worked example and chart panel in the actual infographic before writing code. Match each to a short runnable snippet using the displayed data, notation and assumptions. Distinguish theoretical distributions from simulations and known parameters from estimates. Reproduce every comparison panel on the same scales as the graphic. Verify numerical results and execute each plot independently. Count rendered panels, not just code blocks.

## Independent examples and verification
Keep the calculation or chart short. Supply any missing inputs, imports or trained model in an optional setup disclosure immediately above the snippet. Verify each combined example in a fresh namespace. Clearly identify templates, files and external dependencies. Use disposable fixtures for files, local substitutes for network calls and dummy credentials for tests.
Run both plot and calculation examples. Test numerical agreement separately from execution and rendering. A passing page count or snippet count does not establish coverage. Match the data, scale, number of panels and decisions illustrated, and identify any illustrative assumptions.

## Logo assets
Keep the approved stencil, stacked, horizontal and text-left SVG files at package root. Both viewer layouts reference data-science-lu-stacked.svg relative to the infographic. Use an SVG-capable object in both viewers so linked assets load. Embed the vector paths with scoped IDs only in standalone landscape SVG downloads. Render the same logo into the landscape PNG exports. Never embed PNG logos or add portrait downloads.

## Shared infographic CSS
Use the package root infograph.css for both viewer layouts. Reference it by relative xml-stylesheet processing instruction in each viewer SVG. Keep geometry and chart-specific attributes in the graphic. Keep the HTML interface styles separate. For every landscape SVG download, inline the applicable rules from infograph.css and the complete vector logo. Regenerate standalone assets after style changes. Check rendered equivalence and verify downloads without site files.

## Data access and preview
infographics.json is the only Atlas catalogue. Both HTML pages call the shared atlas.js loader. Never inline a catalogue or keep a separate comparison list. Keep all editorial content including exercises, links, examples, document references, display metadata and asset paths in the catalogue. SVG and PNG assets remain separate files. UI labels and user preferences belong to the viewer.
Opening either HTML file after extraction must work offline without installation, a server, browser flags or a file picker. Hosted viewers fetch infographics.json directly. For local file URLs only, both viewers load one generated atlas-offline.js. Never edit that file manually. At release, write window.atlasOffline = followed by the full serialized JSON object and a semicolon. Verify structural equality with infographics.json. Refresh it after every catalogue edit. Keep HTML free of inline catalogues.
External readers can GET infographics.json as UTF-8 JSON. Resolve paths relative to its URL. Read root_pages first, then chapters in order. Each chapter has landing_page, infographics and further, or groups with landing_page, infographics and optional further followed by the chapter further or other_tools. Join related records by stable id. Use path and portrait.path for display, share_path and png_path for downloads. Use examples[].code and optional setup as plain text. highlighted and setuphtml are optional derived formatting caches. Refresh or remove them after edits. Never publish credentials or private data. Browser clients on other origins require CORS permission.
## Runnable examples
Use explicit SELECT columns throughout, including CTEs, derived tables, embedded queries and diagrams. Keep only the keys and measures needed for the example. COUNT(*) counts rows and is fine. Keep formulas readable, one operation per line, and break long expressions at logical boundaries. Keep printed results adjacent to the operation. Update both SVG layouts and standalone downloads together.

## Interpretation of examples
Every examples[] entry requires a short plain-text interpretation field. Describe the actual output, relevant comparison, direction, units or important limitation. Avoid conclusions dependent on fixed input values. For silent steps identify what to inspect. Show the note outside copied code, directly below the example. Keep the offline catalogue synchronized.

## Visible output
Every example must produce a labeled result, a meaningful command result or a displayed plot. Use explicit print calls in Python, concise SQL column aliases and a verification result after writes. Keep output previews compact. Match the interpretation to the actual case-sensitive output_labels or visible plot features. Store labels as plain text in output_labels when applicable. Distinguish errors and successful results. Check each example with setup in a fresh environment and capture output. Never run publishing or destructive commands as validation. Keep package templates clearly marked and printable.

## Compact output
Round only for display. Prefer two or three decimals, percentages where appropriate and significant figures for small probabilities. Keep counts and identifiers exact. Preview a few meaningful columns and typically three to five rows or array elements. Keep paired arrays aligned. Compute statistics, totals, rankings, predictions and plots on all intended data before limiting previews. Label abbreviated results and distinguish previews from operational loads. Prefer selected metrics to full model reports. Capture output and check readability, labels and interpretations in both viewer modes.

## Sample files
Publish sample_data/ at the domain root. Web examples use http://www.Data-Science.lu/sample_data/ and local examples run from the package root with sample_data/ relative paths. Include synthetic inputs for every file read, test the actual formats and keep the diagrams aligned. Keep outputs separate. Simulate API pagination with numbered JSON files and never send authentication headers to sample files. No placeholder URLs.

Keep SQLite databases and companion .sql queries in sample_data/. Test each query against its database and link both files under SQLite in the matching examples.

All runnable SQL in examples, setup, diagrams and sample scripts must be SQLite. Explain other dialects in plain prose in dialect_note outside the copied code. Retain the SQL technology group and use dialect SQLite. Store database as the relative sample_data path. Use only core SQLite functions supported by the site run module. Do not rely on optional math functions, extensions, registered helpers or setup statements for statistics. Compute square roots in the same statement with a recursive CTE. Test with optional math functions blocked, including zero and NULL cases. Generate companion SQL files and offline data from infographics.json. Test each example independently and repeatedly against a writable copy, including column labels and output size. Never require external extensions or a server.

## Python dependencies for the Run module

Every Python example in infographics.json must include required_files and required_packages, including plot examples. Use empty arrays for no dependencies. The arrays describe the complete example, setup followed by code. Keep them in the JSON and regenerate atlas-offline.js from that JSON.

- required_files is an ordered array of unique objects such as {"path":"sample_data/patients.csv","access":"local"}. Use case-sensitive package-root paths with forward slashes, no host, leading slash, version, or parent traversal. Record inputs only. Exclude files created by the example.
- For local access, stage the file at the exact relative path in the Python working directory before setup. Preserve binary content. For http access, resolve the path against the site root and serve it to the example's HTTP requests. List every page or other dynamically constructed input individually. A local file alone does not satisfy an HTTP request.
- required_packages is an alphabetically sorted array of unique installable Python distribution names, for example ["beautifulsoup4","requests"]. Include imports from setup, code and bundled helper modules. Use scikit-learn for sklearn and beautifulsoup4 for bs4. Include necessary implicit engines such as pyarrow for pandas Parquet output. Leave ordinary transitive dependencies to the package resolver. Exclude standard library modules, packages mentioned only in comments or strings and local module names. Stage local modules via required_files.
- Treat these arrays as metadata. The viewer must never install packages or download inputs on page load. The Run module should expose any unsupported runtime features before execution, especially PySpark's JVM requirement. Keep SQL database selection in the existing database field.
- Before packaging, parse setup and code together, review implicit dependencies, validate each file against the archive and check that all Python entries in both data copies have identical arrays. Test file examples using only declared inputs and keep the original paths stable.

## Browser Run eligibility for Python

Assess every Python example, including its setup and plots, against the worker specified in python_browser_runtime. Keep the engine version current. Reassess whenever the runtime, example, setup, inputs or package support changes. Do not store Git commit IDs, content hashes, example approval manifests, or duplicate reviewed-code snapshots.

- browser_runnable is a JSON boolean. The host platform may offer Run for Python only when example.browser_runnable === true. For a rendered snippet use snippet.dataset.browserRunnable === "true". Keep setup, documentation and any previously rendered output available regardless of eligibility. Apply this check only to Python. This is a technical compatibility flag, not an approval or review gate.
- browser_blockers is an array of machine-readable reasons, empty when runnable. browser_reason is a concise explanation for the reader, null when runnable. Mirror the flag and nonempty reason as data-browser-runnable and data-browser-reason on the HTML snippet. Read the flag before initializing a worker or installing packages.
- Evaluate eligibility assuming the Run module loads required_packages and stages every required_files entry with access=local before setup. A declared local file, bundled helper, or browser-supported package such as pyarrow is never by itself a reason to hide Run. Handle a failed download or package load as a runtime error. Do not mark the example incompatible because a loader is pending implementation.
- Assess independent constraints, including HTTP policies (http_access), standard URL readers (url_reader), Spark and JVM requirements (spark_runtime), interactive figure display (plotly_renderer) and script guards (main_namespace). Staging a local copy does not redirect an HTTP request. Keep only applicable blockers in both the array and the explanation.
- Validate the metadata in both data copies, the rendered attributes and separate setup and code fields. Test in the pinned browser runtime when available. Clearly distinguish local checks and source assessment from actual browser execution.

## Editorial review of image maps

Read the entire diagram and the destination before linking. Review each diagram block separately. Link every explicit discipline, workflow stage and named method with a directly relevant Atlas destination. Use the chapter landing page for a broad discipline and the closest dedicated page for a specific concept. Prefer a heading or named method. A diagram can have no links. There is no numeric limit or quota. Link each other discipline in every comparison panel, even when it also appears in the workflow. Leave the current discipline unlinked. Multiple distinct labels may lead to one page when it explicitly teaches each subject. Wrapped labels may need separate rectangles. Never generate links by keyword matching. Exclude incidental examples, generic words, notation, code, redundant mentions within the same block and generic footer text. Cluster sampling is distinct from machine-learning clustering. A file in PDF format is unrelated to probability density.

Keep map_links identical to the unique hotspot destinations in both layouts. Measure each clickable phrase in the rendered SVG separately for landscape and portrait. Check for overlap, clipping, stale targets and self-links. Verify navigation from both layouts. Keep the separate Related list independent and downloads free of overlays.

## Interactive Python plots

Use Plotly Express in the Plotting with Python section when varying one parameter clarifies a formula or diagram. Match the diagram data, keep axes stable across frames, label the slider and tell the reader what to change and observe. Review all existing plots before adding an interactive one. Keep only the interactive example when it covers the same learning objective. Transfer unique annotations, calculations and comparisons first. Keep a separate static plot only if it teaches a distinct skill or relationship. Check both the slider and the output explanation against the infographic. Supply imports and sample data in setup and end the runnable snippet with fig.show(). Declare every package and use the standard browser eligibility fields. Assume the target site's demonstrated Plotly renderer supports interactive Cartesian charts. Check geographic data availability separately for maps. Do not install a runtime in the Atlas viewer.

## Focus the example on the chapter

Put routine imports, input records, random seeds, fixtures and unrelated preparation in setup. Keep the chapter's calculation, transformation, chart construction and output in code. If preparation is what the chapter teaches, leave that operation visible. Avoid empty setup controls. Preserve setuphtml and highlighted, and test the combined example in order. The platform handles Copy and Run. Store setup and code separately. Never add a combined code field, duplicate controls or clipboard handlers to the Atlas. SQLite databases already provide the sample records. Keep any CTEs that teach the query visible.

Use an interactive replacement only if manipulating a parameter or filter reveals a relationship. Keep simultaneous comparisons and library tutorials when appropriate. For choropleths frame the data region, allow for outlying territories and inspect the smallest countries at runner size. Recheck bounds if locations change. Both European maps assume Plotly geographic rendering with europe_50m boundaries available in the target renderer.

## Concept explanations and search metadata

Every infographic, including discipline overviews, has an `explanation` object containing a concise `summary` and an ordered `paragraphs` array of visible educational text. The first paragraph interprets the diagram or worked example; the second clarifies assumptions, limitations, or common misunderstandings. Keep descriptions useful to readers and aligned with the actual chart and code. Do not add generic filler, artificial keyword density, or unsupported promises of search ranking. Preserve the SVG and its reading order. Render the explanation permanently visible below the graphic and Related links and above the code examples. The explanation is separate from individual example interpretations, which remain attached to their own snippets.

Each graphical topic has a `seo` object with a descriptive `title` and `description`. The latter summarizes the actual educational content. The offline viewer updates the browser title and description on topic navigation; its existing hash navigation is unchanged. For the main website integration, render the topic's explanation as ordinary semantic HTML (one topic-level H1 and paragraphs, not text hidden inside an SVG), use `seo.title` and `seo.description` in the document head, and assign each topic one unique crawlable permanent URL. Use that actual URL as its canonical URL, link to it from the topic navigation, and include indexable URLs in the website sitemap. Set image alternative text from the infographic name. Do not treat the hash demo as 90 independently indexable web pages. This release adds no host routes or build dependencies and does not change the live site.

Google Search Central guidance: https://developers.google.com/search/docs/fundamentals/seo-starter-guide ; https://developers.google.com/search/docs/crawling-indexing/url-structure ; https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics ; https://developers.google.com/search/docs/appearance/snippet . Rankings and snippets are not guaranteed. Keep the essential teaching content visible, especially on pages where the infographic's original text is embedded as an SVG object.

## Related links below each infographic

Treat related as an ordered next-reading list. Image maps explain labels inside the graphic. Related should take a reader who understands it to a new application, decision, method or exercise. Start with the most natural continuation. Offer another direction only when it serves a distinct purpose. Prefer one to three links and never fill a quota. Avoid automatic backlinks, generic parent pages and prerequisite loops. For example, after Data Cleaning, offer Exploratory Data Analysis to examine the cleaned data or Pandas Advanced to practise transformations.

Maintain the ordered IDs only in the infographic's related array. Review the list whenever a topic or its image maps change. Choose the best continuation first, even when it is already linked in the diagram. A destination appearing in map_links is neither a reason to include it nor a reason to exclude it. Never copy the map list automatically or impose an overlap quota. For example, Feature Engineering should lead to Feature Preparation and Transformation even when the diagram already links there. Exclude self-links, missing IDs and duplicate entries within the same Related list. Keep the existing unobtrusive Related presentation. Test the order and navigation in the viewer.

## Page metadata and social sharing

Maintain seo.title, seo.description, seo.keywords, open_graph and share on every page, including introductory and further reading records. Write a distinct, concrete caption tied to that page and all relevant hashtags without #. Keep URLs out of captions. Use stable version-free share.url_path values and resolve open_graph.image_path relative to the catalogue. Store each 1200 × 630 preview under png/ with the _social.png suffix and record its relative path in open_graph.image_path. Use the original PNG stem for graphical pages and the page ID for text-only cards. Preserve png_path for original downloads. Verify dimensions and alt text. Update the offline copy from the JSON. Never assume a public route exists based on the catalogue alone. Refer to Data-Atlas-sitebuilder.md for host integration. Keep publishing separate from this package.

## Statistics
Keep three navigation levels. Statistics opens statistics_overview. Each of its five groups opens an introduction with an HTML heading and a branded standalone download. The nested topics must also work as standalone downloads. Preserve the A–F pairs and point colours across covariance and modelling. Use numbered headings with a closing parenthesis, indexed observations and centred multiplication dots. Keep general formulas before substitutions. Leave Go further at chapter level.

## Reader and export structure

Use the ordered sections in schema 33. Match examples by their section ID. Render Python coding, Plotting with Python, SQL queries and External resources in that order, omitting empty sections. Git lessons retain Git commands before resources. Keep Setup with its example. Use heading.title and heading.subtitles for both layouts. Resolve heading.links by zero-based subtitle line, label and target. Give Go Further the same heading style with its group or chapter name and keep the disclosure control.

The online landscape and portrait SVGs omit the title band. Respect each display file's viewBox origin, width and height. The percentage hotspots and portrait wide strips already refer to the displayed area. Place overlays on the artwork alone. Use share_path and png_path for standalone branded downloads, and open_graph.image_path for social previews.

Append each chapter's formula_summary after its after_subject record. Use columns and rows in order. Each row has a label linked to subject, a formula and a short meaning. Keep this table outside disclosures. Use all relevant share.hashtags in order, deduplicated without a leading hash. Include DataScience for related subjects and omit it in Data Engineering. Keep the offline catalogue synchronized.

## Print edition and site hashtag

Keep DataScienceLU once at the beginning of every share.hashtags array, including Data Engineering. This site identifier is independent of the subject tag DataScience. Use the spelling without punctuation and add the leading hash only when composing a post.

Use share.url for the printed address, hyperlink and QR code of each subject. Keep it synchronized with sharing.base_url and share.url_path. Verify the destination and decode the printed code before release. Keep diagrams, explanatory prose, exercises, internal navigation and formula summaries in the booklet. Omit example blocks, setup, documentation and external reading, video and course lists from print. Preserve those sections online and in the offline reader.
