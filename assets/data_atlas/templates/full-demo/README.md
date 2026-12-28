# Full demo draft for Data-Science.lu

Copy this directory to Demo-<Project-Name>/ before editing. The draft stays outside public navigation, search and blog feeds. The completed Luxembourg Population demo is the reference implementation. Keep only the features that serve the new analysis.

## Source and release checks

Apply the code and teaching standard in the Atlas root AGENTS.md. Keep HTML, CSS, JavaScript, Python and SQL in their own source files. Build previews directly from them. Match the Atlas question, inputs, dates, units and limitations. Keep preparation separate from the calculation. Preserve local drafts across methods. For editable projects offer Reset file and Reset all files within the exercise. For notebooks preserve the current draft when opening an original copy.

Rebuild in a temporary copy twice. Compare output bytes. Check that each report has one controller, one initial data load per input and a single validation per activation. Reject repeated injections before writing the refreshed set. Include a negative test that deliberately duplicates a call. See report_checks.py and verify-rebuild.py in the population demo.

## Start with a question

- **Question** — What does the reader want to know, and what decision could change?
- **Method** — Which comparison, calculation or model will answer it? Which data, period, units, exclusions and baseline apply?
- **Finding** — Give one quantified result and its main limitation. Let the reader reproduce it.
- **Evidence** — Identify the publisher, dataset, licence, original URL, extraction date and a reproducible snapshot. Never publish credentials or restricted data.

## Assemble the page

1. Edit demo.js. Start with one mode. Use a descriptive title about the finding or task. One mode displays no technology tabs. Add only useful modes. For a comparison, use the same snapshot and checks in every mode. Do not copy the five reference tabs by default.
2. Replace the illustrative views with local rendered pages. Keep the introductory sentence useful in each mode. The draft references the original Luxembourg files relatively for preview only. Replace every reference before release and keep assets in the new project.
3. For a notebook use a single pane. Keep code cells above saved outputs. Offer JupyterLite only where tested. Use native Save and Export. For a Quarto report use Python at build time and separate CSS, browser logic and approved data as appropriate. For dashboards show the code that performs the calculation and explain when SQL changes it.
4. For source previews use highlighted read-only HTML generated from real files, never raw executable HTML. Use filename buttons. Switching source must preserve the result. Add runtime controls only when useful. Explain caching, limitations and scale below the result when relevant.
5. The starter shares the mode, layout, source choice and explicitly allowed result fields. Each result must read and update its own hash. Extend the allowlist per report. Wire the host menu as described in the [Atlas integration guide](../../SITEBUILDER.md#full-demo-template). When copying this template to a top-level demo folder, change the link to `../SITEBUILDER.md#full-demo-template`. Test links in a clean browser. Do not share source edits, credentials or private notebook state.
6. Replace the example Atlas link with a direct lesson explaining the method. Put further links below the demo with a reason for each. Keep unrelated examples separate.

## Publish and verify

- Replace the draft noindex head with real metadata. Record each demo in infographics.json under its own project. Use applied_project.demo_page as a schema example. Never overwrite another project. Regenerate the offline catalogue.
- Create original PNGs in png/ at 1200 × 630 and 1000 × 1500 using the actual result. A reader should learn something from the image alone. Show one clear chart or map, the finding, units, date, data source and discreet branding. Include code or tabs only if they add value. Never imply alternative technologies exist in a single-mode study.
- Provide accessible alt text, page title, description, canonical URL, Open Graph and large-image card metadata, a short caption and relevant hashtags. Keep Copy link URL-only. Avoid keyword lists in the visible UI.
- Check keyboard navigation, small screens, desktop, iframe height, one-mode and multi-mode behaviour, source accuracy, links, saved outputs, share restoration and performance. Activate large engines on demand. State what needs a backend.
- Ship the complete project with reproducible build instructions and the updated Atlas package. Include only changed pages in any review PDF.

## Writing JavaScript for analysis

Readers should be able to follow the calculation without taking a JavaScript course. Use descriptive names, named functions and short loops. Separate filtering, calculation and ranking. Explain the reason for each analytical step, especially which rows count and why. Use an explicit copy such as `Object.assign({}, row, metrics)` when enriching a record. Avoid spread syntax, nested callbacks, chained transformations and nested conditional expressions in teaching examples.

Keep displayed code and executable code together. Rebuild generated views, test Run with an edit, and check totals, rankings and filters against the previous version. Leave third-party bundles intact.

## Sharing checklist for every demo

Even a single-mode demo needs its own sharing images, alt text and destination copy in `infographics.json`. Use `applied_project.demo_page.sharing.platforms` for Luxembourg Population and `demo_pages[].sharing.platforms` for additional demos. Match all chapter `share.platforms` destinations and their fields. Replace sample metadata before publication.

Pass `platforms` through the standard Share menu. Choose the selected destination’s text, title or description, attach its permitted hashtags once and respect empty lists. Use one Threads topic and the portrait for Pinterest. Where prefill is unavailable, offer copyable text. Copy link stays URL-only. Preserve the active report, layout and filters in the URL. Exclude edits, notebook contents and browser storage. Test a reopened link and run `python metadata_release.py` from the Atlas root before release.
