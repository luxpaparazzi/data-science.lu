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

## v252 · DuckDB

Show Tools → DuckDB immediately after SQL. Nest DuckDB-Wasm as an anchor in the existing lesson. The new patient SQL demo is the only substantive change relative to v251.

Follow the [sitebuilder instructions](../SITEBUILDER.md) for section order, code highlighting, runtime routing and the benchmark. Keep the hosted loader under sitebuilder control. The supplied archived reader is the local reference.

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

### Release integration for v246

Use the updated catalogue and reader together. Before replacing the old page, install and check its alias. Keep the existing blog dates, remove only the retired card and rebuild the sitemap with 210 Atlas URLs and 140 verified lastmod values. Retain all other site sections. Do not copy retired_publications into the feed or search results. The historical record preserves the former publication dates and summary.

For a processed v245 baseline, the only notification candidates are the old roles address and the workflow destination. If that baseline already contains the redirect, skip the pair. For an older baseline, review any outstanding substantive changes since that exact deployment. Never derive the production queue from an archive comparison alone. Record the deployment SHA, fingerprint version, affected fields and decision reasons. Regression-test metadata edits, equivalent code, an edited lesson, changed analytical results, a move, a deletion, missing state and an unchanged replay. Verify pending genuine changes survive migration.

### Sitemap repairs retained from v245

Preserve the following 24 corrections relative to v243. They do not change the recorded creation or revision dates.

- Restored the existing major update instead of a later sitemap-only date for ai_ml_hierarchy, analysis_overview, bi_overview, bi_stack, covariance_correlation, data_cleaning, data_engineering_introduction, data_mining, data_science_introduction, decision_analysis_business_cases, decision_trees_ensemble, descriptive_statistics, feature_engineering, machine_learning_pipelines_data_leakage, model_evaluation, scales_axes, statsmodels, visualizing_uncertainty.
- Removed the unsupported later lastmod where no major update or verified publication date was recorded for data_modelling_overview, random_variables, recurrent_neural_networks, robust_statistics, statistical_modelling_intro, statistics_overview.

## v246 · Navigation and a single Data Science workflow

This release builds on v245. Publish the matching catalogue, reader, print edition, demos and assets together. Rebuild search, breadcrumbs, menus, feeds, heads, social cards and the sitemap from infographics.json.

- Apply the same menu hierarchy in the hosted templates and offline reader. Use the v246 atlas-reader.js and atlas-reader.css as the reference. Give Data Disciplines, Shared methods and Tools and reference one shared level-one heading style. Keep Data Disciplines as the only clickable category, aligned at the left edge with the other headings. Show selection only on the current link.
- Give Data Analytics the same font, colour, weight, padding, hover, focus and selected styling as the other chapter links. Reserve the same 16 px space before its label, with no disclosure arrow or empty submenu. Preserve its direct URL. Remove the old disciplineHome and singleChapter overrides in the host. Refresh the navigation template and stylesheet caches. Check desktop, narrow screens, keyboard navigation and search.
- Keep existing editorial dates. Rebuild the index, feed and sitemap from the current canonical catalogue. Do not mark unrelated pages as edited. A menu style correction does not change a topic’s editorial date. In print keep the return link on page 31 labelled “Return to the workflow” and include the Temporal visualisation link from page 290 to 209.

- Use one entry, The Data Science Workflow (data_analytics_lifecycle), under Data Science. Redirect analytical_disciplines_together to it using page_aliases, including old fragment links. Preserve URL parameters. Remove its old standalone route from the menu, search results, blog and sitemap. Replace stale publication files with the supplied alias page or a permanent redirect.
- Give the merged page the subtitle “Roles in a Data Science Project”. Keep Data Mining under Data Science with its link from Methods used here on Data Analysis & Business Analytics. Leave the Data Disciplines classification unchanged.
- Use workflow_rows for the accessible four-column text table. Use the revised nine-row workflow graphic with its landscape and portrait link areas. Render supporting_case as a collapsed hospital example with its diagram, links, explanation and optional workflow_example stage table. Keep the Luxembourg worked_example and the eight-stage project on the same page. Include both Python examples and retain the original exercise IDs. Update both the hosted renderer and the offline assets together. Verify the merged page from both addresses and both screen orientations.
- A merger of existing material does not reset publication dates. The previous post has been retired with its page. Use the single workflow caption from the revised catalogue. Do not resubmit all topics because of a menu or share-text change.

## Restore simple sharing in the host

Apply this to the shared site component in `atlas/runtime/atlas-share.js` and its stylesheet, including the Atlas, study, demos, directories and standard pages. Keep the existing hosting, routes and build process. The Atlas ZIP supplies this instruction. Replacing the catalogue by itself will leave the menu unchanged.

### What readers should see

1. Keep the original grid with one button per service and **Copy link**. One click opens the chosen service. Keep existing PNG and SVG downloads and native sharing where available.
2. Keep **Sharing details** collapsed. Provide one optional **Caption** and one optional **Hashtags** field for the current page. Both can be edited or cleared. Keep the public link and existing image previews below. No destination selector, repeated prepared-post preview, separate network editors, platform counters or permanent help paragraph.
3. Remove the extra full-post, copy-and-open, Reddit title, body and text-post actions, duplicate image action and per-network copy controls. Remove their event listeners and obsolete labels in English, French and German. Only **Copy link** writes the URL to the clipboard. If permission is denied, select that URL for manual copying. Opening a service must work with clipboard access denied.

### What to change in the host

- Replace `activePlatform`, `platformSelect`, `variantsHeading` and the fieldset loop in `renderEditor()` with a single draft. The 21 December implementation in [dbb7de7](https://github.com/luxpaparazzi/data-science.lu/blob/dbb7de75b9fb56a838215d81719d3e241f634763/atlas/runtime/atlas-share.js) shows the shared input pattern. Keep subsequent fixes for URL state, consent and text length.
- In `initAtlasSharing`, pass `topic.share.text` and `topic.share.preferred_hashtags` to the common editor. Use `sharing.text` and `sharing.preferred_hashtags` for studies and demos. Pass them through the existing overrides alongside the selected report URL. Use existing caption and hashtag metadata for ordinary pages. No LinkedIn default. Keep the existing destination metadata internally for titles, media, tag formats and compatibility.
- Initialise on the current topic or report when opening. On each input event, rebuild every supported outgoing message from the same draft. Treat an explicitly empty field as empty. Never restore a default over an edit. Apply existing tag rules internally, strip repeated leading hash marks and deduplicate. Preserve complete links, query parameters, report fragments and collapsed-code settings. Reset the draft when the shared item changes. Leave the catalogue unchanged.
- Pass raw values to the existing URL builders once. Include the link once. Keep the current X, Bluesky and Mastodon length checks, working consent logic and accessible keyboard controls. Do not silently drop tags or truncate the URL. Keep feedback specific to the action that needs attention.

| Destination | One-click behavior |
| --- | --- |
| Facebook and LinkedIn | Use the current URL in the existing link-share action. The topic’s initial HTML supplies the Open Graph title, description and image. The personal message belongs to the reader. |
| Reddit | Open one link submission with the topic title and public URL. Do not depend on browser prefill of a separate body. |
| X, Bluesky and Mastodon | Compose the caption and applicable hashtags. For X pass the URL separately. For Bluesky and Mastodon include it once in the text. |
| Threads, WhatsApp, Telegram, Email and native share | Use the common caption and the existing destination-specific URL, subject or title fields. Preserve the existing single-topic rule for Threads. |
| Pinterest | Keep the portrait image, public URL and shared caption as the description. Retain the consent-aware Save action and ordinary URL fallback. |

### Checks before release

Update `atlas/atlas-share_test.js` to assert the visible controls and the outgoing values. Rebuild through `atlas/atlas-share-entry.js` and `atlas/build-sharing.ts`. Check the generated bundle and stylesheet together. Do not hand-edit the generated bundle.

- Test Automated Reporting and Linear Regression after scrolling. Open Details, change the caption to `A & B — Lëtzebuerg?` and the tags to `#BI #Data`. Verify that one edit reaches each text-capable destination. Clear both fields and check that only supported link and title fields remain. Switch topics and check for stale text or media.
- Check both Luxembourg demos with `?lens=density&focusPlace=0204&focusYear=2026#compare-js`. The shared URL must reopen the same view. Check the study and a standard page as well.
- Check desktop, narrow screens and keyboard navigation. Test cancelled native sharing, blocked clipboard access, long links, Pinterest without consent and one composer per click. Inspect outgoing URLs separately from the composer and preview that the destination displays. Stop before publishing.

### Why this change is needed

The [22 December change](https://github.com/luxpaparazzi/data-science.lu/commit/f9c7bfd211826cda48237600e453f812bc617bfe) split the shared fields into independent drafts. On 23 December the [selector](https://github.com/luxpaparazzi/data-science.lu/commit/a1045c581c922d191c453395de8360b143213629) and [additional actions](https://github.com/luxpaparazzi/data-science.lu/commit/e1d1c6d1e1f9ae2f4c33666a95e415f41fb83e32) followed. Editing the default LinkedIn draft changed none of the direct share links. The extra copy-and-open actions also required clipboard permission and a new window.

In [the older catalogue and handler](https://github.com/luxpaparazzi/data-science.lu/tree/1ee3fbefb753542207f492ac488825d07b0d8102), all 188 Facebook tag lists were empty and all 188 Reddit records contained only a title. The Facebook button passed a URL and the Reddit button passed a URL and title. Adding metadata alone could not prefill the visitor’s message. All 188 Bluesky links retained the configured hashtags in local tests. The reported loss in a receiving app could not be reproduced in those links.

All 212 v246 records use one base caption across all 12 destinations. Keep formatting differences internal. Local checks verified outgoing values, without posting to any social network. This interface correction creates no new publication, blog announcement or IndexNow notification.

[LinkedIn Share Plugin](https://learn.microsoft.com/en-gb/linkedin/consumer/integrations/self-serve/plugins/share-plugin) · [Facebook Share Dialog](https://developers.facebook.com/docs/sharing/reference/share-dialog) · [Bluesky intent links](https://bsky.network/docs/intent-links/) · [Pinterest Save button](https://developers.pinterest.com/docs/web-features/buttons/) · [AddToAny preview metadata](https://www.addtoany.com/ext/meta-tags)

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

## Chapter 11 and existing host integration

1. The old Analysis submenu is now a chapter. Publish the entire package together, including time-series-graphs, portrait, worked-examples, sharable-infographs, png, sharing-artwork and metadata. Traverse all 12 chapters by order. Chapter 11 has id time-series, a landing page time_series_analysis, five navigation groups and 17 further articles. Keep Tools last. Preserve further_links.
   - Remove the old time_series_analysis → time_intelligence alias. Route the former /data-atlas/analysis_overview/#time_series_analysis fragment to /data-atlas/time_series_analysis/ in the client before first render. A server cannot see the fragment. Preserve the three existing routes time_intelligence, trend_time_series_analysis and time_series_forecasting as well as comparable_partial_months, time_series_regression and rolling_origin_validation.
   - Rebuild all 210 canonical catalogue routes. Remove sidebar shortcuts. Use the supplied percentage hotspots for each orientation. Apply the SVG viewBox once. Keep the untrimmed download art. The original June forecast now follows its technical explanation as a worked example. Render formula_summary after time_series_anomalies, including its 13 rows and linked subjects.
2. Use infographics.json schema 46 and the packaged atlas-reader.js and atlas-reader.css as the implementation reference. The opening map has distinct landscape and portrait hit areas. Show the supplied art, the nine workflow activities and the text links. Preserve the existing download paths and use separate social and Pinterest exports. Rebuild site search, related links, canonical heads and the sitemap together.
3. Keep each topic in one place. Resolve context_links, lesson_groups, further_topics and study_links by ID. Include the three new study_topics fragments on their owning topic. A link to Further Reading should open its disclosure and focus the existing card. Show credit fields on books and LinkedIn courses.
4. The Luxembourg study keeps its current routes and results. The BI and DS/ML workflows link to the new topics. Copy both host and standalone demo pages. Keep the existing five methods, relative asset locations, notebook state, and the 36 project links. The eight applied steps now show how they relate to the general workflow.
5. Verify the 13-row recap, disclosure order, previous links and downloads. Follow the regenerated print index.

# Website integration retained in v246

## Example outputs inherited from v235

1. Replace the example controller and CSS together. Remove the host template branch for plot_path and its SVG download. Pass through title, setup, code, saved_plot and saved_text from the catalogue. The controller fills the single output panel. Never append a figure after documentation. List required_files once with inputs.
2. Sync sample_data/population_plots/ including the three new SVGs. Remove lu-feature-preparation-3.svg, lu-data-cleaning-2.svg, lu-measure-additivity-3.svg and lu-training-validation-testing-2.svg from that directory. Keep the saved figures available to the fallback renderer.
3. Refresh the original results cache for all eligible examples in the 373-example catalogue. Run Setup followed by code. Keep figures and interactiveFigures in the supported result format. Use plain numeric arrays for Plotly 2 or a compatible renderer for typed arrays. Invalidate outdated HTML, scripts, styles and results together. Follow the demo SITEBUILDER.md for notebook updates.
4. Run atlas/atlas-static-render_test.ts in the host test suite. Check cached and uncached results, editing and Reset. At phone and desktop sizes check that each chart appears once, axes and controls are legible, and the standardisation example shows three rows without a plot. Check that interactive charts render and both sliders work. Retain the latest verified editorial history.

## Editorial dates and deployment

1. Deploy infographics.json, atlas-offline.js, blog.js, atlas-reader.js, atlas-reader.css, metadata/heads, metadata/introductions and metadata/sitemap-atlas.xml from the same package. Rebuild the website’s own blog, search, topic routes, feeds and final sitemap. Invalidate affected caches. Preserve canonical paths. Remove stale tags when a date is absent. Never use a file timestamp, build date or deployment date.
2. Follow blog.js for eligibility, order, quiet sitemap dates and excerpts. Preserve the original chronological ordering and omit duplicate theme dates.
3. Insert the supplied head fragment once per canonical page. A verified published_on supplies datePublished and article:published_time. A major teaching update supplies dateModified and article:modified_time. Preserve each supplied sitemap lastmod or its absence. Keep the other website URLs when merging the Atlas sitemap. Check for duplicate theme dates, especially in translated wrappers. Keep the editorial review CSV, build scripts and internal instructions outside public assets.
4. Preserve verified editorial dates. Derive the count of lastmod values from the catalogue. Avoid date changes for cosmetic corrections.
5. Compare the rendered canonical URLs against the last successful deployment before submitting changes. Preview the URL list, including deletions. Ignore timestamps, rotating markup and other incidental build differences when comparing. Exclude date and metadata repairs from notifications. Keep the normal IndexNow deployment history. Do not force a full resubmission or generate an artificial new date. After deployment verify the served HTML, mobile blog, merged sitemap and submission log. Repeat a no-change build to confirm no URLs are queued. For later content releases follow the previous-ZIP review in AGENTS.md.

## Quarto publication retained from v233

Python computes BI indicators and rankings, DS/ML scores, residuals, cluster summaries and all 18 alert thresholds, plus the maps in both reports. JS selects, formats and draws saved results. New options require a Python rebuild. Keep both QMD sources, indicators.py, ds/evaluation.py, quarto_metrics.py, the publishers and the shared dashboard in sync. From Demo-Luxembourg-Population run `python -B publish-density.py` and `python -B verify-rebuild.py --check-shipped` for source changes. The supplied HTML is ready to serve.

Keep the How it works explanation visible before code at desktop and phone widths for every method. Preserve the JS preview label until DuckDB-Wasm starts. Publish both wrappers and all 30 source previews with the regenerated reports. Invalidate cached report and wrapper assets together. Test the DS/ML Quarto slider at 15% for 6 true positives and 16 false positives. Check the BI map against the same year and municipality in JS + JSON.

Use this checklist together with [the demo and JupyterLite checklist](../Demo-Luxembourg-Population/SITEBUILDER.md). The standalone Atlas opens directly from the ZIP’s root `index.html`. The website has a separate static renderer, workers, cache and notebook distribution. Rebuild all of them from the same release.

## Install the content and website changes

1. Place the full content tree under the existing `assets/data_atlas/` path. Keep `website-changes/`, the draft templates, `quality-checks/`, build directories and maintainer notes outside public assets. Publish the contents of `sample_data/` at the existing download paths as well. Preserve all relative paths, including HTML, CSS, JS, SQL and Python companion files. Serve binary files unchanged.
2. Merge this folder’s `assets/`, `atlas/`, `demos/`, `de/` and `fr/` into the **website source root** at the same paths. Preserve subsequent host edits. Keep the four Quarto templates and `assets/population-demo.js` together. They use `data-src` to navigate once with the complete query and fragment. The existing site build copies `Demo-Luxembourg-Population/share-demo.mjs` to `/assets/population-share-demo.js`.
3. Merge `assets/atlas-examples.js` and `assets/atlas-example-styles.css` into the existing hosted example controller and stylesheet. Retain the host's Setup editor document, syntax worker, Python and SQL workers, sample download routing and clipboard integration. Serve `population-live.js` and `population-live-copy.css` from `/assets/`. Follow the linked checklist to build and install notebook recovery.
4. Regenerate topic HTML, example payloads, Python and SQLite results, navigation, search, project links, all metadata and downloads. Publish content, controllers, stylesheets and the Lite build together. Invalidate previous HTML, JSON, CSS, JS, notebook, Parquet and service worker caches. Keep saved workspaces intact.

## Update the host renderer

Use the shared catalogue function in the site’s build stage. Import it once from the site root or resolve the equivalent relative path in the renderer.

```js
import "../assets/data_atlas/example-groups.js";

const groups = globalThis.groupAtlasExamples(catalog, topic);
for (const { section, project, label, technology, list } of groups) {
  // Render one native disclosure, using the existing host escaping functions.
  // Each row has the example e and its original zero-based index k.
  for (const { e, k } of list) {
    // Use k for data-code and topic.examples[k], even when the order changes.
  }
}
```

- Render each nonempty group as one sibling `details` with `data-section`, `data-tech` and its catalogue label. Keep the project role and the first additional context. Project Python and SQL precede project plots. The same applies to additional examples. Git, shell, HTML, JS and HTTP have independent disclosures. Support CSS when supplied. Remove the old Publishing bucket and outer walkthrough disclosure. Preserve all 36 project anchors, step navigation and technology preferences.
- Keep the existing `.snippet`, `.codehead`, `.copycode`, `data-page`, `data-code`, `data-browser-runnable`, `data-browser-reason` and direct child `pre > code` structure. Place the guide first, a closed `details.inputs` when Setup exists, then code, one output panel, interpretation, limits and documentation. Escape prose and preserve the original source. Show local file links and `publishing_demo.files[].source_files` alongside the viewer. Keep all companion files in one directory.
- Initialize the existing controller once per topic. Use the catalogue language and dialect. Restrict Python Run to `browser_runnable` and the SQL worker to SQLite. Use the separate DuckDB-Wasm route only for examples with the explicit runner and duckdb_demo fields. Copy includes the current Setup and code. **Reset example** appears after editing either field and restores both, leaving other examples untouched. Keep the standalone reader’s editor out of the hosted page.
- Rebuild matching output for every runnable entry using the current title, source, setup and displayed text. Check the two rank tests for groups of 62 and 38 and U of 1,036, the small p-value near 2.02 × 10⁻⁸, the 700/200/300 split and the 2026 sampling reference of 6,909.59. Keep the public result cache separate from learner edits.

## Acceptance checks

From the merged website source root, run the site checks with its existing dependencies.

```sh
# Run these host tests at the website root with the pre-existing assets/population-study.js.
node --test atlas/example-groups_test.mjs atlas/population-demo_test.js
deno test --allow-read atlas/atlas-benchmark_test.ts atlas/atlas-static-render_test.ts
deno test --allow-read --filter '/embedded demo resizes|demo runs each editable|live notebook is opened/' _translations/build-notebooks_test.ts
```

Derive example counts from the current catalogue. Test the DuckDB-Wasm route separately from SQLite. On a phone and desktop edit Setup, Python and SQLite in one topic, copy the changed text, run, then reset one at a time. Confirm output refresh, cancellation and draft isolation. Verify opening a language leaves Setup closed.

For BI and DS/ML, check `?focusPlace=0204#compare-js` and the five fragments `#compare-js`, `#compare-parquet`, `#explore`, `#analyse` and `#present` with `?lens=density&focusPlace=0204&focusYear=2025` and again for 2026. Reopen shared links, change methods and refresh. Check one outer frame navigation, one density validation and query per DuckDB activation and one Parquet decode per input. Run the repeat-build checks described in the demo checklist before publication. Test the deployed host separately.

## v249 · Honest link labels and citations

Build both the hosted and offline reader from infographics.json. The hosted renderer also needs the following changes. Replace any hard-coded invitation to check a tutorial. Remove obsolete fallback labels in every language and rebuild the static pages. Preserve canonical paths and article IDs.

- The product name opens the official site. Render overview_id as “Overview and resources” linking to the Further Reading article. Render a product’s lesson_id as “Full topic” linking to its main page. Use the same rule for all tables, pairs, cards and the directory. Include the product in the accessible name. Suppress self-links and duplicate targets. An article’s lesson_id remains its parent topic. Resolve only valid destinations. For DuckDB expose both its full SQL topic and the short reading entry.
- Use kind tool_overview for product summaries. Present practice_prompt under “Try it”. Keep a prompt distinct from a worked solution. Supply or link the necessary inputs and identify where a result comes from. Provide the publisher’s name on external guides. Reserve an Atlas tutorial for an actual guided sequence with prerequisites, actions and a verifiable result on the destination page.
- On direct links, clicks and reloads, expand the owning section and the requested article’s External resources. Target that disclosure by identity, independent of display order. Scroll to the article heading. Test Apache Superset, Metabase, DuckDB and paired tools on narrow and wide screens.
- Present each useful explanation or quotation once beside its source links. For quotations use italics. Do not assemble a second citation disclosure or repeat static introductions when mounting the reader. Skip empty sections. Omit internal classification decisions, generic reminders and repeated definitions. Preserve useful caveats, historical attribution, examples and distinct source perspectives. In print keep source links with the relevant passage and exclude online-only articles.
- Review wording and link maintenance separately from educational changes. Preserve editorial dates and summaries for maintenance. No blog announcement or IndexNow submission follows solely from label changes, crosslinks, restored inputs from an existing example, source placement or reader behaviour. Evaluate new teaching material separately.

For a tool_overview use product for compact access details. Keep directory_tool_ids internal. See the v254 guidance.

## Numerical presentation in comparisons

Show comparable decimal measures with a consistent number of decimal places across charts, tables, labels and explanatory text. For DuckDB timings always use exactly two decimal places in milliseconds, including trailing zeros. Keep counts and years as integers. Format at display time only. Preserve raw measurements, downloaded data, executable code, source precision, calculations and thresholds. Formatting alone changes no publication date, blog entry or IndexNow eligibility.
