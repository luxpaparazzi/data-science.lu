# Technical changes

## v326 · 31.12.2026

Consolidates both v325 archives against v324 with schema 57 content taking priority. Retains the optional navigation fields from schema 56. Handles custom figures on rotation. Restores search and section ownership checks, a self-contained metadata baseline and a three-example browser regression test. The consolidated schema remains 57. See SITEBUILDER.md for runtime staging and acceptance.

## v325 · Connected chapters · schema 57 · 31.12.2026

Schema 57 adds connected_chapters and 45 connected topic projections. There are 294 ordered destinations, 28 new routes, 17 revised destinations in the comparison and one synchronised Frameworks ending. Added the offline connected build, route and example checks, SVG pairs and branded download, social and Pinterest exports. Preserved v324 placement identifiers and standalone boundaries. Added explicit support for compiling top-level await in examples intended for asynchronous browser execution. See SITEBUILDER.md for precedence, canonical anchors, compatibility and tests. The 46 editorial decisions are in release-history/v325.csv.

## v325 · Navigation · schema 56 · 31.12.2026

Schema 56. Honour the new optional chapter navigation_group_overview and chapter-level include_landing_in_list. Browser analytics joins the tools_navigation overrides. Follow all six clusters, including explicitly listed non-landing children. Updated three page menu_title fields, two child labels and one header label. Preserve all IDs, URLs, aliases, reading order, SEO, editorial dates and the v324 runtime.

The offline reader restores 35 section links, places siblings at their declared level and returns one search result per destination. Add quality-checks/verify-navigation.py --browser to navigation regression checks. Reconcile production navigation, breadcrumbs and search on both static and client-side routes. No sitemap, blog or IndexNow events arise from this package change.

## v324 · 31.12.2026

All 25 legacy script records resolve to modules. Replaced the 23 interim classic-script copies under interactions/legacy/standalone with shared modules. Preserved the original 16 documents. Weather now binds dynamically rendered controls without relying on inline globals. The population layout editors use separate files through editor.mjs. Deploy this module alongside the shared demo.js.

Schema 56 gains an additive standalone_sources export collection keyed by relative path. Generate its files with quality-checks/build-review.py. Keep raw catalogue and offline mirror out of public bundles. The seven Atlas placement units and the separate 13 older control bindings are unchanged. See interactions/standalone/README.md for dependencies, standalone IDs and tests. No publication event or change to blog, sitemap, SVG metadata or IndexNow eligibility.

## v323 · 31.12.2026

Schema 56 and 266 topic IDs retained. Added html_css_frameworks--responsive as placement 61 on the existing topic. The new controller, simulator markup, styles, examples and test values are exported by quality-checks/build-review.py. Updated the loader and counts. Use interactions/legacy/bindings.json for 13 older controls on 12 topics and standalone.json for 25 script blocks. Added verify-portable.py and synchronised the render check with catalogue loading. The project validator now distinguishes the IoT related heading from topic ID lists. Retained all earlier placements, standalone apps and SVG metadata. Only html_css_frameworks has an editorial update. The dashboard_apps link and visualisation_frameworks_recap formulas are supporting changes. No new URL or automatic notification.

## v322 · 31.12.2026

Added 42 WebPage.hasPart ImageObjects for the audited public topics. Schema 56 remains unchanged. Refreshed the offline catalogue, release tracking, integration guidance and checksums. No changes to page routes, publication records, blog inputs, sitemap image selection or IndexNow eligibility. Preserve the deployment baseline.

### Updated topics

agent_sandboxes, browser_linux_data, browser_linux_wasm, ci_cd_automation, device_cloud_apis, devops_overview, devops_recap, docker_compose, docker_fundamentals, flow_maps, iot_data_pipelines, kubernetes, linux_docker_windows, portable_applications, portable_data_pipelines, prometheus_grafana, python_versions_pyenv, raspberry_pi, smart_home_iot, smart_home_platforms, sqlrooms.

### Outside this revision

These additional v321 records have both paths and no declared pair. Review public eligibility separately before adding metadata.

connecting_charts, hf_datasets, hf_disciplines, hf_ecosystem, hf_hosting, hf_local, hf_platforms, hf_pretrained, hf_qwen, hf_recap, hf_transformers, html_css_frameworks, react_jsx, report_components, reporting_frameworks, smart_home_iot_recap, ui_chart_tools, visualisation_frameworks, visualisation_frameworks_recap.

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
