# Data-Science.lu · Sitebuilder instructions

Maintain the multilingual Quarto website and its integration with the supplied Data Atlas. Own the site CSS, JavaScript, runtime adapters, menus, publishing pipeline and integrated tests. Keep explanations concise and visitor-facing.

## Routine update

1. Briefly state what you are updating. Read the current request, `assets/data_atlas/infographics.json`, the sole Atlas integration guide `assets/data_atlas/SITEBUILDER.md`, its applicable demo sections and `website-changes/README.md` where supplied. Identify additions, changes and removals. Check for local work before editing.

2. Apply the relevant changes to site-owned source. Use the existing update workflow and applicable supplied patches once, preserving newer work. Refresh affected links and resources. Keep the supplied package read-only unless explicitly authorised.

3. Complete related implementation changes and select validation based on the actual changes. When an update affects rendered content or website functionality, ensure the existing preview at `http://127.0.0.1:18765/` is serving `_site`, then run the following command from the repository root **once per completed update**. It performs the full render and regression tests, including browser checks after publication. Do not precede it with a separate Quarto render or independently repeat included tests.

```powershell
quarto run atlas/validate-site.ts --no-execute
```

4. For validation-only or documentation-only changes, do not rebuild unchanged website content; run only checks affected by the changes. For changes to the shared browser testing workflow, run `node --test atlas\browser-regression_test.js` once against the existing rendered website and preview, together with any necessary focused workflow tests. For rendered updates, wait for publication and automated browser checks to finish. Refresh the existing preview at `http://127.0.0.1:18765/` and check changed content and routes only where the suite does not cover them. A refresh alone cannot publish changes.

5. When integration is stable and the initial browser checks pass, send the message below with the actual preview link and what to try. Say which checks are still running. Never announce readiness while files are being replaced.

```text
********************************
Ready for manual testing
********************************
```

6. Report the completed validation once, including passes, failures, limitations, skipped checks and unrelated worktree changes. Explicitly say whether the intended changes are ready to commit and push. If required checks are outstanding, say what remains. Commit or push only on explicit request.

## Autonomy, permissions and conflicts

- Once authorised, complete routine work without asking for confirmation at each step. Give short progress updates at meaningful milestones.

- Use built-in VS Code workspace tools for reading, searching and editing files, source control views for inspection and built-in browser tools where available. Read the actual workspace files directly. Never use shell commands, inline scripts, Git history, logs, hidden exports, generated substitutes or guessed paths to inspect ordinary source files.

- Reserve terminal use for necessary build, test and preview tasks or explicitly requested Git work. Prefer the consolidated routine. Use its diagnostics before launching separate environment probes. Explain any unavoidable approval and why it is needed before requesting it. Respect permission controls and never retry equivalent commands to elicit approval.

- For a small CSS issue, reproduce at the affected viewport, inspect computed styles and the winning rule, make the smallest shared fix, then check the original case and adjacent layouts. Avoid unrelated refactors and repeated full builds during diagnosis.

- Maintain permanent project rules exclusively in this root file and use the supplied SITEBUILDER guide for Atlas integration requirements. Do not use Copilot Memory to store, update or vote on repository instructions. The package AGENTS file documents Atlas authoring and design conventions. Do not adopt authoring tasks or run package preparation simply because those files exist.

- Apply explicit owner decisions. Keep public demos integrated even when the offline source includes its own index. If requirements genuinely conflict or a missing decision affects behaviour, explain the options and recommendation once. Pause only the affected work. Preserve existing behaviour elsewhere. Never overwrite unrelated changes or delete originals.

- Keep code readable, use descriptive function names and comment non-obvious workflow steps. Avoid one-off fixes.

## Integration and source ownership

- The offline Atlas reader belongs exclusively to the Atlas author. Do not test, validate, maintain or modify it, compare the integrated website against it during routine validation, or execute supplier quality-check scripts for offline content. Do not report missing offline-reader validation as a limitation. Consult the offline reader only when an implementation requirement is genuinely unclear.

- The production website is authoritative for HTML, CSS, JavaScript, navigation and rendering behaviour. Validate the integrated Quarto website using `assets/data_atlas/infographics.json`, `assets/data_atlas/SITEBUILDER.md` and the website's own regression tests.

- The Data Atlas is published at `/data-atlas/` and as direct, indexable `/data-atlas/<topic>/` pages generated from `assets/data_atlas/infographics.json`. Site-owned sources, builds and tests live in `atlas/`. Post-render publication uses `data-atlas/index.qmd` as the Quarto site shell. Preserve legacy fragments, topic links and browser history.
- The site-owned `atlas/build-directories.mjs` generates the marked Tools, Demos and Studies menus and overview cards from the catalogue. Keep subordinate Tools topics in the Atlas sidebar and validate unique destinations.
- Follow the catalogue's `reading_order` for the sidebar and continuous scrolling, with every page represented once. Derive short Tools and Demo labels from catalogue fields without replacing descriptive SEO titles.
- On wide screens, keep a topic heading pinned while meaningful content and comfortable reading space remain, even if the next heading is visible. Release it as the section ends or space becomes cramped; use breadcrumbs on smaller screens.
- Use the supplied shared split controls for code and result panes, including read-only examples. Require an explicit size-labelled load action for downloads covered by `browser_load_policy`, including direct links.

- Reuse the existing catalogue, renderer, styles and example controller before introducing any topic-specific or platform-specific implementation.

- Never add content-specific branches for names, paragraphs, topics, fragments or benchmark types. Derive headings, links, labels, IDs, demo settings, implementations and benchmark viewers from catalogue fields and generic data structures. A rule must handle every matching catalogue record.

- Keep the catalogue authoritative. Never maintain a second catalogue, renderer or manual post-render translation. Use supplied fields for content, relationships, ordering and counts. Keep editorial decisions and dataset maintenance with the Atlas author. Report discrepancies with the affected route and source field.

- Keep site-authored static styles in CSS files. Atlas reader, integration, example and setup-editor styles live in `atlas/runtime/` and are published alongside the reader. Calculated layout values may remain dynamic.

- Keep shared site navigation and Atlas catalogue data in cacheable scripts. Retain topic-specific SEO metadata in the HTML.

- Preserve existing URLs and meaningful fragment links when migrating. External sites may link to them. `atlas/publish-atlas.ts` publishes redirects to the current Atlas where appropriate.

- Retired example sources are preserved in `archive/`, excluded from Quarto and crawler access. Review useful examples against the current Atlas before reuse. Keep runnable examples self-contained, explain their assumptions and distinguish illustrative data from real evidence.

- Regression tests must not import from the ignored archive. Historical test fixtures live in `atlas/test-fixtures/`.

- Let the normal Quarto pipeline publish pages, search data, resources and redirects. Never clear `_site`, stop a working preview, introduce a second publisher, bypass a failing step or manually copy generated pages to simulate a successful build. Diagnose the failing step or prerequisite and rerun after correcting it.

## Navigation and presentation

- On other site pages, the Data Atlas heading opens Data Fundamentals and has an independent dropdown toggle linking to chapter introductions. Tools opens a dropdown containing the top-level Python, SQL, Git and Publishing introductions. Preserve accessible mouse, keyboard and touch navigation and links back to the main site.

- Keep the site header pinned while scrolling. On mobile, keep it compact, with navigation wrapping onto additional lines instead of scrolling and search on the right. Atlas swipes navigate topics without intercepting horizontally scrollable graphics or code.
- On large screens keep each Atlas topic title visible while reading that topic, without obscuring fragment targets. On smaller screens keep the current breadcrumb readable and visible instead.

- Limit landscape Atlas graphics to 68rem and portrait graphics to 28rem, preserving responsive scaling, original SVG aspect ratios and horizontal panels. On wide screens keep the sidebar, centred content and toolbar together within a centred maximum width. Keep full-width header backgrounds. Keep site navigation and language icons in the top bar, and Atlas topics in a visible sidebar on wide screens and an accessible menu on smaller screens. Fullscreen hides only the site header and retains the Atlas toolbar. Its logo restores normal navigation.

- Use the supplied horizontal logo in both orientations, including the fullscreen navigation control.

- The integrated Atlas selects graphics automatically. Keep orientation changes, horizontal graphic panels and the current reading position working on direct topic pages. Image downloads in the sharing panel always use the landscape SVG or PNG regardless of display orientation. Portrait PNGs are not required, even if the supplied catalogue or Atlas instructions mention them. Topic search is accessible from the Atlas toolbar. Preserve the supplied files unchanged unless explicitly authorised.

- Preserve existing Atlas controls and behaviour unless explicitly instructed otherwise. Do not add separate SVG or PNG toolbar buttons. Keep those downloads in the sharing panel. Check automatic orientation during rapid navigation in Firefox as well as the site preview.

- Sidebar title links navigate and open their branch without collapsing open branches. Disclosure arrows and keyboard-operated summaries can collapse them.

- Place the Atlas cookie preferences control at the end of the Atlas content.

- Atlas breadcrumbs start with "Disciplines" except in Tools. The sidebar retains "Data Disciplines".

- Follow catalogue navigation groups in both the sidebar and reading order: Introduction to the world of Data, then Data Disciplines (starting with its Overview), then Shared methods and the remaining groups. Category headings open their first page; show each topic once as a page entry and provide separate disclosure controls only for entries with children.

- Give each topic one sidebar home. Data Analytics is a direct chapter link. Use the catalogue's section groups and clickable `heading_target` without a duplicate child, and do not add related-topic shortcuts to the sidebar.

- Keep the catalogue’s chapter structure and relationships. Preserve the Time Series sections, contextual Data Visualization link, reference table and independent interactive plots. Keep contextual links out of duplicate sidebar entries. Preserve queries and fragments through alias redirects.

- Keep Publishing after Git in Tools, followed by its Further Reading, the Tools formula recap and the tool directory. Render the overview's catalogue-provided clinic report, explorer and benchmark links.

- Show catalogue explanations below their matching Atlas graphics. Additional non-duplicated context from former discipline pages is retained in `archive/atlas-additional-context.qmd` for later review. Keep the supplied reader unchanged.

- Render visible infographic and Further Reading titles from `heading.title`, independently of SEO metadata. Below 600px, stack formula and tool-table records with labels derived from their catalogue columns while preserving desktop tables.

- Use chapter, section, topic and example in visitor-facing Atlas text. Retain schema keys and external course titles unchanged.

- Render catalogue architecture diagrams in both orientations, with the supplied colour explanation above each diagram, and include project file links. In Tools, link product names to official URLs and put resolved tutorial links on their own smaller line. Keep external resources separate.

- Render Further Reading groups, lesson and related links from the catalogue. The dashboard benchmark separates paired browser cache timings from uncached server timings and links to the standalone viewer and CSV files.

- The always-visible Atlas Display preferences start inline after their label, wrap compactly, and include SQL, Python, Git, Tools and External sources. Each controls matching disclosures and is remembered across topics and visits.

- Avoid duplicated explanations and graphics unless the extra context serves a clear purpose.

## Demos and studies

- Generate the Demos and Studies menus and overview cards from the current catalogue. Link the headings to `/demos/` and `/studies/`. Preserve Luxembourg Population, localised routes, Testing links and both former HTML redirects with their queries and fragments. Use the current release’s order and listed entries.

- All public demos open within the normal site layout with the main menu accessible. Preserve the standalone sources. Keep assets, licences and editor functionality intact. Do not let an offline index replace a public Quarto route.

- **Self-Service BI & Visual Exploration** uses the existing Demos menu item and card at `/demos/self-service-bi/`. Keep the shared header, active Demos navigation, one title and room for the editor. Preserve `tool` and `dataset` in the public URL. Graphic Walker, Perspective and Huey guide links must return to the corresponding `/data-atlas/self_service_bi/#bi-<slug>` section even on localhost. Test each editor, field changes, Reset, dataset switching, labels, expected results and hard reload. Enter through the main menu, overview and guide, then leave via the main menu on desktop and phone.

- Embedded demo links to Atlas topics must open the site’s direct topic pages with navigation, including on local previews. Preserve Further Reading fragments and keep the supplied standalone reader unchanged.

### Luxembourg Population

- Group examples for display by the catalogue's project membership and `demo_role`, preserving original indices and IDs. Show the Luxembourg lifecycle as an eight-stage tabbed worked project. Group its example links by lesson in first-appearance order while retaining the original Previous, Next and Restart sequence.

- Publish `assets/data_atlas/Demo-Luxembourg-Population/` unchanged except for the generated copy's canonical and sharing URLs, which must use `/demos/luxembourg-population/`, and omit the obsolete `vendor/duckdb-mvp.wasm` and `source/reshape.sql`. Retain the packed engine, manifest, client, worker, licences and Parquet extension. Embed its entry point once and use its own source, sandboxed Run and paired-document controls. Load DuckDB only after selecting "Load DuckDB SQL" or the benchmark's explicit "Run locally".

- Serve the demo engine manifest with revalidation and the precompressed engine `.bin` as ordinary binary bytes without a `Content-Encoding` header. GitHub Pages serves the Parquet extension `.wasm` as `application/wasm`.

- Keep the supplied Atlas `compare.html` and `atlas.js` together. Publish the demo's saved benchmark without preloading DuckDB. Its explicit "Run locally" control may load the engine.

- Let the supplied demo size its own workspace. Resize only the outer frame. Connect its share button to the standard site menu with the supplied share-state module, and exclude `templates/` from publication.

- An unfragmented demo opens the Quarto report. Keep explicit mode fragments on the host URL and preserve browser history.

- Build the on-demand JupyterLite notebooks from `atlas/jupyterlite-requirements.txt`. Stage all notebooks and supporting files required by the current package together. Keep the saved notebook mounted, never autorun cells, and retain exercise navigation when returning from the live view. Preserve `session=live` in shared settings and never clear existing workspaces when opening an original copy.

- Saved notebook stage links scroll within the notebook pane without moving the surrounding page.

- To render locally, install the JupyterLite requirements in an isolated Python environment and put its scripts directory on `PATH`. The post-render build requires `jupyter-lite`. First-time notebook and package loading may need network access, and browser-stored edits must be downloaded for safekeeping.

## Graphics and examples

- Keep SVGs editable, readable and consistent with the existing Atlas visual language. Do not remove originals without approval.

- Provide descriptive text, stable IDs, appropriate related links, and commented copyable examples where code helps. Verify formulae, examples, units and calculations. Conceptual graphics need not have artificial code.

- Show catalogue interpretations beneath their examples, followed by external documentation. Go further reveals its resources directly.

- The integrated Atlas enhances supported Python snippets with editable, on-demand Pyodide execution in a worker and highlights edits using highlight.js from jsDelivr. Seaborn and Plotly are installed on demand through Pyodide's micropip from PyPI. Keep the supplied reader unchanged. Label illustrative sample inputs, include them when copying or running, and report missing inputs, unsupported packages and execution errors honestly. PySpark requires a local environment and has no in-browser result pane.

- Merge site-specific example deltas with the supplied catalogue using `atlas/runtime/atlas-catalog-deltas.js`. Git's illustrative outputs live in `atlas/runtime/atlas-git-output.json` and are matched against the exact upstream source. Do not edit the supplied catalogue to add site-specific content.

- Publish the supplied `assets/data_atlas/sample_data/` files unchanged at `/sample_data/` and block both paths in robots.txt. Python examples use fresh copies of the supplied files. Sample web responses use the downloaded files in the browser and must not send authentication headers to them.

- SQLite examples use the supplied database named by the catalogue, loaded into a fresh in-memory copy for each run. Keep its download accessible, allow editing a catalogue setup when present, and regenerate results for all supported SQL examples.

- Use the catalogue's example setup without site-generated substitutes. Setup disclosures share one lazily loaded, reusable iframe editor. Copy and Run combine the edited setup and code. Offer Python Run only when the catalogue marks it browser-runnable.

- Atlas results are generated during Quarto pre-render, including with `--no-execute`. The build needs Node.js and access to Pyodide packages. Attempt all Python and supported SQL examples without a separate review list. Report runtime limitations and execution failures explicitly. PyTorch, Dash and other unsupported browser packages need a separate runtime. Do not treat these expected limitations as successful example executions.

## Sharing and blog

- Atlas sharing uses the site header button, with a toolbar button when fullscreen hides the header. Generate direct `/data-atlas/<topic>/` pages and dynamic metadata from the catalogue's SEO and social fields, including complete JSON-LD author and educational data and verified modification dates. Load neighbouring topics progressively. Retain `/share/<topic>.html` redirects. Compose destinations from their `share.platforms` fields and `share.url`, except Pinterest, which uses the catalogue's `pinterest` title, description, image URL and alt text without appended hashtags. Keep captions and hashtags editable, and retain native sharing and manual copy and download fallbacks.

- Test Atlas Bluesky and WhatsApp prefilled composers on target devices before deployment.

- The sharing panel keeps its text fields, social and Pinterest previews, and readable platform-specific fields inside a collapsed details section. Keep platform drafts independently editable, provide separate Pinterest title, description and alt-text copy buttons, and identify when a site page uses its social image for Pinterest.

- Use the supplied text and tags for each sharing platform without adding hashtags. Show the selected platform's prepared post, counts and warnings. Preserve complete interactive URLs, and distinguish copying the entire Atlas link from sharing a topic.

- Other site pages use the same sharing menu with their canonical URL, current fragment and available page preview. Infographic downloads remain specific to Atlas topics.

- Site-page social metadata is maintained in `atlas/site-social.json`. Regenerate its 1200 × 630 PNG cards with `python atlas\generate-site-social.py` (Pillow required). Atlas topic metadata and social cards come from the supplied catalogue. The publisher validates both sets and adds site-page metadata for every indexed HTML page.

- Blog cards show the catalogue's category, editorial date label, date, title and excerpt, plus the site's Pinterest thumbnail. Apply `editorial.blog_status` before filtering, sorting, counting and pagination. Sort by the latest major update or creation date and retain catalogue order for ties.

- The sharable-pages directory offers independent social, downloadable PNG and Pinterest image toggles, shows available images only, exposes hashtags, and supports combinable type, language, category and hashtag filters with browser history.

- Keep the shared caption and hashtag draft as the default. Preserve independent platform edits and use supplied platform defaults until the relevant shared field is edited. Keep services independent of clipboard permission, preserve report URLs and use the designated Pinterest image.

- LinkedIn share links use the platform-specific caption and hashtags until the corresponding shared field is edited. The Facebook sharer passes the shared caption and hashtags in its `hashtag` parameter. The user verified this in Facebook's composer, but the behaviour is undocumented for multiple words. Configure the public Facebook App ID in `_translations/share-head.html` only to use the Feed Dialog instead. Its redirect URI is `https://www.data-science.lu/` and must be allowed in the Facebook app settings.

## Localisation, search and consent

- Maintain English, French and German site navigation and preserve language preference. Use explicit English fallback where a translation does not exist. Hide language flags on pages with no translations.

- The production canonical URL is `https://www.data-science.lu`. Maintain the sitemap, robots file, meaningful titles and descriptions, and crawlable links.

- Publish no standalone implementation HTML as indexable content. Recursively add `noindex,nofollow` to `_site/assets/data_atlas/**/*.html` and `_site/jupyterlite/**/*.html`, and block `/assets/` and `/jupyterlite/` in robots.txt. Keep `/assets/social/` crawlable for social previews. Keep only the integrated Quarto demo and study routes crawlable. Treat `benchmark.html`, source previews, notebook views and the supplied offline reader as implementation assets.

- Keep sitemap modification dates tied to verified editorial changes. Do not replace them with render or deployment timestamps. IndexNow does not replace the XML sitemap or Google Search Console.

- Atlas fragments are navigation within one page. Do not list fragments as separate sitemap entries. List the standalone topic pages instead.

- Generate the categorized Atlas topic directory from the catalogue. Only documented `published_on` supplies publication metadata. Use major-update dates for modification metadata and the explicit `sitemap_lastmod_on` override when present, including null to omit it. Do not invent dates for repairs, wording, layout or rebuilds. Keep sharing utility pages crawlable but noindex.

- Google Analytics 4 uses `_translations/analytics.html` with Quarto's express cookie consent, which blocks the Google script itself until tracking is accepted. Direct Atlas topic changes emit consent-gated virtual pageviews. AdSense is gated by targeting consent and has separate consent requirements. The standalone Atlas reader is not instrumented.

### IndexNow

- IndexNow runs only in the GitHub Actions job after a successful production Pages deployment. Keep its root verification key public, verify the deployed build marker and key before sending, and never make an IndexNow failure block deployment.

- To rotate the IndexNow key, update the key constant in `atlas/indexnow/submit.js`, the root key filename and contents, and the resource entry in `_quarto.yml` together. Deploy and verify the new file before submission.

- Preserve the independent `indexnow-state` branch. Never reset or initialise it when missing. On the first deployment, migrate the exact verified legacy state using `atlas/indexnow/baseline-v1.json` before submitting pending changes.

- Use the sitemap as the page inventory but exclude noindex pages, `sharable-pages.html`, Testing pages (`experiments.html`) and their linked salary/wage notebooks in every language. Do not exclude Atlas topics about statistical testing. Do not alter the sitemap solely for IndexNow.

- For Atlas topics, detect substantive revisions from `editorial.last_major_update_on`. Ignore file hashes and build timestamps for this purpose. Submit newly added and removed canonical URLs and both ends of verified moves. Older date corrections do not trigger submissions. Same-day revisions with no date change cannot be detected separately.

- For other pages, use the sitemap's `lastmod` where available. Report undated pages because their updates cannot be detected by date. A batch over 50 URLs is held for review. After baseline migration, advance state only after successful submission or a no-submission reconciliation. Log the exact URLs and response.

- Preserve the deployed change-detection policy. If a release requests a different baseline or fingerprint scheme, discuss migration before changing it. Never trigger a mass submission to reconcile a rebuild. The local validator already runs the read-only preview.

## Required website tests

- Retain the site’s regression suite. Before retiring a supplied check, identify any unique website assertions and cover them in the host suite. Leave offline-reader QA, input recomputation and artwork generation with the Atlas author. Do not routinely run package quality-check scripts. Verify the integrated output using known results.

- Keep testing proportional to the change. Verify affected published content, routes, controls and layouts, including accessibility, contrast, desktop and narrow screens, history and deep links where relevant. Preserve meaningful regression coverage; do not create release-specific tests for ordinary content changes or add test frameworks, scripts or dependencies without need.

- For changes affecting example execution, test affected runnable examples through the real browser interface with isolated state and verify actual output, tables or charts. A saved result is insufficient proof of live execution. Exercise affected editors, Setup, Copy, Run, Reset, Run All, cancellation and errors as applicable. Verify unsupported examples display the correct explanation, check affected dialects on their intended engine and report untested targets.

- Keep a record of completed tests. During debugging run only affected tests; identify and correct the cause before retrying. After two unsuccessful correction attempts, stop repeating that approach and explain the underlying problem. Never repeat successful tests unless relevant source, dependencies or build outputs changed. Do not run further validation after a successful complete run unless a relevant change or previously uncovered issue justifies it.

- Run the maintained Playwright browser suite through the standard validator. It waits for the existing preview to serve the homepage and an Atlas topic, verifies the served build, and checks Chromium and Firefox, desktop and mobile navigation, loaded orientation-specific SVGs, rapid navigation, a live SQL example and demo integration. A failed browser case may retry once for a diagnosed transient preview connection error, retaining its diagnostics; never automatically retry functional assertions. Extend existing generic checks when genuinely useful rather than creating temporary inline browser scripts. Do not independently repeat covered browser tests; report missing coverage honestly and check the separate Pillow social-card test only when applicable.

- Keep the shared browser preview in landscape orientation. Restore it after any portrait testing.

## Command reference for diagnosis only

Locally the consolidated validator also runs the IndexNow tests and a read-only preview against the latest published state. It does not submit URLs. GitHub renders the locally validated site without repeating the full regression or browser suites.

At the end it checks Git status and staged/unstaged whitespace, then reports the latest main-branch GitHub deployment and confirmed IndexNow submissions.

Reading job logs may require `GH_TOKEN` or `GITHUB_TOKEN` with Actions read access. Without it the report explicitly says the submission details are unavailable.

These checks do not change Git state. Missing references and unavailable reports are reported for review without blocking the site build.

GitHub Actions runs IndexNow tests and the authoritative preview separately.

The browser suite requires the existing preview, the project Node dependencies and Playwright's Chromium and Firefox browsers. Install the project dependencies with `npm install` and the browsers once with `npx playwright install --only-shell chromium firefox`; the validator checks them but never installs them. CI starts the same local preview on its otherwise empty runner. JupyterLite on `PATH` is also required. The Pillow-dependent social-card test and browser coverage not included in the suite still require separate validation.

The validator reports each process, elapsed time and periods without output. It terminates only the timed-out step's process tree, never the existing preview. The defaults are 3600 seconds for rendering, 900 seconds each for Node, browser and publication tests, 300 seconds for the IndexNow preview and 30 seconds for diagnostics. Override individual limits with `ATLAS_VALIDATE_RENDER_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_NODE_TESTS_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_BROWSER_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_PUBLICATION_TESTS_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_AUDIT_TIMEOUT_SECONDS` or `ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS`. `ATLAS_VALIDATE_PROGRESS_SECONDS` and `ATLAS_VALIDATE_STALL_SECONDS` control progress and no-output warnings. A stall warning is diagnostic; only the step timeout stops a process. Do not inspect or terminate processes manually during routine validation.

Use the following commands only for a specific failure, uncovered check or explicitly requested diagnostic. Skip work the validator already completed.

### Standalone IndexNow diagnostic

```powershell
node atlas/indexnow/submit.js --local-preview _site
```

### Focused Deno tests

```powershell
& 'C:\Program Files\Quarto\bin\tools\x86_64\deno.exe' test --allow-read --allow-write --allow-run atlas\atlas-frame_test.ts _translations\build-notebooks_test.ts atlas\publish-atlas_test.ts
```

For a narrower change, use the same Deno command with only the relevant test file or files.

### SQL execution tests

```powershell
node --test atlas\atlas-sql_test.js atlas\atlas-shared-data_test.js
```

### Worktree and whitespace checks

```powershell
git --no-pager status --short
git --no-pager -c core.safecrlf=false diff --check
```

### Local preview

The local preview uses `http://127.0.0.1:18765/`. Reuse a responsive existing preview instead of starting another server.

```powershell
curl.exe --noproxy '*' -I http://127.0.0.1:18765/data-atlas/
```

If needed, start this non-caching preview as a long-running process. It serves the rendered `_site` directory and avoids stale browser previews.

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