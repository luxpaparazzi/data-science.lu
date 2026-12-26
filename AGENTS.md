# Project instructions

## Purpose and structure

### Mandatory file access and reload rule

- **Never use Git, shell indirection, session logs, generated copies or guessed paths to read project files.** Open and edit workspace files directly with the workspace file tools.
- **Never use session logs or transport logs to investigate ordinary project behavior.** Read the actual source, catalogue, test, CSS or script in the workspace.
- Before executing jobs which could require permission state what you want to do and why it could require specific permissions.
- **For every Atlas update, render first with the verified full Quarto workflow, wait for it to complete, then reload the shared Atlas preview.** Reload means regenerate and republish the Atlas preview, not merely call a browser reload on an unchanged tab.
- **Do not stop at a browser reload, metadata check or partial render.** Verify the changed catalogue content in the generated files and in the live page after the render finishes.
- Git and shell commands are for git status, diffs and explicitly needed build/test commands only; they are not file-reading tools.
-  Always write clean code, which can be easily read by humans, add comments in all your scripts which help understand the workflow and operations done, JS is not alwayss easy to read. Use functions with meaningful names.
- Do not overfit, make clean adjustements which will work for future content without having to fix again and agains
- This is a multilingual Quarto educational site about the world of data, from roles and methods to tools and real-world analysis. Write concise, visitor-facing explanations.
- The Data Atlas is published at `/data-atlas/` and as direct, indexable `/data-atlas/<topic>/` pages generated from `assets/data_atlas/infographics.json`. Site-owned sources, builds and tests live in `atlas/`; post-render publication uses `data-atlas/index.qmd` as the Quarto site shell. Preserve legacy fragments, topic links and browser history. Follow the relevant supplied conventions in `assets/data_atlas/AGENTS.md`.
- Keep site-authored static styles in CSS files; Atlas reader, integration, example and setup-editor styles live in `atlas/runtime/` and are published alongside the reader. Calculated layout values may remain dynamic.
- Keep shared site navigation and Atlas catalogue data in cacheable scripts rather than duplicating them in every page; retain topic-specific SEO metadata in the HTML.
- Limit landscape Atlas graphics to 68rem and portrait graphics to 28rem, preserving responsive scaling, original SVG aspect ratios and horizontal panels. On wide screens keep the sidebar, centred content and toolbar together within a centred maximum width; keep full-width header backgrounds. Keep site navigation and language icons in the top bar, and atlas topics in a visible sidebar on wide screens and an accessible menu on smaller screens. Fullscreen hides only the site header and retains the atlas toolbar; its logo restores normal navigation.
- Use the supplied horizontal logo in both orientations, including the fullscreen navigation control.
- The integrated atlas selects graphics automatically; keep orientation changes, horizontal graphic panels and the current reading position working on direct topic pages. Image downloads in the sharing panel always use the landscape SVG or PNG regardless of display orientation; portrait PNGs are not required, even if the supplied catalogue or atlas instructions mention them. Topic search is accessible from the atlas toolbar. Preserve the supplied files unchanged unless explicitly authorized; layout comparison is for testing only.
- Preserve existing Atlas controls and behavior unless explicitly instructed otherwise. Do not add separate SVG or PNG toolbar buttons; keep those downloads in the sharing panel. Check automatic orientation during rapid navigation in Firefox as well as the site preview.
- Sidebar title links navigate and open their branch without collapsing open branches; disclosure arrows and keyboard-operated summaries can collapse them.
- Place the Atlas cookie preferences control at the end of the Atlas content, not beneath the navigation.
- Atlas sharing uses the site header button, with a toolbar button when fullscreen hides the header. Generate direct `/data-atlas/<topic>/` pages and dynamic metadata from the catalogue's SEO and social fields, including complete JSON-LD author and educational data and verified modification dates. Load neighbouring topics progressively; retain `/share/<topic>.html` redirects. Compose destinations from their `share.platforms` fields and `share.url`, except Pinterest, which uses the catalogue's `pinterest` title, description, image URL and alt text without appended hashtags. Keep captions and hashtags editable, and retain native sharing and manual copy and download fallbacks.
- Test Atlas Bluesky and WhatsApp prefilled composers on target devices before deployment.
- The sharing panel keeps its text fields, social and Pinterest previews, and readable platform-specific fields inside a collapsed details section. Keep platform drafts independently editable, provide separate Pinterest title, description and alt-text copy buttons, and identify when a site page uses its social image for Pinterest.
- Use the supplied text and tags for each sharing platform without adding hashtags. Show the selected platform's prepared post, counts and warnings; preserve complete interactive URLs, and distinguish copying the entire Atlas link from sharing a topic.
- Other site pages use the same sharing menu with their canonical URL, current fragment and available page preview; infographic downloads remain specific to Atlas topics.
- Site-page social metadata is maintained in `atlas/site-social.json`; regenerate its 1200 × 630 PNG cards with `python atlas\generate-site-social.py` (Pillow required). Atlas topic metadata and social cards come from the supplied catalogue. The publisher validates both sets and adds site-page metadata for every indexed HTML page.
- Read the supplied demo's `SITEBUILDER.md` and `website-changes/README.md` before every Atlas update. Blog cards show the catalogue's category, editorial date label, date, title and excerpt, plus the site's Pinterest thumbnail. Apply `editorial.blog_status` before filtering, sorting, counting and pagination; sort by the latest major update or creation date and retain catalogue order for ties.
- The sharable-pages directory offers independent social, downloadable PNG and Pinterest image toggles, shows available images only, exposes hashtags, and supports combinable type, language, category and hashtag filters with browser history.
- Atlas breadcrumbs start with "Disciplines" except in Tools; the sidebar retains "Data Disciplines".
- Show catalogue explanations below their matching atlas graphics. Additional non-duplicated context from former discipline pages is retained in `archive/atlas-additional-context.qmd` for later review; keep the supplied reader unchanged.
- Render visible infographic and Further Reading titles from `heading.title`, independently of SEO metadata. Below 600px, stack formula and tool-table records with labels derived from their catalogue columns while preserving desktop tables.
- Keep the atlas chapters in catalogue order. Data Analytics is an editorial umbrella for Data Analysis / Business Analytics, Business Intelligence and Data Science; Data Engineering supports them. These are useful relationships, not universal job boundaries.
- Group the sidebar's discipline chapters by catalogue navigation group beneath Data Disciplines; Tools is a separate peer at the same level.
- Give each topic one sidebar home. Data Analytics is a direct chapter link; use the catalogue's section groups and clickable `heading_target` without a duplicate child, and do not add related-topic shortcuts to the sidebar.
- Time Series has 18 canonical pages in five sections. Keep its contextual Data Visualization link in chapter content rather than duplicating it in the sidebar, and preserve query strings and fragments when redirecting catalogue aliases. Render its reference table and independent interactive plots alongside the static graphics.
- Use chapter, section, topic and example in visitor-facing Atlas text; retain schema keys and external course titles unchanged.
- Keep Publishing after Git in Tools, followed by its Further Reading, the Tools formula recap and the tool directory. Render the overview's catalogue-provided clinic report, explorer and benchmark links.
- Group examples for display by the catalogue's project membership and `demo_role`, preserving original indices and IDs. Show the Luxembourg lifecycle as an eight-stage tabbed worked project; group its example links by lesson in first-appearance order while retaining the original Previous, Next and Restart sequence.
- Publish `assets/data_atlas/Demo-Luxembourg-Population/` unchanged except for the generated copy's canonical and sharing URLs, which must use `/demos/luxembourg-population/`, and omit the obsolete `vendor/duckdb-mvp.wasm` and `source/reshape.sql`; retain the packed engine, manifest, client, worker, licences and Parquet extension. Embed its entry point once and use its own source, sandboxed Run and paired-document controls. Load DuckDB only after selecting "Load DuckDB SQL" or the benchmark's explicit "Run locally".
- Serve the demo engine manifest with revalidation and the precompressed engine `.bin` as ordinary binary bytes without a `Content-Encoding` header. GitHub Pages serves the Parquet extension `.wasm` as `application/wasm`.
- Keep the supplied Atlas `compare.html` and `atlas.js` together; publish the demo's saved benchmark without preloading DuckDB. Its explicit "Run locally" control may load the engine.
- The Demo navigation link opens `/demos/luxembourg-population/`; its adjacent menu lists Luxembourg Population first and the existing `/experiments.html` pages as Testing. Preserve localized routes and both former `.html` redirects with their query and fragment.
- Let the supplied demo size its own workspace; resize only the outer frame. Connect its share button to the standard site menu with the supplied share-state module, and exclude `templates/` from publication.
- An unfragmented demo opens the Quarto report; keep explicit mode fragments on the host URL and preserve browser history.
- Embedded demo links to Atlas lessons must open the site’s direct topic pages with navigation, including on local previews. Preserve Further Reading fragments and keep the supplied standalone reader unchanged.
- Build the on-demand JupyterLite notebooks from `atlas/jupyterlite-requirements.txt`; stage both notebooks and their supporting files together (26 files in v234). Keep the saved notebook mounted, never autorun cells, and retain exercise navigation when returning from the live view. Preserve `session=live` in shared settings and never clear existing workspaces when opening an original copy.
- Saved notebook stage links scroll within the notebook pane without moving the surrounding page.
- To render locally, install the JupyterLite requirements in an isolated Python environment and put its scripts directory on `PATH`; the post-render build requires `jupyter-lite`. First-time notebook and package loading may need network access, and browser-stored edits must be downloaded for safekeeping.
- Render catalogue architecture diagrams in both orientations, with the supplied colour explanation above each diagram, and include project file links. In Tools, link product names to official URLs and put resolved tutorial links on their own smaller line; keep external resources separate.
- Render Further Reading groups, lesson and related links from the catalogue. The dashboard benchmark separates paired browser cache timings from uncached server timings and links to the standalone viewer and CSV files.
- Keep shared topics in one primary chapter, with related links where appropriate. Statistics and machine learning are transversal; experimental design belongs to Statistics.
- On other site pages, the Data Atlas and Tools headings both open dropdown menus. The Data Atlas menu links to chapter introductions; Tools contains the top-level Python, SQL, Git and Publishing introductions. Preserve accessible mouse, keyboard and touch navigation and links back to the main site.
- Keep the site header pinned while scrolling. On mobile, keep it compact, with navigation wrapping onto additional lines instead of scrolling and search on the right. Atlas swipes navigate topics without intercepting horizontally scrollable graphics or code.
- On every atlas-related update, inspect the latest supplied atlas catalogue and files for new, changed or removed topics, refresh the published resources and affected site links, and verify paths, targets and rendering. Treat the supplied atlas files as read-only unless explicitly authorized to edit them.
- Do not rename generated page URLs without a good reason: external sites may link to them. Preserve existing URLs and meaningful fragment links when migrating; `atlas/publish-atlas.ts` publishes redirects to the current atlas where appropriate.
- Retired example sources are preserved in `archive/`, excluded from Quarto and crawler access. Review useful examples against the current atlas before reuse. Keep runnable examples self-contained, explain their assumptions and distinguish illustrative data from real evidence.
- Regression tests must not import from the ignored archive; historical test fixtures live in `atlas/test-fixtures/`.

## Graphics and examples

- Keep SVGs editable, readable and consistent with the existing atlas visual language. Do not remove originals without approval.
- Provide descriptive text, stable IDs, appropriate related links, and commented copyable examples where code helps. Verify formulae, examples, units and calculations; conceptual graphics need not have artificial code.
- Show catalogue interpretations beneath their examples, followed by external documentation. Go further reveals its resources directly.
- The always-visible Atlas Display preferences start inline after their label, wrap compactly, and include SQL, Python, Git, Tools and External sources; each controls matching disclosures and is remembered across topics and visits.
- The integrated atlas enhances supported Python snippets with editable, on-demand Pyodide execution in a worker and highlights edits using highlight.js from jsDelivr. Seaborn and Plotly are installed on demand through Pyodide's micropip from PyPI. Keep the supplied reader unchanged; label illustrative sample inputs, include them when copying or running, and report missing inputs, unsupported packages and execution errors honestly. PySpark requires a local environment and has no in-browser result pane.
- Merge site-specific example deltas with the supplied catalogue using `atlas/runtime/atlas-catalog-deltas.js`; Git's illustrative outputs live in `atlas/runtime/atlas-git-output.json` and are matched against the exact upstream source. Do not edit the supplied catalogue to add site-specific content.
- Publish the supplied `assets/data_atlas/sample_data/` files unchanged at `/sample_data/` and block both paths in robots.txt. Python examples use fresh copies of the supplied files; sample web responses use the downloaded files in the browser and must not send authentication headers to them.
- SQLite examples use the supplied database named by the catalogue, loaded into a fresh in-memory copy for each run. Keep its download accessible, allow editing a catalogue setup when present, and regenerate results for all supported SQL examples.
- Use the catalogue's example setup without site-generated substitutes. Setup disclosures share one lazily loaded, reusable iframe editor; Copy and Run combine the edited setup and code. Offer Python Run only when the catalogue marks it browser-runnable.
- Atlas results are generated during Quarto pre-render, including with `--no-execute`. The build needs Node.js and access to Pyodide packages. Attempt all Python and supported SQL examples without a separate review list; report runtime limitations and execution failures explicitly. PyTorch, Dash and other unsupported browser packages need a separate runtime; do not treat these expected limitations as successful example executions.
- Avoid duplicated explanations and graphics unless the extra context serves a clear purpose.

## Localization and search

- Maintain English, French and German site navigation and preserve language preference; use explicit English fallback where a translation does not exist. Hide language flags on pages with no translations.
- The production canonical URL is `https://www.data-science.lu`. Maintain the sitemap, robots file, meaningful titles and descriptions, and crawlable links. 
- IndexNow runs only in the GitHub Actions job after a successful production Pages deployment. Keep its root verification key public, verify the deployed build marker and key before sending, and never make an IndexNow failure block deployment.
- Publish no standalone implementation HTML as indexable content. Recursively add `noindex,nofollow` to `_site/assets/data_atlas/**/*.html` and `_site/jupyterlite/**/*.html`, and block `/assets/` and `/jupyterlite/` in robots.txt. Keep `/assets/social/` crawlable for social previews. Keep only the integrated Quarto demo and study routes crawlable. The `benchmark.html`, source previews, notebook views and supplied offline reader are implementation assets, not search landing pages.
- To rotate the IndexNow key, update the key constant in `atlas/indexnow/submit.js`, the root key filename and contents, and the resource entry in `_quarto.yml` together. Deploy and verify the new file before submission.
- The independent orphan branch `indexnow-state` contains the last successfully processed canonical-URL hashes; do not reset it. IndexNow submissions are paused until the fingerprints are migrated against the exact last successfully processed deployment and meaningful changes are reviewed. Keep pending changes and the existing state intact.
- Use the sitemap as the page inventory but exclude noindex pages, `sharable-pages.html`, Testing pages (`experiments.html`) and their linked salary/wage notebooks in every language. Do not exclude Atlas lessons about statistical testing. Do not alter the sitemap solely for IndexNow.
- Before enabling submissions, replace the legacy comparison with versioned fingerprints of explicitly selected teaching content; exclude metadata, presentation, image bytes, equivalent code and other maintenance-only changes. Record the deployment SHA, fingerprint version, affected fields and review decisions; do not infer substantive changes from hashes alone.
- The local IndexNow audit reads the latest published state but uses the legacy comparator. Its URL list is not approved for submission. Compare against the actual last successful deployment, retain pending changes, and test metadata-only releases, equivalent code, substantive changes, moves, deletions, missing state and unchanged replay before lifting the hold.
- Keep sitemap modification dates tied to verified editorial changes; do not replace them with render or deployment timestamps. IndexNow does not replace the XML sitemap or Google Search Console.
- Atlas fragments are navigation within one page; do not list fragments as separate sitemap entries. List the standalone topic pages instead.
- Generate the categorized Atlas topic directory from the catalogue. Only documented `published_on` supplies publication metadata; use major-update dates for modification metadata and the explicit `sitemap_lastmod_on` override when present, including null to omit it. Do not invent dates for repairs, wording, layout or rebuilds. Keep sharing utility pages crawlable but noindex.
- The sharing panel uses one editable caption and hashtag draft for all destinations. Keep service buttons independent of clipboard permission, preserve report URLs, and use the catalogue's preferred hashtags and portrait Pinterest image.
- LinkedIn share links use the platform-specific caption and hashtags until the corresponding shared field is edited. The Facebook sharer passes the shared caption and hashtags in its `hashtag` parameter; the user verified this in Facebook's composer, but the behavior is undocumented for multiple words. Configure the public Facebook App ID in `_translations/share-head.html` only to use the Feed Dialog instead; its redirect URI is `https://www.data-science.lu/` and must be allowed in the Facebook app settings.
- Google Analytics 4 uses `_translations/analytics.html` with Quarto's express cookie consent, which blocks the Google script itself until tracking is accepted. Direct Atlas topic changes emit consent-gated virtual pageviews. AdSense is gated by targeting consent and has separate consent requirements; the standalone Atlas reader is not instrumented.

## Validation

- Reuse the verified commands below. Choose the smallest relevant test set and combine related tests in one invocation. Do not retry equivalent command variations without a concrete reason, and do not repeatedly request approval for substantially the same command.
- Run the full render for site changes; it runs the configured pre- and post-render scripts. Check the atlas, legacy redirects, graphics, navigation, links and mobile layouts as relevant.
- Keep the shared browser preview in landscape orientation; restore it after any portrait testing.
- Run example code with suitable dependencies and verify meaningful results. Respect SQL dialects and disclose when a database-specific example has not been run on its target database.
- Do not overwrite or delete unrelated user changes. Preserve generated and original files unless a task explicitly calls for changing them.

### Verified Windows PowerShell commands

#### Change workflow audit

- Reuse the existing catalogue, renderer, styles and example controller before introducing any topic-specific or platform-specific implementation.
- Never add content-specific branches for names, paragraphs, topics, fragments or benchmark types. Derive headings, links, labels, IDs, demo settings, implementations and benchmark viewers from catalogue fields and generic data structures. A rule must handle every matching catalogue record, not one named example.
- Do not rebuild, translate or restate supplied Atlas content in a second renderer. If catalogue fields appear inconsistent or insufficient, inspect `assets/data_atlas/infographics.json`, its supplied `SITEBUILDER.md` and `AGENTS.md`, and the existing offline reader first.
- Ask for clarification instead of guessing when the supplied instructions conflict, omit a required behavior, or do not match the existing host renderer. Do not create a custom data model or special alignment as a workaround.
- Run the normal Quarto render once and allow all configured pre- and post-render scripts to finish. Do not delete `_site`, stop or restart the existing preview server, copy generated files manually or add a second publisher.
- Verify the actual browser page, including desktop and narrow layouts, standard code-box controls, contrast, saved and live results, navigation and direct links. Do not infer UI correctness from static HTML or tests alone.
- If a full render fails, fix the standard build or environment prerequisite only; do not bypass the failing post-render script or replace it with a manual process.

Atlas and site updates have one source of truth: `assets/data_atlas/infographics.json` and the supplied Atlas assets and instructions. Do not maintain a second hand-written catalogue, duplicate page renderer or manual post-render translation. The Quarto post-render scripts publish the direct Atlas pages, search data, assets and redirects automatically.

For every integrated Atlas or site change, use this process:

1. Edit only the site-owned source or host integration file identified by the task; preserve supplied Atlas files unchanged.
2. Run `quarto render --no-execute` once. Wait for its post-render scripts to finish; do not add, stop or restart a preview server merely because a normal render is running.
3. Refresh the existing preview at `http://127.0.0.1:18765/`; do not start another server or clear `_site` for ordinary content updates.
4. Run focused tests for the changed host surface, then the consolidated validation command once if the change affects the integrated site.
5. Complete the task only after confirming the existing preview remains listening and returns HTTP 200 for the homepage and the changed direct page. A completed Quarto render must never be reported as preview-ready until this check passes.

Never use a second publisher, stop the preview process, delete `_site`, or manually copy generated pages to make a render appear. Generated `_site` content must appear only through the normal Quarto pre-/post-render pipeline.

After one go-ahead, complete the requested work and checks autonomously. The user's time matters: minimize approval prompts throughout the task, not just during validation.

- Use built-in file, search and edit tools for repository inspection and changes. Do not launch PowerShell, Node, Python or Git merely to read, search, summarize or manipulate project files when those tools can do the job.
- Access project files directly through workspace paths. Do not use session-state logs, temporary downloads, hidden exports, shell tricks or other indirect access for ordinary repository inspection or editing.
- Run the consolidated validation routine once for the integrated changes instead of issuing separate build, test and Git commands. Do not retry equivalent commands or repeatedly ask for substantially the same permission. Do not use Git except where requested or required by the validation routine.
- Do not bypass approval controls. If a necessary operation still requires approval, ask only for that operation; if permission is unavailable or declined, explain the blocker rather than repeatedly prompting.
Tell the user clearly when the integrated preview is stable and ready for manual testing, even if automated checks are still running. Put lines of asterisks above and below the readiness message so it is hard to miss. Do not announce readiness while a render is replacing the preview or before integration is complete.

For a complete build and the main automated checks, run this single command from the repository root:

```powershell
quarto run atlas/validate-site.ts --no-execute
```

Locally this also runs the IndexNow tests and a read-only preview against the latest published state; it does not submit URLs. Its legacy comparison is unreviewed and must not be used as a submission list. At the end it checks Git status and staged/unstaged whitespace, then reports the latest main-branch GitHub deployment and confirmed IndexNow submissions. Reading job logs may require `GH_TOKEN` or `GITHUB_TOKEN` with Actions read access; without it the report explicitly says the submission details are unavailable. These checks do not change Git state. Missing references and unavailable reports are reported for review without blocking the site build. GitHub Actions runs IndexNow tests and the authoritative preview separately, but submissions remain paused as described above. Browser checks and the Pillow-dependent social-card test still require separate validation. Node dependencies for the site and IndexNow, and JupyterLite on `PATH`, are prerequisites.

For focused checks, use:

```powershell
& 'C:\Program Files\Quarto\bin\tools\x86_64\deno.exe' test --allow-read --allow-write --allow-run atlas\atlas-frame_test.ts _translations\build-notebooks_test.ts atlas\publish-atlas_test.ts
```

For a narrower change, use the same Deno command with only the relevant test file or files. Run the SQL execution tests with:

```powershell
node --test atlas\atlas-sql_test.js atlas\atlas-shared-data_test.js
```

Check the worktree and whitespace with:

```powershell
git --no-pager status --short
git --no-pager -c core.safecrlf=false diff --check
```

The local preview uses `http://127.0.0.1:18765/`. Reuse a responsive existing preview instead of starting another server. Check it with:

```powershell
curl.exe --noproxy '*' -I http://127.0.0.1:18765/data-atlas/
```

If needed, start this non-caching preview as a long-running process; it serves the rendered `_site` directory and avoids stale browser previews:

```powershell
@'
import functools
import http.server

class PreviewHandler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        if 'If-Modified-Since' in self.headers:
            del self.headers['If-Modified-Since']
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

handler = functools.partial(PreviewHandler, directory=r'C:\src\data-science.lu\_site')
http.server.ThreadingHTTPServer(('127.0.0.1', 18765), handler).serve_forever()
'@ | python -u -
```
