# Data-Science.lu — ongoing project instructions

## Purpose and editorial structure
Build a coherent English-language educational reference library, not a collection of unrelated slides. Prioritize conceptual accuracy, concise practical explanations and quick revision. The current focus is DataCamp Associate Data Scientist in Python; Git, package development and web/API import are useful supplementary topics, not asserted exam requirements. Distinguish course content from official exam objectives.

Data Analytics is the umbrella for Data Analysis / Business Analytics, Business Intelligence and Data Science in our editorial model. Data Engineering supports them from outside that umbrella. Data Science does not necessarily require ML. BI supplies consistent semantic information; Data Analysis investigates business questions; DS develops and validates statistical/model-based solutions. DS outputs may return through DE. Systems, users and data stewards create/maintain source data; system/database engineering supplies infrastructure. Grey arrows denote data/output flows (not reporting lines). This is an editorial framework, not a universal taxonomy. Preserve the approved original diagram when available.

Keep the 11 chapters: Data Analytics; Data Preparation & Exploration; Statistics; Data Visualization; Data Analysis & Business Analytics; Data Science; Machine Learning; Data Modelling; Data Engineering; Business Intelligence; Tools. Shared concepts have one primary home and optional `also_in` references. Discipline introductions belong exclusively to their own chapter. Group genuinely shared topics rather than duplicating files. Statistics and ML are transversal methods; keep their detailed treatment in dedicated chapters. Experimental design belongs to Statistics. AI includes ML and other approaches; DL is within ML, and learning paradigms apply to DL too.

## SVG design
- Real editable SVG, 1600 units wide for originals and 400 for portraits, variable height; no rasterized text or full-page PNG wrapped in SVG. Prefer live text/tspan for mathematics where feasible; outlines only where necessary for mathematical typesetting.
- Match existing navy rounded header, 39 px original title, logo block, light background, rounded panels, consistent spacing and discipline colors. Use existing template and logo, never invent a replacement. Data Analysis green #298342; BI teal #157C81; DS indigo #303E80; DE blue #205E9C; Data Analytics slate #35465B with orange dashed umbrella.
- Consistent body and heading typography; original code 22 px monospace with syntax highlighting. Shorten long lines rather than shrinking individual sections. Logo lettering at least normal body-text size. No unnecessary whitespace, internal design commentary, redundant labels or repeated branding.
- Keep formulas readable: symbolic formula followed by written equivalent where helpful, explicit multiplication and operator spacing, then a smaller numerical example. Explain symbols and assumptions; use consistent notation, sample vs population, known SE vs estimated SE. Do not duplicate common formulas unnecessarily.
- Use meaningful, consistent datasets and numerical examples. Prefer medical or neutral examples, not automotive. For comparative charts keep distributions, axes and thresholds consistent; discrete probabilities use bars, continuous probabilities use areas under density. Avoid unnecessary axes; rotate useful y-axis labels. Verify every calculation and plot. Keep labels clear of arrows and other elements.
- Statistics pages are mathematical refreshers, not SQL tutorials. Put implementation examples in the viewer below the graphic. Tools pages naturally include code. Keep examples practical and concise.

## Files and optimization
Use stable snake_case filenames and chapter directories. Preserve existing IDs, redirects and filenames unless deliberately migrating. Keep standalone shareable SVGs under `sharable-infographs/` with logo and CSS embedded; viewer assets may use shared root logo/CSS only with a compatible embedding strategy (HTML img blocks external SVG resources; object or inline SVG can work). Do not break offline use. Avoid repeated embedded large raster logos, redundant path outlines and brute-force markup; use reusable CSS classes, defs and sensible precision. Keep source generators when available. Never delete originals without approval.

## Catalogue and learning resources
Maintain `infographics.json` as the source of truth: ordered chapters/infographics, unique IDs, names, relative paths, share_path, also_in, redirects, examples, map_links and percentage hotspots. Add a relevant DataCamp lesson name and direct URL per infographic where verified, plus course name/link. Mark supporting rather than direct matches honestly. Up to three relevant LinkedIn lessons from completed courses; assume all lessons watched when course completed, with evidence `course_completed` and watch_status `assumed_watched`. Use actual export, not guessed history. At each chapter end add `go_further`: curated DataCamp and LinkedIn courses, YouTube educational videos/channels, and books when useful. Verify URLs and distinguish course, lesson, channel and search links; do not fabricate links. No forced resource when no suitable match exists.

## Reader and release checks for v6
Keep Data Disciplines first. Keep Python libraries together as adjacent Tools topics. Link Git only to relevant version control material.
Keep the toolbar fixed and all topics in continuous scroll order. Preserve horizontal keyboard navigation, chapter resources, breadcrumbs and standalone downloads.
Place clickable regions on relevant SVG labels. Recheck percentage coordinates after layout edits. Keep the Tools examples copyable and format SQL for readability. Include commented Python and SQL where useful. Skip code for purely conceptual topics.
Keep infographics.json synchronized with the embedded catalog in index.html. Validate every target and both SVG paths. Extract the full archive before opening index.html.

## Navigation
Only Tools uses three levels. Its groups are Python, SQL and Git. All other chapters list topics directly and open their overview on click. Match breadcrumb depth to the menu. Preserve SVG and 2000 px PNG downloads.

## Version 11
Each chapter ends with its own Go further page without artwork or downloads. Explain two important gaps, include two short reading suggestions. Preserve Tools as the only third-level menu. Use the same centred maximum width for all topics, 68rem on wide screens. Map links to enclosing cards where unambiguous. Otherwise enlarge the transparent target and highlight it on hover and keyboard focus. Check for overlaps.

## Version 12
Tools and its three group headings open their own introductions. Keep the chapter and group landing pages in the reading order. Place further after the last group or topic in each chapter. Show SVG and PNG controls only on graphics. Include a compact external documentation list for every example using docs entries with name and url. Identify SQL dialect differences.

## Version 13
Keep SQL examples multiline, with indented projections, subqueries and window functions. Include relevant Microsoft Learn documentation for each SQL block. Keep Copy in the code header. Avoid course lists on Go further pages.

## Version 15
Use “External ressources” for lessons, books with section and edition-specific page references, and up to two relevant YouTube videos. Under Go further, keep only practical one-sentence reminders. Place resources under each topic without a shared reading footer or second heading.

## Approved responsive behaviour from version 17

Extract the complete folder before opening index.html or compare.html. Both work with local relative paths. Keep one portrait SVG and matching double-resolution PNG per original. Set the portrait paths, dimensions, name and percentage hotspots in infographics.json and its embedded reader copy. Check text bounds and preserve every relationship when rearranging dense diagrams. Keep links to related topics outside the downloadable artwork.

Auto selects portrait when the viewport is portrait, the reading pane is taller than wide or its width is at most 45rem. Preserve the manual layout override. SVG and PNG links always open the landscape graphics, regardless of the displayed orientation. Use relative CSS sizing for containers.

Compare the two SVGs directly. Fit both complete drawings initially. Reading size allows a portrait width in centimetres. Calibrate using the measured line after a change in display or browser zoom. Arrow keys change pairs. Review flags use local browser storage when available.

Choose Go further topics that build directly on chapter evidence. Explain the missing step using a worked example from the chapter. Never add filler to meet a topic count.

## Portrait layout in version 29
Use the landscape SVG as the source for both orientations. Preserve wording, colours, formulas, data, diagrams and reading order. Keep graphs and examples inside their topic. Keep comparison columns together. Stack independent panels and keep shared comparisons aligned within the reader width. Check both orientations with compare.html and test the reader after rotation.
