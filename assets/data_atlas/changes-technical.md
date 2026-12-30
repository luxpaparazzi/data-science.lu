# Technical changes

## v320 · 30.12.2026

The complete package uses atlas-content.json, schema 55. The older archive reader accepts the former filename when comparing historical ZIPs. The offline mirror and six interactive views can be regenerated with quality-checks/build-review.py. Compiled runtimes referenced by asset tokens remain local. The publication generator must omit the offline mirror and review sources from its initial page load.

The release_320 record identifies 19 new and 19 updated pages. The Tools overview and menus also link the two new chapters. The original 247 topic IDs remain. The only example reparented between topics is calc-1. Resolve the legacy page and fragment as a pair using anchor_redirects. The Data Disciplines page keeps its own address.

Review the new review_units, implementation_sections, fixedPreview data-preview values, portrait.png_path and browser load conditions in SITEBUILDER.md. A preview is an interaction reference. Preserve the existing production renderer. The original 12 demos and their independent data remain available.

The v319 ZIP has SHA-256 7d6cf7f32faac404511acde64a7dd1b16d45bb37d54e8b03923f05f0ee91efb8. The comparison is against this package. The last deployed revision has not been independently established.

## History through v319

The v319 baseline contains no earlier edition of this log. The dated material in website-changes/README.md and release-history/ is retained. The catalogue records the first known release for many surviving topics. These records cannot establish a full sequence of earlier edits or commits.
