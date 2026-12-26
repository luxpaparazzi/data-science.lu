# Data-Science.lu · Data Atlas

This is the single instruction file for Atlas content, diagrams, examples, the reader, site integration and releases. Keep new instructions here. Update a superseded rule in place.

## v254 · Further Reading and tool references

The hosted reader previously added catalogue references to every article and generated a parent link below each card. The packaged reader added a From row and a Tools list. Use the same rules in both readers, the static generator and any cached article templates. The reference implementation is atlas-reader.js and atlas-reader.css. Keep all v253 benchmark behaviour.

1. In atlas/runtime/atlas-render-parts.js and its static equivalent, remove the per-topic branch that appends reference_url, tool.readings and feature_url. Only the full tool directory may list general product references. Main topics keep their own Tools sections. Render explicitly selected documentation from readings once, alongside the other readings. Hide empty resource columns. Keep provider names, access information, book chapters and relevant code documentation.
2. In every Further Reading article, omit the Tools table or disclosure, Tool references, Topic or From row, automatic parent link, related_lessons and related_topics lists. Never infer replacements from the directory. Keep lesson_id for ownership, navigation and validation only. Keep the existing 158 IDs, fragments and direct routes. Opening an article should reveal its External resources. Preserve examples, applications, study links outside these articles and all original readings.
3. Render the title and body, optional contextual link, product information where relevant, example or practice, and External resources. A context_link is a single explicit action at the end of the body. Link its label to target. A practice_link wraps only the first matching phrase inside practice_prompt and keeps the text unchanged. Escape each text segment and validate targets. Resolve an article to its containing page and fragment, a main topic to its canonical route. Never add a generic link footer.
4. Fifty product overviews now use product.tool_id, access, environment and optional application. Show the official product link and access once. Read the name and URL from tool_catalogue and preserve a separate Full topic link when available. Keep the Tools and technologies group. It contains learning material. directory_tool_ids is an internal reverse index for the full directory and section filters. Never render it inside an article. Combine these IDs with regular page tools.items in the directory. Avoid duplicate destinations.
5. For each nonempty group in gap.group_order, output a semantic h2.studyGroup containing only the group name. Omit counts entirely, including count spans and pseudo-elements. Keep chapter-specific headings such as Time Series Analysis & Forecasting. Use bold dark blue (#153952) on a pale blue band (#e1edf6) with a 5 px teal left border, 25 px type on desktop and 21 px at 700 px and below. Retain h3 for topic titles. Allow wrapping.
6. Rebuild static pages and the client reader together. Test direct navigation, reload and Back. Check SQL transactions and rollback, Linear programming, Network centrality, Apache Superset, DuckDB and both benchmark viewers at desktop and mobile widths. Verify the MariaDB FAQ appears only in the directory. Run quality-checks/verify-v254.py with CHROMIUM pointing to Chromium and repeat the same checks against hosted templates before release.

### Publication review for v254

All changes are resource curation, crosslinks, presentation, integration or checks. No new or substantively updated topics, changed calculations, new exercises, moved pages or deleted URLs. Preserve dates, summaries, blog, sitemap and canonical URLs. No IndexNow submission is due from this release. Preserve independent pending production changes. The print edition excludes Further Reading and is unchanged.

## v253 · Inline benchmarks and related links

Apply this to both the generated HTML and the client renderer. The reference implementation is in atlas-reader.js and atlas-reader.css. Adapt the selectors to the hosted article container. Deploy both benchmark viewers with their matching CSS, JavaScript and companion assets.

- Give each benchmark one closed native details element with class atlasBenchmark, a data-viewer path and a keyboard-accessible summary. Remove the separate launch button and repeated heading. Keep the comparison, methods and limitations visible.
- In DuckDB, resolve duckdb_benchmark.path under /assets/data_atlas/ and use id duckdb-benchmark. The summary reads “Interactive benchmark — DuckDB-Wasm vs JavaScript”.
- In Parquet and Dashboard Performance, use benchmark.viewer and id clinic-performance. In the seven related entries use benchmark_link.viewer. Use the same viewer in the publishing overview. Resolve these paths to /sample_data/clinic_benchmark.html. The summary reads “Interactive benchmark — Three million simulated visits”. Keep the methodology link and CSV downloads. Link to the DuckDB comparison in its lesson when referring to the population test.
- On first expansion only, create a titled iframe with embed=atlas in its query string. Retain the frame on collapse. Fit the frame to its content with ResizeObserver and provide a scrollable fallback. Use the saved results immediately. Only Run locally starts the SQL runtime. Preserve Reset / stop and keep the standalone viewer available to existing demo URLs.
- Route #duckdb-benchmark and #clinic-performance to the owning lesson, expand ancestors and the target, then scroll to the summary. Handle initial navigation and later fragment changes. These are also the print links on pages 359 and 379.
- Use ordinary descriptive links for navigation, source files and downloads. Show each destination once per context. Preserve different report modes and settings. Reserve buttons for actions. Keep visible keyboard focus.
- Run quality-checks/verify-v253.py with Python Playwright and CHROMIUM set to Chromium. Repeat on the hosted build at 390 and 1380 px. Check all ten panels, deep links, saved results, reopening, the quick run and reset. Run the website contract tests in the sitebuilder project.

### Release audit against v252

All 210 catalogue entries are unchanged. No new or substantively changed lessons, measurements or conclusions. No publication date, blog, sitemap lastmod, structured date or IndexNow updates arise from this work. Preserve pending changes since the last successful production deployment. Earlier release decisions below refer only to their named baselines.

## Retained v252 integration requirements

Apply these rules to all Atlas routes and translated wrappers. The catalogue remains authoritative. Deploy its matching static fragments, reader, styles, demo files and runtime adapter together.

### Contextual workflows

Remove the lesson Workflow disclosure and its repeated nine-stage list from the desktop and mobile templates. Keep the nine-stage map on Data Disciplines and The Data Science Workflow, including their accessible text and existing links. Keep the separate eight-step applied project and dashboard guide intact.

For each contextual_workflow entry, resolve its one-based stage against workflow_map.stage_definitions. Use the stage label and target, followed by application as plain text. Link to the canonical target except on the target itself. Show the rows once below the concept explanation and before examples. Put Further Reading rows inside the collection, above the articles. Stack label and text on phones. Do not generate a second list from workflow_stages, expanded or the old navigator. Hydrate static content in place.

### Bidirectional implementation links

Use implementation_guides.bi and .ds in infographics.json. The matching demo.js and demo.css drive both Luxembourg Population pages. Rebuild the atlasGuides constant from this field if the source changes. The five fragments are #analyse, #present, #compare-js, #compare-parquet and #explore. Place documentation links in #tip after the How it works explanation at initial load and every method or SQL status change. Allow wrapping. Keep links available before and after DuckDB activation. The DuckDB link opens /data-atlas/duckdb/. Preserve current filters by opening linked material in a new tab.

After the workflow rows, resolve each implementation_links page_id to its public_path plus settings for the hosted site. Use demo_path plus settings inside the ZIP. Keep both demo variants clearly labelled and deduplicate only exact page and settings matches. Preserve exercise-specific URLs. Test all 32 pairs across both directions and all ten method views, including a direct load, method switch and SQL activation. Do not start a worker when following a theory link.

### Quiet dates and title focus

Use only the sitemap date. Resolve editorial.sitemap_lastmod_on when present, otherwise editorial.last_major_update_on. If absent or null, omit the complete date element and separator. Show Last updated: DD.MM.YYYY once in the reader, topic header and blog card. Keep the time element's datetime, XML and structured dates in ISO format. Preserve the catalogue's internal creation, provenance, status and chronological sorting. Never use a build date or infer a missing update date from creation. Do not surface archive, split or publication labels.

Use regular 0.75rem text with adequate contrast, right aligned on the title row where it fits and below on mobile. Keep heading focus for assistive technology. Suppress the inset outline only on static route headings with tabindex=-1. Preserve visible focus on all controls, links and expandable summaries. Remove stale injected headings when hydrating. Compare the 140 visible dates and 70 omissions with the 210 canonical sitemap records.

### Publication review

Against v251, DuckDB is the only major update. Preserve creation on 25.12.2026 and use 26.12.2026 for the new browser query and explanation. Keep a single updated blog entry. No new or removed canonical pages. The contextual links summarise existing methods. Navigation, styling, date formatting, generated files and documentation alone have no publication effect. Keep the full sitemap and existing Google Search Console integration.

Compare page-level teaching fields against the last successful production deployment on indexnow-state. Preserve pending changes and migrate the prior baseline before changing field selection. Review new substantive exercises and results. Exclude generated markers, context navigation, link targets, style and labels. Do not hash the catalogue or a complete lesson. Hold unexpected mass changes for diagnosis. Submit only qualifying URLs after successful deployment. This ZIP does not deploy or notify search engines.

## v246 · Content change management, publication history and IndexNow

These rules govern Atlas content, studies, demos, releases and site integration. They supersede older release-specific guidance. A release number, a new file or a changed hash does not establish a meaningful change. Ask what readers can learn, do or conclude now that they could not before. Preserve history when evidence is uncertain.

### Editorial decisions

- Qualify genuinely new publications, new concepts, substantial explanations, substantive exercises, significant factual or mathematical corrections, changes in what a diagram teaches, new analytical methods or conclusions, data updates that materially alter results and interactive features that enable new investigation.
- Exclude spelling, wording, layout, styling, equivalent redraws, regenerated images, accessibility or performance work, technical fixes, code formatting or equivalent rewrites, setup, dependencies, references, citations, links, classification, navigation, translations, SEO, social metadata, timestamps, infrastructure, tests and instructions alone. A correction that changes the actual lesson or result qualifies on that evidence.
- Keep infographics.json authoritative. Preserve creation, provenance and prior summaries across moves, renames, splits of existing material and rebuilds. Never infer a new publication from a new path. For a meaningful revision record the actual date and two to four factual lines explaining the learning gain. Correct historical records only from verifiable archives. Do not invent dates.
- Keep one chronological blog entry per eligible topic. Include genuine new studies and demos in the host feed. Update an entry only for substantive learning gains. Preserve the history of moved content and avoid duplicate announcements. A standalone new teaching outcome is required to announce a split. Repair verified errors without announcing the repair.
- Keep the full canonical sitemap. Match dateModified, article:modified_time and lastmod to the recorded major update. For an original publication without a major revision, keep an evidenced initial lastmod only. Omit uncertain values. Never derive dates from builds. Respect the separate evidence required for datePublished.

### IndexNow and release review

1. Compare the candidate with the previous package for release review. Compare production against the last successfully processed deployment for notifications. These baselines may differ. Account for new, deleted and moved canonical URLs separately. Notify both addresses of a move without changing its editorial history.
2. Fingerprint each page from an explicit selection of its teaching content. Review the explanation, worked problems, educational code, facts and relationships depicted, interpreted results and substantive interactions. Compare normalized learning content and results. Exclude administrative fields, complete JSON objects, generated HTML, image bytes, styling and all incidental changes listed above. Use editorial review for ambiguous changes. A fingerprint difference alone never authorizes submission.
3. Preserve indexnow-state. Migrate by computing the new fingerprints on the exact previously processed deployment first. Compare the candidate only after this step and retain pending changes. Recover missing state from verified history. If unavailable, stop notifications and report it. Never treat missing state or an algorithm change as a full-site update.
4. After successful production deployment and a public version check, send only genuinely new, meaningfully revised, removed and moved URLs. Report unexpected mass changes by cause and affected URL before submission. Hold unexplained batches for review. Never mask them with temporary hash exceptions. Advance state after successful processing, preserve failures for retry, and confirm an identical rebuild queues zero URLs. Keep Google Search Console and the XML sitemap intact.
5. For every release, report new, substantively revised, maintenance-only, moved and deleted items, dates and evidence, blog consequences and eligible URLs. Inspect semantic outcomes as well as tests. Maintain these rules in AGENTS.md and sitebuilder guidance. Do not edit the live website, repository or workflows without explicit permission.

## v246 · Navigation and a single Data Science workflow

This release builds on v245. Publish the matching catalogue, reader, print edition, demos and assets together. Rebuild search, breadcrumbs, menus, feeds, heads, social cards and the sitemap from infographics.json.

- Apply the same menu hierarchy in the hosted templates and offline reader. Use the v246 atlas-reader.js and atlas-reader.css as the reference. Give Data Disciplines, Shared methods and Tools and reference one shared level-one heading style. Keep Data Disciplines as the only clickable category, aligned at the left edge with the other headings. Show selection only on the current link.
- Give Data Analytics the same font, colour, weight, padding, hover, focus and selected styling as the other chapter links. Reserve the same 16 px space before its label, with no disclosure arrow or empty submenu. Preserve its direct URL. Remove the old disciplineHome and singleChapter overrides in the host. Refresh the navigation template and stylesheet caches. Check desktop, narrow screens, keyboard navigation and search.
- Keep existing editorial dates. Rebuild the index, feed and sitemap from the current canonical catalogue. Do not mark unrelated pages as edited. A menu style correction does not change a topic’s editorial date. In print keep the return link on page 31 labelled “Return to the workflow” and include the Temporal visualisation link from page 290 to 209.

- Use one entry, The Data Science Workflow (data_analytics_lifecycle), under Data Science. Redirect analytical_disciplines_together to it using page_aliases, including old fragment links. Preserve URL parameters. Remove its old standalone route from the menu, search results, blog and sitemap. Replace stale publication files with the supplied alias page or a permanent redirect.
- Give the merged page the subtitle “Roles in a Data Science Project”. Keep Data Mining under Data Science with its link from Methods used here on Data Analysis & Business Analytics. Leave the Data Disciplines classification unchanged.
- Use workflow_rows for the accessible four-column text table. Use the revised nine-row workflow graphic with its landscape and portrait link areas. Render supporting_case as a collapsed hospital example with its diagram, links, explanation and optional workflow_example stage table. Keep the Luxembourg worked_example and the eight-stage project on the same page. Include both Python examples and retain the original exercise IDs. Update both the hosted renderer and the offline assets together. Verify the merged page from both addresses and both screen orientations.
- A merger of existing material does not reset publication dates. The previous post has been retired with its page. Use the single workflow caption from the revised catalogue. Do not resubmit all topics because of a menu or share-text change.

### Compact sharing in atlas-share.js


1. Keep the original grid with one button per service and **Copy link**. One click opens the chosen service. Keep existing PNG and SVG downloads and native sharing where available.
2. Keep **Sharing details** collapsed. Provide one optional **Caption** and one optional **Hashtags** field for the current page. Both can be edited or cleared. Keep the public link and existing image previews below. No destination selector, repeated prepared-post preview, separate network editors, platform counters or permanent help paragraph.
3. Remove the extra full-post, copy-and-open, Reddit title, body and text-post actions, duplicate image action and per-network copy controls. Remove their event listeners and obsolete labels in English, French and German. Only **Copy link** writes the URL to the clipboard. If permission is denied, select that URL for manual copying. Opening a service must work with clipboard access denied.

Apply the full instructions in website-changes/README.md. Keep one shared draft in the host. Refresh every applicable action from the same caption and tags. Test the outgoing values for edits and cleared fields. No live changes follow from this documentation.

### Prepared captions and release checks

- Use the supplied short question as the initial shared caption. Name the main subject and give a concrete reason to open the page. A good example is “How do you read a boxplot? What do the box, line and whiskers mean?” Avoid worked answers, formulas, generic invitations, unrelated examples and copied metadata. Keep descriptions of the image in the alt text.
- Use one shared caption from `share.text` or `sharing.text` and the corresponding `preferred_hashtags`. Preserve the destination metadata for formatting, preview media, title and tag options. Keep site-generated copies and caches in sync. Test Copy link and one-click sharing on the Boxplot topic, a Further Reading page and both demos. Never post automatically.
- Keep 210 canonical addresses and all 158 Further Reading anchors. The former roles URL is now an alias. Show the six forecasting links on the Chapter 11 opening. Respect their group label and reuse their Chapter 4 anchors. Refresh both orientations and the four link areas for Choosing a specialised chart. Use the reader’s search aliases and spelling normalisation. Test Boxplot, box plot, OLS and Data Analytics Lifecycle. Hide empty resource links.
- Use the revised code and original outputs together. Refresh the example cache, BI and workflow notebook previews and print download. Confirm seven groups for the SQL filter of eight or more municipalities and both current and prior YTD values. A test with one missing municipality-year must flag the gap.
- Before a release, compare claims, diagrams, example code, output, headings and linked references within and across chapters. Keep a single definition where possible and link to it. State the denominator, time window and direction of a difference consistently. Give each example a purpose specific to its topic.

## Continuing catalogue and reader rules

- Give each topic one menu home. Remove sidebar Related topics and Related lessons in every language and layout. Data Analytics is a direct chapter link with no disclosure. Use the independent five-box maps, introductory copy and the integrated hospital example. Retire the separate analytics example strip. Show each source once beside its statement.
- Chapter 06 uses lesson_groups for sources, preparation and exploration. Use heading_target to make the EDA heading its own link without a duplicate child. Keep open_data_sdmx at its original URL. The Data Science Workflow retains data_analytics_lifecycle. Chapters 07, 08 and 09 are Data Modelling, Statistics and Data Visualization. Refresh search, menus, breadcrumb labels and static caches together.
- Restore 21 Dec 2026 for data_mining and decision_analysis_business_cases and 23 Dec for bi_stack. Claims, links, presentation and moves alone do not change the reader date. Align the sitemap with the verified teaching history.
- The Atlas supports teaching as a reference book. Use chapter, section, topic and example in public copy. Use Application in tool comparisons. Keep external course titles and internal schema keys such as lesson_groups, lessons and share_lesson intact. Check text in navigation, layouts, accessibility labels, embeds, metadata, notebooks, downloads and print.
- Follow the 12 chapters in catalogue order. Expect 210 canonical pages and 190 blog cards. Render Chapter 11 from landing_page and infographics, grouped by lesson_groups. Its 18 pages include the opening. Use five section headings with direct links. Use context_links for time_series_visualization within the chapter text only. Its menu home is Data Visualization (09). Keep discipline contributions separate from chapter navigation. Render purposes with Discipline and Contribution here. Keep reference_table and the two interactive plots with their static equivalents.
- Resolve page_aliases before the first render. Use permanent host redirects where supported. For a static host copy each metadata/aliases/ID.html to /data-atlas/ID/index.html. Preserve search and fragment values. Exclude aliases from the index, feed and sitemap. Test the six v241 paths below and the existing aliases.
  - series_fundamentals → time_series_analysis
  - series_statistics → temporal_dependence
  - forecasting_methods → time_series_forecasting
  - forecasting_ml → temporal_features
  - forecast_evaluation → temporal_backtesting
  - time_series_structure → time_series_analysis
- Fit the title and date on a shared baseline with a gap. Let metadata wrap independently. Use the same edges for the figure and explanation. Allow longer technical text to use the 60/40 layout and stack on narrow panels. Avoid fixed-height cards, inflated diagrams and duplicated leads. Use the supplied viewBox and independent hotspots for each orientation. Download the complete art.
- Verify all 19 revised subjects, including the visualisation page. Check 390 and 1440 px, keyboard focus, slider updates, independent resets and static fallbacks. Keep examples after the technical explanation. Preserve earlier evidence, code and study anchors. Copy the updated BI notebook and HTML. Compare the deployment manifest only after successful publication.

## Navigation, evidence and shared work

1. Make Data Disciplines the clickable category heading. Omit the duplicate child. Use the chapter order in the catalogue. The combined workflow belongs under Data Science. Keep its original workflow ID and the roles redirect. Keep the eight Luxembourg steps and 36 exercises on the lifecycle page. Present this as a worked project. Use the existing stage tabs and retain direct example links.
2. Show lead paragraphs before the illustration. Follow the explanation with any study_topics, keeping their fragment IDs. Place study_links where related reading is needed. Render contextual_workflow once, using the current integration rules. Keep the table caption above its header, including on mobile.
3. Replace all hotspot coordinates with the supplied per-layout sets. Remove default dotted lines from image links. Use a subtle box on hover and a high-contrast keyboard focus outline. Keep the diagram text list accessible. Do not generate links for the systems or steward headings. Only the specific databases label links to database_overview in those two rows.
4. Related uses only curated related IDs. Exclude destinations already offered in the image, example, methods, next step or visible navigation. Never build Related from map_links or JSON-LD. The opening map has no Related strip.
5. Keep short, italic direct quotations with small linked bracketed sources. Remove inline citation prompts and shortcut buttons. Attach citations directly to their statements. Separate the source name, statement and Atlas explanation. Use each introduction fragment only once. Keep other learning controls with their own content.
6. Verify both orientations, keyboard navigation, the Luxembourg project tabs, legacy time-series links and the first five menu entries. Keep the updated date separated from the title. Invalidate cached metadata and old reader assets together when publishing.

## Time Series Analysis & Forecasting

This release was built from the complete v241 archive. Keep the existing IDs, directory structure, original sample projects, editor controls, social artwork and dates when updating later releases. Confirm unexpected jumps to much older baselines against the latest named archive before starting the next version.

- Keep data_disciplines as the route and Data Disciplines as the menu label. Show heading.title and its subtitle above the supplied art. Use the actual viewBox for each orientation. The portrait view puts the workflow below the disciplines. Use the independent social and Pinterest sources and the supplied matching PNGs. The opening art and its fixed viewBoxes are exceptions to the default sizes for new topics.
- Chapter 11 owns time_series_analysis. The opening includes the observation unit, index and measurement interval. Keep Tools last. Preserve the three original URLs and their earlier examples. Use contextual links to time series topics only in the text. Never restore the former alias from time_series_analysis to time_intelligence. Keep the 13-row recap after time_series_anomalies, with subject links.
- Lead with the technical definition, methods and assumptions. Follow with the calculation, interpretation, then the business example. Keep the original June forecast in the worked example. Preserve the Luxembourg study’s distinction between refitting and updating observed lags. For new chapter art, the reader viewBox excludes the download title and lead. Compute both hotspot sets against the visible area. Use share_path for downloadable SVGs and the full PNG for download.
- Resolve further_topics against the existing Further Reading topic IDs. Keep each body in one place. A study_topics item lives with its topic. Resolve study_links by ID, open the owning section and focus the destination. Share links to these sections use the owning page and the topic fragment. The Python aggregation exercise keeps its own route.
- Data Mining is a single topic in Data Science with other ways in. Keep automated_reporting in BI and distinguish snapshot checks, rendering, delivery and retry. Data preparation can occur in multiple disciplines. Link to techniques in their main chapters. The four analytics purposes are distinct from the nine activities.
- Keep inline sources and intermediate topic links in both the offline and hosted reader. Render from infographics.json or consume the equivalent generated metadata fragments once. Avoid duplicating a heading, body or citation that is already present. Keep the existing host example and demo contracts. Use the two new canonical slugs when rebuilding public URLs, site search and deployment metadata.
- See website-changes/README.md for the host checklist. Preserve all user edits to code while traversing the map and changing layouts. Keep project exercise links stable. Rebuild and verify the full print edition, links, both display orientations, offline catalogue, demo wrappers, static metadata, feed and share artwork together.

## Purpose and audience

The Data Atlas gives data professionals a quick introduction to unfamiliar subjects and a reliable reference when they return. A reader can be experienced in one discipline and new to another. Write for both situations. Respect the reader’s professional judgement. Explain the unfamiliar part of the subject directly, without assuming that a programmer needs a first topic on variables or that a statistician knows how an analytical platform works.

## Code and teaching standard for new and revised topics · v232

Apply these checks whenever adding or changing code, a chart, a notebook, a demo mode or a generator. Keep the current sitebuilder instructions inside the full ZIP, in `website-changes/README.md` and `Demo-Luxembourg-Population/SITEBUILDER.md`. Update them alongside the matching files. The root `AGENTS.md` governs future work. Keep one catalogue, `infographics.json`. Generate the offline copy, source previews and teaching views from the actual sources. Never add duplicate review records or per-example hashes.

### Give each example a clear task

- Lead with a specific question or goal. Identify what one row represents, what is being compared and the relevant unit or period. Use a short title, descriptive names, well-spaced operations and comments that explain a decision. Prefer one meaningful step per line. Aim for 80–88 characters and about 20 visible lines where practical. Break up long workflows at a point the learner can verify. Preserve complete logic.
- Put routine imports, file paths, seeds, fixture creation, repeated input loading, environment checks and incidental preprocessing into the example’s own closed **Setup**. Omit empty disclosures. Show what the topic teaches, including fitting or prediction in a model topic, the filter in a sampling topic and a conversion in a storage topic. A threshold exercise may prepare scores in Setup. Mark `teaches_import` only when an import itself is the topic. Keep every example independently runnable with its Setup.
- Give learners the question, method, visible calculation, labelled output or figure, interpretation and limitations in that order. State what the result means or what to check next. Explain units, the denominator and the reference year before comparing answers. Use concise outputs, show leading zeros, and display small nonzero probabilities in scientific notation. Compare disjoint groups and test that they cover the intended sample. Introduce calculations before plots that reuse them.
- Use matching records, features, time windows, lag requirements, sampling rules, random seeds, denominators, metrics and rounding for comparable Python, SQL, plot, illustration and demo results. Label an excerpt and state the inputs and reason for a deliberately simplified model. Keep optional commands that discard edits, change history or upload files commented out in copied code, both graphics, downloads and print. Explain each choice separately.

### Keep source files and recovery independent

- Give each language its own source file or language-labelled disclosure. Separate HTML templates, CSS, JavaScript, Python, SQL, shell commands, Git workflows and HTTP examples. Use a distinct CSS section when teaching CSS. Keep SQL in its own query and label SQLite and DuckDB explicitly. Keep notebook explanations in Markdown and Python in code cells. Store reusable markup, styles and scripts in companion files. Quarto and notebook outputs may bundle them for offline use. Show the real editable files in previews. Preserve relative paths, downloads and companion assets.
- Match the original catalogue index and example ID after grouping. Check that displayed and copied text preserve indentation. Copy or execute the current Setup followed by the current main text. Keep guide and interpretation out of the clipboard. Give every editable Atlas example its own **Reset example**. Reset restores both fields, cancels work in progress, and restores the original result or clears stale output. Keep other examples untouched. In the standalone reader offer local editing and copying. Only the host supplies Python and SQLite execution.
- In demos keep drafts when changing files or methods. Give editable projects **Reset file** and **Reset all files** scoped to the current exercise. Refresh results from the restored source. Keep a read-only view clearly labelled. Provide native notebook Save and Export and a clean original in a separate workspace. Never erase existing notebook edits, insert edits into shared URLs, or execute code on opening a link.

### Verify every release

1. Run `python -B verify-examples.py` and `python -B metadata_release.py` from the package root. Run `node --test website-changes/atlas/example-groups_test.mjs`. With Playwright and Chromium, run `python -B quality-checks/verify-reader.py` to check editing and the rendered notebook order. Inspect the desktop and phone readers, copy and edit both fields, test reset isolation, language order, links and downloads. Execute changed examples with their declared inputs. Report untested runtimes explicitly.
2. Keep shared notebook exercises generated from the catalogue. Put preparation in a clearly marked part of each independent cell. Verify the saved code, outputs, interpretation and final dashboard. From the population demo run `python -B verify-notebooks.py` and `python -B verify-population.py`. Test both staged live notebooks from a fresh workspace and a saved draft.
3. Build from source or replace exactly one bounded generated region. Never append to an already generated controller. Check both sources and exported pages for duplicate scripts, handlers, payloads, preview generation and startup work. Each DuckDB activation gets one density validation and one density query. Reuse an in-progress Parquet read per input. Keep all report validation ahead of writing the refreshed set. Add a corresponding check for each new method.
4. Run `python -B verify-rebuild.py --check-shipped` in the release environment in the demo folder. Repeat full builds and panel refreshes in a temporary copy. Require identical report bytes in a fixed environment. Confirm deliberately duplicated calls and script imports fail the checks. Open all five methods in both demos, test SQL activation, compare actual source previews, follow direct links and check mobile controls and shared settings.

## What readers should learn in 30 seconds

Before drawing a page, write one complete sentence that says what a reader should understand after 30 seconds. Put that idea in the first visible part of the topic. Use familiar words to define the concept, explain what it makes possible and show the mechanism or distinction that gives the reader a useful new insight. Expand an acronym at first use. Never define a term with itself, introduce an unexplained score or rely on a slogan.

Review the title, opening and central graphic with all examples and links covered. A reader should be able to explain one new fact, distinction or useful consequence in their own words. For a method, name its input, operation and output. For a tool, show what problem it addresses, how it does the work and one limit. For a formula, name the quantities, units, denominator and assumptions. For a returning reader, make the rule, diagram, comparison or exception easy to locate. Treat the time target as an editorial check. Only claim timed reader validation after testing with readers.

## Let the content determine the layout

There is no required point count. One definition and a diagram may be enough. Use two alternatives for a distinction, a complete sequence for a process, a matrix for comparable choices or as many named components as the subject needs. A third card must answer a separate reader question. Remove it when it repeats the title or introduces an unrelated detail. Add a fourth, fifth or further step whenever omitting it would break the explanation. Keep purposeful graphics, axis labels, meaningful groupings, links and diagrams when revising. Do not trade them for uniform boxes.

A comparison supports a concept after the definition. A named project, institution, invented dataset, numerical story or business decision belongs in a clearly labelled, smaller italic Example below the concept. Keep examples optional for understanding the topic. Do not force a project into a topic that it cannot illustrate. Keep executable code upright and make each snippet perform the operation its title promises.

Keep the reference neutral. State capability and limitation using the same criteria across tools. On navigation and Further Reading pages, help the reader decide which subject to open next and what they will learn there. Recheck the reader, phone view, print, offline files and downloadable artwork after an edit. For a review, distinguish applied corrections from proposed revisions and retained material. Never turn a proposed change into a release claim.

## Reviewing the two orientations and the code

Review the landscape and portrait illustrations for the same topic side by side. Check the main diagram and its example separately. Compare the meaning, quantities, units, labels, assumptions, arrow directions, destinations and visible controls. Stacked cards may repeat column headings. Compare rendered content because reusable SVG symbols and clipped artwork can distort a raw text comparison. Give an arrow a clear meaning. Name any change to the records it connects. If two routes reach the same result, explain what each route does and whether their results should be combined.

Introduce a decision or question before an example. End by showing what the result lets the reader conclude and what remains uncertain. In a review document, label material shared by both orientations separately. Put the matching portrait and landscape on the same page. State clearly which version is being evaluated, with a direct route to the earlier artwork.

Use syntax colours inside diagrams, examples, downloadable SVGs and the review PDF. Keep code upright, preserve indentation and distinguish comments, strings, names and keywords with adequate contrast. Keep syntax legible on dark backgrounds. Put a long source URL on its own commented line. In a narrow code pane, scroll inside the pane to keep logical lines intact. Check that copied and highlighted text is identical to the source, then run modified examples on the packaged inputs.

## Maintaining paired topics and website integration

Use the catalogue ID to match the two orientations and the comparison page. Read the actual reader opening. On landing pages the reader displays `intro` and may omit the separate explanation. Update both where applicable. When an illustration reuses a symbol, inspect its visible captions as well as definitions under `defs`. For reviews keep both versions and both orientations together. Distinguish shared explanatory text from content drawn in the diagram.

When website integration changes are requested, keep the host source files separate under `website-changes/` in the delivered ZIP. Preserve their paths relative to the website root. Keep the existing Atlas reader and demo asset paths. Do not copy website source into the public Atlas asset directory.

In the population demo hosts, hold the base path in `data-src`. Attach the load listener and assign the full iframe URL once after applying the public query and fragment. Check the first document request, refresh, controls, method transitions and reopened share links across both demos. Keep benchmark tests driven by the links in the current catalogue. Test the actual default disclosure sentence when optional context is absent.

## Future full demos

Start from templates/full-demo/ and use Demo-Luxembourg-Population/ as the worked reference. Follow the draft README and SITEBUILDER checklist. A single technology is a complete demo. In that case omit technology tabs, comparison language, engine comparisons and unused dependencies. Add a comparison only when the same question can be answered meaningfully in several ways. Keep interface patterns, accessible source views, current-settings sharing, targeted metadata and standalone landscape and portrait share images consistent across demos. Never publish the draft itself.

### Explain what runs in the browser

Before any code, explain the selected method in one or two sentences. Name the input, the calculation engine, when it runs and what the browser does. Use JS in reader-facing demo labels and explanations. Keep desktop tabs, phone choices, active guidance and source titles consistent. Refresh the explanation on a method switch and on SQL activation.

For both population demos, 01 runs Python in a live notebook and presents saved outputs by default. Identify any SQL steps and JS interaction. In 02, Python must compute every analytical result at publication time, including map values, ties, group summaries, scores, projections and every selectable alert threshold. JS may select, format and draw saved values. Never fall back to JS analytics if Python output is missing. Add new selectors to the Python tables and verify each against source data. In 03 JS calculates from JSON. In 04 Hyparquet decodes Parquet and JS calculates. In 05 JS starts DuckDB-Wasm and displays SQL results from Parquet. Label the JS preview until activation. Explain that DS/ML compares saved forecasts from models trained in Python.

Run verify-population.py and verify-rebuild.py --check-shipped after publication. Preserve one SQL validation per activation. Test both demos in all five methods on desktop and phone, including direct links and selection changes. Update both internal sitebuilder checklists with changed assets and tests.

For a notebook view, the introduction and first exercise must precede all later results. The interactive dashboard belongs to the final executable cell after its construction code. Generate the saved view from that cell’s actual output. Reject an absent, mismatched, repeated or early dashboard. Never prepend an independent report before the first cell or hide the initial exercise in a setup disclosure. Leave the Quarto report as a separate view. Test a direct notebook link, a method switch, the hosted wrapper and reopening a saved copy at phone and desktop widths.

## Technology introductions

For languages, libraries, tools, platforms and architectures, start with a plain definition, the mechanism that distinguishes the technology and a concrete reason to choose it. Explain a practical limitation and when a credible alternative fits better. Name complementary tools where relevant. A small syntax example or diagram should demonstrate the mechanism.

Keep the opening independent of a case study. Reserve business questions, dataset names, numerical findings, setup steps and file paths for the example or exercise after the explanation. Apply the same order to the subtitle, diagram, portrait, downloads, print edition and sharing previews. Check the first screen at desktop and mobile widths. Read the opening without the exercise and verify that it still explains the technology.

For mathematics introduce notation and the general formula before values. For analytical methods state the purpose and assumptions before the example. Demos may organise a technical walkthrough around shared data. Studies lead with a public finding and link to the demo for implementation details.

The reader renders optional technology_choice rows from infographics.json after intro and before the exercise. Each row gives the alternative, when to choose the featured technology and when to choose the alternative. Optional library_guide paragraphs explain the ecosystem in a compact disclosure. Keep the table readable on narrow screens and include it in print.

## Technical demos and public studies

| Section | Purpose | Opening | Code and conclusion |
| --- | --- | --- | --- |
| Data Atlas | Understand a concept | Definition and purpose | Focused examples explain the concept. |
| Demo | Learn an implementation | Technology, workflow and execution environment | Show the implementation, how to verify it and its trade-offs. |
| Study | Understand the subject | Accessible finding or relevant public question | Interpret evidence and limitations. Keep source inspection optional. |

Check the whole demo, including navigation, guides, notebook Markdown, exercise titles, Quarto sources, chart titles, report headings, source viewers, generated HTML and compatibility routes. Name specific techniques in headings. Keep factual findings with the outputs they verify. Avoid invented planning scenarios and recommendations unsupported by the data.

Use the existing collapsible guide for each method’s input, reader or engine, execution location, processing or model training, calculation or evaluation, and visualisation. Explain what happens during publication and what runs in the browser. Identify saved predictions, SQL activation and preview modes accurately. Preserve cross-method results and link the relevant Data Atlas topics. Check direct navigation, switching methods, source links, narrow screens and independent visibility of results before release.

## Before publishing a topic

1) Identify what the reader will understand or be able to do. Name that concept in the title. Give a definition, explain why it matters, then introduce the example. If the page merely repeats another topic with different figures, incorporate the example into the existing topic.
2) Start each chapter and parent topic with an overview showing the relationships. Read the topics in order, then check each independently. Define unfamiliar terms before use and link to prerequisites. Use one consistent dataset wherever it clarifies the relationship.
3) Check the source rows, units, filters, formula, result and conclusion across the diagram, caption, code and print edition. Put general formulas before substitutions. Explain a difference once and identify its cause. Never imply that a reconciled total is an unresolved problem.
4) State what comparable tools have in common once. Use the same task and criteria in each row. Explain what the product actually does, which capability makes it worth choosing and which edition supports it. Verify claims using the vendor’s documentation. Separate complementary jobs. Remove any suggestion that could be pasted onto an unrelated page without changing its meaning.
5) Teach the mathematics in the graphic and practical use in the code. Give the input, call the real tool and interpret the output. Do not construct artificial model scores or implement an algorithm from scratch to imitate the diagram. State plainly when the topic uses simplified numbers.
6) Read the finished page as a newcomer. Check both orientations, the downloads, link destinations and the print edition. Resolve ambiguous wording and inconsistent numbers before packaging. Preserve editorial dates unless the teaching change meets the test below.

## Project scope

- Do not manage the Data-Science.lu website or GitHub repository, create branches, or submit pull requests unless the owner explicitly requests that action.
- Use infographics.json as the single authoritative catalogue. Generate atlas-offline.js from it for offline use, with line-oriented formatting to keep Git diffs readable.
- Do not introduce or retain example-review manifests, content fingerprints, repository revision identifiers, or duplicate reviewed-code snapshots. Do not gate runnable examples on a separate code approval mechanism.
- Preserve browser_runnable, browser_blockers, browser_reason, required_files and required_packages as technical compatibility and dependency metadata, not review status. Keep meaningful validation and honest error reporting; do not execute untrusted code.
- Preserve existing paths, graphics, explanations, examples, resources, and offline navigation. Verify the archive and return the complete ZIP for the owner to integrate.

- Review image maps block by block in both layouts without a link quota or cap. Cover all directly relevant labels and comparison headings. Keep map_links unique while allowing repeated destinations across distinct labels and sections.

- Choose next_step by the skill a reader can practise next. Preserve diagram destinations in a compact text alternative and use Related for distinct routes.

## Concepts and tool selection

After the 30-second opening, check the full concept without the example. Can a new reader explain what the concept means, why it matters, how it works, and one limit? State the mechanism in plain English. A comparison can clarify a distinction after the definition. An application belongs below the explanation. Replace circular definitions and labels such as “the score” with the quantity, its inputs, its meaning and its use.

Choose a diagram that teaches the topic. Preserve named roles and outputs in a discipline comparison, the table and multidimensional cube in OLTP and OLAP, the five Vs and a processing limit in Big Data, the CAP triangle with the partition condition, and the six aligned layers of a data stack with orchestration. Use a selection table for tests, a labelled curve for probabilities and a flow for training and held-out predictions. A row of three boxes is optional. When changing a layout, check that it still teaches the original useful distinctions.

Teach technical terms at first use. State what an actor does, what a number measures and what the next step receives. For reinforcement learning name the software that chooses actions. For convolution show how a patch and filter produce one output. Separate the system that manages a conversation from the optional language model it uses. In Big Data explain the limits of conventional processing before introducing an organisation or a workload comparison.

Use “Example” followed by the specific subject in the reader, comparison view, downloads and print. Keep the existing worked_example field for compatibility. Avoid repeating a heading in the embedded artwork. Distinguish the developer’s role in enforcing keys from the responsibility for resolving data quality issues. An exercise that claims to test a rule must check the full relevant data and detect an intentionally introduced violation in a separate test copy.

Begin with the name, definition and purpose of the concept. Each opening should explain what the reader will learn, how the method works and how to recognise an appropriate use. Test it by removing the entire example. The remaining page must still teach the subject. Introduce a technology by explaining its distinguishing mechanism and limits. Reserve case questions, places, organisations, reported figures and setup instructions for clearly identified examples. Apply this review to every chapter, topic, Further Reading card, preview, alternate layout and print export.

A discipline overview explains the field. A method page explains its inputs, operation, output and limitations. A technology stack shows responsibilities, handoffs and data flow. A test or evaluation states the assumptions, uncertainty and conclusions the evidence permits. Keep the final takeaway tied to the diagram. A new measure, scenario or dataset needs its own example. Explain what to verify and why. Replace slogans, unlabelled answers, unexplained abbreviations and unsupported causal claims.

Use a short illustrative sequence for an introduction. Keep detailed calculations where the method itself is being taught. Put assumptions and general formulas ahead of substituted values. Compare models on the same records with the same metric. Keep the reader's attention on the mechanism. Check that the diagram, caption, exercise, expected output and interpretation use the same units, definition, time period and input. Explicitly identify a new dataset when an exercise needs one.

Use upright text for the topic itself. Place the visible example after the concept and its explanation. Use a smaller italic heading and italic example text, including case-specific labels in both diagrams, explanatory prose and exercise guides. Retain the legibility of technical notation. Source code, executable commands, input widgets and controls keep their normal typography. Avoid duplicating labels already present in artwork.

Start each tool comparison with the task. Use the same criteria across products, include the main credible alternatives for that task and check for missing open-source or independent options. Present capabilities, constraints, deployment and licence terms neutrally. Give readers enough information to make their own selection. Avoid rankings, buying advice and unsupported recommendations. Link each product to its official source and the appropriate tutorial when available. Keep main topic comparisons, print tables and the full directory consistent. Omit comparison tables in Further Reading. For complementary tools explain the distinct job each does. Include relevant alternatives without filling a quota. A software licence alone cannot tell readers which features are free.

Before dating a revision, ask what a returning reader can now learn or do. Apply the editorial history and blog rules below. When uncertain, retain the previous editorial date.

Review external resources by learning objective. Give each source a specific job, such as a visual explanation, primary reference or guided exercise. Keep all distinct treatments that add depth and place each at its most relevant topic. Test destinations and video availability. Distinguish access restrictions from broken links. Keep tool pricing and plan comparisons out of conceptual reading lists.

## Visual hierarchy

Keep a common type scale across topics. At a 1600-unit landscape width, use 22–24 for prose, up to 25 for emphasised values, 26–30 for panel headings and at least 36 for the download title where it fits. At 400 portrait units use 13–14.5 for prose, up to 15.5 for emphasis and 16–17 for panel headings. Account for group transforms and viewBox scaling. Leave open space on sparse pages. Never enlarge prose to fill a card. Preserve mathematical layout, code, axis labels and symbols. Check actual rendered sizes, line breaks and link placement in both layouts and exports.

## Applied examples and relevant tools

Use each example to complete the task in its infographic with an established library, query or tool. Reuse the topic data. Show the operation in the visible code, keeping imports and inputs in setup. Explain the task in examples[].guide and the meaning of the result in interpretation. Keep derivations in the diagram. Avoid hand-coded algorithms, invented model scores and fixed answers presented as predictions. When a convention or fitted result differs from the diagram, say why. Test the example, declare packages and files, and flag local dependencies.

List a tool or resource only if it directly helps carry out the task taught on that page. Name the exact operation and result. Omit an empty Tools section. Publishing belongs with communication and data versioning with lifecycle management.

## Editorial history and blog display

Keep `infographics.json` as the sole catalogue. Follow its `blog_policy`. Never generate a separate blog JSON. Maintain an `editorial` object on every page, including overviews, study guides and the directory. Use ISO dates (YYYY-MM-DD) in Europe/Luxembourg.

### Public blog eligibility

Use `editorial.blog_status` only for eligibility. Assign exactly one of these values.

| Value | When to use it |
| --- | --- |
| `excluded` | Mostly navigation or links, reading lists and directories without an independent infographic. Record the reason in `editorial.blog_exclusion_reason`. |
| `new` | A genuinely new, independently useful subject. Check earlier releases, page aliases, redirects and topic content before assigning this status. |
| `updated` | A substantial teaching revision or a dedicated split with a demonstrable new learning outcome. For a split, set `editorial.split_from` to the source page ID and explain what the reader gains. |

Judge the original chapter infographic without its links. Include every substantive explanation, comparison, method or example, including overviews. Ignore social artwork quality when selecting articles. Renaming, moving or reordering a topic preserves its publication history. A new filename, ID or URL alone never establishes a new subject.

### Page history and dates

1) Set `created_on` once. Preserve `first_seen_release` and `creation_basis`. Use `confirmed` for documented dates, `release_history` for dates inferred between archived snapshots and `first_recorded` when the earliest available snapshot already contains the page. Keep date provenance in the catalogue. Use the editorial label and date together on the card. Correct inferred dates only with stronger evidence.
2) A newly created page starts with `change_type` set to `new` and `last_major_update_on` set to null. These fields describe the page history. For example, Testing Intent Classification was split from Conversational AI. Its public status is `updated` and its source is `conversational_ai`, even on its creation day. Never invent an earlier creation date or a second date to force a public label.
3) Compare the topic with the previous release. Require a concrete new concept, skill, decision, experiment or material correction that warrants a return visit. Better wording alone does not qualify. An interactive experiment qualifies when readers can investigate a new relationship. For a qualifying change after the creation day, set `last_major_update_on` to the actual change date and `change_type` to `updated`. Review blog eligibility separately from revision history. Same-day revisions keep the original page dates.
4) Preserve the editorial record for bug fixes, minor corrections, links, resource changes, routine tool maintenance, equivalent code rewrites, typography, clipping, layout, navigation, SEO, social metadata, rebuilds and version changes. Never derive publication dates from file timestamps or build dates.
5) Write `change_summary` as two to four short plain-text lines describing the learning benefit and a concrete example. For a revision, explain what changed and why it matters.

### Required release comparison from v234

Default to the previous editorial values keyed by stable page ID. Never advance dates for an entire batch or spread dates across days for appearance. Preserve dates when adding an existing item to the blog. For a substantial group of design improvements, use one release note. Keep the existing blog feed independent of routine maintenance.

For a major revision, describe what the reader could do before and what they can now do. Identify the changed exercise, explanation, correction or interactive result. Explain that difference in change_summary and the first sentence shown on the card. A new component, file, translation, layout, code cleanup, fix, title, keyword, deployment or tool list does not by itself establish a new skill. Preserve the earlier date in doubtful cases. Review legacy dates against real evidence. Never overwrite the earlier content to repair a date.

Use editorial.date_label New at creation, Split for a split topic without a later revision, and Updated for later teaching revisions. Keep excluded records outside the feed. Only a split with new teaching value qualifies as updated. Only set published_on for a documented public publication date. Keep the existing creation provenance separate. Match published_on to datePublished and published_time. Match last_major_update_on to dateModified and modified_time. Omit missing properties. Use the recorded major update for sitemap lastmod. Without one, permit only an evidenced publication or original creation date, otherwise omit it. Never substitute a build date.

Run the following from the extracted candidate root, using the previous release ZIP from outside the candidate. A bare metadata_release.py run checks a packaged rebuild only. For a release, always compare with the preceding release before packaging. Use Python 3.9+ with Europe/Luxembourg timezone data.

```sh
python -B metadata_release.py --previous ../previous.zip --preview > ../review.csv
python -B metadata_release.py --previous ../previous.zip --review ../review.csv
python -B quality-checks/test_editorial.py
```

The preview stops before generation. Inspect every difference. Undo accidental edits, synchronise atlas-offline.js and preview again. Fill reason only for approved rows. For a new date include the old and new learning outcomes and supporting evidence. For an historical repair give the archive evidence. For a move, explain both ID rows and retain the original history. Review additions, deletions, splits, eligibility and provenance independently. The columns before and after encode FIELDS in editorial_checks.py with a dash for absent values. Missing, stale, duplicate or unexplained decisions must stop generation. If no decisions changed, omit --review. Keep the temporary comparison outside the ZIP. Keep infographics.json as the sole source of truth.

After generation check every introduction, canonical head, JSON-LD, Open Graph, sitemap and offline date. Test the actual blog list, sort order, counts, mobile width and search, including excluded pages. Maintain both sitebuilder checklists inside the package and report unresolved publication evidence. Never set a release-wide date in a template or a search submission job.

### Blog rendering and release checks

1) Traverse records with `share` and `editorial` in `root_pages`, then `chapters`. Include only statuses in `blog_policy.include_statuses`. Exclude all other records before building blog filters, counting, sorting or paginating.
2) Render one entry per eligible page. Sort newest first using `last_major_update_on` or, when null, `created_on`. Preserve traversal order for ties. Link `seo.h1` to `share.url`, show the category, the visible sitemap date when available and a one-sentence editorial.blog_excerpt explaining the learning benefit.
3) Validate every status, exclusion reason and split source against the catalogue. Review changes in dates and public status against the previous release. Confirm that renamed or moved topics have no duplicate entries and navigation-only pages never appear in the feed. Synchronise `atlas-offline.js` and run `python metadata_release.py` with assertions enabled.

## ML terminology and prerequisites

Use Machine Learning (ML) at first mention and ML thereafter. Capitalise both words. Write Large Language Models (LLMs) when spelling out the plural, then use LLMs. Keep architecture, training method and application separate. A Transformer classifier such as DIET uses Deep Learning. Introduce mathematical functions before using them and link later examples to the relevant topic. Distinguish model metrics from studies of user outcomes. Show every modified infographic in the review, including terminology and link edits.

### Statistical notation

## Data Analytics scope

Keep Data Disciplines in action as the opening map. Data Analytics compares four purposes in a single hospital example. The Data Science Workflow belongs to chapter 01. Open Data and SDMX belongs to chapter 06. Causal evaluation asks what an action changed. A forecast alone cannot tell us this. The nine workflow activities can repeat and prediction is optional. Treat further and formula_summary as optional.

## Review scope

Include only the changed infographics in a review PDF unless the user requests the full chapter. For a single change, deliver one page. Keep reviews outside the ZIP.

## Dependencies and workflow

Discuss any proposed new runtime, build or hosting dependency or change to the opening workflow with the user and obtain explicit agreement before implementation. Explain the impact on offline use first. Never require a server for local viewing.

Maintain and deliver the Data Atlas files and complete ZIP export only. The site owner manages the website repository and integration; do not make GitHub commits, branches or pull requests unless directly requested. Use the catalogue as the canonical source and regenerate the offline copy for file:// viewing, with readable multiline formatting. Do not add a separate code approval mechanism, hashes, review manifests or reviewed-code snapshots. Keep browser compatibility and dependency metadata because these describe technical runtime requirements, not approval status. Test code and explain limitations without duplicating it.

## External reference sites and learning goals

Check the book editions listed in reference_policy.books and relevant Wikipedia articles alongside every site in external_reference_sites for both core and Go Further topics. Verify subject, edition, chapter and page before quoting a location. Check Wikipedia redirects, disambiguation and anchors. Link only when the source adds relevant detail. Include locally runnable open-source software alongside relevant commercial alternatives. Place local tutorials before managed alternatives. Include targeted Databricks, AWS, Azure and Google Cloud instructions when they explain a distinct deployment or operating choice. Keep the subject method-led. Use environment on product and readings for access context. Free means access to the material. Distinguish account and usage costs. Do not mark reference or tool changes as blog updates.

For every core and Further Reading resource list, compare the actual topic with all sites in external_reference_sites. Include every verified, directly relevant resource that adds depth, including distinct treatments by the same partner. Do not impose a numerical cap on partner resources. Remove duplicate destinations, shallow restatements and irrelevant material. Keep specialist sources. Record inaccessible or inconclusive results separately. Do not infer that a missing link means the provider has no material.

Make Data-Science.lu the starting point for exploring the data world. Help readers understand the question, read the visual, interpret the result and decide what to explore next. Keep the essential explanation on the Atlas page. Link to a focused external topic, example or experiment for depth.

Whenever creating or substantively revising an Atlas topic, review the full list in `infographics.json` under `external_reference_sites`. Consult every relevant site before finalizing the explanation, diagram, examples, External resources and Go further. Check the actual destination and any interactive controls. If a relevant site is unavailable, record that limitation in the review and use a verified alternative.

Choose a link only when it adds a specific insight or exercise. Use the exact topic or section URL, a descriptive title and a short cue about what to explore. Avoid generic homepages, repeated coverage and quotas. Keep the reference list editorial. It must not automatically populate reader-facing links or image maps. Preserve the existing resource categories and free or paid labels.

Add future sites the owner recommends for deeper learning to the JSON list, deduplicating by site and retaining each site's strengths. Regenerate the offline copy and the reference guide. Continue consulting relevant official documentation and established book and course sources alongside this list.

## Purpose and editorial structure

Use English throughout the educational reference. Organise topics around transferable concepts, professional practice and quick revision. Course and exam material can supply relevant further reading. Distinguish course content from verified exam objectives. A particular course, certification or project does not define the Atlas curriculum.

Data science frames the data work in this Atlas. Analytics finds, interprets and communicates patterns. Analysis examines evidence to answer a particular question. Business analytics applies these methods to a business decision. BI supports monitoring and investigation using agreed measures. BI and business analytics overlap. Statistics and ML contribute to both analytics and broader science. The diagram does not claim that every use of either field falls within data science. Engineering supports multiple consumers. Systems and data stewards supply records and definitions. People remain responsible for decisions.

Keep these twelve chapters in catalogue order. Data Analytics, Data Analysis & Business Analytics, Business Intelligence, Data Science, Data Engineering, Exploratory Data Analysis & Preparation, Statistics, Data Visualization, Data Modelling, Machine Learning, Time Series Analysis & Forecasting, Tools. Shared concepts have one primary home and optional `also_in` references. Discipline introductions belong exclusively to their own chapter. Group genuinely shared topics rather than duplicating files. Statistics and ML are transversal methods; keep their detailed treatment in dedicated chapters. Experimental design belongs to Statistics. AI includes ML and other approaches; DL is within ML, and learning paradigms apply to DL too.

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

Maintain `infographics.json` as the source of truth: ordered chapters/infographics, unique IDs, names, relative paths, share_path, also_in, redirects, examples, map_links and percentage hotspots. Add a relevant DataCamp topic name and direct URL per infographic where verified, plus course name/link. Mark supporting rather than direct matches honestly. Up to three relevant LinkedIn topics from completed courses; assume all topics watched when course completed, with evidence `course_completed` and watch_status `assumed_watched`. Use actual export, not guessed history. Match course and topic titles exactly to the current English platform outline, including punctuation. Verify each direct topic URL against the topic and its course contents. Check the chapter and numbered exercise on DataCamp and the video entry on LinkedIn Learning. Exclude SEO suffixes, course overviews and redirects to unrelated topics. Verify subject fit separately for each Atlas topic. When replacing a topic, never transfer viewing history across courses. Add relevant resources to each follow-up topic. Verify URLs and distinguish course, topic, channel and search links; do not fabricate links. No forced resource when no suitable match exists.

## Reader and release checks

Keep Data Disciplines first. Keep Python libraries together as adjacent Tools topics. Link Git only to relevant version control material.
Keep the toolbar fixed and all topics in continuous scroll order. Preserve horizontal keyboard navigation, chapter resources, breadcrumbs and standalone downloads.
Place clickable regions only on deliberately selected SVG labels that directly teach or name a related chapter topic. Recheck percentage coordinates after layout edits. Keep the Tools examples copyable and format SQL for readability. Include commented Python and SQL where useful. Skip code for purely conceptual topics.
Validate every target and both SVG paths against infographics.json. Verify both HTML files by double-clicking after extraction and also test hosted access.

## Navigation

Follow show_groups for every chapter. Tools groups Python, SQL, Git and Data Publishing & CMS Integration. Ungrouped chapters list topics directly. Match breadcrumb depth to the menu. Preserve SVG and 2000 px PNG downloads.

## Further reading in the menu

In the web reader each chapter except Tools with relevant follow-up material ends with its own Go Further page without artwork or downloads. Choose only useful follow-up topics. Group Statistics, Data Visualization, Data Engineering, Machine Learning and Tools in the menu. Use the same centred maximum width for all topics, 68rem on wide screens. Map links to enclosing cards where unambiguous. Otherwise enlarge the transparent target and highlight it on hover and keyboard focus. Check for overlaps.

## Tools navigation

Tools and its four group headings open their own introductions. Keep the chapter and group landing pages in the reading order. In the reader, each Tools group can end with its own Go Further page when relevant. Finish Tools with the complete Tool directory, a sibling of the four groups. Include every registered tool, its uses and its exact overview destination when available. Never add a generic Tools follow-up. Show SVG and PNG controls only on graphics. Keep docs entries with name and URL attached to each example in the catalogue. Render each snippet’s deduplicated documentation links immediately below its code inside the matching technology section. Keep dialect and library names visible. Never regroup by domain or add nested documentation controls. Identify SQL dialect differences.

## Data publishing and CMS integration

Keep Data Publishing & CMS Integration immediately after Git. Its overview links to notebook publication, scientific publishing and HTML generation, CMS architectures, static and dynamic report integration, browser analytics, Parquet and dashboard performance, embedded BI, enterprise authentication and migration. End with the subgroup’s Further Reading and then the Tools formula recap. The complete directory remains the last Tools destination. Maintain both overview maps.

Teach each subject where it belongs. Data Analytics owns the workflow and open data. Business Intelligence owns report capabilities, providers, governance and report parity. Data Science covers reproducibility and communication of findings. Data Engineering covers Parquet, pipelines, caches, data lineage and freshness. Data Visualization covers chart design and interactions. Data Modelling owns measure definitions and filter context. Cross-link those topics to the practical publishing route. Compare CMS integrations by maintenance workload, roles and scale from one administrator to an enterprise team. Start with open-source choices and identify paid features, commercial alternatives and edition limits.

Differentiate local rendering, static hosting, offline use, browser-side filtering, cached queries, imported models and live access to a database or cube. Include the data cut-off and refresh failure behaviour. Show what stays intact during a CMS change and what must be recreated and tested during a BI migration. Check totals, subtotals, calendars, drill-through, exports, sessions and roles on a fixed dataset. Keep real credentials, notebook inputs, private outputs and service keys out of public artefacts. Test signed-in direct URLs, frame origins, token scope, access after clearing filters, cache isolation, revocation and rollback on a configured test deployment. Mark integration fragments that need infrastructure. Never imply that a collapsed cell, a hidden field or a CMS login alone protects data.

Reserve the synthetic monthly extract, its notebook and its exports for optional instruction that explicitly requires different inputs. Keep each complete example reproducible.

## Demonstrations and optional examples

Preserve original project example IDs and use the exact order of applied_project. Follow the Luxembourg Population rules below in both viewers and in sitebuilder instructions.

Give each example a visible label and explanation. Keep non-project applications accessible at the same level. Limit the Previous, Next and lifecycle controls to exercises registered in applied_project.

## Reproducible dashboard benchmark

Maintain parquet_dashboard_performance after browser_analytics. Connect the same benchmark to File formats, Analytical architecture, Reports and dashboards, Dashboard applications and Measure additivity through benchmark_link. Keep numeric results and tables consistent in the catalogue, browser viewer, both SVG orientations, standalone downloads and both PDFs. Render the benchmark object with browser_rows and query_rows, measure units, pair order, an inline viewer and CSV download links, hardware, methods and limitations. Reflow each source into a labelled group at phone widths. Include both measured tables in the full book.

Use identical synthetic rows, filters, orders and verified results for CSV, JSON Lines, sorted and unsorted Parquet, DuckDB SQL and indexed SQLite. Separate creation time, first data view, filter and detail queries. Distinguish no application result cache from an empty OS or database cache. Measure repeated requests with authorised cached results. Report query and browser trials separately, timer boundaries, repetitions, preconditions, device and network. Do not equate server lookup time with screen response. Record that a two-frame rendering proxy has a timing floor. Do not claim Power BI parity without testing an equivalent report, model, identity and workload. If benchmark inputs or code change, rerun both scripts, verify all results, and update the raw CSVs, displayed medians and topics. Package reproducible scripts and compact measurements. Keep generated multi-million-row intermediates temporary.

## SQL presentation

Keep SQL examples multiline, with indented projections, subqueries and window functions. Lead with direct links to the relevant functions and clauses in the official SQLite documentation. Use exact section anchors where available. Group the database and companion SQL downloads separately under Files, after all dialects and tutorials. Leave code actions to the host platform. Include a specific course or chapter on each Go further topic only when it directly teaches the technique.

## Reading and video titles

For readings and Wikipedia, use the published article heading and, for a section link, append › and the exact section heading. Place the publication or platform in the provider field. Verify the destination after redirects, the fragment in the delivered page, and the subject in that section. Prefer a standalone article or a verified section over a topic directory. Keep an interactive tool or a focused article at its opening when that is the most useful entry point. Do not invent anchors.

Use “External resources” for topics, books with chapter and section references, and relevant YouTube videos. Use the exact published YouTube title, preserving punctuation and capitalization. Check the video ID and playback status. Confirm the specific teaching point against the description, chapter markers or transcript for each Atlas placement. Replace tangential matches. Link to a verified chapter timestamp when it saves substantial searching. Keep the platform outside the title. Use the exact chapter number and title from the cited edition, followed by the exact section heading when applicable. Use › for nested headings and / for separate headings. For entries without pages, verify the full path in the detailed contents and link to that chapter when available. Keep Atlas summaries out of the heading. Cite a range only if the cited edition explicitly confirms the full span or the pages have been checked directly. If only the starting page is verified, use that single page. Never infer an ending from the next heading. If no page is verified, omit `pages` and keep the chapter and section without a qualification. Keep the description concise. Place resources under each topic without a shared reading footer.

## Responsive behaviour

Both HTML viewers must work directly from disk. Keep one portrait SVG per original for display only. Do not generate or package portrait PNGs. Set the portrait paths, dimensions, name and percentage hotspots in infographics.json. Check text bounds and preserve every relationship when rearranging dense diagrams. Keep links to related topics outside the downloadable artwork.

Auto selects portrait when the viewport is portrait, the reading pane is taller than wide or its width is at most 45rem. Preserve the manual layout override for viewing only. Use relative CSS sizing for containers.

Compare the two SVGs directly. Fit both complete drawings initially. Reading size allows a portrait width in centimetres. Calibrate using the measured line after a change in display or browser zoom. Arrow keys change pairs. Review flags use local browser storage when available.

## Portrait layout

Use the landscape SVG as the source for both orientations. Preserve wording, colours, formulas, data, diagrams and reading order. Keep graphs and examples inside their topic. Keep comparison columns together. Stack independent panels and keep shared comparisons aligned within the reader width. Check both orientations with compare.html and test the reader after rotation.

## Stable paths and landscape downloads

Never include release numbers, dates or build IDs in directory names. Preserve the same directory tree across releases, including the archive root. Only the ZIP filename may carry a release suffix. Use portrait/ only for display SVGs. Never create portrait/png/ or any portrait PNG, and do not store portrait download fields. Keep the chapter directories, png/ and sharable-infographs/ stable. Update the JSON catalogue, embedded catalogue and comparison viewer together.

Always download the landscape original for the current topic. Resolve SVG from the top-level share_path and PNG from the top-level png_path. Never use the display edition or a portrait filename for downloads. Hide both controls on pages without artwork. Before release, check the archive for versioned directories and stale paths. Test both links in automatic, portrait and landscape modes after navigation and rotation.

## Reader content

Use short application examples with the illustrated inputs, units and conventions. Separate calculations from plotting. Avoid unrelated examples and full scripts. Check numerical results against the artwork.
Use one responsive row of Videos, Readings and Courses; stack columns on narrow displays. Within each category list free resources first, then narrow, pale green “free” and pale orange “paid” bars with small, quiet vertical labels beside their respective lists without a separator line followed by subscription/paid entries. Omit empty categories and empty price sections. Classify DataCamp and LinkedIn Learning topics as Courses with course and topic titles and provider in parentheses. Merge books with readings, preserve sections and page numbers, link legitimate free editions and identify providers in parentheses. Label links with the actual destination. Choose relevant Wikipedia articles, DataCamp and LinkedIn topics, and Packt chapters only where useful. Follow the Further Reading rules for each subject.

## Reader controls

Place related links as centred, subtly outlined buttons directly below the graphic, prefixed with “related: ”. Group examples by technology in collapsed sections with only the section name and native disclosure arrow. Keep the navigation checkboxes for default expansion and save preferences locally. Keep each example associated with its own setup after grouping. Keep external resources separate from code documentation. Each collapsible section has one toggle at the top and no footer button. Make Go further collapsible per chapter. Place Open by default directly beneath the Atlas title, before search. SQL, Python, Git and Publishing are selectable. Put packaging examples under Python. Go further and External resources always start collapsed. Ignore obsolete preferences. Keep compare.html for standalone testing only and omit its navigation button. Include concise plotting examples alongside calculations for quantitative charts. Use the illustrated data wherever available and label simulated data.

Use the section name alone on each disclosure in both states. Keep documentation immediately below its snippet with a minimal gap. Format each documentation link as function or topic (package or platform). Use middle dots only between links in this row.

Use the same small, muted, regular-weight style for “Documentation:” and “related:”. Identify SQLite in the SQL code header. Give collapsed headers a slightly stronger tint and weight to mark section endings. Do not insert a horizontal divider before them.

For Further Reading, apply the subject and resource rules below.

For SQL only, use compact aligned documentation rows under each snippet in this order: SQLite, SQL Server, MariaDB, PostgreSQL, W3Schools, Files. Skip empty rows. Store each link’s group and display label explicitly. Show the dialect once per row. Separate links within rows with middle dots. Label cross-dialect reference pages by subject when syntax differs. Keep W3Schools in Tutorials.

Place plot snippets in Plotting with Python after Python coding and before SQL queries, controlled by the same Python preference. Include imports, runnable example inputs and an explicit display call. Verify that each plot creates a figure when executed independently.

## Code example titles

Start with the exact concept, formula, chart or procedure named in the graphic. Add the specific calculation or plotted feature when needed. Distinguish calculations from plots. Avoid standalone example numbers, chapter titles repeated without detail and vague verbs. Check the heading against both the graphic and the code. The renderer adds the technology.

## Documentation for every example

Check each snippet independently, including plot blocks. Match each link to the exact operation and its receiver, distinguishing module functions from methods on arrays, Series, DataFrames and grouped objects. Use official package names such as scikit-learn even when the import is sklearn. Link to the exact method anchor where available, including plotting methods. Check HTTP destinations after redirects and confirm every fragment exists. For SQL, document the SQLite query first and retain other dialect links only for matching functions or clauses. Link the operations that teach the calculation, chart or workflow to their official function, method or command pages. Verify imports, aliases and receiver types. Use function (package) separated by middle dots. Omit incidental setup, print calls, broad indexes and unrelated tutorials. Use a focused language section for syntax. Keep links immediately beneath their own example.
Separate SQL by dialect. Use local names and distinguish alternatives from exact equivalents. Omit irrelevant dialects. Keep only tutorials that teach the specific operation.
Before release verify destinations, anchors, duplicates, coverage and rendered placement. Both hosted readers fetch infographics.json. Local readers use its generated offline copy.

## Formula and chart coverage

Identify the practical task before writing code. A formula or diagram alone does not require a separate snippet. Use actual library calls with the illustrated inputs. Distinguish theoretical distributions from simulations and known parameters from estimates. Reproduce every comparison panel on the same scales as the graphic. Verify numerical results and execute each plot independently. Count rendered panels, not just code blocks.

## Independent examples and verification

Keep the calculation or chart short. Supply any missing inputs, imports or trained model in an optional setup disclosure immediately above the snippet. Verify each combined example in a fresh namespace. Clearly identify templates, files and external dependencies. Use disposable fixtures for files, local substitutes for network calls and dummy credentials for tests.
Run both plot and calculation examples. Test numerical agreement separately from execution and rendering. A passing page count or snippet count does not establish coverage. Match the data, scale, number of panels and decisions illustrated, and identify any illustrative assumptions.

## Logo assets

Keep the approved stencil, stacked, horizontal and text-left SVG files at package root. Both viewer layouts reference data-science-lu-stacked.svg relative to the infographic. Use an SVG-capable object in both viewers so linked assets load. Embed the vector paths with scoped IDs only in standalone landscape SVG downloads. Render the same logo into the landscape PNG exports. Never embed PNG logos or add portrait downloads.

## Shared infographic CSS

Use the package root infograph.css for both viewer layouts. Reference it by relative xml-stylesheet processing instruction in each viewer SVG. Keep geometry and chart-specific attributes in the graphic. Keep the HTML interface styles separate. For every landscape SVG download, inline the applicable rules from infograph.css and the complete vector logo. Regenerate standalone assets after style changes. Check rendered equivalence and verify downloads without site files. After any SVG export or shared CSS change, run `python metadata_release.py --sync-svg-styles` to restore stylesheet references and embed the rules used by each viewer SVG. Render landscape and portrait views with external CSS blocked, check label contrast on coloured panels and regenerate affected social and Pinterest previews. Run the validator again without the sync option before packaging. Preserve editorial dates for these repairs.

### Published reader sizing

Keep the site layout aligned with the package reader. In the sitebuilder source for /assets/atlas-pages/atlas-page-reader.css, remove the desktop 100rem width override and use the following limits. Apply these rules after the existing layout rules.

```css
.atlas-view #content > section,
.atlas-view #content figure { max-width: 68rem; margin-inline: auto; }
.atlas-view #content[data-layout="portrait"] > section { max-width: 37rem; }
.atlas-view #content[data-layout="portrait"] section figure { max-width: 28rem; }
```

Check at 390, 1280, 1440, 1920 and 2560 CSS pixels. Compare rendered label sizes against the actual surrounding page title, including nested SVG transforms, use instances and portrait crops. In a 1600-unit diagram keep primary headings at most 24 units, secondary labels 22 and ordinary prose 21. At a 400-unit portrait width use 16 for headings and 15 for body text. Keep mathematical expressions intact and check them visually. Allow room above and below each example and separate its lines. Adjust the height, clipping and clickable areas together. Recheck all derived images and the print hierarchy.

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

All SQL offered to the built-in SQLite runner in examples, setup, diagrams and sample scripts must be SQLite. Explain other dialects in plain prose in dialect_note outside the copied code. Retain the SQL technology group and use dialect SQLite. Store database as the relative sample_data path. Use only core SQLite functions supported by the site run module. Do not rely on optional math functions, extensions, registered helpers or setup statements for statistics. Compute square roots in the same statement with a recursive CTE. Test with optional math functions blocked, including zero and NULL cases. Generate companion SQL files and offline data from infographics.json. Test each example independently and repeatedly against a writable copy, including column labels and output size. Never require external extensions or a server. Use the DuckDB-Wasm worker for explicitly tagged DuckDB file examples. Never send them to the SQLite runner.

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

## Choosing and checking example outputs

Start with the question the reader should be able to answer. Use a plot when its shape, pattern or comparison helps answer that question. Use a small table, value or named check for exact results, reconciliations and validation. There is no chart quota. Explain what each mark counts, the units and period, and interpret the result. Check that the graphic and the code teach the same topic.

Run Setup and code together using the bundled inputs. Regenerate saved_plot or saved_text from that run and remove obsolete files. For saved SVGs keep labels as text. Use few ticks, readable units, whole years and concise labels. Check actual output at 315 px wide and desktop size, including legends, outliers, annotations, slider states and clipped or overlapping labels. Simplify a crowded comparison. Review the matching notebook cells and rebuild any affected reports.

Show one result per run. Use the original saved output only as a fallback. Hide stale results on edit and restore them on Reset. Never generate plot_path, a second plot after the example or an SVG download action. Keep required_files links out of documentation when already offered as inputs. Run python -B verify-examples.py and CHROMIUM=/path/to/chromium python -B quality-checks/verify-outputs.py plus the reader tests. Check the host renderer after integration.

## Interactive Python plots

Use Plotly Express in the Plotting with Python section when varying one parameter clarifies a formula or diagram. Match the diagram data, keep axes stable across frames, label the slider and tell the reader what to change and observe. Review all existing plots before adding an interactive one. Keep only the interactive example when it covers the same learning objective. Transfer unique annotations, calculations and comparisons first. Keep a separate static plot only if it teaches a distinct skill or relationship. Check both the slider and the output explanation against the infographic. Supply imports and sample data in setup and end the runnable snippet with fig.show(). Declare every package and use the standard browser eligibility fields. Assume the target site's demonstrated Plotly renderer supports interactive Cartesian charts. Check geographic data availability separately for maps. Do not install a runtime in the Atlas viewer.

## Focus the example on the chapter

Put routine imports, input records, random seeds, fixtures and unrelated preparation in setup. Keep the chapter's calculation, transformation, chart construction and output in code. If preparation is what the chapter teaches, leave that operation visible. Avoid empty setup controls. Preserve setuphtml and highlighted, and test the combined example in order. Keep Setup and code as separate fields. Use one controller for the standalone reader and one for the hosted reader. Give each action only one handler in its context. SQLite databases already provide the sample records. Keep any CTEs that teach the query visible.

Use an interactive replacement only if manipulating a parameter or filter reveals a relationship. Keep simultaneous comparisons and library tutorials when appropriate. For choropleths frame the data region, allow for outlying territories and inspect the smallest countries at runner size. Recheck bounds if locations change. Both European maps assume Plotly geographic rendering with europe_50m boundaries available in the target renderer.

## Concept explanations and search metadata

Every infographic, including discipline overviews, has an `explanation` object containing a concise `summary` and an ordered `paragraphs` array of visible educational text. The first paragraph interprets the diagram or example; the second clarifies assumptions, limitations, or common misunderstandings. Keep descriptions useful to readers and aligned with the actual chart and code. Do not add generic filler, artificial keyword density, or unsupported promises of search ranking. Preserve the SVG and its reading order. Render the explanation permanently visible below the graphic and Related links and above the code examples. The explanation is separate from individual example interpretations, which remain attached to their own snippets.

Each graphical topic has a `seo` object with a descriptive `title` and `description`. The latter summarizes the actual educational content. The offline viewer updates the browser title and description on topic navigation; its existing hash navigation is unchanged. For the main website integration, render the topic's explanation as ordinary semantic HTML (one topic-level H1 and paragraphs, not text hidden inside an SVG), use `seo.title` and `seo.description` in the document head, and assign each topic one unique crawlable permanent URL. Use that actual URL as its canonical URL, link to it from the topic navigation, and include indexable URLs in the website sitemap. Set image alternative text from the infographic name. Do not treat the hash demo as 90 independently indexable web pages. This release adds no host routes or build dependencies and does not change the live site.

Google Search Central guidance: https://developers.google.com/search/docs/fundamentals/seo-starter-guide ; https://developers.google.com/search/docs/crawling-indexing/url-structure ; https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics ; https://developers.google.com/search/docs/appearance/snippet . Rankings and snippets are not guaranteed. Keep the essential teaching content visible, especially on pages where the infographic's original text is embedded as an SVG object.

## Related links below each infographic

Use next_step.target for one topic or topic and next_step.purpose for the reason to continue. Give this action a short, visible line after the explanation. Keep related for other valuable applications, background or methods. A page may need no additional links. Keep direct anchors for all diagram destinations, including a named text alternative in Diagram links. For a painted link that opens a specific topic, apply the diagram_topic override in both orientations.

Avoid a second list of the same links under Related. Keep an especially useful destination as the primary next step even when its label is clickable on the diagram. Group formula sources once per recap. Retain direct topic links beside the methods they explain. Validate all targets and test keyboard, touch and direct URL navigation.

## Page metadata and social sharing

Maintain seo.title, seo.description, seo.keywords, open_graph and share on every page, including introductory and further reading records. Write a distinct, concrete caption tied to that page and all relevant hashtags without #. Keep URLs out of captions. Use stable version-free share.url_path values and resolve open_graph.image_path relative to the catalogue. Store each 1200 × 630 preview under png/ with the _social.png suffix and record its relative path in open_graph.image_path. Use the original PNG stem for graphical pages and the page ID for text-only cards. Preserve png_path for original downloads. Verify dimensions and alt text. Update the offline copy from the JSON. Never assume a public route exists based on the catalogue alone. See the Sitebuilder brief below for host integration. Keep publishing separate from this package.

## Statistics

Keep three navigation levels. Statistics opens statistics_overview. Each of its five groups opens an introduction with an HTML heading and a branded standalone download. The nested topics must also work as standalone downloads. Preserve the A–F pairs and point colours across covariance and modelling. Use numbered headings with a closing parenthesis, indexed observations and centred multiplication dots. Keep general formulas before substitutions. Leave Go further at chapter level.

## Reader and export structure

Use the ordered example_groups array and the native disclosure controls in index.html to present project and other code. Omit an empty group. Use the catalogue sections for Git, shell, HTML, CSS, JavaScript and HTTP when relevant. Match examples by their section ID. Keep Setup with its example. Use heading.title and heading.subtitles for both layouts. Resolve heading.links by zero-based subtitle line, label and target. Give Further Reading the same heading style with its group or chapter name.

The online landscape and portrait SVGs omit the title band. Respect each display file's viewBox origin, width and height. The percentage hotspots and portrait wide strips already refer to the displayed area. Place overlays on the artwork alone. Use share_path and png_path for standalone branded downloads, and open_graph.image_path for social previews.

Append each chapter's formula_summary after its after_subject record. Use columns and rows in order. Each row has a label linked to subject, a formula and a short meaning. Keep this table outside disclosures. Use all relevant share.hashtags in order, deduplicated without a leading hash. Include DataScience for related subjects and omit it in Data Engineering. Keep the offline catalogue synchronized.

## Print edition and site hashtag

Keep DataScienceLU and TheDataAtlas first on every record. Apply the mandatory metadata rules below.

## Booklet generation and release checks

The print edition uses the same infographics.json as the reader. These rules apply to every release, including changes to chapter order, topic groups, tools or URLs. The v111 print edition is the layout reference. Recalculate all counts and page references on each build.

1. Traverse root_pages and the ordered chapters. Include each landing page, topic and group landing exactly once. Preserve all Tools introductions and the full alphabetical directory at the end. Include every registered tool. Mark a tool with no retained print topic as Online and link to the main directory. Strip every Go Further record, including Python, SQL, Git and Data Publishing & CMS Integration, from print navigation, local topic lists, body, bookmarks, index, links and QR destinations. Keep other-tools even though it uses a gap container. Attach a recap formerly anchored to a removed page to the last retained topic before the directory.
2. Keep diagrams, explanatory prose, examples embedded in diagrams, all stack comparison columns and notes, formula recaps and complete recommendation tables. Print all tool names, descriptions, applications, roles and licences without filters. Keep Tools beside the topic. Fit a small table on the topic page where legible. If it needs another page, move supporting explanation alongside it, repeat column headings and keep rows intact. Never move topic tools into a separate chapter appendix.
3. Exclude runnable code blocks, setup, documentation, external resources and interactive controls. Use static examples for interactive diagrams. Each retained subject gets its canonical share.url as readable text, a clickable link and a QR code. Keep one set on its first page, clear of the content. Compare all three values and decode each QR from the rendered PDF. Report live route availability separately from QR decoding.
4. Build a linked chapter overview with index, start and formula page numbers. Group the subject index by chapter, with subheadings for Statistics, Data Visualization, Data Engineering, Machine Learning, Time Series Analysis & Forecasting and Tools. Print each heading once per group. Include a topic page and a Tools page column. Leave Tools blank when absent. Point to the actual table page even when it follows the topic. Include a directory locator, hierarchical PDF bookmarks, links from the directory and recaps to topics, and footers linking to chapters, subject index and tool directory.
5. Compose A4 pages in reading order. Minimise sparse pages and isolated final rows by balancing text, spacing and table breaks before reducing diagram size. Inspect every short page. Keep labels readable and avoid clipping, overlap and stranded headings. Reflow the index as needed. Keep the final page count divisible by four for duplex booklet printing.
6. Verify all internal destinations, index and recap numbers, chapter order, tool coverage, QR codes and exclusions. Compare rendered pages with the catalogue, including the last row of each table. Ship Data_Atlas_Print.pdf inside data_atlas_vNNN.zip with AGENTS.md at the archive root. Include the same PDF as a separate deliverable. Do not publish or edit a repository unless requested.

## Continuity and changes PDF for every release

Before editing, use the most recent complete Atlas package and compare its catalogue with the proposed release. Preserve the Data Science Workflow overview and the ordered applied_project links across all eight Luxembourg population stages. Check the Open Data and SDMX topics, import examples, local source copies, official URLs and return links after rebuilding. Preserve the grouped External resources and Further Reading improvements, learning links on individual topics, local tool lists, direct Tutorial destinations and final alphabetical directory. Reconcile catalogue counts from the records. Update the landscape and vertical portrait art, download, social and Pinterest previews, image maps, reader and print output together. Test both offline HTML entry points, mobile widths, navigation and each new asset.

Return the complete ZIP with the print edition and sitebuilder instructions inside. Supply a concise before-and-after review organised by chapter. Cover each change, including examples, references, navigation and diagrams. Group repeated exports with the source change. For large changes, provide a searchable comparison for the full wording and every prepared post. Include test results and limitations. Keep a single root AGENTS.md.

## Tool selection and sitebuilder checks from v247

Review each local recommendation against the learning objective, on main pages and chapter introductions. Keep the named subject of a tutorial, a tool used substantively in a worked example, or a feature that teaches the concept or offers a distinct practical choice. A general ability to run code, query data, edit a workbook, host a file or export results is insufficient. Remove interchangeable suggestions. Omit tools entirely where no useful recommendation remains. Preserve independent readings, tutorial destinations and required packages.

Use infographics.json as the single source. Build directory links from tools.items on main pages and directory_tool_ids on Further Reading articles. Preserve separate product IDs, including DuckDB and DuckDB-Wasm. Render the overview link separately and omit a redundant link to the same overview in Atlas topics. Do not infer recommendations from readings, mentions, package names, shared roles or parent sections. Skip empty disclosures. Keep explicit paired_with entries together and check both licences. Rebuild the offline copy, print tables and directory from the same selection. In print, exclude Go Further and use Online for tools whose only uses are online.

Review the full list by topic and again by product. Compare repeated applications, check every retained link, and document removals and their reasons. Never use a numerical cap. A correction confined to tool recommendations or directory links preserves creation dates, major update dates, summaries, blog history, sitemap dates and IndexNow eligibility. Assess separate changes to teaching content independently under the publication rules.

## Tools recommendations

Include a Tools disclosure only where useful. Add it to a narrower subject only when a specific feature helps readers perform a task in the diagram. Keep the directory at the end of Tools. Omit empty disclosures, open Tools initially before examples. Keep External resources collapsed.

Read the label from sections with id tools. Render each page's tools.intro followed by tools.items in order. Resolve each item.tool_id against tool_catalogue for name, url and introduction. For a comparison, follow Rendering tool comparisons. Otherwise show the linked name, introduction and item.application. Escape text before rendering. Include tool names in search. Use the same content on the main reader and share pages. These are software suggestions, separate from runnable example dependencies. Keep Talaxie distinct from Qlik's commercial Talend Studio and the retired Talend Open Studio.

## Tool licences

Use tool_groups as filter values. Display group and licence in the last column. Classify by edition, excluding trials from free tiers. Include each option that offers a distinct practical choice. Preserve the four Data Engineering topics big_data, nosql, newsql and cap_theorem and publish their share.url routes before printing.

## Tool directory and reader integration

Update assets/atlas-reader.html alongside the JSON. Port the toolItems, toolTable, directory and toolSection functions, filter event handler and CSS from index.html, retaining the host asset paths. Render the chapter introduction and project first. The final other-tools route is now the sole Tool directory. Keep its stable ID and URL. Render one alphabetical table using tool_catalogue and tool_directory.columns. Derive topic links and section membership from tools.items[].tool_id in reader order. Merge examples and readings into their tool rows. Use Git as the tool and git bisect as a command.

Show one expanded local table before code, using local_columns and the task-specific application. Keep licence and group visible at the right. Licence types and Sections filters combine and reset locally. Print every row without controls, code or external references. Retain the internal topic links. Check directory links and filters after deployment.

## Platform selection

Select established platforms central to the subject. Do not list isolated commands, narrow calculators, tutorial sites or sample runtimes as platforms. Leave out a local table when it adds no practical choice. Keep SQLite exercise details in code and documentation. Choose tools for the chapter question independently of the example runtime.

## Neural network topics

Keep model_evaluation before neural_networks and deep_learning. Keep PyTorch and TensorFlow on both topics.

## Generative models

After Deep Learning, keep Transformers, Large Language Models (LLMs) and Generative AI in this order.

## Interactive topics in schema 41

Render the optional experiment after the explanation and before Tools. Follow index.html for the offline controls. Density runs contain labels and core indices in radius-major order, then minimum sample count. Tree heights include merges at the cut. Projection views preserve Iris row order, with 50 observations per species. Use equal axis scales. Keep the static diagrams for print. Generate all share pages at deployment.

Choose widely used languages and platforms for chapter overviews. Include a specialist library only where the topic demonstrates its specific purpose. Review directory links and filters after changing a recommendation.

## Further Reading

Open each section with gap.continue. Set source to the preceding topic and target to the specific topic. For a practical bridge, include task and answer and keep the result behind an explicit check. Optional starting_points provide routes by subject. Preserve the existing topic IDs even when moving a card. Every topic must be reachable directly from its assigned topic. Include the tutorial title in search results and show the source topic beside the card title. Put implementation details in the relevant tutorial and preserve the original readings.


Use one stable, globally unique id for every Further Reading subject. Keep it when moving or renaming the subject. Resolve IDs from infographics.json. Use each section’s group_order, including the dedicated time series group. Classify by what the reader learns. Put algorithms and workflows under Methods. Keep technology introductions and named product tutorials together. Use kind tool_overview for product introductions. Preserve 1 to 15 subjects per section, including industry applications.

Teach the concept before the example. Introduce a tool in an earlier core topic with its concrete role, then link to its overview. For specialist tools whose first relevant use is an extension, define the role there. Prefer tools used in the chapter. Register independent packages and services under their own catalogue IDs. Map individual features to the product with feature_name and feature_url. Keep the directory complete and searchable by product and feature. Cross-link methods, tools and applications without repeating the explanation.

Always use tool_catalogue[tool_id].name and .url for the primary product anchor. Use the official product or project landing page. Place a literal line break after that anchor and put a separate small, normal-weight "Overview and resources" link on the next line only for a valid overview_id. Neither the name nor the product URL may include the tutorial. Keep feature_url, feature_name, reference_url, examples and readings distinct from product identity. Put documentation links and readings in External resources. Use only the External resources disclosure in Further Reading. Verify the layout with shared CSS disabled. Include comparison rows, paired tools, the directory and product overviews. Suppress self-links. In the directory link each distinct tool and topic pair once. Resolve further_links, context_link and practice_link to their exact targets. Keep article lesson_id internal. On routed sites use the containing page’s canonical URL plus the topic fragment. On click, reload and browser Back, open the section and resources and bring the correct heading into view. Test these paths on mobile and desktop, both hosted and offline.

Keep the disciplines before shared methods. Teach the lifecycle before the open data example. Keep class imbalance diagnosis in EDA and weight selection in ML. After Git, separate container runtime topics from branch management. Reuse datasets. When revisiting a method, teach a different operation and explain its output. Label the Luxembourg application separately. Check for duplicate executable bodies, orphan catalogue entries and invalid destinations on each release. Preserve creation dates and do not promote formatting, links or catalogue maintenance to blog updates.

Include Business implementation as the final Further Reading group. Title each subject with a transferable method, explain its purpose in body, then render applications[] in order. Display industry and description for each example, with matching learning materials in readings. Show how the data, action and decision differ across industries. Distinguish documented practice, vendor case studies and examples. Never present an illustrative result as a measured business outcome. Count these subjects within the chapter limit of 15.

Group each Further Reading section visibly by Concepts, Methods, Tools and technologies, and Business implementation. Set gap.topics[].group and render the nonempty headings in gap.group_order without counts. Keep related topics in teaching order inside each group. The 1 to 15 subject range applies to the whole chapter section. Check LinkedIn Learning and DataCamp for directly relevant topics, including tool subjects, and never force a match. Keep direct tutorials in readings and subscription topics in courses.

Include standalone tool subjects in Further Reading when the chapter already introduces the tool and a reader can try a meaningful workflow. Use the product name as the subject title. Explain the connection to the chapter and link directly to practical learning material, sample data or a guided environment. Describe access requirements, free editions, trials and billable services accurately. A mention in a Tools table or a tutorial under a different subject does not count as a standalone tool subject. Preserve the 1 to 15 subject range including tool subjects. Use the optional topic id for direct navigation from the directory.

Further Reading should motivate independent learning outside the Atlas. Start with the tools already introduced for the topic and chapter. Link directly to relevant worked tutorials, guided courses, case studies and book sections. State what readers will learn or build and which tool they will use. Include complementary routes with no quota per provider or tool. Distinguish access to the material from software licences and cloud charges. Skip installation-only pages, generic landing pages and bare command lists. Do not expand the tool catalogue to fill a reading list.

Each Go Further section contains 1 to 15 relevant subjects. This range applies only to subjects. Each subject has three parts in order. 1) Name the technology, concept, method or tool in title. 2) In body, briefly define it and explain how it builds on the chapter. 3) Present External resources with direct links to learning material. Give priority to training for technologies already covered in the chapter. Keep these subjects in Further Reading unless the owner explicitly requests a new topic. Define the subject before any application. Never use a business case or exercise as the subject. Present External resources immediately after the explanation. Omit tool comparisons from Further Reading. Name the relevant feature and explain what a reader can accomplish with it. When tools overlap, explain their shared purpose and the practical difference. Prefer Python for programming tutorials.

Further Reading uses curated resources without product comparison panels or inherited references.

Review the resources already linked in the Atlas, including their contents and course outlines. Compare their subjects with all topics, graphics and code examples. Select 1 to 15 relevant subjects per existing section. Each item contains a clear title, a short explanation of the concept and its value, then direct external resources with providers. Verify the source teaches the new concept. Exclude exercises, isolated implementation details and subjects already taught elsewhere.

Use heading.title for the section heading. For each gap.topics entry, assess whether the subject fills a gap and what readers gain from it. Check independent explanations and a useful demonstration or course. Prefer complementary sources. A single link is a signal to check coverage again. Source count alone does not establish relevance. Never fill a category with marginal material. Use the same resource fields and renderer as a regular topic, including youtube, videos, readings, books, courses, datacamp and linkedin_learning where applicable. Show the title, explanation, relevant examples and External resources. Group Videos, Readings and Courses with providers, free before paid. Omit empty groups. Keep builds_on internal. Preserve the existing chapter structure, including the Data Analytics introduction and its onward links. Keep the online and offline readers aligned. Refresh metadata and social previews when subjects change. Preserve publication history for reference curation.

## Chapter navigation

Review chapter navigation on each release. Keep short chapters flat. Group longer chapters by learning sequence where this helps readers find a topic. Use the same groups in the sidebar, breadcrumbs, printed index and bookmarks. In Data Visualization, Data Engineering and Machine Learning use expandable headings for multiple topics. Render a single-topic group without further material as a direct topic link, including Reinforcement Learning (RL). Keep the specific label Large language models (LLMs) and generative AI. Its landing_page doubles as the first named topic. Show this topic under the heading when include_landing_in_list is true. Preserve its ID, search, breadcrumbs and deep links. Use one content record per topic. Keep Go Further once at the chapter end online.

## Tool roles and paired products

Use tool_catalogue roles to label the illustrated storage or integration roles in both tables. In local tables, paired_with groups two items in one row. Retain each product link, licence and application. Licence filters must match either product. The full directory always lists products independently with separate topic links.

## Cloud services

Review AWS, Microsoft and Google Cloud coverage by workload. Omit forced equivalents. Use tool_catalogue.provider for first-party cloud services and roles for the capability demonstrated. Leave independent tools unassigned. Offer the optional third filter alongside licence and section. Combine active filters and reset them together. Keep the unfiltered print table.

## Comparable tools

Compare alternatives by the task readers want to accomplish. State the common goal first. Include relevant open-source, locally runnable, commercial and managed options. Explain the difference each makes to the work. Label deployment separately from licence and cost. Give readers the information to choose. Never rank products or apply a fixed count per topic, provider, licence or environment. Exclude filler and duplicate links.

When a mainstream product is featured, consider its major practical alternatives, including established open-source options. Show comparable products together with distinct use cases and licences. Keep separate directory entries. Avoid filling a quota or adding unrelated competitors.

## Open-source relationships

Render tool_catalogue.open_source_link when present. Display its relationship label and link to the referenced tool_id in local tables and the directory. Distinguish actual engines and supported formats or protocols from independent alternatives for a specific task. Never infer that a managed service is open source from this link.

Keep familiar former product names searchable. Distinguish lightweight reporting tools from platforms for centrally managed metrics. Include self-hosted dashboard alternatives where relevant.

## Stack comparisons

Render stack_comparison after the explanation and before Tools. Keep its columns in order. Each group links to its target topic. Follow index.html for the optional two-stack view. Print every column with the notes. stack_flow holds the example behind the SVG. Preserve the distinction between file, table format, compute, semantic model and report.

## Reading order

Use chapters and their ordered children from the catalogue. The learning_path array describes the rationale. Keep stable subject IDs. Introduce evaluation before pretrained models and place lifecycle decisions after model construction. Tools remains the cross-chapter reference. Render stack_comparison on every subject that supplies it, using independent controls per subject.

## Orientation parity

For every revised infographic, compare the rendered landscape and portrait views. Keep examples, values, methods, conclusions and map destinations consistent. Reflow content for legibility and align hotspots to the visible labels separately. Check the offline reader in both layouts and update the sharable files when artwork changes.

For every release, render both orientations in a browser and compare visible diagrams, labels, formulas, values and conclusions. Inspect clipping and overlaps, including text clipped inside SVG references. Check the actual reader at phone width, update wide slices after reflow and verify map geometry as well as destinations. Keep ordinary text, code, numbers and mathematical symbols in native SVG text or tspan elements wherever practical. Reserve paths for shapes and special mathematical constructions that need precise geometry. Rebuild affected downloads and print pages.

## Mandatory metadata and social previews for every release

Audit the full catalogue on every build, including root pages, chapter and subject introductions, group landings, topics, Go Further and the tools directory. Apply these rules to new and existing records. Treat missing metadata, broken inheritance and stale preview images as release defects.

1. Begin every share.hashtags array with DataScienceLU and TheDataAtlas, once each, in that order. Store bare names. Keep the branding tags available in the catalogue. Use the shared draft for the caption. Apply destination constraints internally. Preserve the full tag list for discovery only. Merge all chapter.hashtags and group.hashtags into every descendant, including supplementary pages. Keep these shared lists specific to the discipline. A tool shown only on an overview stays local to that overview. Include every useful subject, method, application and directly relevant technology tag without a quota. Deduplicate ignoring case. Include DataScience for related subjects and avoid automatically attaching it to Data Engineering.
2. Maintain a distinct, descriptive search title, page-specific summary, natural keyword phrases, heading, language, canonical HTTPS URL, robots policy and internal links. Give each Go Further page a recognisable topic. Keep keyword phrases separate from hashtags. Never invent publication dates, ratings, authors, credentials or social handles. Use verified authorship and actual publication and modification dates when available. Derive counts from the catalogue.
3. Render a complete head in the initial HTML. Keep the canonical, share URL, og:url, sitemap and JSON-LD URLs identical. Include Open Graph title, description, type, site, locale, article section and tags, absolute image URL, MIME type, dimensions and descriptive alt text. Supply matching large-image X/Twitter metadata. Use accurate WebPage, Article, LearningResource, ImageObject and BreadcrumbList structured data consistent with visible content. Expose a real heading, visible text, accessible image descriptions and crawlable links. Include canonical pages in the sitemap. Avoid duplicate theme metadata, fragment-only URLs and client-only replacements.
4. Use share_lesson in infographics.json for both social formats. Every topic, including Further Reading, needs a self-contained takeaway. Reflect the full main graphic using as many clear distinctions as the subject needs. Fulfil every promise in the headline. Use a compact original logo. Omit links, calls to visit, navigation labels and cropped panels. Keep text legible in both formats. Check actual text bounds, maths, contrast, whitespace and readability at feed scale. Keep full diagrams available separately.
5. Regenerate the offline catalogue, head fragments, sitemap and preview gallery. Run python metadata_release.py in the extracted Atlas root. Review the rendered result and resolve warnings. Confirm the deployment asset base before publishing. On the deployed build check actual HTML responses, image availability, redirects, canonical links, crawl permissions, structured data and social previews. Report local checks separately from live verification.

## Blog categories and search topics

Use blog_category for the blog category filter. Choose one established discipline per page. Group Python, SQL, Git and Data Publishing & CMS Integration under Tools. Keep Data Atlas as the overview’s catalogue category. Excluded pages never contribute to blog filters. Use seo.keywords for topic filters. Never turn hashtags, tools mentioned in passing, examples or names from resource lists into categories.

Choose the specific subject a reader comes to learn as seo.primary_topic and the first seo.keywords entry. Include additional phrases only for substantial co-topics. Most pages need one to three. Test each phrase by asking whether a reader searching for that topic would learn it here. Avoid quotas, redundant variants and keyword stuffing. Keep JSON-LD keywords and Open Graph article tags in sync. Preserve the separate social hashtag rules.

For Further Reading, always render heading.title in the disclosure and use SEO titles only as metadata. For Further Reading, always render heading.title in the disclosure and use SEO titles only as metadata. For each standalone canonical topic, use metadata/heads/{id}.html in the initial document head and metadata/introductions/{id}.html as its visible heading and lead before the infographic. Alternatively render seo.h1 and seo.description directly with HTML escaping. Replace any duplicate heading or lead. Keep the topic explanation as visible HTML. Link to canonical topics with descriptive anchor text using real href links. Use accurate image descriptions. Avoid meta keywords tags. The combined Atlas keeps its own heading hierarchy. Verify rendered pages after publishing.

Keep PDF filenames stable across releases. Use Data_Atlas_Print.pdf as the only PDF in the Atlas archive. Keep review PDFs outside the ZIP. Preserve the shared studio example across the Data Analysis / Business Analytics topics.

## Examples, labels and chapter boundaries

Always show the general formula before the values it produces, including in tables and charts. Give the formula greater visual weight than the numerical substitution. Use meaningful terms, an equals sign and a centred dot for multiplication. Distinguish quantities with different definitions. Never frame an explained exclusion as an unresolved discrepancy.
Introduce a fictional example once in ordinary language. State what is sold, counted or measured. Keep each graphic independently understandable through meaningful titles, units and period labels. Omit repeated context badges, generic example labels and slash-separated captions that add no information. Use the same records across the graphics, notes, tools, code and print edition where the topic allows. Label forecasts and assumptions where they affect the interpretation.
Keep BI focused on reusable definitions, reporting dates, report delivery, permissions and verification. Give diagnosis, explanations and decisions between business options to Data Analysis / Business Analytics. Use a link when the reader crosses that boundary. Keep review PDFs out of the archive and use stable PDF filenames.

## Disciplines before methods

Use chapters in catalogue order. Print navigation_group once per group in the sidebar. On the Data Disciplines map, link orientation IDs to their introductions in sequence. Render method_links below the explanation on a subject and its share page. Resolve each target to its existing topic and show its application. Keep these links specific to the discipline. Preserve subject IDs and deep links.
Open data-preparation on data_sources_preparation_exploration. Follow lesson_groups in order. Repeat exploration after corrections. Keep tool applications short and put detailed procedures in examples.

## Overview before detail

Preserve the conceptual overview at the start of every chapter and major subject. Show the main questions, how the concepts relate and where they lead. Link to the detailed topics. Use a shared example to illustrate the overview only where it helps explain those relationships. Never replace a broad overview with a single worked case for the sake of consistency. Compare the scope and links with the previous overview before release.

## Chapter and subgroup overviews

Use a dedicated landing page only where the catalogue provides one. Otherwise show a compact heading and direct links. Retain the original deep links. For Tools and its groups, render the graphic before intro, exercise, topic links and tool tables. Where the illustration already contains the full explanation summary with no paragraphs, avoid repeating it below. Read learning_path and orientation from the catalogue.

## Introduce the concept before the example

Begin every overview and topic with a short statement describing the subject and the relationship being taught. Introduce an example or a question only after that explanation. Keep the closing message focused on the concept. Include a calculation only when it explains that concept, and define the quantities before substituting values. Apply this reading order to desktop, mobile, shared graphics and print.

### Statistical notation
- Introduce the quantity by name before its symbol. Distinguish the observed sample, sample size n, sample mean x̄, sample variance s² and sample standard deviation s. Use population size N, population mean μ, population variance σ² and population standard deviation σ for a finite population.
- Present the general formula first, with more visual emphasis than the substitution. Show how totals arise from observations or a labelled table. State the denominator and distinguish known parameters from estimates.
- For ordered observations show both median rules. Use the middle value for an odd count and the mean of the two middle values for an even count. Keep the original pair order for covariance and regression.

## Preview assets and topic links

Use open_graph.image_url for 1200 × 630 social images and pinterest.image_url for 1000 × 1500 Pins. Rebuild with python render_share.py from the package root after updating share_lesson and corresponding alt text, then run metadata_release.py. Preserve the existing png/ paths. Use pinterest.url as the destination and pinterest.image_alt as the image description.

Use the page IDs in hotspots to resolve local anchors against the full catalogue. Render each orientation's own hotspots. Expand a targeted Go Further disclosure before scrolling to it. Show youtube[].channel beside the platform when available. Render gap.topics[].readings per topic, including its provider. Keep model checkpoints separate from dialogue frameworks and distinguish reactive notebooks from language models.

## Reader and site integration · v223

Use the revised index.html and infographics.json as the reference for the hosted reader. Regenerate atlas-offline.js from the same JSON. Keep the existing route for every topic, project step and topic. Map old links to the stable ID after regrouping topics. Preserve the BI and DS/ML demos, public study and their menu integration.

- Render the concept, its explanatory text and then the visible example. Keep case-specific reading hints with their example. Support an explanation containing only a summary. Put the calculation, the meaning of its result or the next check beneath the figure it describes.
- Render next_step and gap.continue, including starting_points. Search visible titles, diagram_terms, explanations, tools and topic names. Display a direct card result with its path. Keep the original URL when navigating through the host shell. Follow explicit navigation by focusing the destination and preserve focus during scrolling. Let Escape return from the mobile search panel to the menu button.
- Match hotspot centres to the artwork. Use the actual layout dimensions to make touch regions at least 24 CSS pixels per side without overlaps. Keep text alternatives, visible focus, chart scroll cues and the explanation, code and next-step jumps. Recheck all positions when the orientation changes. Keep the controls compact at 320, 375 and 1366 pixels.
- Give every example its own closed Setup when preparation is needed. A learner can edit or reset a single example independently. Present a shared documentation URL only once per topic. Retain specific help for each function. Show the tool name in the accessible name of its overview link and keep a direct route back to directory filters.
- Render the chart_data table, clinic_actions controls, model_check example, stack_comparison.toggle and topic mini_plot fields with the topic as demonstrated in the packaged reader. Keep one visible result per action. Introduce controls only where the underlying activity changes the result.
- Validate one source, label, unit, date, sample, and denominator at a time across text, code, graphics and their downloads. Follow the same records into the connected topic. Separate an illustrative result from a distinct code run. Rebuild print, social artwork and generated metadata from their sources and compare the affected pages at both orientations.

### Shared workflow and topic detail

- Data Disciplines in action owns the map. Render the nine ordered workflow_map.stage_definitions as links with text alternatives. The source is data_disciplines. Each orientation has its own percentage hotspots. Never crop an old data science figure to make a workflow. Show the common workflow separately from the eight applied project steps, which refer to its one-based stage numbers in workflow_stages.
- Resolve contextual_workflow stages against the shared definitions. Leave the two overview maps intact.
- Preserve the full explanation in both orientations. A change in scale, touch targets or reading length must preserve the separate distributions, intermediate calculations, assumptions, comparators and notation. Compare against the previous original before publication. For long illustrations use `figure_sections` with the corresponding landscape and portrait offsets. In the print edition, divide a long illustration at a panel boundary across existing continuation pages when that improves legibility.
- Keep the demo method, map measure and model topic linked to the closest Atlas topic. Use the production canonical URL on Data-Science.lu and local reader anchors in an extracted package. Open topics in a separate tab and keep the demo mounted. Test a return with the same municipality, year, metric and model. Verify the reciprocal links in the reader, including direct routes to a notebook exercise or DS/ML analysis.
- In both demos show the method heading once, the source and result controls, a short verification line if useful, and the figures. Put full technical detail into the guide or the relevant setup section. Avoid report cover banners and duplicated introductory paragraphs. Preserve the data, calculations, source files, outputs and the public study's own layout. Check first-viewport data, keyboard access and horizontal fit for all ten views at desktop and both phone widths. Follow `Demo-Luxembourg-Population/SITEBUILDER.md` when integrating the reports.

## Sitebuilder brief

Generate one static HTML page per Atlas record from `infographics.json`. Use the website’s existing build system. Keep the offline viewer, the current long-form Atlas and all existing bookmarks working. Do not publish, add dependencies or change hosting as part of this handoff.

Each Share button must use the record belonging to its own section, even when the reader arrived without a fragment or scrolled from a different section. Keep the preview, post text and hashtags independently editable. Never post automatically.

### 1. Resolve all catalogue records

Read `root_pages`, then each chapter's `landing_page`. For ordinary chapters append `infographics` and `further`. For Statistics, Data Visualization, Data Engineering and Machine Learning, use chapter → category → topic. Each category starts with its landing_page followed by its infographics. Append the chapter further once after all groups. Keep descriptive_statistics as a topic. For Tools append each group's `landing_page`, `infographics` and `further`, then the chapter's `other_tools`. Do not treat aliases, chapter containers or extra placements as new pages.

```js
function atlasPages(atlas) {
  return [...atlas.root_pages, ...atlas.chapters.flatMap(c => [
    c.landing_page,
    ...(c.groups
      ? [...c.groups.flatMap(g => [g.landing_page, ...g.infographics, g.further].filter(Boolean)), c.other_tools || c.further]
      : [...c.infographics, c.further])
  ])].filter(Boolean);
}
```

### 2. Give every shared page a real URL

The proposed route for Data Analytics is [https://www.data-science.lu/data-atlas/data_analytics_introduction/](https://www.data-science.lu/data-atlas/data_analytics_introduction/). This is a build target. Do not enable the new buttons until the routes exist. If the website already has equivalent permanent pages, map the records to those URLs consistently instead of publishing duplicates.

On GitHub Pages write `data-atlas/<id>/index.html` to the final published output, after any Quarto cleaning step. Return HTTP 200 with the topic's own head and visible content. Include a normal link back to `/data-atlas.html#<id>`. For example, render the topic title, first graphic and explanation, or the introduction or study subjects for text pages. Include the canonical page in the sitemap and link to it from the site.

Keep the existing hash links for navigating the long page. HTTP requests omit the fragment, so a crawler cannot distinguish two sections sharing that URL. Avoid redirecting the generated page to the long page or depending on JavaScript to replace its metadata.

### 3. Render the head at build time

Use the following plain JavaScript as a reference or translate it into your templates. Pass the absolute public URL of the actual deployed JSON file as `catalogURL`. This is the base for image paths, which can differ from the page directory. Use one canonical tag and one set of preview tags, replacing any theme defaults. Escape attribute values once.

```js
function pageURL(page, origin) {
  return new URL(page.share.url_path, origin).href;
}
function atlasHead(page, origin, catalogURL) {
  const og = page.open_graph;
  const url = pageURL(page, origin);
  const image = new URL(og.image_path, catalogURL).href;
  const escape = value => String(value).replace(/[&<>"']/g, c =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
  const tag = (key, value, attr = "property") =>
    `<meta ${attr}="${key}" content="${escape(value)}">`;
  return [
    `<title>${escape(page.seo.title)}</title>`,
    tag("description", page.seo.description, "name"),
    tag("robots", page.seo.robots, "name"),
    `<link rel="canonical" href="${escape(url)}">`,
    tag("og:url", url), tag("og:type", og.type),
    tag("og:site_name", og.site_name), tag("og:locale", og.locale),
    tag("og:title", og.title), tag("og:description", og.description),
    tag("og:image", image), tag("og:image:type", og.image_type),
    tag("og:image:width", og.image_width), tag("og:image:height", og.image_height),
    tag("og:image:alt", og.image_alt), tag("article:section", og.section),
    ...page.seo.keywords.map(k => tag("article:tag", k)),
    tag("twitter:card", "summary_large_image", "name"),
    tag("twitter:title", og.title, "name"),
    tag("twitter:description", og.description, "name"),
    tag("twitter:image", image, "name"),
    tag("twitter:image:alt", og.image_alt, "name"),
    '<script type="application/ld+json">' + JSON.stringify(page.seo.json_ld).replaceAll("<", "\\u003c") + "</script>"
  ].join("\n");
}
```

Use `seo.keywords` for search, topic filters and article tags. They are phrases, distinct from hashtags. Use the main topic term naturally in the caption. Keep the full keyword list separate. Set the document language to English. Do not invent dates, authors or social accounts.

Use each record’s `open_graph.image_path` for both Open Graph and Twitter cards. All page previews ship in `png/` at 1200 × 630 pixels. For example, `png/data_analytics_introduction_social.png` is the preview and `png/data_analytics_introduction.png` remains the download. Deploy the entire directory alongside the catalogue. Resolve the supplied path against the public catalogue URL and serve the file over HTTPS without cookies. The 18 text-only pages have their own title cards. Keep download buttons tied to `png_path` and `share_path`.

### 4. Preserve direct sharing

Follow the v246 shared menu rules above in the host’s atlas-share.js. Use share.text for the initial Atlas caption and sharing.text for demos and studies. The common draft controls the outgoing text. Keep platforms data internal. Match the destination's supported fields. Use URLSearchParams to encode raw text once. Keep the public link separate if the destination accepts it separately. Preserve the correct Pinterest media and native share payload. Show the editable caption and English tags only once in the collapsed details. Do not duplicate the preview as a row of copy actions.

### 5. Acceptance checks

1. Confirm 209 distinct canonical Atlas IDs and routes in v246. Test the retired address separately. Verify all corresponding HTML outputs, canonical URLs, titles, descriptions, article tags and image files. Test the raw response with scripts disabled.
2. Share Data Analytics and Linear Regression from the same long page after scrolling. Confirm different URLs, images and captions. Check a Tools introduction and a Further Reading record as well.
3. Test captions containing an ampersand, apostrophes, accented text and hashtags. Check the URL once and each supported hashtag once in the outgoing request. Test denied clipboard access and a cancelled native share.
4. After deployment, inspect both public URLs with [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) and [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/). Reinspect after changes because previews can be cached. Verify the actual crop, title and destination. Platforms decide which fields to display.
5. Preserve existing file paths, offline navigation and version-free routes. Never silently fall back to a shared Atlas URL when a topic route is missing. Keep the old navigation link until that route passes checks.

### Reference documentation

[Open Graph](https://ogp.me/) · [URI fragments](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment) · [LinkedIn Share Plugin](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/plugins/share-plugin) · [Telegram sharing](https://core.telegram.org/widgets/share) · [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)

## Deployment handoff

The supplied metadata/heads/<id>.html files are head fragments for the existing Quarto templates. Include exactly one per canonical page at build time or use the equivalent helper above. Keep these fragments outside the public output as standalone documents. Use lang="en-GB" on the HTML element. Render the breadcrumb trail visibly from the JSON-LD itemListElement and provide a descriptive alternative for each graphic. The default public asset location is https://www.data-science.lu/data-atlas/ with png/ directly beneath it. If the catalogue lives elsewhere, change sharing.asset_base_url, regenerate all corresponding image URLs and JSON-LD, and rebuild before deploying. Merge metadata/sitemap-atlas.xml into the site sitemap or reference it from the site sitemap index after checking the routes. Never replace the whole site's robots.txt or sitemap. Exclude the audit gallery from indexing. No deployment is performed by the metadata build.

## Data Analytics navigation

Render the Data Analytics introduction as a single page. A chapter can omit further and formula_summary. Guard both before rendering. Use the chapter order and topic paths in infographics.json. Keep the existing topic and redirect /data-atlas/data-analytics-further/ to /data-atlas/data-analysis-further/. Resolve the matching fragment through page_aliases. Keep the existing public URLs for the two relocated topics. Resolve old SVG paths through redirects. Publish the updated metadata and sitemap with the artwork.

## Reader and pagebuilder integration · v232

Deploy infographics.json, atlas-offline.js, all reader HTML, CSS and JavaScript files, the original graphics directories, worked-examples/, metadata/, png/, sharing-artwork/, sharable-infographs/ and the print edition together. Use the packaged reader as the implementation reference. Keep canonical IDs and previously shared anchors stable. Regenerate the offline catalogue from infographics.json. Only the catalogue is edited as source.

1. Render heading, path or portrait.path and explanation (or intro for a technology landing page). Use each figure’s own dimensions and hotspots. Preserve both overview maps and use contextual rows elsewhere.
2. Render worked_example when present as an open section in normal page flow. Include its name, optional path or portrait.path, map_links, hotspots and explanation. Use its figure_sections for direct figure jumps. Some entries have prose only. Place the case-specific project stages, applications, demonstrations, mini-plots and controls with the relevant example. For a Further Reading topic render body first and worked_example as an italic paragraph.
3. Display `example_groups` in catalogue order as siblings. Use `example-groups.js` for both readers. Show project Python, SQL and plots followed by additional Python, SQL and plots. Use the other technology sections independently. Skip empty groups. Keep each label, project role and original example index. Open only the chosen technology or linked exercise. Setup stays closed until requested.
4. Keep registration IDs, setup, downloads, highlighted source and interpretations with their original exercise. For each of the 36 project targets, expand its own section and focus the correct exercise. Link back to its stage. Present eight keyboard-accessible stage selectors and the active stage’s links. Preserve direct chapter links, native Back and Forward navigation, and the links between Atlas, demos and study.
5. Check every opening and every takeaway in the reading order. Test desktop and phone layouts, side-by-side previews, generated metadata, complete downloads and print. Verify that changing the viewport keeps the same subject, and that diagrams, example titles, table headers, formulas and touch targets remain legible. Include a chapter-level change list and paired visual review outside the release archive.

## Rendering code examples and diagrams

Display examples[].guide, when present, as escaped prose directly below the example title and above Setup. Keep interpretation after the code. Copy and run setup plus code only. Follow browser_runnable and show local installation requirements once. Serve local NPZ data as binary and stage it at the exact required_files path. Never expose a model download as a browser Run action.

Use the SVG viewBox and preserve embedded font sizes and transforms. Cap the portrait figure at 28rem and the landscape figure at 68rem. Use clamp(1.4rem, 2.6vw, 1.75rem) for the topic title. Keep short diagrams at the same width as detailed diagrams. Avoid automatic font enlargement on sparse panels.

## Rendering tool comparisons

If tools.comparison is present, show tools.intro once, then the optional tools.check. Use columns Tool, comparison[0], comparison[1] and comparison[2] or Licence. Rows use the catalogue name and URL, item.application, item.choose_when and item.availability or the catalogue licence. Use item.feature_group for licence filters where present. Hide generic tool descriptions in this view and retain column labels on mobile. Use the same values for print. Keep the existing layout for other sections.

## Applied project navigation and data

Read applied_project in infographics.json. The overview field identifies the lifecycle topic. Render stages and their examples in catalogue order. Within each applied_project stage, group examples by subject in first-appearance order. Render one linked topic heading per subject using the topic name and canonical URL. Under it, indent each example and link to that URL plus # followed by its existing example ID. Open the correct code section on click, reload and browser history navigation. Keep the original flat sequence for Previous, Next and Restart. Test all eight stages, 34 topic headings and 36 examples on desktop and mobile. Resolve each subject and its examples[].id to the existing code block. Link to the exact example, expand its Python or plotting section and retain the fragment for refresh and browser history. Provide Previous example, View complete lifecycle and Next example on each block. Close the loop from the last example to the first question. Show a link above each participating topic's code. See index.html for the working standalone implementation. For a routed website use the topic canonical path plus the example fragment. Avoid duplicating code or inventing a second project manifest.

Publish sample_data/luxembourg_population.csv as supplied. Keep area codes as strings and retain blank observations. Use this file by default and put the official source URL in a Python comment. The optional XML comparison uses sample_data/lustat_population.xml. Stage required_files at the specified relative paths for browser Run. No live requests during the demo. When updating the snapshot, check boundaries, chronology, revisions, plots, forecast scores, examples and the print edition together.

Keep Further Reading method-led. Place Monte Carlo simulation and linear programming in Data Science Further Reading. Render videos, readings and courses for each topic with the same resources component used elsewhere. Do not generate separate graphics for individual supplementary topics.

## Publishing updates from v178

Use the project name inside its example only. Preserve the 36-step reference notebook and its data under Demo-Luxembourg-Population/lifecycle/. Keep the BI report source and HTML in the parent folder. Resolve project_files from the lifecycle page. Reconcile all figures with the saved snapshot. Verify the business page offline. Explain capabilities and limitations before collapsed tool lists. Keep tool introductions independent of the worked case unless the case is necessary. Distinguish build-time generation, browser JavaScript and services needed at request time. Mention both Wagtail and django CMS in the CMS comparison. Lead with labelled charts of measured browser times and stored size in the web and print versions. Use benchmark.charts for the SVG paths and storage_rows for decimal MB. Preserve accessible exact values under a disclosure. Rebuild all charts and the vertical version if the measured data change.

## Demo delivery
Keep Luxembourg Population sources, prepared data, runtime assets and rendered examples in Demo-Luxembourg-Population. Use action-based names. Pair source and results in all five modes. Switch panes with the divider on narrow screens. Include direct canonical Atlas topic URLs on every example. Serve explore.html over static HTTPS. Never require a live notebook kernel, API or remote map service to read the published demo. Keep both diagram orientations and offline mirrors aligned with the architecture field in infographics.json. Check municipal identifiers, yearly totals, shared filters and drill-through before packaging. The change review covers only pages changed since the immediately preceding release.

## Diagram labels and navigation
Use Django as the compact label in diagrams only. Use django CMS for the product and its official link. Explain static delivery and live service before the first colour-coded figure. Keep numbered paths visually distinct and arrows clear of every box. Use descriptive underlined topic links without standalone arrow glyphs. Keep each demo linked from the lifecycle and publishing overviews, with the return links visible before scrolling.

Preserve the existing interactive Python and SQLite runners, including their WebAssembly dependencies. Restrict only the new DuckDB engine, worker, client and Parquet extension to explicit Run SQL actions in the DuckDB topic or explore.html and explicit local runs in benchmark.html. Keep the JavaScript view functional before and during download and after an error. Publish the entire demo folder without executing the engine at build time. Test cold load, cache reuse, SQL failure and unchanged filters. Refresh the published national snapshot when updating the dataset.

## Layout review and query comparisons

Keep the searchable chapter and group menu in compare.html. Retain layout calibration, review flags and original SVG styles. Show standalone SVG, social PNG and Pinterest PNG. Keep the full PNG as an alternate file link beside the SVG without duplicating the preview. For pages without diagrams show available shareable images. Verify desktop, mobile, offline and hosted views. In the performance lab distinguish the real population test from synthetic scaling. Check equivalent outputs and separate startup and preparation from measured query costs.

Keep the compact demo header and put context below the panes. Omit a second host page title and introductory block above the iframe.

## Demo teaching and publishing rules · v185

- Lead technical demo banners with the methods demonstrated. Keep the summary short and declarative. Explain the common input and the workflow in the expanded panel. Reserve analytical questions for the relevant exercise or result. Apply this to all public and compatibility routes. Describe each mode’s distinctive purpose. Preserve five hash routes. Render the focused notebooks with saved cell outputs and visible Python. The complete eight-stage reference remains in lifecycle/. Keep present.qmd as the Quarto implementation source. Keep the notebook full width and pair the report with its source.
- Show a visible action button per analytical example, never a source dropdown. Keep report filters. Teach the actual commented calculations and queries. Keep the actual Quarto source available. Exclude template HTML, CSS, packaging and maintenance scripts from dashboard topic controls. Label equivalent examples explicitly. Keep the two offline builds and source/lessons.js synchronised.
- Before optional DuckDB activation explain the download, unchanged figures, different code and extra comparison. Keep JSON calculations available without SQL. Mark preview versus running SQL, preserve selections when switching and test failure, cache reuse, SQL totals and the 12 canton winners. Only the SQL version implements the extra comparison here. JavaScript could implement it too.
- After the results compare all five modes on initial transfer, browser work and larger workloads. Distinguish the demo’s complete local copies from production partitioning and server queries. Link the benchmark with its limitations. Give each Atlas link a purpose and keep SITEBUILDER.md and README.md consistent with the shipped demo.
- List the separate load test and simulated publishing files as directly accessible examples outside project navigation.

## Luxembourg Population · v186

1. Replace the Atlas catalogue, viewer, metadata, graphics, sample_data and Demo-Luxembourg-Population together. Keep the existing five demo modes. Generate the offline copy from infographics.json.
2. Group examples as documented under Reader and pagebuilder integration. Preserve source indices for copying and execution. Show each result once in its output panel. Follow the compact chart checks above.
3. Build Previous, Next and lifecycle links only for the 36 example IDs in applied_project, in their eight-stage order. Topic headings open topics. Example links open the right disclosure and focus the snippet. Never infer membership from a technology or dataset name.
4. Use other datasets whenever they illustrate an important technique. Explain a necessary change of input briefly in additional_context. Present each group directly and keep the simulated visit benchmark separate from project navigation.
5. Serve sample_data/population_annual.csv, population.sqlite and population.sql together. Use the database indicated by each SQLite example. Run the separate DuckDB read_parquet example only with DuckDB. Reconcile Python, plots, SQL and dashboards to the saved STATEC snapshot across all years. Keep the public source link and use the local copy by default.
6. Link Hyparquet to https://github.com/hyparam/hyparquet and place the smaller internal overview link below it using publishing-further--hyparquet. Hyparquet reads Parquet in JavaScript. Keep the shared dashboard filters independent of the optional DuckDB-Wasm SQL engine. Serve the browser snippet from the Atlas root or resolve its relative URLs against that root.

## Chapter and example hierarchy · v187

1. Use the existing navy #153952 title with its turquoise #23b6ad left edge once per chapter. Keep the chapter contents together and leave a larger gap before the next chapter. Reserve that full-width treatment for chapter starts.
2. Use pale blue #dcebf3 with dark text for table and code headings. Keep syntax highlighting on the code itself. Give subsections smaller headings. Retain the distinct colours that identify parallel methods, series or interactive controls.
3. Draw conclusions and interpretation panels on pale mint #e7f3f1 with dark #164454 text, thin #bedbd7 border and normal body weight. Link only explicit labels and controls. In Data Mining, show associations, groups and anomalies before any particular search algorithm. Keep validation under Related.
4. Give each concept a plain definition and a diagram of its mechanism. Keep general explanations upright and use smaller italic text for worked illustrations. When presenting alternatives, state the condition that makes each relevant. Use the same order in portrait.
5. Keep lesson_context with its example. When embedded_in_svg is true, the context is already present in both figures. Avoid duplicating it or placing it in the main concept. Expose it once to assistive technology through the accessible summary. Preserve the catalogue dimensions and percentage hotspots. Rebuild downloadable SVGs, full PNGs and print assets together.

## Static demo source and runtime · v188

1. Replace Demo-Luxembourg-Population as a unit. Remove the old vendor/duckdb-mvp.wasm and source/reshape.sql from deployment. Keep the matching Parquet extension under vendor/extensions. Keep the client, worker, licences, engine.json and the versioned engine-*.bin. Serve the packed bytes unchanged without a Content-Encoding header for the original gzip payload. Do not fetch the runtime until the visitor activates SQL or starts the benchmark. If gzip stream decoding is unavailable, keep the JavaScript map and saved benchmark available.
2. Embed index.html once. Remove any host-injected source tabs, Run button, editor, Open full page link or fullscreen control. Use the packaged divider arrows. The package owns syntax highlighting, file buttons, the right-aligned Run beside Save code, reset and the result preview. Keep this separate from the Atlas Python and SQLite runners.
3. Preserve same-origin access between index.html and explore.html. Serve JavaScript modules with their proper MIME type. Keep static iframe scripts, downloads and workers available. The edited JavaScript runs in its own sandboxed frame with scripts only and a short-lived blob worker. Never grant that inner scratch frame same-origin access. The SQL runner accepts only names of the active queries (three for BI or four for DS/ML). Do not submit SQL from the page to a server.
4. Keep local.js, calculate.js, explore.js and query.js together. The .sql tabs show generated queries that follow the current filters. Save code exports a snapshot. No static rank.sql, trend.sql or leaders.sql files need to be deployed. Verify activation, 12 leaders, returning to JavaScript, and preserved filters. Test the map on HTTP or HTTPS.
5. Use the coordinated build in README.md for report and notebook changes. Run python -B build-source.py for an isolated source preview refresh. Preserve source/lessons.js and source/rows.js.
6. Keep pack-engine.py for upgrades. Run python pack-engine.py /path/to/duckdb-mvp.wasm with the matching version outside the published tree. Verify the manifest, remove obsolete engine payloads, and deploy only the new compressed engine with its matching client, worker and extension. Do not ignore all .wasm files.

Keep the short purpose below each map filename. The three .sql buttons show generated queries for the ranking, annual trend and canton leaders. Keep the notebook full width.

## Reading views · v190

Use one notebook pane. Pair only the Quarto report with its source. Serve both frames from the same origin for linked navigation.

Use blog.html at the Atlas root as the reference for the host blog list. Read blog_policy.card and editorial.blog_excerpt from infographics.json. Show a linked title, one sentence and a quiet category line with the visible sitemap date when available. Display zero keyword chips, hashtags, status badges or images on the list. Omit the language and date disclaimer. Use only the selected articles. Apply editorial.blog_status before counts, filtering and pagination. Keep excluded items in the Atlas. Preserve original dates and full article links. Do not create a second blog catalogue.

### Blog eligibility and search

Include every infographic that teaches its subject independently. No fixed count. Preserve historic dates when restoring entries. Never fall back to change_type for eligibility. Choose SEO phrases by relevance to the specific topic. Keep a secondary term only if the page teaches it and it helps readers find the topic. Remove broad labels, repeated variants, incidental mentions and instructional headings from keyword lists. Keep the existing sharing hashtag lists and platform settings unchanged. Keep both keywords and hashtags off blog cards. Keep search of Atlas topic bodies independent of blog selection.

## Teaching order in the BI and DS/ML notebooks

Open each notebook with its question, sources and setup. Keep the introduction, first calculation and all teaching Python visible. Keep incidental preparation available in a closed Setup in the saved page and embedded demo. Retain the complete independent code cell in the live notebook. Explain each calculation in preceding Markdown. Identify the inputs, units, denominator or comparison period and what the result will tell the reader. Show runnable code, then its actual output. Interpret results after they appear. Split unrelated calculations into separate cells. Preserve the chronological separation of training, validation and testing.

Only include a dashboard when the notebook can generate it from the calculated data. Place it in the final code cell after the static maps. Its saved HTML equivalent must occupy the final output position. Never insert a report before an input, collapse the introduction or move the dashboard to the top when embedding the notebook. The other four methods may open with their interactive comparisons. Keep a portable HTML fallback for notebook viewers that disable interactive output.

Explain new dependencies where readers first encounter them. Distinguish the in-memory layout (Apache Arrow), Python library (PyArrow) and stored format (Parquet). Connect the concept to a small, verifiable example. Keep the same identifiers, types, units and values in all artwork and examples. Link both ways between the topic, relevant chapters, tools, Further Reading topics and notebook exercises. Preserve topic ownership when adding `related_lessons`. Use a tool’s `lesson_id` for a full topic and `overview_id` for a Further Reading topic. Render the primary demo and any `population_demo_links` in the packaged and hosted readers.

Build live content from `Demo-Luxembourg-Population/stage-jupyterlite.py`. Update the input list whenever a notebook dependency changes. Compare staged inputs with the actual served content. BI imports PyArrow before pandas and round-trips buffered Parquet bytes, checking values, types and codes. Keep PyArrow out of global preloads. DS/ML validates JSON in JupyterLite and writes both JSON and Parquet on desktop. Test DS/ML in its own clean session without first running BI. Clear outputs, run both notebooks to the final dashboard in JupyterLite, then exercise the controls and check the exported files. Retain the local desktop checks. Record the runtime and distinguish a local mirror from the deployed site. Update SITEBUILDER.md with staging, cache, migration and host acceptance steps whenever the distribution changes. Protect saved visitor work.

Keep the BI notebook, DS/ML source, generated notebooks, publisher, saved HTML, dashboard helper and deployment instructions in sync. Rebuild with the procedure in the demo README. Preserve numbered exercise links. Run each notebook with clean state in its own directory, check the exported tables and verify the last output using its own controls. Run verify-population.py and test all five methods in both demos, including direct loads, reloads, mobile navigation, shared filters and DuckDB activation. Check the first and last screens in the browser. Report live-host testing separately from local checks.

## Population demonstrations and Studies · v213

Use the menu labels and deployment contract in `Demo-Luxembourg-Population/SITEBUILDER.md`. The pagebuilder owns the site navigation. Preserve the existing BI route and compatibility redirect. Use the BI and DS/ML workflows under Demo and the independent Luxembourg Population article under Studies. Never use a technical demo as the default share destination for the article.

- The catalogue holds BI in `applied_project.demo_page`, DS/ML in `demo_pages` and public articles in `study_pages`. Keep the old 36-step lifecycle and its full notebook under `lifecycle/` as the Atlas reference. Each technical demo has its own focused notebook, report and three dashboards. Record the steps, targets and relevant topics in `workflow`. Resolve `population_demo.page_id` and `settings` back to the corresponding workflow. Check both directions after any topic rename.
- Keep the compact report in all ten saved views. Rebuild ds/density_analysis.py after the original model exports. Use artwork/render.py for all six population cards. Check study tables and municipal selection at widths from 320 px up.
- Calculate density with DF_X010 and DF_X021, validate independently against DF_X020 and keep ACT polygons for maps. Run density.py before publication and publish-density.py after rebuilding the reports. Follow the population README for merger mappings and release checks.
- BI reconciles and publishes the 100 municipal histories in `data/rows.json` and `data/population.parquet`. Keep municipality codes as text. DS/ML reads that handoff and never requires a prior visitor session. Fit in Python and make the predictions and profiles available to all presentations. Compare scores on identical cases, periods and units. Treat validation, test and illustrative projections separately. Check every ranking, test year, threshold and profile across technologies. Keep saved views usable offline.
- Keep JupyterLite optional and user-initiated. Show saved cells and results first. Preserve native notebook saving and export. Use Pyodide directly in Atlas snippets. Check each notebook in a clean browser with the original relative input paths before claiming browser compatibility. Keep Python, Quarto and generated previews in sync. Preserve labelled source buttons, the split controls and editable JavaScript previews. Keep DuckDB optional on both routes.
- Publish a study as a self-contained narrative for a general audience. Lead with the finding and reference dates, give meaningful comparisons and a practical local lookup, and identify sources and uncertainties. Limit technical content to a short method note and links back to Demo. Keep the study free of teaching code, model experiments, platform comparisons and benchmarks. Only add an interaction if it answers an analytical question. Recheck all headline numbers, local claims and chart labels against the snapshot.
- Use one Share action per context. Keep shareable query settings, active modes and allowed layout state. Do not copy notebook contents, code edits or storage. Keep distinct social and Pinterest artwork, canonical URLs, accessible descriptions and destination text for each demo and study. Verify the reloaded link, delivery under static hosting and file previews. Read `README.md` in the demonstration folder for rebuild order.

## Writing JavaScript for analysis

Readers should be able to follow the calculation without taking a JavaScript course. Use descriptive names, named functions and short loops. Separate filtering, calculation and ranking. Explain the reason for each analytical step, especially which rows count and why. Use an explicit copy such as `Object.assign({}, row, metrics)` when enriching a record. Avoid spread syntax, nested callbacks, chained transformations and nested conditional expressions in teaching examples.

Keep displayed code and executable code together. Rebuild generated views, test Run with an edit, and check totals, rankings and filters against the previous version. Leave third-party bundles intact.

## Sharing checklist for every demo

Even a single-mode demo needs its own sharing images, alt text and destination copy in `infographics.json`. Use `applied_project.demo_page.sharing.platforms` for BI, `demo_pages[].sharing.platforms` for DS/ML and `study_pages[].sharing.platforms` for public articles. Match all chapter `share.platforms` destinations and their fields. Replace sample metadata before publication.

Pass `platforms` through the standard Share menu. Start with sharing.text and sharing.preferred_hashtags. Supply one optional caption and one optional hashtag field in collapsed Details. Omit the platform selector and per-platform editors. Apply shared changes and deliberate clearing to every supported destination. Keep the platform metadata internal. Use one Threads topic and the portrait for Pinterest. Keep one direct action per platform. Copy link stays URL-only. Avoid supplementary copy, paste, post-type or attachment buttons. Do not change the clipboard when opening a platform. Preserve the active report, layout and filters in the URL. Exclude edits, notebook contents and browser storage. Test a reopened link and run `python metadata_release.py` from the Atlas root before release.

## Editorial and code checks for every release

- Read each landscape graphic and Pin in isolation. Can a reader answer the headline, explain the evidence and name a useful next question without opening the Atlas? Replace vague slogans, arrow labels and unexplained numbers. Show an example, comparison or diagram that teaches the central idea. Give units, period, denominator and source as relevant. Mark illustrative data clearly. Separate observed results from forecasts and causal claims. State a conclusion and its limits in plain language.
- Check every chapter and Further Reading topic against its source. Use Luxembourg Population across compatible examples. Keep specialist scenarios separate. Lead with the technical objective and distinguish the business decision. Use dark navy for chapter headings and a light background for conclusions.
- Update `share_lesson`, both image descriptions and platform copy together. Rebuild with `python render_share.py` and then `python metadata_release.py`. Check both formats at feed size for legibility and clipping. Reject graphics that need a caption to make sense. Automated checks cannot judge the argument.
- Write teaching examples in Python, SQL and JavaScript for readers learning analytics. Prefer explicit steps, descriptive names and short comments about why each transformation matters. Explain filters, row grain, joins and denominators. Keep setup separate. Run examples with the supplied data and compare outputs, including plots and empty selections.
- Test edited modules together and local.js separately. Keep the editor as the only scrollable code layer. Check highlight alignment after edits, resizing and mode changes on desktop and mobile.

## Standing rule for all sharing graphics

Each Atlas chapter has one main infographic. Treat that graphic as the editorial source for both the social PNG and Pinterest Pin. Preserve its entire central topic in a simple, independent explanation. Keep the essential categories, connections, comparisons, sequence and conclusion. Omit secondary detail when it would crowd the image. An example can clarify the subject but must never take its place. Do not force a population example, three steps or a large statistic into an unrelated concept. A directory or Further Reading page without a main graphic must represent its range of topics.

### Check the teaching point in every export

Use the catalogue ID to find the current topic and the two SVGs in `share_lesson.artwork`. Before editing, identify the fact, comparison or operation the picture lets a reader see. Read the opening, diagram, explanation and worked values. Check the title, diagram and answer together after any topic change, including revisions to formulas, examples, axes and code. Check other pages that use the same drawing routine when a defect recurs.

1. Keep the visual reasoning in both formats. If the reader needs a graph, branch, map, scale, area, fraction, table or code result, draw it in the available space. A comparison table is useful for genuinely tabular data. A list of prose descriptions cannot replace the plots or relationships that make the comparison understandable. Remove repeated prose first. Let the topic determine the number of views or steps.
2. Check one complete chain from input to conclusion. Recalculate the displayed values before rounding. Match the population, numerator, denominator, units, labels, signs, assumptions, scale, sample and example in the topic. A plot of a minimum must mark a minimum. A fitted line and its residuals must use the same observations. Check that the code shown produces the visible lines, markers, groups and values. Label illustrative graphics and separate observations from predictions.
3. Compose the 1200 × 630 Open Graph image used for social sharing and the 1000 × 1500 Pinterest image independently. Keep the same concept in both. Put the key graphic beside its explanation or stack them in reading order. Preserve the chapter title, subtitle and compact logo. Check a reduced feed view and the full PNG for legibility, including axes, symbols, subscripts, keys and code. Inspect the bounds of lines, arrows, points and shaded regions as well as text. A plot must stay inside its own panel even when the words fit.
4. Update the matching `share_lesson` steps, takeaway and any example in `infographics.json`. Describe the actual evidence in the alternative text. Keep Open Graph, Twitter, the structured image caption, Pinterest and destination-specific copy consistent with the final graphics. Retain the canonical links, paths, topic tags and editorial dates when the change is limited to sharing. Refresh `atlas-offline.js` from the same catalogue.
5. Render with `python render_share.py` and verify the exported pixels with `python render_share.py --check`. Both commands accept topic IDs for a focused rebuild. Run `python metadata_release.py` in the package root. Verify the catalogue, image paths, dimensions, generated heads, metadata, gallery and offline copy. Matching pixels confirm a faithful export. Separately compare each rendered explanation with its source and check that it teaches a useful idea in about 30 seconds without the caption.

### Sharing artwork reviews

Deliver the complete archive. For a before-and-after review, put both versions of the social image and both versions of the Pin for one topic on a single numbered page. Label the formats and releases, state the specific change and link to the topic. Read the actual PNGs from the two packages. Preserve aspect ratios, avoid cropping and verify the images in the PDF against the archive pixels. Include each changed topic once. For a source comparison requested separately, place the main topic with its two final previews. Distinguish local checks from a published platform or cache check.

## v204 · Sharing assets and blog review

- Keep the approved ten examples and use the v183 visual structure as the starting point for new work. Use the actual chapter title as the largest heading. Keep the compact logo and supporting subtitle. Preserve the informative charts, relationships, formulas, units, worked figures and conclusions. Remove navigation first. Keep as much useful information as the reader can absorb without zooming.
- Compose both formats separately. Reflow complete panels vertically for Pinterest. Never export only the beginning of a taller document. Compare both exports with the current main infographic and with the previous release. Revise individual exceptions. Do not blanket-replace successful artwork.
- Edit the two self-contained SVGs referenced by share_lesson.artwork alongside the catalogue. Rebuild PNGs via render_share.py. Verify all images, dimensions, destinations, alternative text and per-platform copy and hashtags, including the separate demo. Keep compare.html to the original SVG and both actual sharing PNGs. Omit a duplicate full PNG preview.
- Follow the sharing artwork review format above for the requested comparison. Record each blog selection and its historical date. Audit the live and offline catalogues for missing or duplicate entries. A replacement image, restored blog listing or code cleanup never resets the date.

## v205 · Readability of shared infographics

- Reserve dark navy backgrounds for titles. Use a light background for observations, explanations and examples. Bring explanations close to their charts. Give the diagram the space it needs before adding prose.
- Inspect the portrait chapter layout for a better orientation. Rebuild dense tables with shorter headers and wrapped rows. Stack separate graphics in reading order. Rotate the plot axes when useful and keep labels upright. Show the original evidence once. Remove repeated summaries before shrinking the source.
- Use available width and increase type where margins dominate. Keep linked chart labels, units, totals, uncertainty and conclusions. Never switch samples between a plot and its calculation without a clear reason and an explicit label.
- Inspect at feed size, including first and last rows, legends, axis endpoints, marker shapes and full words. Check the actual PNG after rendering. Review related layouts across the Atlas when a fault recurs. Keep image descriptions and sharing copy consistent with each format.

## Existing BI compatibility route

Serve /demos/luxembourg-population/ from demos/luxembourg-population/index.html. Keep the .html compatibility redirect or configure a permanent redirect preserving the query and fragment. Deploy Demo-Luxembourg-Population/ at the same root as demos/ for the supplied standalone layout. If Atlas assets are under /data-atlas/, set the public page base to /data-atlas/Demo-Luxembourg-Population/ and remove its dynamic base adjustment. Keep navigation fragments on the host page. Do not inject a default notebook or JavaScript fragment. An empty route opens Quarto (#present). Explicit links to all five modes, filters and layout settings take priority. Publish the canonical link and og:url without .html.

## v206 · Sharing images

- Compare each format with the chapter. Identify which plot, formula, calculation, hierarchy, code or list teaches the topic. Preserve that content before adding commentary. Delete generic summaries when the source already explains the concept.
- Start at 1 and retain all required steps. Keep labels, dependencies, units, legends and group identities visible. Define symbols and abbreviations. Use the same observations for the formula, graph and conclusion.
- Centre each diagram beside its explanation. Reflow the main figure for the portrait canvas. Preserve scales on comparisons. Inspect actual exports for clipping, spacing, incomplete code and alignment.
- Keep approved formats unchanged when only one needs revision. Verify SVG and PNG pairs, accessible descriptions and offline data. Use the numbered review format specified above.

## v207 · Preserve the visual explanation

- Check the current full chapter and both earlier sharing images before revising a topic. List which comparisons, diagrams, values and formulas convey the topic. Keep every complementary graph when adding material. Restore prior graphics when a later version dropped evidence. Remove repeated prose first.
- Keep the chapter title and brand. Use a concise technical statement for technology introductions or a short statement of the analytical method. Align corresponding groups on the same baseline. Use regular-weight neutral labels for observations, restrained strokes and consistent colour for matched quantities. Draw ranges, distances, thresholds and other spans explicitly. Keep labels clear of marks and guide lines.
- A box plot needs the observed extremes, whiskers, quartiles, median and fences. Show the interval comparison with both distributions. Show baseline and fitted values with residual examples. Keep learning illustrations within their hierarchy. Show the score, sigmoid, odds and classification examples together. Pair the neighbour plot with both distance paths and the ranked vote.
- Only use illustrative values when clearly identified. Keep a single sample across a calculation. The eight-wait bootstrap example uses NumPy default_rng(42), 10,000 replacement draws of eight waits and the 2.5th and 97.5th percentiles of the means.
- Check social and portrait independently at feed size. Review annotations, minimum label sizes, first and last code lines, table headings, clipping and contrast. Rebuild images from the actual standalone SVGs. Compare PDF pixels with the ZIP. Keep every change visible in the before-and-after review. Leave unrelated artwork, public routing and editorial dates unchanged.

## v208 · Default style for new sharing artwork and portrait topics

Use the approved v207 sharing artwork, including the v208 title breaks and restored model evaluation, as the visual reference for every new topic. Maintain the SVG sources in sharing-artwork and export actual PNGs to png with the names recorded in infographics.json. The two formats each need their own composition.

- Use the navy header, the white logo panel at upper right, a white title and a pale technical subtitle. On a 1000 × 1500 pin allow about 132 px for the header, 25 px for the left inset and 710 px for the title. Start the second line before “and” for paired subjects. Keep noun phrases together. Never isolate a final word. On a 1200 × 630 social image keep the 90 px header and use one line when it fits.
- Draw the central comparison first. Use the same values, formulas, scales and category meanings as the full topic. Remove repeated prose before reducing graph size. Use light strokes, dark regular-weight labels, bold key numbers and visible endpoints. Match blue, teal, purple and green section colours across layouts. Give colour a second cue such as shape or direct labels.
- Use the actual sharing-artwork files as examples. See descriptive_statistics for range and fence labels, bootstrapping_confidence_intervals for distributions plus a shared scale, regression_diagnostics for fitted models plus residuals, ai_ml_hierarchy for diagrams within a hierarchy, distance_measures_knn for a large primary chart with supporting diagrams and model_evaluation for the coloured confusion matrix with plain-language calculations.
- Keep the original portrait topic complete. Stack small charts where that improves legibility. Keep code indentation and use a contrasting background. Place topic links directly under the associated explanation. When dimensions change, adjust the viewBox, portrait height, wide regions and percentage hotspots. Verify all destinations in both layouts.
- Inspect at phone width, check the exported pixels and verify all diagrams, calculations, labels and code lines against the source. Compare every changed graphic side by side with the last release. Preserve the chapter dates for styling changes.

### Original landscape topics (v209)

- Keep the chapter heading in the website layout. For full-size downloads, add the branded title, a short conceptual subtitle and the horizontal logo above the entire chapter viewBox. Preserve nested diagrams and opening formula rows. Generate the PNG from the same artwork.
- Use aligned panels for the definition and the relevant method, clear section headings, distinct code backgrounds and consistent rules for conclusions. Preserve meaningful chart colours, line weights and all examples.
- Check every linked label against its click area. Compare each exported body with the website render, then compare the old and new downloads side by side. Keep the portrait, social and Pinterest artwork separate.

## v249 · Honest link labels and citations

Build both the hosted and offline reader from infographics.json. The hosted renderer also needs the following changes. Replace any hard-coded invitation to check a tutorial. Remove obsolete fallback labels in every language and rebuild the static pages. Preserve canonical paths and article IDs.

- The product name opens the official site. Render overview_id as “Overview and resources” linking to the Further Reading article. Render a product’s lesson_id as “Full topic” linking to its main page. Use the same rule for all tables, pairs, cards and the directory. Include the product in the accessible name. Suppress self-links and duplicate targets. An article’s lesson_id remains its parent topic. Resolve only valid destinations. For DuckDB expose both its full SQL topic and the short reading entry.
- Use kind tool_overview for product summaries. Present practice_prompt under “Try it”. Keep a prompt distinct from a worked solution. Supply or link the necessary inputs and identify where a result comes from. Provide the publisher’s name on external guides. Reserve an Atlas tutorial for an actual guided sequence with prerequisites, actions and a verifiable result on the destination page.
- On direct links, clicks and reloads, expand the owning section and the requested article’s External resources. Target that disclosure by identity, independent of display order. Scroll to the article heading. Test Apache Superset, Metabase, DuckDB and paired tools on narrow and wide screens.
- Present each useful explanation or quotation once beside its source links. For quotations use italics. Do not assemble a second citation disclosure or repeat static introductions when mounting the reader. Skip empty sections. Omit internal classification decisions, generic reminders and repeated definitions. Preserve useful caveats, historical attribution, examples and distinct source perspectives. In print keep source links with the relevant passage and exclude online-only articles.
- Review wording and link maintenance separately from educational changes. Preserve editorial dates and summaries for maintenance. No blog announcement or IndexNow submission follows solely from label changes, crosslinks, restored inputs from an existing example, source placement or reader behaviour. Evaluate new teaching material separately.

For a tool_overview use product for compact access details. Keep directory_tool_ids internal. See the v254 guidance.

## v252 · DuckDB and technical chapter structure

Use the Tools groups in infographics.json in order. Python, SQL, DuckDB, Git and Data Publishing & CMS Integration are siblings. The Tool directory follows them. DuckDB must be visible with SQL collapsed. Its existing lesson is the group landing_page (landing = duckdb). Render the full lesson even when infographics is empty. Do not skip empty groups with a landing page or repeat DuckDB as a child.

Render anchored duckdb_sections by menu_title, preserving the existing canonical /data-atlas/duckdb/ page. Keep Columnar storage, Database systems, Python & Pandas and DuckDB-Wasm under DuckDB. Indent Atlas files and Performance below DuckDB-Wasm. The anchors in order are duckdb-storage, duckdb-systems, duckdb-python-pandas, duckdb-wasm, duckdb-files and duckdb-performance. Use /data-atlas/duckdb/# plus the anchor on the hosted site and # plus the anchor offline. On click, direct URL, reload or history navigation expand the group and scroll to the requested heading. Do not create additional articles or dates for anchors.

Check the desktop sidebar, mobile menu, Tools overview, breadcrumbs and search. Use Tools → DuckDB and keep /data-atlas/duckdb/ canonical. Keep SQL Basics and SQL Advanced under SQL. Rebuild navigation from the catalogue and invalidate stale menu caches. The PDF index and bookmarks must show DuckDB at SQL's level and DuckDB-Wasm underneath.



Discuss the proposed content and visuals with the owner before implementing new changes. Start with a technical definition and mechanism, then explain use cases, comparisons and limitations. Use descriptive headings. Introduce examples after the technology. Keep WebAssembly in the DuckDB topic with a link to Browser-Based Analytical Applications. Use Pandas for prose in this topic and preserve lowercase pandas in code and package names.

Maintain the sequence, syntax colours, runner contract and browser checks in SITEBUILDER.md. Keep the existing module loader under hosted sitebuilder control. Preserve the local HTTP reader and the file-based saved results. Check the temporary patient table and all three file exercises using the packaged engine. Keep workload, startup, data preparation, request time and total session estimates distinct. A benchmark on sorted timestamps cannot establish general engine performance.

Maintain the publication rules above in all integration guidance. Same-day revisions keep their initial date and a single announcement. Preserve unrelated histories. Do not derive revisions from markup, file times or benchmark reruns.

## Numerical presentation in comparisons

Show comparable decimal measures with a consistent number of decimal places across charts, tables, labels and explanatory text. For DuckDB timings always use exactly two decimal places in milliseconds, including trailing zeros. Keep counts and years as integers. Format at display time only. Preserve raw measurements, downloaded data, executable code, source precision, calculations and thresholds. Formatting alone changes no publication date, blog entry or IndexNow eligibility.
