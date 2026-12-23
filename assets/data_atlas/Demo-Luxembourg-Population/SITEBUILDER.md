
## v206 · Luxembourg Population

Serve /demos/luxembourg-population from demos/luxembourg-population/index.html. Keep the .html compatibility redirect or configure a permanent redirect preserving the query and fragment. Deploy Demo-Luxembourg-Population/ at the same root as demos/ for the supplied standalone layout. If Atlas assets are under /data-atlas/, set the public page base to /data-atlas/Demo-Luxembourg-Population/ and remove its dynamic base adjustment. Keep navigation fragments on the host page. Do not inject a default notebook or JavaScript fragment. An empty route opens Quarto (#present). Explicit links to all five modes, filters and layout settings take priority. Publish the canonical link and og:url without .html.

# Sitebuilder · Luxembourg Population - Analytics technology comparison

## v201 · Readable JavaScript

Publish the rebuilt demo, the updated clinic examples and the matching infographics.json and atlas-offline.js together. Refresh cached assets. Keep the examples readable during the build and serve source/lessons.js from the same release as the dashboards. Check that editing measure.js and pressing Run changes the preview only. Reset should restore the original calculation. Sharing settings are unchanged.


For new demos use templates/full-demo/ from the package root. The Luxembourg project is the worked comparison example. Exclude templates/ from publishing.

## v196 · Demo page title

Use “Luxembourg Population - Analytics technology comparison” for the host page title, navigation entry and sharing title. Keep the existing URL and the single heading supplied by the demo. Retain “Luxembourg Population” as the dataset and project name.

## v200 · Demo sharing artwork and metadata

Use infographics.json → applied_project.demo_page. Copy the demo head metadata into the initial public page HTML. Set canonical and og:url to the real demo route without filters. Keep the full current settings URL for sending and copying. The social card is a national example for every selection.

Publish png/luxembourg_population_social.png (1200 × 630) and png/luxembourg_population_pinterest.png (1000 × 1500) under /data-atlas/. Use the portrait for Pinterest. Use the supplied alt text. Use sharing.platforms for the selected destination. Reserve sharing.text and preferred_hashtags for generic fallback. Leave Copy link URL-only. Do not display hashtags in the demo or blog.
 
To refresh, capture share-preview.html in a browser at the two export sizes with device scale 1. It reads source/rows.js and source/measure.js. Verify both images in compare.html#luxembourg_population and review dates and captions after data changes.

## v199 · One Share button

1. The demo now owns #shareDemo in index.html. Remove the old extra share action. Preserve this button on all tabs and when code is hidden. It uses device sharing or a copy-link dialog without a host adapter.
2. To reuse the normal site menu, connect the existing button once after the same-origin frame loads. Adapt the frame and menu names to the host. For a direct page use window instead of demoFrame.contentWindow.

```js
import { currentShareURL } from "./Demo-Luxembourg-Population/share-demo.mjs";
const demo = demoFrame.contentWindow;
demo.openDemoShare = ({ title, text, platforms }, trigger) => openStandardShareMenu({
  title, text, platforms, trigger, url: currentShareURL(location.href, demo)
});
```

3. Use this link for every destination including Copy link. Forward the public query and hash to the embedded demo on arrival. Preserve report filters, tab, layout and selected Quarto file. Exclude edited code and notebook contents.
4. For the live notebook set demoFrame.contentDocument.getElementById('work').dataset.session to 'live' or 'saved' on each switch. On ?session=live#analyse open the published notebook in JupyterLite without executing cells. The saved view can restore a numbered exercise. A recipient uses their own browser storage.
5. Check that sharing restores the mode, layout, report page and controls. The map opens with its JavaScript calculation. DuckDB activation remains optional. Keep the workspace height defined in demo.css and omit duplicate Atlas bars above the dashboard.

## v199 · Quarto source buttons

The four filenames switch the read-only source pane. Keep the report mounted. Do not convert these buttons to downloads. Deploy the whole source/ folder including all four highlighted previews. Refresh them using python build-source.py when files change.

## v197 · Quarto

Deploy present.html as a static report. Keep present.qmd, present.js, present.css and municipalities.json as the editable originals. Run python render-brief.py to rebuild with Quarto and Jupyter. Python prepares the rankings and comparisons before publication. The browser only draws and switches the results. The source preview is read-only. The Quarto visual editor is available in [RStudio](https://quarto.org/docs/visual-editor/) and [VS Code](https://quarto.org/docs/tools/vscode/).

## v195 · Notebook controls

Remove the standalone .ipynb download button from the host and demo. Keep analyse.ipynb available to JupyterLite. Use its built-in Save and Export options. Keep the introduction once and preserve all other modes’ downloads.

## v193 · Demo integration

- Replace the demo folder and retain your live JupyterLite integration. Keep the saved and live controls in #rightTools. Remove the obsolete source/analyse.ipynb.html preview and any injected notebook source pane or duplicate notice.
- Keep one introduction per tab. Use the divider arrows for Quarto, JavaScript, Parquet and DuckDB. Let demo.css size #work and #codePanel. Remove host height caps and clipping on the editor. On mobile the arrows switch panes.
- Forward the public URL settings to the demo as described in v197.
- Verify that hiding and restoring code preserves filters, SQL and edits. The Atlas link explains the eight stages of the analysis.

## Live notebooks (pagebuilder implementation)

1. Deploy [JupyterLite](https://jupyterlite.readthedocs.io/) with its Pyodide kernel on static HTTPS hosting. Keep the existing direct Pyodide runner for individual Atlas code blocks. Do not inject a custom cell editor.
2. On #analyse show analyse.html immediately. Add **Open live notebook** in the result toolbar. Only on request, open analyse.ipynb in JupyterLite’s Notebook interface in that pane. Keep **Saved view** available. Use native cells, Run and Shift+Enter. Do not auto-run code or redirect exercise shortcuts into the live frame.
3. Publish analyse.ipynb beside sample_data/ with luxembourg_population.csv, lustat_population.xml and area_names.csv. Verify [kernel file access](https://jupyterlite.readthedocs.io/en/stable/reference/contents.html) and [compatible packages](https://jupyterlite.readthedocs.io/en/stable/howto/pyodide/packages.html). Keep the file tree intact.
4. In a fresh browser restart the kernel and run all 42 code cells in order. Check 690,959 residents and a gain of 8,986, plots, scikit-learn, SQLite, ipywidgets and the PyArrow Parquet round trip. Flag unsupported steps and offer saved results or local JupyterLab. Never label saved output as a successful run.

Keep the packaged introduction once. JupyterLite normally stores notebooks in IndexedDB for this site and browser profile. Clearing site data can remove edits. Use only JupyterLite’s built-in Save and Export actions.

## Demo layout

Copy the entire demo folder. Keep the five tabs directly above the panes and the compact toolbar inside each pane. Keep Python visible before saved outputs. Preserve demo.css, notebook.css, source/source.css and present.css. Offer present.qmd, present.css, present.js and municipalities.json together. The generated present.html remains self-contained.

## Search terms

Choose SEO phrases by relevance to the specific lesson. Keep a secondary term only if the page teaches it and it helps readers find the lesson. Remove broad labels, repeated variants, incidental mentions and instructional headings from keyword lists. Keep the existing sharing hashtag lists and platform settings unchanged. Keep both keywords and hashtags off blog cards. Regenerate the page heads from metadata/heads.

## Changes since v188

Use one notebook pane. Pair only the Quarto report with its source. Serve both frames from the same origin for linked navigation.

Use blog.html at the Atlas root as the reference for the host blog list. Read blog_policy.card and editorial.blog_excerpt from infographics.json. Show a linked title, one sentence and a quiet category and date line. Display zero keyword chips, hashtags, status badges or images on the list. Omit the language and date disclaimer. Use only the selected articles. Apply editorial.blog_status before counts, filtering and pagination. Keep excluded items in the Atlas. Preserve original dates and full article links. Do not create a second blog catalogue.

## Changes since v188

Replace demo.js and index.html together. Keep the short purpose below each map filename. The three .sql buttons show generated queries for the ranking, annual trend and canton leaders. Keep the notebook full width.

## Changes since v187

1. Replace Demo-Luxembourg-Population as a unit. Remove the old vendor/duckdb-mvp.wasm and source/reshape.sql from deployment. Keep the matching Parquet extension under vendor/extensions. Keep the client, worker, licences, engine.json and the versioned engine-*.bin. Serve the packed bytes unchanged without a Content-Encoding header for the original gzip payload. Do not fetch the runtime until the visitor activates SQL or starts the benchmark. If gzip stream decoding is unavailable, keep the JavaScript map and saved benchmark available.
2. Embed index.html once. For the three dashboard tabs, remove any host-injected source tabs, Run button, editor, Open full page link or fullscreen control. Use the packaged divider arrows. The package owns syntax highlighting, file buttons, the right-aligned Run beside Save code, reset and the result preview. Keep this separate from the Atlas Python and SQLite runners.
3. Preserve same-origin access between index.html and explore.html. Serve JavaScript modules with their proper MIME type. Keep static iframe scripts, downloads and workers available. The edited JavaScript runs in its own sandboxed frame with scripts only and a short-lived blob worker. Never grant that inner scratch frame same-origin access. The SQL runner accepts only names of the three active queries. Do not submit SQL from the page to a server.
4. Keep local.js, calculate.js and query.js together. The .sql tabs show generated queries that follow the current filters. Save code exports a snapshot. No static rank.sql, trend.sql or leaders.sql files need to be deployed. Verify activation, 12 leaders, returning to JavaScript, and preserved filters. Test the map on HTTP or HTTPS.
5. Rebuild Quarto source and dashboard examples with python build-source.py. Preserve source/lessons.js and source/rows.js.
6. Keep pack-engine.py for upgrades. Run python pack-engine.py /path/to/duckdb-mvp.wasm with the matching version outside the published tree. Verify the manifest, remove obsolete engine payloads, and deploy only the new compressed engine with its matching client, worker and extension. Do not ignore all .wasm files.

## Changes since v186

Replace infographics.json, atlas-offline.js, index.html, both SVG layouts, downloads, metadata and the refreshed notebook files together. Keep the existing five demo modes. The saved views need no new runtime.

## Chapter and example hierarchy · v187

1. Use the existing navy #153952 title with its turquoise #23b6ad left edge once per chapter. Keep the chapter contents together and leave a larger gap before the next chapter. Reserve that full-width treatment for chapter starts.
2. Use pale blue #dcebf3 with dark text for table and code headings. Keep syntax highlighting on the code itself. Give subsections smaller headings. Retain the distinct colours that identify parallel methods, series or interactive controls.
3. Draw conclusions and interpretation panels on pale mint #e7f3f1 with dark #164454 text, thin #bedbd7 border and normal body weight. Avoid a second title bar. Link only explicit labels and controls. In Data Mining keep the validation chapter under Related and leave the error comparison free of click targets.
4. Lead with the technical objective. When a lesson opens with a scenario, explain which comparison or method it teaches, then give the decision, why it matters and the relevant inputs. Use italics for the business question and example context. Keep headings, equations, chart scales, code and technical instructions upright. Use the same order in portrait. Avoid adding a scenario to a purely technical reference.
5. For lessons with lesson_context, technical_objective, business_question and example_data are already visible in both SVGs when embedded_in_svg is true. Do not duplicate them above or below the graphic. Expose them once to assistive technology through the accessible summary. Preserve the catalogue's updated dimensions and percentage hotspots. Rebuild downloadable SVGs, full PNGs and print assets together.

## Changes since v185

1. Replace the Atlas catalogue, viewer, metadata, graphics, sample_data and Demo-Luxembourg-Population together. Keep the existing five demo modes. Generate the offline copy from infographics.json.
2. Use Luxembourg Population across the Atlas. Show one Project walkthrough group first for demo_role=walkthrough and demo_name=Luxembourg Population. Keep Python, plots and SQL in their own disclosures. Preserve source indices for copy and run. Display plot_path below its code with an SVG download.
3. Build Previous, Next and lifecycle links only for the 36 example IDs in applied_project, in their eight-stage order. Lesson headings open lessons. Example links open the right disclosure and focus the snippet. Never infer membership from a technology or dataset name.
4. Use other data only when the method requires it. Explain why in additional_context. Render demo_role=additional inside closed Additional examples without project navigation. Respect publishing_demo.groups and keep the simulated visit benchmark separate and collapsed.
5. Serve sample_data/population_annual.csv, population.sqlite and population.sql together. Use the database indicated by each SQLite example. Run the separate DuckDB read_parquet example only with DuckDB. Reconcile Python, plots, SQL and dashboards to the saved STATEC snapshot across all years. Keep the public source link and use the local copy by default.
6. Link Hyparquet to https://github.com/hyparam/hyparquet and place the smaller internal tutorial link below it using publishing-further--hyparquet. Hyparquet reads Parquet in JavaScript. Keep the shared dashboard filters independent of the optional DuckDB-Wasm SQL engine. Serve the browser snippet from the Atlas root or resolve its relative URLs against that root.

## Changes since v184

1. Replace Demo-Luxembourg-Population intact, including demo.js, source/lessons.js and vendor/. Keep the existing site menu. Mount index.html once at full width without a second white introduction, title, source viewer or selector. Allow scrolling to reach the comparison below the results. Prefer a direct page. When embedding use same-origin hosting and allow scripts, downloads, workers and opening links in a new tab.
2. Keep the five existing hash routes. The notebook and report are pre-rendered. Place analyse.html and present.html in the result pane. Keep the four Quarto file buttons. Retire results.html and source/view-* panes. Old public requests to results.html can redirect to analyse.html.
3. For the three dashboards use the packaged labelled buttons. Preserve all code choices on mobile. Keep year, place and metric controls. Only the source selector has been removed. Keep same-origin messages between explore.html and its parent so the displayed SQL follows the filters.
4. Keep the explanation before the optional DuckDB download. Verify 2026 growth for Contern (+6.15%) before and after activation. Open the 12 canton leaders, change the measure, switch back and confirm that the original filters remain. Never preload DuckDB elsewhere.
5. Keep the five-view comparison and contextual Atlas links below the results. The highlighted row follows the active mode. The comparison explains what this edition downloads and what larger deployments would change.
6. The saved views are ready to publish. If refreshing sources, follow README.md. Quarto renders the executed notebook directly with saved outputs. The business report uses present.qmd. No persistent Python process is required.

7. Update the Atlas catalogue and offline viewer too. In publishing-overview, render publishing_demo.groups in order. For each group display title, text and the files whose paths begin with path_prefix. Add the benchmark lesson only where include_benchmark is true. Keep the fictional waiting time exercise separate from STATEC population data. Keep the lifecycle project_files labels in sync.

## Standing integration instructions

1. Under Tools, link Data Publishing & CMS Integration to /data-atlas/publishing-overview/. Render each architecture field from infographics.json before Tools, using path on desktop, vertical on mobile, summary and example. Render project_files on data_analytics_lifecycle.
2. Rename Experiments to Demo. Keep any existing inbound links working. Use the existing dark Luxembourg Population header and its Data Analytics Lifecycle link as the single introduction. Remove the white wrapper title, subtitle, introductory paragraph and redundant direct link above the iframe. Disable the host title block for this route only. Keep the site navigation and the demo’s Atlas links.
3. Copy Demo-Luxembourg-Population/ intact. Use its index.html as the page or embed it once in a full-width iframe. The packaged page owns the layout. Use the packaged split view for all five modes. On phones the code appears above the dashboard.
4. Keep #analyse, #present, #compare-js, #compare-parquet and #explore as the five tab links. The notebook and Quarto outputs are pre-rendered.
5. Serve over HTTPS from one origin, including vendor/, data/, source/ and the Parquet extension .wasm as application/wasm. Preserve the worker and extension paths. Check the map by choosing Growth rate and Contern in 2026. Expect 5,006 residents and +6.15%.
6. Across every Tools display, link name to url. If tutorial_id resolves to another Atlas topic, put a separate smaller, normal-weight “(check our Tutorial)” link below it using an explicit line break. Use the parent page URL plus #topic-id. Put feature_url, reference_url and readings under External resources. Keep that section separate from Tools.
7. [v180] Keep the colour explanation above each diagram. Use both project_files and publishing_demo.files for direct access to every demo. Preserve the links back to Data Atlas in each demo header.
8. [v181] Within each applied_project stage, group examples by subject in first-appearance order. Render one linked lesson heading per subject using the lesson name and canonical URL. Under it, indent each example and link to that URL plus # followed by its existing example ID. Open the correct code section on click, reload and browser history navigation. Keep the original flat sequence for Previous, Next and Restart. No new catalogue fields are needed.

## DuckDB delivery

1. Keep the existing Python and SQLite runners and their WebAssembly files. No changes to those runners are needed.
2. Copy the demo folder intact. Do not preload DuckDB on the Atlas, the Demo landing page or the initial map. Only the Load DuckDB SQL button or an explicit Run locally in benchmark.html should request its engine, worker, extension and client files.
3. Serve vendor/engine.json with revalidation. Keep the generated engine-*.bin as binary data. Its contents are already gzip packed for application-side decoding. Do not label those original bytes with a Content-Encoding header. Omit the uncompressed engine. Keep the Parquet extension. No compilation or installation step is needed.
4. Test with an empty browser cache and repeat after a reload. Only the versioned engine is explicitly cached. The extension, worker and other resources follow normal HTTP caching. If browser storage is unavailable, the demo still works. Confirm that JS filters stay usable if SQL loading fails.

## v183

Keep compare.html at the Atlas root beside atlas.js. Show share_path, open_graph.image_path and pinterest.image_path. Offer png_path as an alternate download alongside the SVG. Preserve chapter navigation and the image-only fallback for non-diagram topics. Copy the full demo folder including benchmark.html. The saved results need no SQL download.

## v184
Replace the 188 social and 188 Pinterest PNGs at the same paths. Publish their updated alt text and metadata from infographics.json. The two files are complete compositions. Show them uncropped with contain sizing. Do not generate previews from the first SVG panel. Refresh cached previews after deployment where supported.

### Curated blog

Only 16 articles are selected in this release. This is an editorial choice, not a fixed quota. Exclude short references, indexes, tool lists and topic collections even if recently added. Keep new lessons excluded until individually selected. Never fall back to change_type for eligibility. Use at most four specific SEO phrases per page, including its primary topic, and zero chips or hashtags on the feed. Keep search of Atlas lesson bodies independent of blog selection.

## Sharing checklist for every demo

Even a single-mode demo needs its own sharing images, alt text and destination copy in `infographics.json`. Use `applied_project.demo_page.sharing.platforms` for Luxembourg Population and `demo_pages[].sharing.platforms` for additional demos. Match all chapter `share.platforms` destinations and their fields. Replace sample metadata before publication.

Pass `platforms` through the standard Share menu. Choose the selected destination’s text, title or description, attach its permitted hashtags once and respect empty lists. Use one Threads topic and the portrait for Pinterest. Where prefill is unavailable, offer copyable text. Copy link stays URL-only. Preserve the active report, layout and filters in the URL. Exclude edits, notebook contents and browser storage. Test a reopened link and run `python metadata_release.py` from the Atlas root before release.
