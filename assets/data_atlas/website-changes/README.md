## v245 · Content change management, publication history and IndexNow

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

### Host integration for v245

Keep the existing feed and all 210 Atlas canonical URLs. This maintenance release adds zero announcements and zero IndexNow candidates relative to v244. Merge the supplied sitemap corrections without changing other routes. This package does not deploy the host workflow. Apply the migration above in the host before enabling a revised comparator. Record the deployment SHA, fingerprint version, affected fields and decision reasons. Regression-test a metadata-only release, equivalent code, an edited lesson, changed analytical results, a move, a deletion, missing state and an unchanged replay. Verify pending genuine changes survive migration.

### Verified v244 to v245 release audit

All 210 canonical Atlas records retain the same learning content, creation dates, major update dates, change summaries and publication status. The 190 existing blog cards remain unchanged. No new lessons, major revisions, moves, deletions or notifications arise from this package. The v243 and v244 catalogues agreed on the recorded dates. The v245 sitemap now has 140 lastmod entries.

- Restored the existing major update instead of a later sitemap-only date for ai_ml_hierarchy, analysis_overview, bi_overview, bi_stack, covariance_correlation, data_cleaning, data_engineering_introduction, data_mining, data_science_introduction, decision_analysis_business_cases, decision_trees_ensemble, descriptive_statistics, feature_engineering, machine_learning_pipelines_data_leakage, model_evaluation, scales_axes, statsmodels, visualizing_uncertainty.
- Removed the unsupported later lastmod where no major update or verified publication date was recorded for data_modelling_overview, random_variables, recurrent_neural_networks, robust_statistics, statistical_modelling_intro, statistics_overview.

## v244 · Reference quality and prepared posts

Use the full v244 package as the baseline for v245. Keep the matching catalogue, reader, print edition, demos and assets together. Rebuild search, breadcrumbs, menus, feeds, heads, social cards and the sitemap from infographics.json.

- Use the supplied short question in the prepared post and in its platform preview. Name the main subject and give a concrete reason to open the page. A good example is “How do you read a boxplot? What do the box, line and whiskers mean?” Avoid worked answers, formulas, generic invitations, unrelated examples and copied metadata. Keep descriptions of the image in the alt text.
- For Atlas pages take the body from `share.platforms[network]`. Use `sharing.platforms[network]` for the two population demos and the study. Read the channel’s caption, text, body or description. Use the record’s short text as a fallback. Preserve the platform title, tag, media and selected English hashtags. Include the link once where supported. Keep the Pinterest description in sync. Rebuild the sharing data in the host, previews and caches. Test copy and prefill on the Boxplot page, a Further Reading page and both demos. Never post automatically.
- Keep the 210 canonical addresses and the existing 158 Further Reading anchors. Show the six forecasting links on the Chapter 11 opening. Respect their group label and reuse their Chapter 4 anchors. Refresh both orientations and the four link areas for Choosing a specialised chart. Use the reader’s search aliases and spelling normalisation. Test Boxplot, box plot, OLS and Data Analytics Lifecycle. Hide empty resource links.
- Use the revised code and original outputs together. Refresh the example cache, BI and workflow notebook previews and print download. Confirm seven groups for the SQL filter of eight or more municipalities and both current and prior YTD values. A test with one missing municipality-year must flag the gap.
- Before a release, compare claims, diagrams, example code, output, headings and linked references within and across chapters. Keep a single definition where possible and link to it. State the denominator, time window and direction of a difference consistently. Give each example a purpose specific to its topic.

## Continuing catalogue and reader rules

- Give each topic one menu home. Remove sidebar Related topics and Related lessons in every language and layout. Data Analytics is a direct chapter link with no disclosure. Use the independent five-box maps, introductory copy and the integrated hospital example. Retire the separate analytics example strip. Keep Claims / Citations closed before external resources.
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

1. Make Data Disciplines the clickable category heading. Omit the duplicate child. Use the chapter order in the catalogue. The two shared topics now belong under Data Science. Keep their IDs and URLs. Keep the eight Luxembourg steps and 36 exercises on the lifecycle page. Present this as a worked project. Use the existing stage tabs and retain direct example links.
2. Show lead paragraphs before the illustration. Follow the explanation with any study_topics, keeping their fragment IDs. Place study_links where related reading is needed. Use the compact Workflow control to show the nine activities with the current topic’s stages highlighted. Keep the table caption above its header, including on mobile.
3. Replace all hotspot coordinates with the supplied per-layout sets. Remove default dotted lines from image links. Use a subtle box on hover and a high-contrast keyboard focus outline. Keep the diagram text list accessible. Do not generate links for the systems or steward headings. Only the specific databases label links to database_overview in those two rows.
4. Related uses only curated related IDs. Exclude destinations already offered in the image, example, methods, next step or visible navigation. Never build Related from map_links or JSON-LD. The opening map has no Related strip.
5. Keep short, italic direct quotations with small linked bracketed sources. Remove inline citation prompts and shortcut buttons. Claims / Citations is a closed independent disclosure, first in the topic resource stack ahead of sample code, tools and External resources. Separate the source name, statement and Atlas explanation. Use each introduction fragment only once. Keep other learning controls with their own content.
6. Verify both orientations, keyboard navigation, the Luxembourg project tabs, legacy time-series links and the first five menu entries. Keep the updated date separated from the title. Invalidate cached metadata and old reader assets together when publishing.

## Chapter 11 and existing host integration

1. The old Analysis submenu is now a chapter. Publish the entire package together, including time-series-graphs, portrait, worked-examples, sharable-infographs, png, sharing-artwork and metadata. Traverse all 12 chapters by order. Chapter 11 has id time-series, a landing page time_series_analysis, five navigation groups and 17 further articles. Keep Tools last. Preserve further_links.
   - Remove the old time_series_analysis → time_intelligence alias. Route the former /data-atlas/analysis_overview/#time_series_analysis fragment to /data-atlas/time_series_analysis/ in the client before first render. A server cannot see the fragment. Preserve the three existing routes time_intelligence, trend_time_series_analysis and time_series_forecasting as well as comparable_partial_months, time_series_regression and rolling_origin_validation.
   - Rebuild all 210 canonical catalogue routes. Remove sidebar shortcuts. Use the supplied percentage hotspots for each orientation. Apply the SVG viewBox once. Keep the untrimmed download art. The original June forecast now follows its technical explanation as a worked example. Render formula_summary after time_series_anomalies, including its 13 rows and linked subjects.
2. Use infographics.json schema 46 and the packaged atlas-reader.js and atlas-reader.css as the implementation reference. The opening map has distinct landscape and portrait hit areas. Show the supplied art, the nine workflow activities and the text links. Preserve the existing download paths and use separate social and Pinterest exports. Rebuild site search, related links, canonical heads and the sitemap together.
3. Keep each topic in one place. Resolve context_links, lesson_groups, further_topics and study_links by ID. Include the three new study_topics fragments on their owning topic. A link to Further Reading should open its disclosure and focus the existing card. Show credit fields on books and LinkedIn courses.
4. The Luxembourg study keeps its current routes and results. The BI and DS/ML workflows link to the new topics. Copy both host and standalone demo pages. Keep the existing five methods, relative asset locations, notebook state, and the 36 project links. The eight applied steps now show how they relate to the general workflow.
5. Verify the 13-row recap, disclosure order, previous links and downloads. Follow the regenerated print index.

# Website integration retained in v244

## Example outputs inherited from v235

1. Replace the example controller and CSS together. Remove the host template branch for plot_path and its SVG download. Pass through title, setup, code, saved_plot and saved_text from the catalogue. The controller fills the single output panel. Never append a figure after documentation. List required_files once with inputs.
2. Sync sample_data/population_plots/ including the three new SVGs. Remove lu-feature-preparation-3.svg, lu-data-cleaning-2.svg, lu-measure-additivity-3.svg and lu-training-validation-testing-2.svg from that directory. Keep the saved figures available to the fallback renderer.
3. Refresh the original results cache for all eligible examples in the 373-example catalogue. Run Setup followed by code. Keep figures and interactiveFigures in the supported result format. Use plain numeric arrays for Plotly 2 or a compatible renderer for typed arrays. Invalidate outdated HTML, scripts, styles and results together. Follow the demo SITEBUILDER.md for notebook updates.
4. Run atlas/atlas-static-render_test.ts in the host test suite. Check cached and uncached results, editing and Reset. At phone and desktop sizes check that each chart appears once, axes and controls are legible, and the standardisation example shows three rows without a plot. Check that interactive charts render and both sliders work. Retain the latest verified editorial history.

## Editorial dates and deployment

1. Deploy infographics.json, atlas-offline.js, blog.js, atlas-reader.js, atlas-reader.css, metadata/heads, metadata/introductions and metadata/sitemap-atlas.xml from the same package. Rebuild the website’s own blog, search, topic routes, feeds and final sitemap. Invalidate affected caches. Preserve canonical paths. Remove stale tags when a date is absent. Never use a file timestamp, build date or deployment date.
2. Follow blog.js for eligibility, order, date label and excerpt. Sort the 190 eligible entries by last_major_update_on falling back to created_on. Keep traversal order for ties. Show New, Split or Updated as text beside the date. Display a concise topic summary on the card. Use the visible date line from the introduction once per topic. Where atlas-reader.js supplies it, avoid inserting a second line. Retain the wording First recorded for a creation date with no verified publication. Never turn an inferred creation date into datePublished.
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
- Initialize the existing controller once per topic. Use the catalogue language and dialect. Restrict Python Run to `browser_runnable` and the SQL worker to SQLite. Offer the two DuckDB examples in their named environment. Copy includes the current Setup and code. **Reset example** appears after editing either field and restores both, leaving other examples untouched. Keep the standalone reader’s editor out of the hosted page.
- Rebuild matching output for every runnable entry using the current title, source, setup and displayed text. Check the two rank tests for groups of 62 and 38 and U of 1,036, the small p-value near 2.02 × 10⁻⁸, the 700/200/300 split and the 2026 sampling reference of 6,909.59. Keep the public result cache separate from learner edits.

## Acceptance checks

From the merged website source root, run the site checks with its existing dependencies.

```sh
# Run these host tests at the website root with the pre-existing assets/population-study.js.
node --test atlas/example-groups_test.mjs atlas/population-demo_test.js
deno test --allow-read atlas/atlas-benchmark_test.ts atlas/atlas-static-render_test.ts
deno test --allow-read --filter '/embedded demo resizes|demo runs each editable|live notebook is opened/' _translations/build-notebooks_test.ts
```

Check 373 examples across 148 topics in this release. There are 280 Python examples including 252 browser candidates, 65 SQLite queries, two DuckDB queries, 21 shell examples including Git, two HTML, two JS and one HTTP example. On a phone and desktop edit Setup, Python and SQLite in one topic, copy the changed text, run, then reset one at a time. Confirm output refresh, cancellation and draft isolation. Verify opening a language leaves Setup closed.

For BI and DS/ML, check `?focusPlace=0204#compare-js` and the five fragments `#compare-js`, `#compare-parquet`, `#explore`, `#analyse` and `#present` with `?lens=density&focusPlace=0204&focusYear=2025` and again for 2026. Reopen shared links, change methods and refresh. Check one outer frame navigation, one density validation and query per DuckDB activation and one Parquet decode per input. Run the repeat-build checks described in the demo checklist before publication. Test the deployed host separately.
