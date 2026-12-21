# Data-Science.lu · Data Atlas

This is the single instruction file for Atlas content, diagrams, examples, the reader, site integration and releases. Keep new instructions here. Update a superseded rule in place.

## Before publishing a lesson

1) Identify what the reader will understand or be able to do. Name that concept in the title. Give a definition, explain why it matters, then introduce the example. If the page merely repeats another lesson with different figures, incorporate the example into the existing lesson.
2) Start each chapter and parent topic with an overview showing the relationships. Read the lessons in order, then check each independently. Define unfamiliar terms before use and link to prerequisites. Use one consistent dataset wherever it clarifies the relationship.
3) Check the source rows, units, filters, formula, result and conclusion across the diagram, caption, code and print edition. Put general formulas before substitutions. Explain a difference once and identify its cause. Never imply that a reconciled total is an unresolved problem.
4) State what comparable tools have in common once. Use the same task and criteria in each row. Explain what the product actually does, which capability makes it worth choosing and which edition supports it. Verify claims using the vendor’s documentation. Separate complementary jobs. Remove any suggestion that could be pasted onto an unrelated page without changing its meaning.
5) Teach the mathematics in the graphic and practical use in the code. Give the input, call the real tool and interpret the output. Do not construct artificial model scores or implement an algorithm from scratch to imitate the diagram. State plainly when the lesson uses simplified numbers.
6) Read the finished page as a newcomer. Check both orientations, the downloads, link destinations and the print edition. Resolve ambiguous wording and inconsistent numbers before packaging. Preserve editorial dates unless the teaching change meets the test below.

## Project scope

- Do not manage the Data-Science.lu website or GitHub repository, create branches, or submit pull requests unless the owner explicitly requests that action.
- Use infographics.json as the single authoritative catalogue. Generate atlas-offline.js from it for offline use, with line-oriented formatting to keep Git diffs readable.
- Do not introduce or retain example-review manifests, content fingerprints, repository revision identifiers, or duplicate reviewed-code snapshots. Do not gate runnable examples on a separate code approval mechanism.
- Preserve browser_runnable, browser_blockers, browser_reason, required_files and required_packages as technical compatibility and dependency metadata, not review status. Keep meaningful validation and honest error reporting; do not execute untrusted code.
- Preserve existing paths, graphics, explanations, examples, resources, and offline navigation. Verify the archive and return the complete ZIP for the owner to integrate.

- Review image maps block by block in both layouts without a link quota or cap. Cover all directly relevant labels and comparison headings. Keep map_links unique while allowing repeated destinations across distinct labels and sections.

- Rank related by learning value. Keep the best next step even if it is also on the image map. Do not copy or subtract the map destinations automatically. See the Related guidance below.

## Concepts and tool selection

Name the general concept in the title. Start the graphic with a plain definition and explain why it matters before giving any scenario, question or implementation. Keep the example subordinate. A concept page must make sense without reading the code.

When tools serve the same purpose, state that shared purpose once in tools.intro. Then compare them on identical criteria with a single task. Specify where the rule lives, who benefits and any edition restrictions. Omit a tool unless a distinct reason for choosing it can be stated. For complementary tools, identify their different jobs. Never fill a quota. Keep general vendor descriptions in the directory. A software licence does not tell readers which features are free.

Before dating a revision, ask what a returning reader can now learn or do. Apply the editorial history and blog rules below. When uncertain, retain the previous editorial date.

Review external resources by learning objective. Give each source a specific job, such as a visual explanation, primary reference or guided exercise. Keep the strongest match for each job and place each lesson at its most relevant topic. Test destinations and video availability. Distinguish access restrictions from broken links. Keep tool pricing and plan comparisons out of conceptual reading lists.

## Visual hierarchy

Keep a common type scale across topics. At a 1600-unit landscape width, use 22–24 for prose, up to 25 for emphasised values, 26–30 for panel headings and at least 36 for the download title where it fits. At 400 portrait units use 13–14.5 for prose, up to 15.5 for emphasis and 16–17 for panel headings. Account for group transforms and viewBox scaling. Leave open space on sparse pages. Never enlarge prose to fill a card. Preserve mathematical layout, code, axis labels and symbols. Check actual rendered sizes, line breaks and link placement in both layouts and exports.

## Applied examples and relevant tools

Use each example to complete the task in its infographic with an established library, query or tool. Reuse the lesson data. Show the operation in the visible code, keeping imports and inputs in setup. Explain the task in examples[].guide and the meaning of the result in interpretation. Keep derivations in the diagram. Avoid hand-coded algorithms, invented model scores and fixed answers presented as predictions. When a convention or fitted result differs from the diagram, say why. Test the example, declare packages and files, and flag local dependencies.

List a tool or resource only if it directly helps carry out the task taught on that page. Name the exact operation and result. Omit an empty Tools section. Publishing belongs with communication and data versioning with lifecycle management.

## Editorial history and blog display

Keep `infographics.json` as the sole catalogue. Follow its `blog_policy`. Never generate a separate blog JSON. Maintain an `editorial` object on every page, including overviews, study guides and the directory. Use ISO dates (YYYY-MM-DD) in Europe/Luxembourg.

### Public blog eligibility

Use `editorial.blog_status` for both inclusion and the public label. Assign exactly one of these values.

| Value | When to use it |
| --- | --- |
| `excluded` | Every Atlas, chapter and subgroup overview, even after a substantial rewrite. Set `editorial.blog_exclusion_reason` to `overview`. Keep the page in Atlas navigation and search. Never announce overview additions individually or in a grouped blog post. |
| `new` | A genuinely new, independently useful subject. Check earlier releases, page aliases, redirects and lesson content before assigning this status. |
| `updated` | A substantial teaching revision or a dedicated lesson split from existing material. For a split, set `editorial.split_from` to the source page ID and explain what the reader gains. |

Classify pages by purpose. A standalone lesson such as Reinforcement Learning remains eligible even when it occupies a navigation heading. Renaming, moving or reordering a lesson preserves its publication history. A new filename, ID or URL alone never establishes a new subject.

### Page history and dates

1) Set `created_on` once. Preserve `first_seen_release` and `creation_basis`. Use `confirmed` for documented dates, `release_history` for dates inferred between archived snapshots and `first_recorded` when the earliest available snapshot already contains the page. Display inferred dates as approximate and first-recorded dates as such. Correct inferred dates only with stronger evidence.
2) A newly created page starts with `change_type` set to `new` and `last_major_update_on` set to null. These fields describe the page history. For example, Testing Intent Classification was split from Conversational AI. Its public status is `updated` and its source is `conversational_ai`, even on its creation day. Never invent an earlier creation date or a second date to force a public label.
3) Compare the lesson with the previous release. Only a new concept, substantially clearer explanation, additional skill or new decision warrants a major update. An interactive experiment qualifies when readers can investigate a new relationship. For a qualifying change after the creation day, set `last_major_update_on` to the actual change date and `change_type` to `updated`. Update the public status of eligible lessons. Same-day revisions keep the original page dates.
4) Preserve the editorial record for bug fixes, minor corrections, links, resource changes, routine tool maintenance, equivalent code rewrites, typography, clipping, layout, navigation, SEO, social metadata, rebuilds and version changes. Never derive publication dates from file timestamps or build dates.
5) Write `change_summary` as two to four short plain-text lines describing the learning benefit and a concrete example. For a revision, explain what changed and why it matters.

### Blog rendering and release checks

1) Traverse records with `share` and `editorial` in `root_pages`, then `chapters`. Include only statuses in `blog_policy.include_statuses`. Exclude all other records before building blog filters, counting, sorting or paginating.
2) Render one entry per eligible page. Sort newest first using `last_major_update_on` or, when null, `created_on`. Preserve traversal order for ties. Link `seo.h1` to `share.url`, use `open_graph.image_url` and display `editorial.blog_status` and `editorial.change_summary`.
3) Validate every status, overview exclusion and split source against the catalogue. Review changes in dates and public status against the previous release. Confirm that renamed or moved lessons have no duplicate entries and overview pages never appear in the feed. Synchronise `atlas-offline.js` and run `python metadata_release.py` with assertions enabled.

## ML terminology and prerequisites

Use Machine Learning (ML) at first mention and ML thereafter. Capitalise both words. Write Large Language Models (LLMs) when spelling out the plural, then use LLMs. Keep architecture, training method and application separate. A Transformer classifier such as DIET uses Deep Learning. Introduce mathematical functions before using them and link later examples to the relevant lesson. Distinguish model metrics from studies of user outcomes. Show every modified infographic in the review, including terminology and link edits.

### Statistical notation

## Data Analytics scope

Keep the Data Disciplines diagram as the organising model. Data Analytics contains the four objectives in its introduction and a shared case showing the disciplines working together. Keep specialist lessons, business investigations, business cases, their formulas and follow-up material in their respective chapters. Treat further and formula_summary as optional.

## Review scope

Include only the changed infographics in a review PDF unless the user requests the full chapter. For a single change, deliver one page. Keep reviews outside the ZIP.

## Dependencies and workflow

Discuss any proposed new runtime, build or hosting dependency or change to the opening workflow with the user and obtain explicit agreement before implementation. Explain the impact on offline use first. Never require a server for local viewing.

Maintain and deliver the Data Atlas files and complete ZIP export only. The site owner manages the website repository and integration; do not make GitHub commits, branches or pull requests unless directly requested. Use the catalogue as the canonical source and regenerate the offline copy for file:// viewing, with readable multiline formatting. Do not add a separate code approval mechanism, hashes, review manifests or reviewed-code snapshots. Keep browser compatibility and dependency metadata because these describe technical runtime requirements, not approval status. Test code and explain limitations without duplicating it.

## External reference sites and learning goals

Make Data-Science.lu the starting point for exploring the data world. Help readers understand the question, read the visual, interpret the result and decide what to explore next. Keep the essential explanation on the Atlas page. Link to a focused external lesson, worked example or experiment for depth.

Whenever creating or substantively revising an Atlas topic, review the full list in `infographics.json` under `external_reference_sites`. Consult every relevant site before finalizing the explanation, diagram, examples, External resources and Go further. Check the actual destination and any interactive controls. If a relevant site is unavailable, record that limitation in the review and use a verified alternative.

Choose a link only when it adds a specific insight or exercise. Use the exact lesson or section URL, a descriptive title and a short cue about what to explore. Avoid generic homepages, repeated coverage and quotas. Keep the reference list editorial. It must not automatically populate reader-facing links or image maps. Preserve the existing resource categories and free or paid labels.

Add future sites the owner recommends for deeper learning to the JSON list, deduplicating by site and retaining each site's strengths. Regenerate the offline copy and the reference guide. Continue consulting relevant official documentation and established book and course sources alongside this list.

## Purpose and editorial structure

Build a coherent English-language educational reference library, not a collection of unrelated slides. Prioritize conceptual accuracy, concise practical explanations and quick revision. The current focus is DataCamp Associate Data Scientist in Python; Git, package development and web/API import are useful supplementary topics, not asserted exam requirements. Distinguish course content from official exam objectives.

Data Analytics is the umbrella for Data Analysis / Business Analytics, Business Intelligence and Data Science in our editorial model. Data Engineering supports them from outside that umbrella. Data Science does not necessarily require ML. BI supplies consistent semantic information; Data Analysis investigates business questions; DS develops and validates statistical/model-based solutions. DS outputs may return through DE. Systems, users and data stewards create/maintain source data; system/database engineering supplies infrastructure. Grey arrows denote data/output flows (not reporting lines). This is an editorial framework, not a universal taxonomy. Preserve the approved original diagram when available.

Keep the 11 chapters: Data Analytics; Exploratory Data Analysis & Preparation; Statistics; Data Visualization; Data Analysis & Business Analytics; Data Science; Machine Learning; Data Modelling; Data Engineering; Business Intelligence; Tools. Shared concepts have one primary home and optional `also_in` references. Discipline introductions belong exclusively to their own chapter. Group genuinely shared topics rather than duplicating files. Statistics and ML are transversal methods; keep their detailed treatment in dedicated chapters. Experimental design belongs to Statistics. AI includes ML and other approaches; DL is within ML, and learning paradigms apply to DL too.

## SVG design

- Real editable SVG, 1600 units wide for originals and 400 for portraits, variable height; no rasterized text or full-page PNG wrapped in SVG. Prefer live text/tspan for mathematics where feasible; outlines only where necessary for mathematical typesetting.
- For standalone downloads match the existing navy rounded header, 39 px original title, logo block, light background, rounded panels, consistent spacing and discipline colors. Use existing template and logo, never invent a replacement. Data Analysis green #298342; BI teal #157C81; DS indigo #303E80; DE blue #205E9C; Data Analytics slate #35465B with orange dashed umbrella.
- Consistent body and heading typography; original code 22 px monospace with syntax highlighting. Shorten long lines rather than shrinking individual sections. Logo lettering at least normal body-text size. No unnecessary whitespace, internal design commentary, redundant labels or repeated branding.
- Keep formulas readable: symbolic formula followed by written equivalent where helpful, explicit multiplication and operator spacing, then a smaller numerical example. Explain symbols and assumptions; use consistent notation, sample vs population, known SE vs estimated SE. Do not duplicate common formulas unnecessarily.
- Use meaningful, consistent datasets and numerical examples. Prefer medical or neutral examples, not automotive. For comparative charts keep distributions, axes and thresholds consistent; discrete probabilities use bars, continuous probabilities use areas under density. Avoid unnecessary axes; rotate useful y-axis labels. Verify every calculation and plot. Keep labels clear of arrows and other elements.
- Statistics pages are mathematical refreshers, not SQL tutorials. Put implementation examples in the viewer below the graphic. Tools pages naturally include code. Keep examples practical and concise.

## Files and optimization

Use stable snake_case filenames and chapter directories. Preserve existing IDs, redirects and filenames unless deliberately migrating. Keep standalone shareable SVGs under `sharable-infographs/` with logo and CSS embedded; viewer assets may use shared root logo/CSS only with a compatible embedding strategy (HTML img blocks external SVG resources; object or inline SVG can work). Do not break offline use. Avoid repeated embedded large raster logos, redundant path outlines and brute-force markup; use reusable CSS classes, defs and sensible precision. Keep source generators when available. Never delete originals without approval.

## Catalogue and learning resources

Maintain `infographics.json` as the source of truth: ordered chapters/infographics, unique IDs, names, relative paths, share_path, also_in, redirects, examples, map_links and percentage hotspots. Add a relevant DataCamp lesson name and direct URL per infographic where verified, plus course name/link. Mark supporting rather than direct matches honestly. Up to three relevant LinkedIn lessons from completed courses; assume all lessons watched when course completed, with evidence `course_completed` and watch_status `assumed_watched`. Use actual export, not guessed history. Match course and lesson titles exactly to the current English platform outline, including punctuation. Verify each direct lesson URL against the lesson and its course contents. Check the chapter and numbered exercise on DataCamp and the video entry on LinkedIn Learning. Exclude SEO suffixes, course overviews and redirects to unrelated lessons. Verify subject fit separately for each Atlas topic. When replacing a lesson, never transfer viewing history across courses. Add relevant resources to each follow-up topic. Verify URLs and distinguish course, lesson, channel and search links; do not fabricate links. No forced resource when no suitable match exists.

## Reader and release checks

Keep Data Disciplines first. Keep Python libraries together as adjacent Tools topics. Link Git only to relevant version control material.
Keep the toolbar fixed and all topics in continuous scroll order. Preserve horizontal keyboard navigation, chapter resources, breadcrumbs and standalone downloads.
Place clickable regions only on deliberately selected SVG labels that directly teach or name a related chapter topic. Recheck percentage coordinates after layout edits. Keep the Tools examples copyable and format SQL for readability. Include commented Python and SQL where useful. Skip code for purely conceptual topics.
Validate every target and both SVG paths against infographics.json. Verify both HTML files by double-clicking after extraction and also test hosted access.

## Navigation

Follow show_groups for every chapter. Tools groups Python, SQL and Git. Ungrouped chapters list lessons directly. Match breadcrumb depth to the menu. Preserve SVG and 2000 px PNG downloads.

## Further reading in the menu

In the web reader each chapter except Tools with relevant follow-up material ends with its own Go Further page without artwork or downloads. Choose only useful follow-up topics. Group Statistics, Data Visualization, Data Engineering, Machine Learning and Tools in the menu. Use the same centred maximum width for all topics, 68rem on wide screens. Map links to enclosing cards where unambiguous. Otherwise enlarge the transparent target and highlight it on hover and keyboard focus. Check for overlaps.

## Tools navigation

Tools and its three group headings open their own introductions. Keep the chapter and group landing pages in the reading order. In the reader, each Tools group can end with its own Go Further page when relevant. Finish Tools with Other tools, a sibling of the three groups. Include only alternatives without dedicated Atlas coverage, with a specific use case and starter resource. Never add a generic Tools follow-up. Show SVG and PNG controls only on graphics. Keep docs entries with name and URL attached to each example in the catalogue. Render each snippet’s deduplicated documentation links immediately below its code inside the matching technology section. Keep dialect and library names visible. Never regroup by domain or add nested documentation controls. Identify SQL dialect differences.

## SQL presentation

Keep SQL examples multiline, with indented projections, subqueries and window functions. Lead with direct links to the relevant functions and clauses in the official SQLite documentation. Use exact section anchors where available. Group the database and companion SQL downloads separately under Files, after all dialects and tutorials. Leave code actions to the host platform. Include a specific course or chapter on each Go further topic only when it directly teaches the technique.

## Reading and video titles

For readings and Wikipedia, use the published article heading and, for a section link, append › and the exact section heading. Place the publication or platform in the provider field. Verify the destination after redirects, the fragment in the delivered page, and the subject in that section. Prefer a standalone article or a verified section over a topic directory. Keep an interactive tool or a focused article at its opening when that is the most useful entry point. Do not invent anchors.

Use “External resources” for lessons, books with chapter and section references, and up to two relevant YouTube videos. Use the exact published YouTube title, preserving punctuation and capitalization. Check the video ID and playback status. Confirm the specific teaching point against the description, chapter markers or transcript for each Atlas placement. Replace tangential matches. Link to a verified chapter timestamp when it saves substantial searching. Keep the platform outside the title. Use the exact chapter number and title from the cited edition, followed by the exact section heading when applicable. Use › for nested headings and / for separate headings. For entries without pages, verify the full path in the detailed contents and link to that chapter when available. Keep Atlas summaries out of the heading. Cite a range only if the cited edition explicitly confirms the full span or the pages have been checked directly. If only the starting page is verified, use that single page. Never infer an ending from the next heading. If no page is verified, omit `pages` and keep the chapter and section without a qualification. Under Go further, keep only practical one-sentence reminders. Place resources under each topic without a shared reading footer or second heading.

## Responsive behaviour

Both HTML viewers must work directly from disk. Keep one portrait SVG per original for display only. Do not generate or package portrait PNGs. Set the portrait paths, dimensions, name and percentage hotspots in infographics.json. Check text bounds and preserve every relationship when rearranging dense diagrams. Keep links to related topics outside the downloadable artwork.

Auto selects portrait when the viewport is portrait, the reading pane is taller than wide or its width is at most 45rem. Preserve the manual layout override for viewing only. Use relative CSS sizing for containers.

Compare the two SVGs directly. Fit both complete drawings initially. Reading size allows a portrait width in centimetres. Calibrate using the measured line after a change in display or browser zoom. Arrow keys change pairs. Review flags use local browser storage when available.

Choose Go further topics that build on chapter evidence and teach a concrete additional technique useful in professional practice. Check existing infographics and examples for duplication. Name the technique precisely and define its practical application in one or two short sentences. Use a direct chapter, section, specific lesson or video that actually teaches it. No generic link lists, tangential book sections or filler to meet a topic count.

## Portrait layout

Use the landscape SVG as the source for both orientations. Preserve wording, colours, formulas, data, diagrams and reading order. Keep graphs and examples inside their topic. Keep comparison columns together. Stack independent panels and keep shared comparisons aligned within the reader width. Check both orientations with compare.html and test the reader after rotation.

## Stable paths and landscape downloads

Never include release numbers, dates or build IDs in directory names. Preserve the same directory tree across releases, including the archive root. Only the ZIP filename may carry a release suffix. Use portrait/ only for display SVGs. Never create portrait/png/ or any portrait PNG, and do not store portrait download fields. Keep the chapter directories, png/ and sharable-infographs/ stable. Update the JSON catalogue, embedded catalogue and comparison viewer together.

Always download the landscape original for the current topic. Resolve SVG from the top-level share_path and PNG from the top-level png_path. Never use the display edition or a portrait filename for downloads. Hide both controls on pages without artwork. Before release, check the archive for versioned directories and stale paths. Test both links in automatic, portrait and landscape modes after navigation and rotation.

## Reader content

Use short application examples with the illustrated inputs, units and conventions. Separate calculations from plotting. Avoid unrelated examples and full scripts. Check numerical results against the artwork.
Use one responsive row of Videos, Readings and Courses; stack columns on narrow displays. Within each category list free resources first, then narrow, pale green “free” and pale orange “paid” bars with small, quiet vertical labels beside their respective lists without a separator line followed by subscription/paid entries. Omit empty categories and empty price sections. Classify DataCamp and LinkedIn Learning lessons as Courses with course and lesson titles and provider in parentheses. Merge books with readings, preserve sections and page numbers, link legitimate free editions and identify providers in parentheses. Label links with the actual destination. Choose relevant Wikipedia articles, DataCamp and LinkedIn lessons, and Packt chapters only where useful. Use a concise list of named Go Further subjects with a direct resource per topic.

## Reader controls

Place related links as centred, subtly outlined buttons directly below the graphic, prefixed with “related: ”. Group examples by technology in collapsed sections with only the section name and native disclosure arrow. Keep the navigation checkboxes for default expansion and save preferences locally. Keep each example associated with its own setup after grouping. Keep external resources separate from code documentation. Each collapsible section has one toggle at the top and no footer button. Make Go further collapsible per chapter. Place Open by default directly beneath the Atlas title, before search. Only SQL, Python and Git are selectable. Put packaging examples under Python. Go further and External resources always start collapsed. Ignore obsolete preferences. Keep compare.html for standalone testing only and omit its navigation button. Include concise plotting examples alongside calculations for quantitative charts. Use the illustrated data wherever available and label simulated data.

Use the section name alone on each disclosure in both states. Keep documentation immediately below its snippet with a minimal gap. Format each documentation link as function or topic (package or platform). Use middle dots only between links in this row.

Use the same small, muted, regular-weight style for “Documentation:” and “related:”. Identify SQLite in the SQL code header. Give collapsed headers a slightly stronger tint and weight to mark section endings. Do not insert a horizontal divider before them.

For Go Further, apply the subject and resource rules below.

For SQL only, use compact aligned documentation rows under each snippet in this order: SQLite, SQL Server, MariaDB, PostgreSQL, Tutorials, Files. Skip empty rows. Store each link’s group and display label explicitly. Show the dialect once per row. Separate links within rows with middle dots. Label cross-dialect reference pages by subject when syntax differs. Keep W3Schools in Tutorials.

Place plot snippets in Plotting with Python after Python coding and before SQL queries, controlled by the same Python preference. Include imports, runnable example inputs and an explicit display call. Verify that each plot creates a figure when executed independently.

## Code example titles

Start with the exact concept, formula, chart or procedure named in the graphic. Add the specific calculation or plotted feature when needed. Distinguish calculations from plots. Avoid standalone example numbers, chapter titles repeated without detail and vague verbs. Check the heading against both the graphic and the code. The renderer adds the technology.

## Documentation for every example

Check each snippet independently, including plot blocks. Match each link to the exact operation and its receiver, distinguishing module functions from methods on arrays, Series, DataFrames and grouped objects. Use official package names such as scikit-learn even when the import is sklearn. Link to the exact method anchor where available, including plotting methods. Check HTTP destinations after redirects and confirm every fragment exists. For SQL, document the SQLite query first and retain other dialect links only for matching functions or clauses. Link the operations that teach the calculation, chart or workflow to their official function, method or command pages. Verify imports, aliases and receiver types. Use function (package) separated by middle dots. Omit incidental setup, print calls, broad indexes and unrelated tutorials. Use a focused language section for syntax. Keep links immediately beneath their own example.
Separate SQL by dialect. Use local names and distinguish alternatives from exact equivalents. Omit irrelevant dialects. Keep only tutorials that teach the specific operation.
Before release verify destinations, anchors, duplicates, coverage and rendered placement. Both hosted readers fetch infographics.json. Local readers use its generated offline copy.

## Formula and chart coverage

Identify the practical task before writing code. A formula or diagram alone does not require a separate snippet. Use actual library calls with the illustrated inputs. Distinguish theoretical distributions from simulations and known parameters from estimates. Reproduce every comparison panel on the same scales as the graphic. Verify numerical results and execute each plot independently. Count rendered panels, not just code blocks.

## Independent examples and verification

Keep the calculation or chart short. Supply any missing inputs, imports or trained model in an optional setup disclosure immediately above the snippet. Verify each combined example in a fresh namespace. Clearly identify templates, files and external dependencies. Use disposable fixtures for files, local substitutes for network calls and dummy credentials for tests.
Run both plot and calculation examples. Test numerical agreement separately from execution and rendering. A passing page count or snippet count does not establish coverage. Match the data, scale, number of panels and decisions illustrated, and identify any illustrative assumptions.

## Logo assets

Keep the approved stencil, stacked, horizontal and text-left SVG files at package root. Both viewer layouts reference data-science-lu-stacked.svg relative to the infographic. Use an SVG-capable object in both viewers so linked assets load. Embed the vector paths with scoped IDs only in standalone landscape SVG downloads. Render the same logo into the landscape PNG exports. Never embed PNG logos or add portrait downloads.

## Shared infographic CSS

Use the package root infograph.css for both viewer layouts. Reference it by relative xml-stylesheet processing instruction in each viewer SVG. Keep geometry and chart-specific attributes in the graphic. Keep the HTML interface styles separate. For every landscape SVG download, inline the applicable rules from infograph.css and the complete vector logo. Regenerate standalone assets after style changes. Check rendered equivalence and verify downloads without site files. After any SVG export or shared CSS change, run `python metadata_release.py --sync-svg-styles` to restore stylesheet references and embed the rules used by each viewer SVG. Render landscape and portrait views with external CSS blocked, check label contrast on coloured panels and regenerate affected social and Pinterest previews. Run the validator again without the sync option before packaging. Preserve editorial dates for these repairs.

### Published reader sizing

Keep the site layout aligned with the package reader. In the sitebuilder source for /assets/atlas-pages/atlas-page-reader.css, remove the desktop 100rem width override and use the following limits. Apply these rules after the existing layout rules.

```css
.atlas-view #content > section,
.atlas-view #content figure { max-width: 68rem; margin-inline: auto; }
.atlas-view #content[data-layout="portrait"] > section { max-width: 37rem; }
.atlas-view #content[data-layout="portrait"] section figure { max-width: 28rem; }
```

Check at 390, 1280, 1440, 1920 and 2560 CSS pixels. Compare rendered label sizes against the actual surrounding page title, including nested SVG transforms, use instances and portrait crops. In a 1600-unit diagram keep primary headings at most 24 units, secondary labels 22 and ordinary prose 21. At a 400-unit portrait width use 16 for headings and 15 for body text. Keep mathematical expressions intact and check them visually. Allow room above and below each example and separate its lines. Adjust the height, clipping and clickable areas together. Recheck all derived images and the print hierarchy.

## Data access and preview

infographics.json is the only Atlas catalogue. Both HTML pages call the shared atlas.js loader. Never inline a catalogue or keep a separate comparison list. Keep all editorial content including exercises, links, examples, document references, display metadata and asset paths in the catalogue. SVG and PNG assets remain separate files. UI labels and user preferences belong to the viewer.
Opening either HTML file after extraction must work offline without installation, a server, browser flags or a file picker. Hosted viewers fetch infographics.json directly. For local file URLs only, both viewers load one generated atlas-offline.js. Never edit that file manually. At release, write window.atlasOffline = followed by the full serialized JSON object and a semicolon. Verify structural equality with infographics.json. Refresh it after every catalogue edit. Keep HTML free of inline catalogues.
External readers can GET infographics.json as UTF-8 JSON. Resolve paths relative to its URL. Read root_pages first, then chapters in order. Each chapter has landing_page, infographics and further, or groups with landing_page, infographics and optional further followed by the chapter further or other_tools. Join related records by stable id. Use path and portrait.path for display, share_path and png_path for downloads. Use examples[].code and optional setup as plain text. highlighted and setuphtml are optional derived formatting caches. Refresh or remove them after edits. Never publish credentials or private data. Browser clients on other origins require CORS permission.

## Runnable examples

Use explicit SELECT columns throughout, including CTEs, derived tables, embedded queries and diagrams. Keep only the keys and measures needed for the example. COUNT(*) counts rows and is fine. Keep formulas readable, one operation per line, and break long expressions at logical boundaries. Keep printed results adjacent to the operation. Update both SVG layouts and standalone downloads together.

## Interpretation of examples

Every examples[] entry requires a short plain-text interpretation field. Describe the actual output, relevant comparison, direction, units or important limitation. Avoid conclusions dependent on fixed input values. For silent steps identify what to inspect. Show the note outside copied code, directly below the example. Keep the offline catalogue synchronized.

## Visible output

Every example must produce a labeled result, a meaningful command result or a displayed plot. Use explicit print calls in Python, concise SQL column aliases and a verification result after writes. Keep output previews compact. Match the interpretation to the actual case-sensitive output_labels or visible plot features. Store labels as plain text in output_labels when applicable. Distinguish errors and successful results. Check each example with setup in a fresh environment and capture output. Never run publishing or destructive commands as validation. Keep package templates clearly marked and printable.

## Compact output

Round only for display. Prefer two or three decimals, percentages where appropriate and significant figures for small probabilities. Keep counts and identifiers exact. Preview a few meaningful columns and typically three to five rows or array elements. Keep paired arrays aligned. Compute statistics, totals, rankings, predictions and plots on all intended data before limiting previews. Label abbreviated results and distinguish previews from operational loads. Prefer selected metrics to full model reports. Capture output and check readability, labels and interpretations in both viewer modes.

## Sample files

Publish sample_data/ at the domain root. Web examples use http://www.Data-Science.lu/sample_data/ and local examples run from the package root with sample_data/ relative paths. Include synthetic inputs for every file read, test the actual formats and keep the diagrams aligned. Keep outputs separate. Simulate API pagination with numbered JSON files and never send authentication headers to sample files. No placeholder URLs.

Keep SQLite databases and companion .sql queries in sample_data/. Test each query against its database and link both files under SQLite in the matching examples.

All runnable SQL in examples, setup, diagrams and sample scripts must be SQLite. Explain other dialects in plain prose in dialect_note outside the copied code. Retain the SQL technology group and use dialect SQLite. Store database as the relative sample_data path. Use only core SQLite functions supported by the site run module. Do not rely on optional math functions, extensions, registered helpers or setup statements for statistics. Compute square roots in the same statement with a recursive CTE. Test with optional math functions blocked, including zero and NULL cases. Generate companion SQL files and offline data from infographics.json. Test each example independently and repeatedly against a writable copy, including column labels and output size. Never require external extensions or a server.

## Python dependencies for the Run module

Every Python example in infographics.json must include required_files and required_packages, including plot examples. Use empty arrays for no dependencies. The arrays describe the complete example, setup followed by code. Keep them in the JSON and regenerate atlas-offline.js from that JSON.

- required_files is an ordered array of unique objects such as {"path":"sample_data/patients.csv","access":"local"}. Use case-sensitive package-root paths with forward slashes, no host, leading slash, version, or parent traversal. Record inputs only. Exclude files created by the example.
- For local access, stage the file at the exact relative path in the Python working directory before setup. Preserve binary content. For http access, resolve the path against the site root and serve it to the example's HTTP requests. List every page or other dynamically constructed input individually. A local file alone does not satisfy an HTTP request.
- required_packages is an alphabetically sorted array of unique installable Python distribution names, for example ["beautifulsoup4","requests"]. Include imports from setup, code and bundled helper modules. Use scikit-learn for sklearn and beautifulsoup4 for bs4. Include necessary implicit engines such as pyarrow for pandas Parquet output. Leave ordinary transitive dependencies to the package resolver. Exclude standard library modules, packages mentioned only in comments or strings and local module names. Stage local modules via required_files.
- Treat these arrays as metadata. The viewer must never install packages or download inputs on page load. The Run module should expose any unsupported runtime features before execution, especially PySpark's JVM requirement. Keep SQL database selection in the existing database field.
- Before packaging, parse setup and code together, review implicit dependencies, validate each file against the archive and check that all Python entries in both data copies have identical arrays. Test file examples using only declared inputs and keep the original paths stable.

## Browser Run eligibility for Python

Assess every Python example, including its setup and plots, against the worker specified in python_browser_runtime. Keep the engine version current. Reassess whenever the runtime, example, setup, inputs or package support changes. Do not store Git commit IDs, content hashes, example approval manifests, or duplicate reviewed-code snapshots.

- browser_runnable is a JSON boolean. The host platform may offer Run for Python only when example.browser_runnable === true. For a rendered snippet use snippet.dataset.browserRunnable === "true". Keep setup, documentation and any previously rendered output available regardless of eligibility. Apply this check only to Python. This is a technical compatibility flag, not an approval or review gate.
- browser_blockers is an array of machine-readable reasons, empty when runnable. browser_reason is a concise explanation for the reader, null when runnable. Mirror the flag and nonempty reason as data-browser-runnable and data-browser-reason on the HTML snippet. Read the flag before initializing a worker or installing packages.
- Evaluate eligibility assuming the Run module loads required_packages and stages every required_files entry with access=local before setup. A declared local file, bundled helper, or browser-supported package such as pyarrow is never by itself a reason to hide Run. Handle a failed download or package load as a runtime error. Do not mark the example incompatible because a loader is pending implementation.
- Assess independent constraints, including HTTP policies (http_access), standard URL readers (url_reader), Spark and JVM requirements (spark_runtime), interactive figure display (plotly_renderer) and script guards (main_namespace). Staging a local copy does not redirect an HTTP request. Keep only applicable blockers in both the array and the explanation.
- Validate the metadata in both data copies, the rendered attributes and separate setup and code fields. Test in the pinned browser runtime when available. Clearly distinguish local checks and source assessment from actual browser execution.

## Editorial review of image maps

Read the entire diagram and the destination before linking. Review each diagram block separately. Link every explicit discipline, workflow stage and named method with a directly relevant Atlas destination. Use the chapter landing page for a broad discipline and the closest dedicated page for a specific concept. Prefer a heading or named method. A diagram can have no links. There is no numeric limit or quota. Link each other discipline in every comparison panel, even when it also appears in the workflow. Leave the current discipline unlinked. Multiple distinct labels may lead to one page when it explicitly teaches each subject. Wrapped labels may need separate rectangles. Never generate links by keyword matching. Exclude incidental examples, generic words, notation, code, redundant mentions within the same block and generic footer text. Cluster sampling is distinct from machine-learning clustering. A file in PDF format is unrelated to probability density.

Keep map_links identical to the unique hotspot destinations in both layouts. Measure each clickable phrase in the rendered SVG separately for landscape and portrait. Check for overlap, clipping, stale targets and self-links. Verify navigation from both layouts. Keep the separate Related list independent and downloads free of overlays.

## Interactive Python plots

Use Plotly Express in the Plotting with Python section when varying one parameter clarifies a formula or diagram. Match the diagram data, keep axes stable across frames, label the slider and tell the reader what to change and observe. Review all existing plots before adding an interactive one. Keep only the interactive example when it covers the same learning objective. Transfer unique annotations, calculations and comparisons first. Keep a separate static plot only if it teaches a distinct skill or relationship. Check both the slider and the output explanation against the infographic. Supply imports and sample data in setup and end the runnable snippet with fig.show(). Declare every package and use the standard browser eligibility fields. Assume the target site's demonstrated Plotly renderer supports interactive Cartesian charts. Check geographic data availability separately for maps. Do not install a runtime in the Atlas viewer.

## Focus the example on the chapter

Put routine imports, input records, random seeds, fixtures and unrelated preparation in setup. Keep the chapter's calculation, transformation, chart construction and output in code. If preparation is what the chapter teaches, leave that operation visible. Avoid empty setup controls. Preserve setuphtml and highlighted, and test the combined example in order. The platform handles Copy and Run. Store setup and code separately. Never add a combined code field, duplicate controls or clipboard handlers to the Atlas. SQLite databases already provide the sample records. Keep any CTEs that teach the query visible.

Use an interactive replacement only if manipulating a parameter or filter reveals a relationship. Keep simultaneous comparisons and library tutorials when appropriate. For choropleths frame the data region, allow for outlying territories and inspect the smallest countries at runner size. Recheck bounds if locations change. Both European maps assume Plotly geographic rendering with europe_50m boundaries available in the target renderer.

## Concept explanations and search metadata

Every infographic, including discipline overviews, has an `explanation` object containing a concise `summary` and an ordered `paragraphs` array of visible educational text. The first paragraph interprets the diagram or worked example; the second clarifies assumptions, limitations, or common misunderstandings. Keep descriptions useful to readers and aligned with the actual chart and code. Do not add generic filler, artificial keyword density, or unsupported promises of search ranking. Preserve the SVG and its reading order. Render the explanation permanently visible below the graphic and Related links and above the code examples. The explanation is separate from individual example interpretations, which remain attached to their own snippets.

Each graphical topic has a `seo` object with a descriptive `title` and `description`. The latter summarizes the actual educational content. The offline viewer updates the browser title and description on topic navigation; its existing hash navigation is unchanged. For the main website integration, render the topic's explanation as ordinary semantic HTML (one topic-level H1 and paragraphs, not text hidden inside an SVG), use `seo.title` and `seo.description` in the document head, and assign each topic one unique crawlable permanent URL. Use that actual URL as its canonical URL, link to it from the topic navigation, and include indexable URLs in the website sitemap. Set image alternative text from the infographic name. Do not treat the hash demo as 90 independently indexable web pages. This release adds no host routes or build dependencies and does not change the live site.

Google Search Central guidance: https://developers.google.com/search/docs/fundamentals/seo-starter-guide ; https://developers.google.com/search/docs/crawling-indexing/url-structure ; https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics ; https://developers.google.com/search/docs/appearance/snippet . Rankings and snippets are not guaranteed. Keep the essential teaching content visible, especially on pages where the infographic's original text is embedded as an SVG object.

## Related links below each infographic

Treat related as an ordered next-reading list. Image maps explain labels inside the graphic. Related should take a reader who understands it to a new application, decision, method or exercise. Start with the most natural continuation. Offer another direction only when it serves a distinct purpose. Prefer one to three links and never fill a quota. Avoid automatic backlinks, generic parent pages and prerequisite loops. For example, after Data Cleaning, offer Exploratory Data Analysis to examine the cleaned data or Pandas Advanced to practise transformations.

Maintain the ordered IDs only in the infographic's related array. Review the list whenever a topic or its image maps change. Choose the best continuation first, even when it is already linked in the diagram. A destination appearing in map_links is neither a reason to include it nor a reason to exclude it. Never copy the map list automatically or impose an overlap quota. For example, Feature Engineering should lead to Feature Preparation and Transformation even when the diagram already links there. Exclude self-links, missing IDs and duplicate entries within the same Related list. Keep the existing unobtrusive Related presentation. Test the order and navigation in the viewer.

## Page metadata and social sharing

Maintain seo.title, seo.description, seo.keywords, open_graph and share on every page, including introductory and further reading records. Write a distinct, concrete caption tied to that page and all relevant hashtags without #. Keep URLs out of captions. Use stable version-free share.url_path values and resolve open_graph.image_path relative to the catalogue. Store each 1200 × 630 preview under png/ with the _social.png suffix and record its relative path in open_graph.image_path. Use the original PNG stem for graphical pages and the page ID for text-only cards. Preserve png_path for original downloads. Verify dimensions and alt text. Update the offline copy from the JSON. Never assume a public route exists based on the catalogue alone. See the Sitebuilder brief below for host integration. Keep publishing separate from this package.

## Statistics

Keep three navigation levels. Statistics opens statistics_overview. Each of its five groups opens an introduction with an HTML heading and a branded standalone download. The nested topics must also work as standalone downloads. Preserve the A–F pairs and point colours across covariance and modelling. Use numbered headings with a closing parenthesis, indexed observations and centred multiplication dots. Keep general formulas before substitutions. Leave Go further at chapter level.

## Reader and export structure

Use the ordered sections in schema 41. Match examples by their section ID. Render Tools, Python coding, Plotting with Python, SQL queries and External resources in that order, omitting empty sections. Git lessons retain Git commands between Tools and resources. Keep Setup with its example. Use heading.title and heading.subtitles for both layouts. Resolve heading.links by zero-based subtitle line, label and target. Give Go Further the same heading style with its group or chapter name and keep the disclosure control.

The online landscape and portrait SVGs omit the title band. Respect each display file's viewBox origin, width and height. The percentage hotspots and portrait wide strips already refer to the displayed area. Place overlays on the artwork alone. Use share_path and png_path for standalone branded downloads, and open_graph.image_path for social previews.

Append each chapter's formula_summary after its after_subject record. Use columns and rows in order. Each row has a label linked to subject, a formula and a short meaning. Keep this table outside disclosures. Use all relevant share.hashtags in order, deduplicated without a leading hash. Include DataScience for related subjects and omit it in Data Engineering. Keep the offline catalogue synchronized.

## Print edition and site hashtag

Keep DataScienceLU and TheDataAtlas first on every record. Apply the mandatory metadata rules below.

## Booklet generation and release checks

The print edition uses the same infographics.json as the reader. These rules apply to every release, including changes to chapter order, lesson groups, tools or URLs. The v111 print edition is the layout reference. Recalculate all counts and page references on each build.

1. Traverse root_pages and the ordered chapters. Include each landing page, lesson and group landing exactly once. Preserve all Tools introductions and the full alphabetical directory at the end. Strip every Go Further record, including Python, SQL and Git, from print navigation, local topic lists, body, bookmarks, index, links and QR destinations. Keep other-tools even though it uses a gap container. Attach a recap formerly anchored to a removed page to the last retained lesson before the directory.
2. Keep diagrams, explanatory prose, examples embedded in diagrams, all stack comparison columns and notes, formula recaps and complete recommendation tables. Print all tool names, descriptions, applications, roles and licences without filters. Keep Tools beside the lesson. Fit a small table on the lesson page where legible. If it needs another page, move supporting explanation alongside it, repeat column headings and keep rows intact. Never move lesson tools into a separate chapter appendix.
3. Exclude runnable code blocks, setup, documentation, external resources and interactive controls. Use static examples for interactive diagrams. Each retained subject gets its canonical share.url as readable text, a clickable link and a QR code. Keep one set on its first page, clear of the content. Compare all three values and decode each QR from the rendered PDF. Report live route availability separately from QR decoding.
4. Build a linked chapter overview with index, start and formula page numbers. Group the subject index by chapter, with subheadings for Statistics, Data Visualization, Data Engineering, Machine Learning and Tools. Print each heading once per group. Include a lesson page and a Tools page column. Leave Tools blank when absent. Point to the actual table page even when it follows the lesson. Include a directory locator, hierarchical PDF bookmarks, links from the directory and recaps to lessons, and footers linking to chapters, subject index and tool directory.
5. Compose A4 pages in reading order. Minimise sparse pages and isolated final rows by balancing text, spacing and table breaks before reducing diagram size. Inspect every short page. Keep labels readable and avoid clipping, overlap and stranded headings. Reflow the index as needed. Keep the final page count divisible by four for duplex booklet printing.
6. Verify all internal destinations, index and recap numbers, chapter order, tool coverage, QR codes and exclusions. Compare rendered pages with the catalogue, including the last row of each table. Ship Data_Atlas_Print.pdf inside data_atlas_vNNN.zip with AGENTS.md at the archive root. Include the same PDF as a separate deliverable. Do not publish or edit a repository unless requested.

## Tools recommendations

Include a Tools disclosure only where useful. Add it to a narrower subject only when a specific feature helps readers perform a task in the diagram. Keep the directory at the end of Tools. Omit empty disclosures, open Tools initially before examples. Keep External resources collapsed.

Read the label from sections with id tools. Render each page's tools.intro followed by tools.items in order. Resolve each item.tool_id against tool_catalogue for name, url and introduction. For a comparison, follow Rendering tool comparisons. Otherwise show the linked name, introduction and item.application. Escape text before rendering. Include tool names in search. Use the same content on the main reader and share pages. These are software suggestions, separate from runnable example dependencies. Keep Talaxie distinct from Qlik's commercial Talend Studio and the retired Talend Open Studio.

## Tool licences

Use tool_groups as filter values. Display group and licence in the last column. Classify by edition, excluding trials from free tiers. Prefer a short task-specific selection. Preserve the four Data Engineering topics big_data, nosql, newsql and cap_theorem and publish their share.url routes before printing.

## Tool directory and reader integration

Update assets/atlas-reader.html alongside the JSON. Port the toolItems, toolTable, directory and toolSection functions, filter event handler and CSS from index.html, retaining the host asset paths. Render the chapter introduction and project first. The final other-tools route is now the sole Tool directory. Keep its stable ID and URL. Render one alphabetical table using tool_catalogue and tool_directory.columns. Derive topic links and section membership from tools.items[].tool_id in reader order. Merge examples and readings into their tool rows. Use Git as the tool and git bisect as a command.

Show one expanded local table before code, using local_columns and the task-specific application. Keep licence and group visible at the right. Licence types and Sections filters combine and reset locally. Print every row without controls, code or external references. Retain the internal topic links. Check directory links and filters after deployment.

## Platform selection

Select established platforms central to the subject. Do not list isolated commands, narrow calculators, tutorial sites or sample runtimes as platforms. Leave out a local table when it adds no practical choice. Keep SQLite exercise details in code and documentation. Choose tools for the chapter question independently of the example runtime.

## Neural network lessons

Keep model_evaluation before neural_networks and deep_learning. Keep PyTorch and TensorFlow on both lessons.

## Generative models

After Deep Learning, keep Transformers, Large Language Models (LLMs) and Generative AI in this order.

## Interactive lessons in schema 41

Render the optional experiment after the explanation and before Tools. Follow index.html for the offline controls. Density runs contain labels and core indices in radius-major order, then minimum sample count. Tree heights include merges at the cut. Projection views preserve Iris row order, with 50 observations per species. Use equal axis scales. Keep the static diagrams for print. Generate all share pages at deployment.

Choose widely used languages and platforms for chapter overviews. Include a specialist library only where the lesson demonstrates its specific purpose. Review directory links and filters after changing a recommendation.

## Go Further

Choose zero to five distinct subjects worth studying next. There is no quota. Each must build on earlier material and introduce a useful concept, method or application. Name the subject, explain its value in one or two sentences, and link directly to specific learning material. Exclude exercises, quiz prompts, solutions, answer reveals, obscure exceptions, repetition and filler. Omit empty sections. Go Further is online and offline reader content only.

Store each entry as title, body, builds_on and readings in gap.topics. Display the learning link and provider directly, followed by the prerequisite lesson link. Do not generate a check field, solutions or exercise instructions. Update share text, metadata and social previews when subjects change.

## Chapter navigation

Review chapter navigation on each release. Keep short chapters flat. Group longer chapters by learning sequence where this helps readers find a lesson. Use the same groups in the sidebar, breadcrumbs, printed index and bookmarks. In Data Visualization, Data Engineering and Machine Learning use expandable headings for multiple lessons. Render a single-lesson group without further material as a direct lesson link, including Reinforcement Learning (RL). Keep the specific label Large language models (LLMs) and generative AI. Its landing_page doubles as the first named lesson. Show this lesson under the heading when include_landing_in_list is true. Preserve its ID, search, breadcrumbs and deep links. Use one content record per lesson. Keep Go Further once at the chapter end online.

## Tool roles and paired products

Use tool_catalogue roles to label the illustrated storage or integration roles in both tables. In local tables, paired_with groups two items in one row. Retain each product link, licence and application. Licence filters must match either product. The full directory always lists products independently with separate topic links.

## Cloud services

Review AWS, Microsoft and Google Cloud coverage by workload. Omit forced equivalents. Use tool_catalogue.provider for first-party cloud services and roles for the capability demonstrated. Leave independent tools unassigned. Offer the optional third filter alongside licence and section. Combine active filters and reset them together. Keep the unfiltered print table.

## Comparable tools

When a mainstream product is featured, consider its major practical alternatives, including established open-source options. Show comparable products together with distinct use cases and licences. Keep separate directory entries. Avoid filling a quota or adding unrelated competitors.

## Open-source relationships

Render tool_catalogue.open_source_link when present. Display its relationship label and link to the referenced tool_id in local tables and the directory. Distinguish actual engines and supported formats or protocols from independent alternatives for a specific task. Never infer that a managed service is open source from this link.

Keep familiar former product names searchable. Distinguish lightweight reporting tools from platforms for centrally managed metrics. Include self-hosted dashboard alternatives where relevant.

## Stack comparisons

Render stack_comparison after the explanation and before Tools. Keep its columns in order. Each group links to its target lesson. Follow index.html for the optional two-stack view. Print every column with the notes. stack_flow holds the example behind the SVG. Preserve the distinction between file, table format, compute, semantic model and report.

## Reading order

Use chapters and their ordered children from the catalogue. The learning_path array describes the rationale. Keep stable subject IDs. Introduce evaluation before pretrained models and place lifecycle decisions after model construction. Tools remains the cross-chapter reference. Render stack_comparison on every subject that supplies it, using independent controls per subject.

## Orientation parity

For every revised infographic, compare the rendered landscape and portrait views. Keep examples, values, methods, conclusions and map destinations consistent. Reflow content for legibility and align hotspots to the visible labels separately. Check the offline reader in both layouts and update the sharable files when artwork changes.

For every release, render both orientations in a browser and compare visible diagrams, labels, formulas, values and conclusions. Inspect clipping and overlaps, including text clipped inside SVG references. Check the actual reader at phone width, update wide slices after reflow and verify map geometry as well as destinations. Keep ordinary text, code, numbers and mathematical symbols in native SVG text or tspan elements wherever practical. Reserve paths for shapes and special mathematical constructions that need precise geometry. Rebuild affected downloads and print pages.

## Mandatory metadata and social previews for every release

Audit the full catalogue on every build, including root pages, chapter and subject introductions, group landings, lessons, Go Further and the tools directory. Apply these rules to new and existing records. Treat missing metadata, broken inheritance and stale preview images as release defects.

1. Begin every share.hashtags array with DataScienceLU and TheDataAtlas, once each, in that order. Store bare names. Keep the branding tags available in the catalogue. Use only the selected destination’s share.platforms fields when composing a post. Merge all chapter.hashtags and group.hashtags into every descendant, including supplementary pages. Keep these shared lists specific to the discipline. A tool shown only on an overview stays local to that overview. Include every useful subject, method, application and directly relevant technology tag without a quota. Deduplicate ignoring case. Include DataScience for related subjects and avoid automatically attaching it to Data Engineering.
2. Maintain a distinct, descriptive search title, page-specific summary, natural keyword phrases, heading, language, canonical HTTPS URL, robots policy and internal links. Give each Go Further page a recognisable topic. Keep keyword phrases separate from hashtags. Never invent publication dates, ratings, authors, credentials or social handles. Use verified authorship and actual publication and modification dates when available. Derive counts from the catalogue.
3. Render a complete head in the initial HTML. Keep the canonical, share URL, og:url, sitemap and JSON-LD URLs identical. Include Open Graph title, description, type, site, locale, article section and tags, absolute image URL, MIME type, dimensions and descriptive alt text. Supply matching large-image X/Twitter metadata. Use accurate WebPage, Article, LearningResource, ImageObject and BreadcrumbList structured data consistent with visible content. Expose a real heading, visible text, accessible image descriptions and crawlable links. Include canonical pages in the sitemap. Avoid duplicate theme metadata, fragment-only URLs and client-only replacements.
4. Every 1200 × 630 PNG social preview must prominently display the original Data-Science.lu logo, legible topic title, concise explanatory text and a meaningful excerpt of the actual infographic. For text-only pages use a closely related Atlas graphic, record the source and verify the connection. Preserve complete labels and diagrams, with safe margins. Keep png/<id>_social.png separate from the full download. Rebuild previews after changing text, counts, graphics, navigation, branding or crops. Review every rendered card at full size and feed scale.
5. Regenerate the offline catalogue, head fragments, sitemap and preview gallery. Run python metadata_release.py in the extracted Atlas root. Review the rendered result and resolve warnings. Confirm the deployment asset base before publishing. On the deployed build check actual HTML responses, image availability, redirects, canonical links, crawl permissions, structured data and social previews. Report local checks separately from live verification.

## Blog categories and search topics

Use blog_category for the blog category filter. Choose one established discipline per page. Group Python, SQL and Git under Tools. Keep Data Atlas as the overview’s catalogue category. Excluded pages never contribute to blog filters. Use seo.keywords for topic filters. Never turn hashtags, tools mentioned in passing, examples or names from resource lists into categories.

Choose the specific subject a reader comes to learn as seo.primary_topic and the first seo.keywords entry. Include additional phrases only for substantial co-topics. Most pages need one to three. Test each phrase by asking whether a reader searching for that topic would learn it here. Avoid quotas, redundant variants and keyword stuffing. Keep JSON-LD keywords and Open Graph article tags in sync. Preserve the separate social hashtag rules.

For each standalone canonical lesson, use metadata/heads/{id}.html in the initial document head and metadata/introductions/{id}.html as its visible heading and lead before the infographic. Alternatively render seo.h1 and seo.description directly with HTML escaping. Replace any duplicate heading or lead. Keep the lesson explanation as visible HTML. Link to canonical lessons with descriptive anchor text using real href links. Use accurate image descriptions. Avoid meta keywords tags. The combined Atlas keeps its own heading hierarchy. Verify rendered pages after publishing.

Keep PDF filenames stable across releases. Use Data_Atlas_Print.pdf as the only PDF in the Atlas archive. Keep review PDFs outside the ZIP. Preserve the shared studio example across the Data Analysis / Business Analytics lessons.

## Examples, labels and chapter boundaries

Always show the general formula before the values it produces, including in tables and charts. Give the formula greater visual weight than the numerical substitution. Use meaningful terms, an equals sign and a centred dot for multiplication. Distinguish quantities with different definitions. Never frame an explained exclusion as an unresolved discrepancy.
Introduce a fictional example once in ordinary language. State what is sold, counted or measured. Keep each graphic independently understandable through meaningful titles, units and period labels. Omit repeated context badges, generic example labels and slash-separated captions that add no information. Use the same records across the graphics, notes, tools, code and print edition where the lesson allows. Label forecasts and assumptions where they affect the interpretation.
Keep BI focused on reusable definitions, reporting dates, report delivery, permissions and verification. Give diagnosis, explanations and decisions between business options to Data Analysis / Business Analytics. Use a link when the reader crosses that boundary. Keep review PDFs out of the archive and use stable PDF filenames.

## Disciplines before methods

Use chapters in catalogue order. Print navigation_group once per group in the sidebar. On the Data Disciplines map, link orientation IDs to their introductions in sequence. Render method_links below the explanation on a subject and its share page. Resolve each target to its existing lesson and show its application. Keep these links specific to the discipline. Preserve subject IDs and deep links.
Open data-preparation on Exploratory Data Analysis. Follow with quality checks, cleaning, then feature engineering and transformation. Repeat exploration after corrections. Keep tool applications short and put detailed procedures in examples.

## Overview before detail

Preserve the conceptual overview at the start of every chapter and major subject. Show the main questions, how the concepts relate and where they lead. Link to the detailed lessons. Use a shared example to illustrate the overview only where it helps explain those relationships. Never replace a broad overview with a single worked case for the sake of consistency. Compare the scope and links with the previous overview before release.

## Chapter and subgroup overviews

Every parent has a visual landing page before its lessons. Keep a single lesson without children as a direct link. Render chapter and group landing_page first, with linked child topics in both orientations. Do not treat the first specialised lesson as a group overview. Retain the original deep links. For Tools and its groups, render the graphic before intro, exercise, topic links and tool tables. Where the illustration already contains the full explanation summary with no paragraphs, avoid repeating it below. Read learning_path and orientation from the catalogue.

## Introduce the concept before the example

Begin every overview and lesson with a short statement describing the subject and the relationship being taught. Introduce an example or a question only after that explanation. Keep the closing message focused on the concept. Include a calculation only when it explains that concept, and define the quantities before substituting values. Apply this reading order to desktop, mobile, shared graphics and print.

### Statistical notation
- Introduce the quantity by name before its symbol. Distinguish the observed sample, sample size n, sample mean x̄, sample variance s² and sample standard deviation s. Use population size N, population mean μ, population variance σ² and population standard deviation σ for a finite population.
- Present the general formula first, with more visual emphasis than the substitution. Show how totals arise from observations or a labelled table. State the denominator and distinguish known parameters from estimates.
- For ordered observations show both median rules. Use the middle value for an odd count and the mean of the two middle values for an even count. Keep the original pair order for covariance and regression.

## Preview assets and lesson links

Use open_graph.image_url for a 1200 × 630 social preview and pinterest.image_url for a 1000 × 1500 Pin. Use pinterest.url as the destination and pinterest.image_alt as the image description. Serve both PNGs from png/. Keep the title and brand compact. Use the landscape diagram for social cards and the portrait diagram for Pins. Check both using metadata/gallery.html. The previews are excerpts, so retain the complete original infographic for the lesson and its download.

Use the page IDs in hotspots to resolve local anchors against the full catalogue. Render each orientation's own hotspots. Expand a targeted Go Further disclosure before scrolling to it. Show youtube[].channel beside the platform when available. Render gap.topics[].readings per topic, including its provider. Keep model checkpoints separate from dialogue frameworks and distinguish reactive notebooks from language models.

## Sitebuilder brief

Generate one static HTML page per Atlas record from `infographics.json`. Use the website’s existing build system. Keep the offline viewer, the current long-form Atlas and all existing bookmarks working. Do not publish, add dependencies or change hosting as part of this handoff.

Each Share button must use the record belonging to its own section, even when the reader arrived without a fragment or scrolled from a different section. Keep the preview, post text and hashtags independently editable. Never post automatically.

### 1. Resolve all catalogue records

Read `root_pages`, then each chapter's `landing_page`. For ordinary chapters append `infographics` and `further`. For Statistics, Data Visualization, Data Engineering and Machine Learning, use chapter → category → topic. Each category starts with its landing_page followed by its infographics. Append the chapter further once after all groups. Keep descriptive_statistics as a topic. For Tools append each group's `landing_page`, `infographics` and `further`, then the chapter's `other_tools`. Do not treat aliases, chapter containers or extra placements as new pages.

```js
function atlasPages(atlas) {
  return [...atlas.root_pages, ...atlas.chapters.flatMap(c => [
    c.landing_page,
    ...(c.groups
      ? [...c.groups.flatMap(g => [g.landing_page, ...g.infographics, g.further].filter(Boolean)), c.other_tools || c.further]
      : [...c.infographics, c.further])
  ])];
}
```

### 2. Give every shared page a real URL

The proposed route for Data Analytics is [https://www.data-science.lu/data-atlas/data_analytics_introduction/](https://www.data-science.lu/data-atlas/data_analytics_introduction/). This is a build target. Do not enable the new buttons until the routes exist. If the website already has equivalent permanent pages, map the records to those URLs consistently instead of publishing duplicates.

On GitHub Pages write `data-atlas/<id>/index.html` to the final published output, after any Quarto cleaning step. Return HTTP 200 with the topic's own head and visible content. Include a normal link back to `/data-atlas.html#<id>`. For example, render the topic title, first graphic and explanation, or the introduction or study subjects for text pages. Include the canonical page in the sitemap and link to it from the site.

Keep the existing hash links for navigating the long page. HTTP requests omit the fragment, so a crawler cannot distinguish two sections sharing that URL. Avoid redirecting the generated page to the long page or depending on JavaScript to replace its metadata.

### 3. Render the head at build time

Use the following plain JavaScript as a reference or translate it into your templates. Pass the absolute public URL of the actual deployed JSON file as `catalogURL`. This is the base for image paths, which can differ from the page directory. Use one canonical tag and one set of preview tags, replacing any theme defaults. Escape attribute values once.

```js
function pageURL(page, origin) {
  return new URL(page.share.url_path, origin).href;
}
function atlasHead(page, origin, catalogURL) {
  const og = page.open_graph;
  const url = pageURL(page, origin);
  const image = new URL(og.image_path, catalogURL).href;
  const escape = value => String(value).replace(/[&<>"']/g, c =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
  const tag = (key, value, attr = "property") =>
    `<meta ${attr}="${key}" content="${escape(value)}">`;
  return [
    `<title>${escape(page.seo.title)}</title>`,
    tag("description", page.seo.description, "name"),
    tag("robots", page.seo.robots, "name"),
    `<link rel="canonical" href="${escape(url)}">`,
    tag("og:url", url), tag("og:type", og.type),
    tag("og:site_name", og.site_name), tag("og:locale", og.locale),
    tag("og:title", og.title), tag("og:description", og.description),
    tag("og:image", image), tag("og:image:type", og.image_type),
    tag("og:image:width", og.image_width), tag("og:image:height", og.image_height),
    tag("og:image:alt", og.image_alt), tag("article:section", og.section),
    ...page.seo.keywords.map(k => tag("article:tag", k)),
    tag("twitter:card", "summary_large_image", "name"),
    tag("twitter:title", og.title, "name"),
    tag("twitter:description", og.description, "name"),
    tag("twitter:image", image, "name"),
    tag("twitter:image:alt", og.image_alt, "name"),
    '<script type="application/ld+json">' + JSON.stringify(page.seo.json_ld).replaceAll("<", "\\u003c") + "</script>"
  ].join("\n");
}
```

Use `seo.keywords` for search, topic filters and article tags. They are phrases, distinct from hashtags. Keep them out of the caption unless selected by the editor. Set the document language to English. Do not invent dates, authors or social accounts.

Use each record’s `open_graph.image_path` for both Open Graph and Twitter cards. All page previews ship in `png/` at 1200 × 630 pixels. For example, `png/data_analytics_introduction_social.png` is the preview and `png/data_analytics_introduction.png` remains the download. Deploy the entire directory alongside the catalogue. Resolve the supplied path against the public catalogue URL and serve the file over HTTPS without cookies. The 18 text-only pages have their own title cards. Keep download buttons tied to `png_path` and `share_path`.

### 4. Prefill an editable post where supported

`share.text` is the caption without a URL. The values in `share.hashtags` omit the hash symbol. Use share.platforms[network] for caption, text, hashtags, title, tag, body and media where present. Keep the full catalogue tag list out of generated posts. Pass raw values to URLSearchParams, which encodes them. The canonical URL, the link handed to each platform and og:url must match.

```js
function shareOptions(page, origin) {
  const url = pageURL(page, origin);
  const platforms = page.share.platforms;
  const compose = p => [p.text || p.caption, (p.hashtags || []).map(h => "#" + h).join(" ")].filter(Boolean).join("\n\n");
  const text = compose(platforms.linkedin);
  const post = text + "\n\n" + url;
  const link = (base, values) => base + "?" + new URLSearchParams(values);
  return {
    text, post, url,
    linkedin: link("https://www.linkedin.com/sharing/share-offsite/", {url}),
    facebook: link("https://www.facebook.com/sharer/sharer.php", {u: url}),
    telegram: link("https://t.me/share/url", {url, text: platforms.telegram.text}),
    x: link("https://twitter.com/intent/tweet", {url, text: compose(platforms.x)}),
    bluesky: link("https://bsky.app/intent/compose", {text: compose(platforms.bluesky) + "\n\n" + url}),
    whatsapp: link("https://wa.me/", {text: platforms.whatsapp.text + "\n\n" + url}),
    native: {...platforms.native, url}
  };
}
```

- **LinkedIn and Facebook** — show a separate **Copy caption** button beside the share action. Copy `options.text` on an explicit click with `navigator.clipboard.writeText(options.text)`. After success tell readers they can paste it into the composer. Pass only the URL to the share button. Open Graph controls the preview suggestion. It does not insert the caption in the author's text box.
- **Telegram and X** — send text and URL separately. Do not pass an additional hashtag parameter.
- **Bluesky and WhatsApp** — pass the combined post in the text field. Test each intent on the target devices before enabling it.
- **Native share** — call `navigator.share(options.native)` directly from a click if supported. The receiving app may omit fields. Treat cancellation as a normal exit.
- **Fallback** — always allow **Copy full post** using `options.post`. If the clipboard is unavailable, show the selected text in a read-only textarea. Use HTTPS, show feedback only on success and use normal links with `rel="noopener noreferrer"` for new tabs. Do not load social SDKs on page load.

### 5. Acceptance checks

1. Confirm 135 distinct current IDs and routes. Verify all corresponding HTML outputs, canonical URLs, titles, descriptions, article tags and image files. Test the raw response with scripts disabled.
2. Share Data Analytics and Linear Regression from the same long page after scrolling. Confirm different URLs, images and captions. Check a Tools introduction and a Go further record as well.
3. Test captions containing an ampersand, apostrophes, accented text and hashtags. Confirm each hashtag and URL appears once in the intended composer. Test denied clipboard access and a cancelled native share.
4. After deployment, inspect both public URLs with [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) and [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/). Reinspect after changes because previews can be cached. Verify the actual crop and the ability to paste the caption. Platforms decide which fields to display.
5. Preserve existing file paths, offline navigation and version-free routes. Never silently fall back to a shared Atlas URL when a topic route is missing. Keep the old navigation link until that route passes checks.

### Reference documentation

[Open Graph](https://ogp.me/) · [URI fragments](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment) · [LinkedIn Share Plugin](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/plugins/share-plugin) · [Telegram sharing](https://core.telegram.org/widgets/share) · [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)

## Deployment handoff

The supplied metadata/heads/<id>.html files are head fragments for the existing Quarto templates. Include exactly one per canonical page at build time or use the equivalent helper above. Keep these fragments outside the public output as standalone documents. Use lang="en-GB" on the HTML element. Render the breadcrumb trail visibly from the JSON-LD itemListElement and provide a descriptive alternative for each graphic. The default public asset location is https://www.data-science.lu/data-atlas/ with png/ directly beneath it. If the catalogue lives elsewhere, change sharing.asset_base_url, regenerate all corresponding image URLs and JSON-LD, and rebuild before deploying. Merge metadata/sitemap-atlas.xml into the site sitemap or reference it from the site sitemap index after checking the routes. Never replace the whole site's robots.txt or sitemap. Exclude the audit gallery from indexing. No deployment is performed by the metadata build.

## Data Analytics navigation

Render only the introduction and analytical_disciplines_together in Data Analytics. A chapter can omit further and formula_summary. Guard both before rendering. Use the chapter order and lesson paths in infographics.json. Publish the new lesson and redirect /data-atlas/data-analytics-further/ to /data-atlas/data-analysis-further/. Resolve the matching fragment through page_aliases. Keep the existing public URLs for the two relocated lessons. Resolve old SVG paths through redirects. Publish the updated metadata and sitemap with the artwork.

## Rendering code examples and diagrams

Display examples[].guide, when present, as escaped prose directly below the example title and above Setup. Keep interpretation after the code. Copy and run setup plus code only. Follow browser_runnable and show local installation requirements once. Serve local NPZ data as binary and stage it at the exact required_files path. Never expose a model download as a browser Run action.

Use the SVG viewBox and preserve embedded font sizes and transforms. Cap the portrait figure at 28rem and the landscape figure at 68rem. Use clamp(1.4rem, 2.6vw, 1.75rem) for the topic title. Keep short diagrams at the same width as detailed diagrams. Avoid automatic font enlargement on sparse panels.

## Rendering tool comparisons

If tools.comparison is present, show tools.intro once, then the optional tools.check. Use columns Tool, comparison[0], comparison[1] and comparison[2] or Licence. Rows use the catalogue name and URL, item.application, item.choose_when and item.availability or the catalogue licence. Use item.feature_group for licence filters where present. Hide generic tool descriptions in this view and retain column labels on mobile. Use the same values for print. Keep the existing layout for other sections.
