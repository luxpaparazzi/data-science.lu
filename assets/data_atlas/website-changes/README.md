# Website integration for Data Atlas v235

## v235 example outputs

1. Replace the example controller and CSS together. Remove the host template branch for plot_path and its SVG download. Pass through title, setup, code, saved_plot and saved_text from the catalogue. The controller fills the single output panel. Never append a figure after documentation. List required_files once with inputs.
2. Sync sample_data/population_plots/ including the three new SVGs. Remove lu-feature-preparation-3.svg, lu-data-cleaning-2.svg, lu-measure-additivity-3.svg and lu-training-validation-testing-2.svg from that directory. Keep the saved figures available to the fallback renderer.
3. Refresh the original results cache for all eligible examples in the 355-example catalogue. Run Setup followed by code. Keep figures and interactiveFigures in the supported result format. Use plain numeric arrays for Plotly 2 or a compatible renderer for typed arrays. Invalidate outdated HTML, scripts, styles and results together. Follow the demo SITEBUILDER.md for notebook updates.
4. Run atlas/atlas-static-render_test.ts in the host test suite. Check cached and uncached results, editing and Reset. At phone and desktop sizes check that each chart appears once, axes and controls are legible, and the standardisation example shows three rows without a plot. Check that interactive charts render and both sliders work. Keep all v234 editorial dates.

## v234 editorial dates and deployment

1. Deploy infographics.json, atlas-offline.js, blog.js, atlas-reader.js, atlas-reader.css, metadata/heads, metadata/introductions and metadata/sitemap-atlas.xml from the same package. Rebuild the website’s own blog, search, topic routes, feeds and final sitemap. Invalidate affected caches. Preserve canonical paths. Remove stale tags when a date is absent. Never use a file timestamp, build date or deployment date.
2. Follow blog.js for eligibility, order, date label and excerpt. Sort the 169 eligible entries by last_major_update_on falling back to created_on. Keep traversal order for ties. Show New, Split or Updated as text beside the date. Display a concise lesson benefit on the card. Use the visible date line from the introduction once per topic. Where atlas-reader.js supplies it, avoid inserting a second line. Retain the wording First recorded for a creation date with no verified publication. Never turn an inferred creation date into datePublished.
3. Insert the supplied head fragment once per canonical page. A verified published_on supplies datePublished and article:published_time. A major teaching update supplies dateModified and article:modified_time. Preserve each supplied sitemap lastmod or its absence. Keep the other website URLs when merging the Atlas sitemap. Check for duplicate theme dates, especially in translated wrappers. Keep the editorial review CSV, build scripts and internal instructions outside public assets.
4. Before deployment verify 189 Atlas URLs, 119 modification dates, 70 URLs without lastmod and one documented publication date in the head fragments. For 24 December 2026 expect eight blog entries, including the new Arrow lesson and seven updates. For 23 December expect three. Data Disciplines shows 20 December and Data Analytics and the Four Types of Analytics shows 21 December. These counts apply to v234 and v235.
5. Compare the rendered canonical URLs against the last successful deployment before submitting changes. Preview the URL list, including deletions. Ignore timestamps, rotating markup and other incidental build differences when comparing. Include material corrections to visible dates and metadata once. Keep the normal IndexNow deployment history. Do not force a full resubmission or generate an artificial new date. After deployment verify the served HTML, mobile blog, merged sitemap and submission log. Repeat a no-change build to confirm no URLs are queued. For later content releases follow the previous-ZIP review in AGENTS.md.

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
node --test atlas/example-groups_test.mjs atlas/population-demo_test.js
deno test --allow-read atlas/atlas-benchmark_test.ts atlas/atlas-static-render_test.ts
deno test --allow-read --filter '/embedded demo resizes|demo runs each editable|live notebook is opened/' _translations/build-notebooks_test.ts
```

Check 355 examples across 130 lessons in this release. There are 262 Python examples including 234 browser candidates, 65 SQLite queries, two DuckDB queries, 21 shell examples including Git, two HTML, two JS and one HTTP example. On a phone and desktop edit Setup, Python and SQLite in one lesson, copy the changed text, run, then reset one at a time. Confirm output refresh, cancellation and draft isolation. Verify opening a language leaves Setup closed.

For BI and DS/ML, check `?focusPlace=0204#compare-js` and the five fragments `#compare-js`, `#compare-parquet`, `#explore`, `#analyse` and `#present` with `?lens=density&focusPlace=0204&focusYear=2025` and again for 2026. Reopen shared links, change methods and refresh. Check one outer frame navigation, one density validation and query per DuckDB activation and one Parquet decode per input. Run the repeat-build checks described in the demo checklist before publication. Test the deployed host separately.
