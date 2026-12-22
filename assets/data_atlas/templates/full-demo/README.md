# Full demo draft for Data-Science.lu

Copy this directory to Demo-<Project-Name>/ before editing. The draft stays outside public navigation, search and blog feeds. The completed Luxembourg Population demo is the reference implementation. Keep only the features that serve the new analysis.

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
5. The starter shares the mode, layout, source choice and explicitly allowed result fields. Each result must read and update its own hash. Extend the allowlist per report. Wire the host menu as described in SITEBUILDER.md. Test links in a clean browser. Do not share source edits, credentials or private notebook state.
6. Replace the example Atlas link with a direct lesson explaining the method. Put further links below the demo with a reason for each. Keep unrelated examples separate.

## Publish and verify

- Replace the draft noindex head with real metadata. Record each demo in infographics.json under its own project. Use applied_project.demo_page as a schema example. Never overwrite another project. Regenerate the offline catalogue.
- Create original PNGs in png/ at 1200 × 630 and 1000 × 1500 using the actual result. A reader should learn something from the image alone. Show one clear chart or map, the finding, units, date, data source and discreet branding. Include code or tabs only if they add value. Never imply alternative technologies exist in a single-mode study.
- Provide accessible alt text, page title, description, canonical URL, Open Graph and large-image card metadata, a short caption and relevant hashtags. Keep Copy link URL-only. Avoid keyword lists in the visible UI.
- Check keyboard navigation, small screens, desktop, iframe height, one-mode and multi-mode behaviour, source accuracy, links, saved outputs, share restoration and performance. Activate large engines on demand. State what needs a backend.
- Ship the complete project with reproducible build instructions and the updated Atlas package. Include only changed pages in any review PDF.
