# Data-Science.lu · Sitebuilder instructions

Maintain the multilingual Quarto website and its Data Atlas integration. Keep visitor-facing explanations concise.

## Authority and scope

- Follow explicit owner decisions first. This repository-root `AGENTS.md` alone defines permanent sitebuilder policy. Change policy only on explicit owner instructions. Do not create competing instruction files. Keep one-time tasks, design briefs, release checklists and changing inventories outside it. Never store, edit or vote on repository instructions in Copilot Memory.
- Whenever the owner instructs the sitebuilder to change its behaviour, update this file to record that instruction.
- For Atlas work, read the supplied `assets/data_atlas/SITEBUILDER.md` alongside this file. It is the sole integration supplement. Apply relevant migrations, dependencies, demo requirements and acceptance checks. Silence leaves standing rules intact.
- `assets/data_atlas/atlas-content.json` (the catalogue; `infographics.json` before v320) and supplied editorial content are read-only and govern accuracy, datasets, examples, graphics, metadata, IDs, labels, order, menus, reading order and relationships. The Atlas author owns them and offline QA. Never rewrite, shorten, classify, regroup, reorder or reconstruct editorial content, or change it to satisfy historical tests or counts. Preserve authored fields in static output, topic data and interactive rendering. Report missing or contradictory data by record ID and field path. `assets/data_atlas/AGENTS.md` governs the author alone.
- Read `atlas_version` independently of `schema_version`. Each release's `changes-content.md`, `changes-technical.md`, `changes-git-messages.md`, `version.txt` and `release_<version>` catalogue entries describe what changed; use them to scope integration and the integration report, never as publishable content.
- The sitebuilder owns production HTML, CSS, JavaScript, Quarto templates, rendering, navigation, routing, search, accessibility, technical SEO, sharing, builds, tests and deployment. Choose the technical approach for approved outcomes.
- If requirements conflict, retain the baseline absent explicit owner approval. Report the exact conflict, affected route and field, options and recommendation once. Pause only unresolved decisions affecting behaviour or unrelated work. Continue independently elsewhere. Never silently omit requirements.
- Keep `info.txt` as a concise, human-oriented README for project and build workflow; it is not a task log. Put durable sitebuilder policy in `AGENTS.md` and detailed operational guidance in its relevant maintained documentation.

## Working method

1. State the scope, inspect local changes and identify affected components, dependencies, additions, removals and routes. Never overwrite unrelated changes or delete originals. Preserve newer corrections. Resolve routine implementation choices autonomously. For substantial work estimate duration and update it when circumstances change materially. Clearly announce major steps and provide regular progress updates describing completed work, current work, remaining work and blockers.
2. Before every operation, choose the method in this order: (a) a built-in workspace or browser tool, or Filesystem MCP for file management; (b) an existing `npm run` script from the table below; (c) only when both are genuinely insufficient, propose one new named npm script, explaining the missing capability, and wait for approval. Never experiment with alternative commands, shell pipelines, inline code, temporary scripts or other execution methods because they are available or convenient. A permission request must result from a genuinely missing capability, never from an unnecessary choice of method; never retry an equivalent command to obtain approval. This applies to file operations, searches, diagnostics, testing, validation, browser automation and cleanup.
3. Briefly explain each command immediately before running it. Run repository Git commands only when the owner explicitly requests that specific operation. Respect actual permission controls and never use computer-control tools.

### Approved operations

| Need | Approved method |
|---|---|
| Read, search, list files | Built-in view, grep and glob tools (also for logs and JSON). Never `Get-Content`, `Select-String`, `dir`, `node -e` or `python -c`. |
| Create or edit files | Built-in create and edit tools, directly and without asking. An isolated copy is a test environment, not the workspace. |
| Create directories, move, rename or retire files | Filesystem MCP (`filesystem` server in `.vscode/mcp.json`) `create` with `directories`, `stat` and `move` (see "Workspace file management"). Never use `New-Item`, `Remove-Item`, `Move-Item`, `del`, `rename` or other shell file operations, and never bundle file operations into another command. |
| Inspect pages, layout, console, network | Built-in browser tools on `http://127.0.0.1:18765/`. Never `curl`, `Invoke-WebRequest` or one-off Playwright, Node or Python probes. |
| Fast development checks (no render) | `npm run dev -- <group or --list, --grep, --browsers, --since-render, --changed>` |
| Refresh live-source manifest | `npm run live-sources` |
| Ensure the static preview | `npm run preview` |
| Unit and composer tests | `npm run test:atlas`, `npm run test:interactions`, `npm run inspect:interactions`, `npm run test:node` |
| Browser regression suite | `npm run test:browser` |
| Supplier quality checks | `npm run test:supplier [-- name filters]` |
| IndexNow read-only preview | `npm run indexnow:preview` |
| Consolidated render and validation | `npm run validate`, then `npm run validate -- --reuse` after a fix |
| Dependencies (only after manifest changes or missing-dependency failures) | `npm install`; browsers once with `npx playwright install --only-shell chromium firefox` |

Prefer the fixed VS Code tasks in `.vscode/tasks.json` (labels `atlas: …`), run through the native `runTask` tool: they have no free-form arguments, so their approval can persist, whereas terminal commands with arguments can only be allowed once (owner decision, 2026-12-31). Use a terminal `npm run` command only for selections no task covers, such as `--grep`. Add a recurring selection as a new task rather than repeating terminal approvals; editing `.vscode/tasks.json` triggers VS Code's protected-file confirmation. `runTask` returns partial output while a long task is still running, and calling it again for the same label attaches to that run instead of starting a new one: read its tail, and before relying on results confirm they come from a run started after the relevant edits.

Run every command exactly as `npm run <script>` or `npm run <script> -- <arguments>`: no pipes, redirects, `$env:` prefixes, chained commands, timing wrappers or log files in `%TEMP%`. Read output from the tool result or from logs that scripts write themselves inside the ignored `.atlas-dev/`, using the file tools. Reuse open browser pages instead of opening new ones. Never compute checksums, timings or versions unless the owner asks. Diagnose browser failures with the browser tools; when that is impossible, add precise diagnostic detail to the failing assertion in the existing regression suite and rerun its script. When a recurring need is not covered, add a named script to `package.json`, record it in this table and explain the approval it needs once.

### Workspace file management

Filesystem MCP (`@j0hanz/filesystem-mcp`, pinned exactly in `package.json`, configured in `.vscode/mcp.json`) is the owner-approved standard for file management (2026-12-31). Its per-tool approvals persist in VS Code. Use native view, grep, glob, create and edit tools for reading and editing; use Filesystem MCP for creating directories, moving, renaming and retiring files. Do not introduce custom file-management scripts.

- The server is confined to the workspace; `assets/data_atlas/`, `.git/` and `node_modules/` are read-only roots and must stay protected. Changes to `.vscode/mcp.json`, the pinned version or these protections require the owner's explicit approval. `npm run test:node` (`atlas/filesystem-mcp_test.mjs`) verifies the confinement and protections.
- Retire obsolete files only after confirming nothing references them: move them into a new `.atlas-dev/trash/<UTC timestamp>/` batch, preserving their repository-relative paths, so they remain recoverable after MCP's temporary undo expires.
- Never overwrite during moves or renames: `stat` every destination first and pick a free path; the server's overwrite confirmation is a last-resort safeguard, not a workflow.
- Permanent deletion (`delete`) only with the owner's explicit approval. Bulk operations above 10 files, or any with potentially significant data loss, require the owner's explicit approval first.
- Report moved, renamed and retired files with their trash batch in the summary. Never empty the trash; the owner does that in the VS Code Explorer.

Limit reviews and changes to the request and its dependencies. Use descriptive names, separate responsibilities and comment non-obvious decisions. Avoid unrelated audits, refactoring, unnecessary dependencies and parallel implementations.

Give explicit explanations of findings, failures and status, including what happened and why. Whenever reporting a failure or error, describe it in plain terms: the failing step or test, the affected page or file, the actual message, its cause and the intended fix.
Keep unfinished work active across replies and interruptions. A failure or unfinished dependency is not a reason to end the task: continue independent work and fix the dependency where possible. Report a blocker only when no safe next step remains; never mark unresolved or unverified work complete. Never end a turn merely to report progress or ask whether to continue: give progress updates inline and keep working until the request is complete or genuinely blocked. When the owner asks for status, answer briefly and continue the active work in the same turn.

Never use computer-control tools or take control of the owner's desktop, applications or windows.

### Approved designs and responsive layout

Use [Data-Science.lu](https://www.data-science.lu/) as the published reference. Inspect approved prototypes and reuse compatible HTML, CSS, JavaScript, SVGs and interaction logic. Adapt them to maintained components and actual data. Before recreating working parts, identify the specific incompatibility and explain the smallest necessary adaptation. Report deviations. Exclude preview wrappers, comparison controls, static menu copies, experimental overrides, mock functionality and duplicate data.

Responsive design is mandatory throughout the website. Design for available width and height independently, content and user preferences. Inspect existing layout variables and responsive mechanisms first; preserve shared definitions and tokens such as `--site-layout-width`. Prefer fluid, intrinsic and relative sizing, Grid, Flexbox and container queries. Avoid arbitrary fixed pixel dimensions and device-specific breakpoints; use fixed pixels only with technical justification. Prototype and supplement viewport dimensions are regression examples, not layout targets. Respect zoom, font preferences, scaling, aspect ratios and pixel density.

Prefer one primary scrolling area on ordinary pages. Never conceal layout defects with clipping, hidden overflow or global scaling. Preserve readability, accessibility, translations and interactive functionality. Test continuous resizing, varied aspect ratios, browser zoom, enlarged fonts and dynamic content. Keep diagrams responsive without altering their geometry, contrast or labels; stack paired content and preserve accessible controls when space is limited.

For CSS defects, reproduce at the affected viewport, inspect computed styles and the winning rule, then fix the shared source and check adjacent layouts. Centralise reusable properties. Remove redundancy and obsolete declarations introduced by the change. Avoid arbitrary values, excess specificity and unnecessary `!important`. Keep static styles in CSS files. Publish reader, integration, example and Setup editor styles from `atlas/runtime/` alongside the reader. Calculated layout values may remain dynamic.

Use CSS, not JavaScript, for presentation that CSS can handle directly, including code colours.

## Validation workflow

### Decide what needs rendering

- During implementation, batch related corrections and use source checks and focused tests against applicable existing output. Never render for each test or correction, or just to satisfy a prerequisite. A preview of older files cannot verify new changes; defer those checks until the single consolidated render after implementation is complete.
- Iterate on presentation defects (CSS, layout, client-side scripts) in the browser, not through the validator. Start with the fastest check that can confirm the reported issue and fix failures before running broader checks. Measure at the reported viewport, neighbouring sizes and relevant breakpoints. Report measurements, and screenshots when useful, to the owner within minutes. Run the consolidated validator only once the owner-visible issue is resolved in that loop. Publication, SEO and IndexNow checks cannot be affected by presentation-only changes and are no reason to rerun it.
- Documentation-only or validation-only changes require only affected checks. For shared browser workflow changes, run `npm run test:browser` once against the existing rendered website; the suite automatically ensures the static preview and verifies its routes and module MIME. Add focused workflow tests as needed. Do not separately duplicate coverage in a combined rendered update.
- Before a full render, confirm all requested implementation tasks are complete, no known corrections remain, feasible pre-render checks passed and full validation is necessary without a valid success for the same implementation. One component is not a completed request. Review affected changes for shared mechanisms, justified dimensions, redundant code, CSS conflicts, accessibility, responsive behaviour, authoritative data and regressions.

### Development checks

Use `atlas\dev-check.mjs` for feedback in seconds or minutes during development. It never renders. Browser groups (`home`, `navigation`, `sharing`, `demos`, `examples`, `execution`) run in Chromium by default against the existing preview. Edited CSS and JavaScript are served live from source through `.atlas-dev/live-sources.json`, so the page contains the actual modifications without a render. Changes the manifest cannot map (Quarto sources, templates, catalogue, generators) need the final render.

```powershell
npm run dev -- --list
npm run dev -- browser:home --grep "share one scale"
npm run dev -- --since-render
npm run dev -- browser:home --browsers chromium,firefox
```

Select checks by the change: start with one test via `--grep`, widen to its group, then other affected groups. `--since-render` and `--changed <paths>` derive the selection from `atlas\validation-plan.js`. Run unit, publication, SEO, IndexNow and Atlas example checks only when their inputs change. The validator re-records the live-source manifest after each render; otherwise run `npm run live-sources`.

### Final validation

The validator runs one consolidated pass: unit and IndexNow tests, directories, render, live-source manifest, IndexNow preview, menus, publication tests, preview server and Chromium and Firefox browser suites. Independent steps continue after unrelated failures; dependants of a failed step are reported as skipped. It prints a table of passes, failures, skipped steps and durations and exits non-zero if any required step did not pass. After a failure, fix the cause and rerun with `--reuse`: it reuses the previous render when no render input changed and reruns only failed or affected steps and browser groups. State is kept in `.atlas-dev/`.

### Run and report

Rendering, serving and testing are separate operations:

- **Rendering:** the consolidated validator owns the single render for a normal validation run. From the repository root run the following **once**. It includes rendering, local publication and regression tests. The validator uses Quarto's `--no-execute` default to avoid executing document code while still running project pre-render and post-render scripts. Never invoke `quarto render` or `quarto preview` separately to prepare this run.
- **Serving:** before browser tests, the validator ensures that the reusable static server serves `_site` at `http://127.0.0.1:18765/`. It starts the server after rendering when absent, reuses it only when its health endpoint confirms the expected server and root, and waits for readiness. The server reads current files from disk, uses correct MIME types, disables caching, and may remain running while `_site` is rebuilt. If another process occupies the port, identify it before taking action; never terminate unrelated processes. Leave the preview running for manual testing.
- **Testing:** browser tests verify generated routes, a JavaScript module's response type and browser functionality. Do not use `curl` or `Invoke-WebRequest` to inspect pages; they never start a server or render the site.

Run the consolidated validator once; the script disables repository Git diagnostics itself:

```powershell
npm run validate
```

Rerun after a fix with `npm run validate -- --reuse`.
The static server serves the current `_site` files directly, so it needs no restart or republishing step after a render. Once the completed update is available at the stable preview, send this notice with the preview link, what to try and any outstanding checks; do not wait for browser checks. Never announce readiness during replacement. Let the automated checks finish and check uncovered routes and behaviours only.

```text
********************************
Ready for manual testing
********************************
```

Report final passes, failures, limitations, skipped checks, outstanding requirements, unrelated worktree changes and commit/push readiness once. Commit or push only on explicit request.

### Failure handling

Investigate and correct failures in the established workflow before changing methods. Do not switch preview servers or introduce workarounds merely to obtain a passing result.

Record completed renders, tests and relevant inputs across interruptions and context restoration. Reuse successful results while relevant source, dependencies and outputs remain valid. Diagnose failures before retrying. Correct the cause and rerun affected checks only where possible. After two failed corrections, stop repeating that approach and explain the underlying problem.

Repeat full validation only when changed inputs, invalidated coverage or an incomplete run technically require it. Explain why first. After success, stop unless a relevant change or previously uncovered issue warrants more checks. Separate defects from external outages, permissions and unavailable diagnostics. Keep optional diagnostics non-blocking. Never weaken assertions, hide failures or claim unverified success.

If a render has succeeded and only the static-server setup or browser tests fail, fix the cause and rerun the server check and affected browser tests only. Do not repeat the successful render unless its inputs or output have changed or become invalid.

### Coverage

- Retain the regression suite. Verify integrated output against known results. Transfer unique website assertions before retiring checks. Extend generic coverage where useful. Avoid temporary inline browser scripts, release-specific tests for ordinary content changes and unnecessary frameworks.
- Use the validator’s Playwright suite. It waits for the homepage and an Atlas topic, verifies the served build and checks Chromium, Firefox, desktop/mobile navigation, orientation-specific SVGs, rapid navigation, live SQL and demo integration. Retry a browser case once only for a diagnosed transient preview connection failure, retaining diagnostics. Never automatically retry functional assertions.
- Test affected layouts proportionally across narrow, intermediate, wide and ultrawide screens, both orientations, increased default fonts and zoom. Check contrast, focus, clipping, overflow, legibility, history, deep links and controls where relevant. Restore the shared preview to landscape.
- For execution changes test every new or changed runnable example and affected dependants through real browser controls with isolated state on the intended engine. Compare actual values, ordered tables, diagnostics and charts against expectations. Exercise editing, Setup, Copy, Run, Reset, Run All, cancellation and errors as applicable. Verify explanations for unsupported targets. Distinguish passed, failed, unsupported and untested cases. Saved results and native runs cannot establish browser success.

## Atlas integration

### Import boundary

Treat `assets/data_atlas/` as read-only unless explicitly authorised. Allowlist inputs and published dependencies. Inspect rendered output including automatic Quarto copies. Never synchronise the whole directory. Process the catalogue without automatically publishing raw inputs; the post-render publisher writes the filtered public copy.

`atlas/catalogue.js` is the single source of the catalogue filename and path for generators, scripts and tests. Browser runtime and Python sources that cannot import it repeat the path as literals, which `atlas/catalogue_test.js` checks along with the absence of retired filenames. When a release renames the catalogue, change `catalogue.js` and those mirrors only.

Generate production page metadata, redirects, introductions and Atlas image sitemap entries from the catalogue. Never depend on, restore or regenerate the removed supplier `metadata/` directory.

Include required infographic sources, `infograph.css`, `png/`, `portrait/`, `sharable-infographs/`, `sharing-artwork/`, educational code, datasets, notebooks, `sample_data/`, `worked-examples/`, `plot-gallery/`, `browser-labs/`, approved demos and studies with engines, workers, manifests, licences and supporting files.

**Exclude from automatic import and publication** at the Atlas root. Exclude the listed directories with their contents. Match individual filenames only at root, preserving legitimate namesakes in approved components.

- `website-changes/`, `templates/`, `quality-checks/`, `release-history/` and `review/`.
- `AGENTS.md`, `SITEBUILDER.md`, `atlas-manifest.json`, `changes-content.md`, `changes-technical.md`, `changes-git-messages.md`, `version.txt`, `index.html`, `atlas.js`, `atlas-offline.js`, `atlas-reader.css` and `atlas-reader.js`.
- `blog.html`, `blog.css`, `blog.js`, `compare.html`, `compare.css` and `compare.js`.
- `editorial_checks.py`, `metadata_release.py`, `render_share.py` and `verify-examples.py`.
- Editorial audit reports, internal previews, historical patches, implementation proposals and draft templates. Keep the design reference directory private too.

Review root `atlas-explorers.js`, `atlas-explorers.css`, `split-view.js`, `split-view.css`, `snippet-editor.js` and `example-groups.js` selectively. Never overwrite maintained implementations automatically. Trace consumers before replacing dependencies. Keep working assets until equivalents and public URLs pass rendered checks. Record exceptions by path, consumer and reason. Report unknown dependencies. Review incoming demo and study HTML, CSS and JavaScript selectively. Preserve educational behaviour, state and newer fixes. Never drop functionality to satisfy an exclusion.

Consult `website-changes/` only for clarification. Never apply supplied patches or installers. The permitted supplier-side checks run through `npm run test:supplier` (`atlas/run-supplier-checks.mjs`; pass name filters such as `npm run test:supplier -- navigation` for a subset). It runs, unchanged and read-only from the Atlas root: `verify-delivery.py --strict` against the ZIP beside the package (`assets/data_atlas.zip`; it requires a clean extraction), `metadata_release.py` against the supplied `release-history/Atlas_v324_metadata_baseline.zip` and the current `release-history/v<version>.csv`, `build-review.py --check`, `verify-render-contract.py`, `verify-examples.py`, `verify-connected.py --browser`, `verify-navigation.py --browser`, `verify-python326.py` against the project's `node_modules/pyodide` (Pyodide 0.27.7 with the sqlite3 wheel), `verify-v320.py`, `verify-interactions.mjs`, `verify-standalone.mjs`, `verify-interactions-browser.py`, `verify-portable.py`, `stage-standalone.py` into the ignored `.atlas-dev/atlas-runtime`, `verify-standalone.py` against that staged runtime and `verify-report-editor.py`. When a release changes the review CSV, update the `metadata_release` arguments in `atlas/run-supplier-checks.mjs`. Python checks go through `atlas/run-supplier-check.py`, which corrects the Windows `.mjs` MIME mapping; browser checks need Python Playwright with Chromium. A failing check does not stop the others; the summary lists each result. Do not execute other supplier-side quality checks. Leave offline reader maintenance, validation, input recomputation, editorial checks and artwork generation to the author. Do not use the offline reader for routine comparison or report omitted author tests as limitations.

### Generation and routing

Use maintained sources and tests in `atlas/`. Publish `/data-atlas/` and indexable `/data-atlas/<topic>/` through the normal Quarto pipeline. Post-render publication uses `data-atlas/index.qmd` as the site shell. Preserve search data, resources, history and legacy URLs. Use `atlas/publish-atlas.ts` for redirects, retaining queries and fragments. Never clear `_site`, stop a working preview, bypass failed steps, introduce a second publisher or simulate success by copying generated pages.

Use generic rules for every matching record. Derive structure, counts, headings, links, IDs, grouping, settings, implementations, eligibility and benchmark viewers from catalogue fields. Avoid hard-coded topic, paragraph, fragment, name or benchmark branches. Reuse existing renderers, styles and controllers. Never maintain duplicate catalogues or manual post-render translations. Cache shared navigation and catalogue scripts while retaining topic SEO in HTML.

- Apply catalogue `anchor_redirects` (`"topic/#anchor": "topic/#anchor"`) on direct entry, client navigation, history and localised entry, preserving the query. Move only the listed fragment; never redirect the source topic itself.
- Schema 56 fields: render `implementation_sections`, `interactive_preview` and `fixedPreview`/`data-preview` with existing components; use `portrait.png_path` only where a separate portrait export is supplied; honour `browser_load_policy`. `interaction_units` and `interaction_placements` (mirrored by `interactions/placements.json`/`.csv`) are the authoritative inventory of supplied interactive experiences; resolve every placement by its stable `data-atlas-interaction` ID, `topic`, `action` (interactive controls, Python example or supplementary reading) and fragment span. Never hide or drop a placement; report unresolved ones by placement ID.
- Interactions: `atlas/atlas-interactions-compose.js` composes each placement's supplied markup fragment into its topic at build time (IDs scoped as `<placement>-<local>` with `data-local-id`; links rebased; unresolved placements fail the build). `atlas/runtime/atlas-interactions.js` (with `atlas-interactions.css` and `atlas-roc-worker.js`) mounts the supplied `interactions/<unit>/controller.mjs` and `config.json` per unit, keeps saved outputs visible, and loads Plotly.js, Pyodide, SQLRooms/DuckDB-Wasm or model downloads only on explicit buttons that disclose their size. The SQLRooms React component is bundled by `atlas/build-sharing.ts` to `/assets/atlas-sqlrooms.js`. Publish controllers, configs, inputs, examples and licences; never publish the interactions README, `index.mjs`, placement inventories, `runtime/`, fragments, reference results or complete offline review documents and their navigation. Adapt supplied controllers rather than reconstructing calculations; a release is complete only when every placement renders populated and verified against the supplied reference values. If editorial configuration or reusable source material is missing, name exactly what the Atlas author must supply.
- New chapters, recaps and interactive examples arrive as catalogue records and must appear through the generic pipeline without topic-specific code.
- Schema 57 connected content: render each record's `connected` passages and the `connected_chapters` strip through `connectedStrip`/`connectedPassages` in `atlas/runtime/atlas-render-parts.js`, directly after the explanation, with links resolved by topic ID and fragment. Publish `connected-graphs/` as a resource. Use `connected-v3.html` only as a visual reference, never as an editorial source; search, SEO fallbacks and topic data exclude the connected fields from body text.
- Topic example checks: inside the worked example, `exampleChecks()` in `atlas/runtime/atlas-render-parts.js` renders `chart_data` as a captioned `table.clinicData` and `model_check` as a closed `details.exerciseOption` with its body and a link to `target`; `clinic_actions` keeps the empty `data-atlas-legacy="clinic.mjs"` mount. Never emit placeholders for absent fields.
- Python examples with `required_files` stage them at their declared paths and run with `__file__` set to `example.py` beside the first declared file (`atlas/runtime/atlas-python-runtime.js`), so `Path(__file__).with_name(...)` finds companion files; `required_packages` such as `sqlite3` load before Setup.
- Responsive design (`responsive` unit): mount the supplied `responsive/controller.mjs` `mount(host, config, markup, styles)` once into a shadow-root host with `simulator.css`, passing `config.markup` without its opening section and external-resources footer (the catalogue section already supplies them). Keep only composed text unique to the fragment visible, forward in-page links into the shadow root, register the returned cleanup and never request `review/` documents. Verify the initial readings and counts in `responsive/expected.json`.
- Legacy bindings (`interactions/legacy/bindings.json`): keep working host implementations in `atlas/runtime/atlas-experiments.js`; mount supplied `legacy/<module>.mjs` `mount(root, topic)` only for controls the host lacks, through an empty `data-atlas-legacy="<module>"` element placed where the supplier reader puts it, with the bound catalogue fields in the topic data.
- Standalone applications (`interactions/standalone/`): `index.mjs`, `boot.mjs`, `host.html`, `units.json`, modules, `units/`, `shared/` and `images/` are public runtime and resolve their relative paths under `/assets/data_atlas/`; owner documents and demo shells (including `Demo-Luxembourg-Population/demo.js` with the BI/ML editors importing `editor.mjs`) stay at their existing destinations. Keep `standalone/README.md`, `standalone/expected.json`, `legacy/README.md`, `legacy/bindings.json` and `legacy/standalone.json` unpublished; use `legacy/standalone.json` only as a migration map. The browser suite checks that every `units.json` path is served with the correct module type.

Tests derive expectations from the installed catalogue: never assert fixed topic, chapter, recap or example counts, page lists or example placements that a release can change. Acceptance values named in `SITEBUILDER.md` may be asserted for the release that introduces them.

Keep retired examples in `archive/` outside Quarto and crawler access. Review against current content before reuse. Preserve `archive/atlas-additional-context.qmd` for later review. Tests use `atlas/test-fixtures/` and never import ignored archives.

## Navigation and presentation

Generate affected menus, directories and cards once before Quarto reads configuration using `atlas/build-directories.mjs` and existing generators. Preserve host-only links and newer corrections. Never replace whole menus, require supplier markers or import navigation HTML, scripts or Quarto definitions over maintained generators. Keep static and dynamic views aligned when structure, visibility, labels, order or metadata change.

- Use `site_atlas_menu` and `site_tools_menu` for main dropdown labels and targets. Preserve descriptive SEO titles. Homepage destinations are `/data-atlas/`, `/demos/` and `/studies/`. The main Data Atlas heading opens Data Fundamentals with an independent dropdown toggle.
- Use `demo_pages` and `study_pages` respectively for menus and cards in catalogue order. Use `directory_pages` for overview metadata. Resolve relationships by ID, `public_path` for public routes and `source_path` for local sources. Use `menu_title` with `name` fallback, `directory_description`, `open_graph.image_path`, `open_graph.image_alt` and optional `dataset_note`. Preserve short Tools labels separately from SEO titles. Preserve `seo.title`, localised routes, Testing links and legacy redirects. Report duplicate IDs or destinations.
- Verify affected rendered menus, sidebar branches, toolbar, breadcrumbs, previous/next controls, cards and search against the catalogue and supplement. Check labels, order, destinations, active states and opening/closing with keyboard, mouse and touch on desktop and phone. Support English, French and German, preserve language choice, provide explicit English fallback and hide flags where no translations exist. English is the default language: English pages that have translations always display and mark English and reset the remembered choice; the remembered French or German choice only labels navigation on English-only pages.

### Layout and reader

Aim for a readable single-screen homepage where practical. Allow scrolling as needed. Keep the header pinned with full-width background, navigation and language icons. On phones wrap compact navigation with search right. Use the approved horizontal logo in both orientations and fullscreen controls with suitable contrast.

Centre the wide sidebar, toolbar and content within the shared maximum width. Provide an accessible small-screen menu. Keep headings pinned while meaningful content and reading space remain, even when the next heading appears. Release near section ends or cramped layouts. Keep current breadcrumbs visible on smaller screens and fragment targets unobscured. Swipes must respect horizontally scrollable graphics and code.

- Use `reading_order` for continuous scrolling and sidebar order, including Introduction to the world of Data, Data Disciplines starting with Overview, Shared methods and subsequent groups. Follow `tools_navigation` for subordinate Tools: a cluster child is either a separate Tools group or a page of the cluster's own group (for example Frameworks for data visualisation, Hugging Face, Smart Home & IoT); each child gets one sidebar entry with its catalogue label, in catalogue order. Start breadcrumbs with “Disciplines” except in Tools. Retain “Data Disciplines” in the sidebar.
- Give each topic one sidebar home. Category headings open the first page. Respect clickable `heading_target` without duplicate children. Data Analytics links directly. Titles navigate and expand without closing other branches. Provide separate keyboard-operable disclosure controls only for parents. Keep related shortcuts contextual.
- Generate the sidebar, breadcrumbs and search from the catalogue in `atlas/atlas-navigation.js`: group and chapter summaries use `group.name`/`chapter.name`; `navigation_group_overview` and chapter `include_landing_in_list` landings and `tools_navigation` cluster landings may also appear as plain shared links; when those fields are absent (schema 57), derive the group overview from the group's first page and label a landing-only group by `group.name`. A Tools cluster whose landing is its only page merges into one summary link. Every page keeps exactly one primary entry and only the active destination carries `aria-current`. Never show a child with its parent's label, list each named section once under its owning page, and deduplicate search hits by destination while keeping distinct section anchors. `assertCatalogueNavigation` in `atlas/build-atlas-pages_test.ts` enforces these invariants against the installed catalogue.
- Preserve Time Series sections, contextual Data Visualization links, reference table and independent plots. Follow the Tools hierarchy for Publishing, recaps and directory. Retain overview clinic report, explorer and benchmark links.
- Keep topic search in the toolbar and cookie preferences at the content end. Display preferences for SQL, Python, Git, Tools and External sources stay visible, wrap inline after their label, control corresponding disclosures and persist across topics and visits.
- Atlas fullscreen hides only the site header. Keep the toolbar and restore navigation through its logo. Code-pair fullscreen isolates the pair and controls. Escape restores prior view and focus.

### Graphics and chapter content

Scope styles to surrounding containers. Preserve editable originals, internal CSS, SVG geometry, colours, PNG, social, sharing and Pinterest assets and hotspots. Report issues by route and asset. Never redraw, recolour, regenerate or delete editorial originals without approval.

Select orientation automatically, limiting landscape graphics to 68rem and portrait to 28rem. Preserve aspect ratios, horizontal panels and reading position on direct pages and rotation. Verify rapid changes in Firefox and preview. Preserve existing Atlas controls unless explicitly instructed otherwise. Keep landscape SVG/PNG downloads exclusively in Atlas sharing regardless of orientation. No separate toolbar buttons or portrait PNG requirement.

Use `heading.title` for visible infographic and Further Reading titles. Place explanations below matching graphics and supplied colour keys above architecture diagrams in both orientations. Resolve project links to approved in-page sources or viewers. Avoid duplicate graphics and explanations. Below 600px stack formula and tool-table records with catalogue column labels. Preserve desktop tables.

Use chapter, section, topic and example in visitor text. Preserve schema keys and external course titles. Link products to official URLs and resolved tutorials on separate smaller lines. Render catalogue Further Reading groups, topic and related links. Keep external resources separate in one initially closed disclosure per supplementary subject.

## Demos and studies

Keep integrated Quarto routes, shared header and navigation, standalone sources, licences, assets and editors. Embedded links open direct Atlas pages with navigation and Further Reading fragments, including localhost. Never replace a public route with an offline index.

Keep the self-service BI demo at `/demos/self-service-bi/` accessible from its card and guide, with active Demos navigation, one title and editor space. Preserve `tool` and `dataset`. Graphic Walker, Perspective and Huey return to `/data-atlas/self_service_bi/#bi-<slug>`. Test both entry paths, each editor, fields, Reset, dataset switching, labels, results, hard reload and main-menu exit on desktop and phone.

### Luxembourg Population

Preserve the eight-stage walkthrough, selector, Previous, Next and Restart. Resolve project membership and `demo_role` without changing IDs or original indices. Group walkthrough links by topic in first-appearance order. Derive general chapter grouping from the catalogue independently.

Publish verified assets and educational sources from `assets/data_atlas/Demo-Luxembourg-Population/`. Use `/demos/business_intelligence/` and `/demos/machine_learning/` for the BI and DS/ML demos’ canonical and sharing URLs, respectively. Preserve former routes as redirects with queries and fragments. Omit obsolete `vendor/duckdb-mvp.wasm` and `source/reshape.sql`. Keep packed engine, manifest, client, worker, licences and Parquet extension. Revalidate the manifest. Serve precompressed `.bin` as binary without `Content-Encoding` and extension `.wasm` as `application/wasm`.

Embed once with native source, sandboxed Run and paired-document controls. Resize only the outer frame. Connect sharing via the supplied share-state module. Default to the Quarto report without fragments. Preserve explicit mode fragments and history.

For live report editing, keep the site static and show the complete pre-rendered Quarto report immediately. On explicit Run, use the existing browser runtimes: Pyodide workers for Python, DuckDB-Wasm for SQL, isolated execution for JavaScript and isolated previews for HTML/CSS. Run edited calculations against supplied local data and refresh their report components while preserving filters, selections, layout and the saved report. Reset restores the original state. Do not require a backend or compile the complete Quarto document for each calculation; arbitrary QMD editing and full compilation are separate requirements.

Keep saved benchmarks available without DuckDB. Load the engine only through “Load DuckDB SQL” or “Run locally”. Preserve comparison data and verify migrated viewer links before retiring root comparison dependencies, including `atlas.js`. Separate paired browser-cache timings from uncached server measurements. Retain standalone URLs, measured data, lazy viewers and method links.

Build on-demand JupyterLite using `atlas/jupyterlite-requirements.txt` in an isolated Python environment. Put scripts on `PATH` for post-render `jupyter-lite`. Stage required notebooks and files together. Keep saved notebooks mounted, scroll stage links within their pane, never autorun cells and retain exercise navigation after live use. Preserve `session=live` when sharing. Opening originals must preserve workspaces. Initial loads may require network access. Download browser edits for safekeeping.

## Examples and execution

Follow `reader_order`, `example_placement`, `worked_example.display` and applicable catalogue grouping in static and dynamic rendering. Preserve chapter endings, stages, gallery, aliases and deep links. Open ancestors before focusing. Keep interpretations beneath examples, followed by external documentation.

Render `example_boxes`, `box.introduction` and `box.groups` in catalogue order in static and interactive views, including generated topic data. Preserve multiple boxes at the same section, authored labels and descriptions, and distinguish editorial labels from programming languages. Never display `example.guide` or rewrite catalogue text. Follow the Atlas supplement for indexed placement and group-kind rendering; report missing context as an editorial issue.

Preserve stable IDs, descriptions and related links. Verify formulae, examples, units and calculations against known results. Keep examples self-contained, commented and copyable where useful. Label illustrative inputs and assumptions. Conceptual graphics need no artificial code.

Refresh static pages, client data, highlighted source, runnable flags and results together. Apply `atlas/runtime/atlas-catalog-deltas.js` only against matching upstream inputs. Match illustrative Git fallbacks in `atlas/runtime/atlas-git-output.json` to exact upstream source. Respect supplied saved results and optional browser actions independently of local execution eligibility. Never change supplied code, expected results, assertions or flags to pass tests. Correct host defects and report editorial discrepancies with route, example ID, runtime, expected and actual output.

- The validator renders with Quarto `--no-execute` by default. This skips document code execution but still runs the project's pre-render and post-render scripts, which process Atlas examples. Provide Node.js and Pyodide package access. Reuse valid unchanged results. Refresh stale results on declared engines only. Identify non-runnable examples and report unsupported packages, missing inputs and errors. PyTorch and Dash need separate runtimes. PySpark requires local execution without a browser result pane.
- When a reader opens an example, display its complete saved output without starting optional engines. Keep it available while loading and after runtime failures. Require explicit activation under `browser_load_policy`, including direct links. Show download sizes and missing packages in accessible pre-activation information rather than on compact Run buttons. Use shared split controls for editable and read-only pairs. Share one lazy reusable iframe Setup editor, docked inline above both panes of the active example. Copy and Run combine edited catalogue Setup and code, including sample inputs. Never invent substitute Setup.
- Code example toolbars follow the owner-approved `assets/Atlas-Buttons.html`, assembled centrally in `atlas/runtime/atlas-examples.js` and `split-view.js` with styles in `atlas-example-styles.css` and `split-view.css`. Keep one compact toolbar per example: language or title label left, then Setup (collapsed by default, expanding above both panes), Reset, Copy (Setup and code once), Run, Information (runtime and outstanding downloads), Code pane, Output pane and Fullscreen. Run is the only filled (teal) button; other controls are borderless icons with accessible names and tooltips, and pane and fullscreen controls change label and icon with their state. Hide inapplicable controls; Reset stays visible at full colour (never faded) but inert until something changed. No code download buttons; sample data links belong with the example sources. Keep the toolbar on one line where space permits and let it wrap on small screens. Owner readability decision: toolbar labels and example-box questions (`box.introduction`) never render smaller than body text (at least 1rem; questions slightly larger), overriding the reference file's smaller label size. Supplier tool blocks (`browser-labs/atlas-tools.js`) keep their own toolbars.
- Offer Python Run only for catalogue-eligible snippets through the on-demand Pyodide `python_browser_runtime` worker. Load `required_packages` before Setup and stage `required_files` at exact paths. Highlight edits via highlight.js from jsDelivr. Install Seaborn and Plotly on demand via micropip from PyPI.
- Publish `assets/data_atlas/sample_data/` unchanged at `/sample_data/`. Block both paths in robots.txt. Use fresh Python file copies and downloaded sample responses without authentication headers. Never execute URL-supplied code, live collectors or credential prompts.
- Use sql.js with a fresh in-memory copy of the named SQLite database per run. Keep runtime database URLs reachable and catalogue Setup editable. Use DuckDB-Wasm for its declared runner. Preserve worker isolation, consent and installed loaders. Keep inline source, Copy, runtime requests and approved image downloads. Never offer companion SQL, source bundles or code downloads.

## Sharing, blog and discovery

Use the header Share button and toolbar equivalent when fullscreen hides the header. Distinguish whole-Atlas and topic links. Preserve `/share/<topic>.html` redirects, interactive report URLs and settings. Other pages share canonical URLs with current fragments and available previews. Keep native sharing, manual copy and download fallbacks.

- Compose destinations from `share.platforms` and `share.url`. Preserve supplied text and tags without adding hashtags. Sharing must work without clipboard access. Keep shared caption and hashtag drafts, using platform defaults until the corresponding shared field changes. Retain independent platform edits. Show prepared posts, counts and warnings. Collapse details containing editable fields and social/Pinterest previews initially.
- Use `pinterest` title, description, image URL and alt text without appended hashtags. Provide separate copy buttons for title, description and alt text. Identify site pages reusing social images for Pinterest. Preserve explicit preview activation.
- LinkedIn follows platform defaults until shared edits. Pass shared caption and tags through Facebook’s `hashtag` parameter. Multiword behaviour is owner-verified but undocumented. Configure the public App ID in `_translations/share-head.html` only for Feed Dialog, allowing `https://www.data-science.lu/` as redirect URI. Test Atlas Bluesky and WhatsApp prefills on target devices before deployment.
- Keep site metadata in `atlas/site-social.json`. Regenerate affected 1200 × 630 PNGs with `python atlas\generate-site-social.py` using Pillow. Take Atlas topic cards from the catalogue. Validate both sets and add metadata to every indexed HTML page.
- Apply `editorial.blog_status` before filtering, sorting, counting and paginating. Order by latest major update or creation date with catalogue order breaking ties. Show category, editorial date label, date, title, excerpt and Pinterest thumbnail.
- The sharable-pages directory exposes hashtags and available images only. Keep independent social, downloadable PNG and Pinterest toggles, combined type/language/category/hashtag filters and browser history.

### Search and consent

Use `https://www.data-science.lu` as canonical origin. Maintain crawlable links, titles, descriptions, robots.txt, categorised Atlas directory and XML sitemap with standalone topic URLs, excluding fragments. Update dynamic metadata, including complete JSON-LD author and educational fields. Load neighbouring topics progressively.

Keep the site footer's cookie preferences and sharable-pages links below advertisements. Keep the Atlas cookie preferences at the end of Atlas content.

Use documented `published_on` only for publication and verified major updates for modification. Respect `sitemap_lastmod_on` overrides including null for omission. Repairs, wording, layout, rebuilds and deployment never justify invented dates, blog entries or bulk notifications. Keep sharing utilities crawlable but noindex.

Only integrated demo and study routes should be indexed. Publish required runtime views such as benchmarks and notebooks. Apply `noindex,nofollow` recursively to `_site/assets/data_atlas/**/*.html` and `_site/jupyterlite/**/*.html`. Block `/assets/` and `/jupyterlite/` in robots.txt while allowing `/assets/social/`. Structured-data images must be crawlable: reference public copies (topic graphics and the publisher logo under `/data-atlas/`, social cards under `/assets/social/`); `atlas/validate-seo.ts` fails any JSON-LD image blocked by robots.txt. Crawler directives cannot replace publication exclusions.

Use `_translations/analytics.html` with Quarto express consent. Block Google Analytics 4 scripts until tracking acceptance and gate virtual Atlas topic pageviews accordingly. AdSense requires targeting consent and separate compliance. Leave the standalone reader uninstrumented.

### IndexNow

- Submit only through GitHub Actions after successful production Pages deployment. Verify deployed build marker and public root key. Failures must not block deployment. Rotate the key constant in `atlas/indexnow/submit.js`, root key filename and contents, and `_quarto.yml` resource entry together. Deploy and verify before submission.
- Preserve `indexnow-state`. Never reset or initialise missing state. Discuss fingerprint or baseline changes before migration. Preserve the exact verified legacy state from `atlas/indexnow/baseline-v1.json` during authorised migration before submitting pending changes.
- Use the sitemap inventory without modifying it for IndexNow. Exclude noindex pages, `sharable-pages.html`, Testing pages (`experiments.html`) and linked salary/wage notebooks across languages. Include statistical testing topics. Maintain Google Search Console and the XML sitemap independently.
- For Atlas revisions use `editorial.last_major_update_on`, ignoring hashes, build timestamps and older date corrections. Same-day revisions without date changes are indistinguishable. Submit new and removed canonical URLs and both ends of verified moves. For other pages use sitemap `lastmod` and report undated pages whose updates cannot be detected by date.
- Hold batches over 50 URLs for review. Never mass-submit to reconcile builds. After baseline migration advance state only following successful submission or no-submission reconciliation. Log exact URLs and response. Local validation is read-only.

## Command reference for diagnosis only

Locally the consolidated validator also runs the IndexNow tests and a read-only preview against the latest published state. It does not submit URLs. GitHub renders the locally validated site without repeating the full regression or browser suites.

The validator sets `ATLAS_VALIDATE_NO_GIT=1` internally for its child processes and skips repository Git diagnostics; `npm run validate` sets it before the run. It may query the GitHub API for the latest deployment and confirmed IndexNow submissions. Run local Git operations only when explicitly requested by the owner.

Reading job logs may require `GH_TOKEN` or `GITHUB_TOKEN` with Actions read access. Without it the report explicitly says the submission details are unavailable.

These checks do not change Git state. Missing references and unavailable reports are reported for review without blocking the site build.

GitHub Actions runs IndexNow tests and the authoritative preview separately.

The browser suite automatically reuses or starts the repository's static preview before testing, and leaves it running for manual testing. It also requires the project Node dependencies and Playwright's Chromium and Firefox browsers. Install the project dependencies with `npm install` and the browsers once with `npx playwright install --only-shell chromium firefox`; the validator checks them but never installs them. JupyterLite on `PATH` is also required. The Pillow-dependent social-card test and browser coverage not included in the suite still require separate validation.

The validator reports each process, elapsed time and periods without output. It terminates only the timed-out step's process tree, never the existing preview. The defaults are 3600 seconds for rendering, 900 seconds each for Node, browser and publication tests, 300 seconds for the IndexNow preview and 30 seconds for diagnostics. Override individual limits with `ATLAS_VALIDATE_RENDER_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_NODE_TESTS_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_BROWSER_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_PUBLICATION_TESTS_TIMEOUT_SECONDS`, `ATLAS_VALIDATE_AUDIT_TIMEOUT_SECONDS` or `ATLAS_VALIDATE_DIAGNOSTIC_TIMEOUT_SECONDS`. `ATLAS_VALIDATE_PROGRESS_SECONDS` and `ATLAS_VALIDATE_STALL_SECONDS` control progress and no-output warnings. A stall warning is diagnostic; only the step timeout stops a process. Do not inspect or terminate processes manually during routine validation.

Use the following commands only for a specific failure, uncovered check or explicitly requested diagnostic. Skip work the validator already completed.

### Standalone IndexNow diagnostic

```powershell
npm run indexnow:preview
```

### Focused Deno tests

```powershell
npm run test:atlas
npm run test:interactions
```

### SQL execution tests

```powershell
npm run test:node
```

### Worktree and whitespace checks

Only when the owner explicitly requests these Git operations:

```powershell
git --no-pager status --short
git --no-pager -c core.safecrlf=false diff --check
```

### Local preview

Use only `http://127.0.0.1:18765/`. The normal validation workflow starts or reuses the static server after rendering and before browser tests; `npm run preview` ensures it on demand. It serves `_site` from disk with development caching disabled and correct HTML, JavaScript, CSS, SVG, JSON, WASM, binary, image and font MIME types. The launcher verifies the server identity and root, identifies any other process occupying the port, never terminates processes, waits for readiness and leaves the preview available for manual testing.

Inspect the preview with the built-in browser tools, not `curl.exe` or `Invoke-WebRequest`. Reserve `quarto preview --port 18765 --no-browser` for interactive development when automatic rendering is explicitly wanted; it is not a prerequisite for consolidated validation and may invoke the renderer during startup.
