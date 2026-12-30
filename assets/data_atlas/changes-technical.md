# Technical changes

## v321 · 30.12.2026

Schema 56 separates six interactive experiences from review documents. The 60 positions on 34 topics now use stable data-atlas-interaction markers and an explicit placement index. Reusable modules, a shared population input, separate code examples, styles, fragment files and reference tests are in interactions/. See SITEBUILDER.md for the host migration and mandatory repository AGENTS.md review.

The six source_previews review strings and review/*.txt placeholders were replaced by structured interaction_units records and named dependencies under interactions/runtime/. Other source_previews entries are preserved. The full offline reader still generates local frames when opened. The public renderer should use the portable sources. Version changes alone trigger no publication events. The SHA-256 of the verified v320 baseline was 159421ef8441934af1b9c2795ea728606428a4e3fe6a65570aa29eb04ca692fc.


## v320 · 30.12.2026

The complete package uses atlas-content.json, schema 55. The older archive reader accepts the former filename when comparing historical ZIPs. The offline mirror and six interactive views can be regenerated with quality-checks/build-review.py. Compiled runtimes referenced by asset tokens remain local. The publication generator must omit the offline mirror and review sources from its initial page load.

The release_320 record identifies 19 new and 19 updated pages. The Tools overview and menus also link the two new chapters. The original 247 topic IDs remain. The only example reparented between topics is calc-1. Resolve the legacy page and fragment as a pair using anchor_redirects. The Data Disciplines page keeps its own address.

Review the new review_units, implementation_sections, fixedPreview data-preview values, portrait.png_path and browser load conditions in SITEBUILDER.md. A preview is an interaction reference. Preserve the existing production renderer. The original 12 demos and their independent data remain available.

The v319 ZIP has SHA-256 7d6cf7f32faac404511acde64a7dd1b16d45bb37d54e8b03923f05f0ee91efb8. The comparison is against this package. The last deployed revision has not been independently established.

## History through v319

The v319 baseline contains no earlier edition of this log. The dated material in website-changes/README.md and release-history/ is retained. The catalogue records the first known release for many surviving topics. These records cannot establish a full sequence of earlier edits or commits.
