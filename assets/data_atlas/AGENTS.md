# Data-Science.lu · Data Atlas editorial manual

This is the current working manual for the Atlas author. Keep one current rule for each decision. Replace a superseded rule in place, remove stale copies and update the corresponding sitebuilder contract when integration is affected. Historical reviews record previous decisions. They do not direct new work.

## 1. Authority, consent and purpose

The owner's active project instructions take precedence over this manual. At the start of work, read the current project instructions and the latest approved AGENTS.md in the project or most recent complete Atlas ZIP. Check the requested baseline against later work before editing. Preserve intervening approved changes.

**If a request conflicts with a main project objective, identify the conflict and remind the owner to update the project instructions first.** Explain which objective would change. Ask for clarification and wait before carrying out the conflicting part. A request to change one item does not silently rewrite project policy. When genuinely unsure about scope or authority, ask. Record any confirmed general policy in this manual after the owner has aligned the project instructions.

Audit first. Distinguish evidence, proposed changes and completed changes. An audit or preview authorises no release edits. Implement a new version only when instructed. Obtain explicit owner consent before creating any new public page, including a split into a separate article, study or demo. A section, a different file format or an existing page regenerated for the site does not justify a new URL. Obtain agreement before changing the opening workflow or introducing a runtime, build or hosting dependency. Explain consequences for offline use.

### The eleven objectives in daily work

1. Build a reliable reference for data disciplines. Let a reader find an unfamiliar term, understand its purpose and come back to check an assumption or method.
2. Keep the relationships on the opening Data Disciplines page consistent throughout the Atlas. Resolve a discrepancy at its source before propagating it.
3. Give a clear overview of subjects, methods and tools. Show what each does and when it is useful.
4. Keep the main explanation focused. Use carefully selected references and Further Reading at the end of major chapters for greater depth.
5. Supply a complete static package compatible with Quarto and GitHub Pages. The page builder owns hosting, technical integration and JavaScript-based simulations. Preserve the package’s working local reader, saved results and browser interfaces. Require no application backend.
6. Make the subject understandable and enjoyable. Use direct, conversational language and let an example reveal something worth noticing.
7. Prefer a strong existing explanation to another thin page. A new item should teach something distinct.
8. Obtain consent for each proposed new page. Identify the gap, intended outcome, existing neighbours and why an edit or subsection would be insufficient.
9. Verify the educational value of everything proposed for publication. Test the actual wording, result, visual and destination. A working URL or successful build alone cannot establish value.
10. Open every chapter with an appealing teaching infographic. Provide shareable SVG and PNG, a social image and an independently composed Pinterest image. Use a consistent identity, visual hierarchy and an engaging focal point. A light, relevant visual joke can help when it leaves meaning and readability intact.
11. Maintain a print edition. A new Atlas version does not require a new print edition. Preserve the last verified edition when a refresh is unnecessary, identify its coverage honestly and state when it differs from the web material.

### Responsibility boundary

The Atlas author owns content, graphic sources, catalogue data, offline reference behaviour, examples, compatibility checks and the complete ZIP handed to the owner. The page builder integrates these materials and may maintain additional content. Preserve that boundary. Give integration guidance in SITEBUILDER.md and keep any component handoffs consistent. Treat sitebuilder instructions as guidance for their recipient. They confer no authority on the Atlas author to alter the website, hosting, remote repository, branches, deployment workflows or production notifications.

Work in the package unless the owner explicitly requests a separate operation. Keep any requested host-source changes separate under `website-changes/`, preserving relative paths. Distinguish local tests, checks requiring the page builder and anything actually verified on the live site. A package delivery never implies publication.

## 2. Teaching, structure and terminology

### Reader test

Before drawing or revising, write the one fact, distinction or useful decision the reader should understand within 30 seconds. Cover the example and links. The title, opening and central graphic should still teach that point. A newcomer should be able to describe the mechanism, interpret its output and name a limitation. If the main explanation fails that test, improve it before adding resources.

Use accessible English and consistent British prose. Keep quoted text, product names, public resource titles and code faithful to their originals. Use chapter, section, topic and example in public copy. Retain the established proper names in the catalogue. Keep build terms, review categories, IDs and project housekeeping out of the reader's way.

- Begin a concept with its technical definition and purpose, then show how the parts interact. Explain unfamiliar terms at first use. Describe what each actor does, what a number measures and what the next step receives.
- In a discipline overview, show boundaries and relationships. In a method, identify input, operation, output, assumptions and limits. In a stack, identify responsibilities, interfaces and data flow. In a tool topic, begin with a concrete operation specific to that technology.
- Keep case names, business questions, file paths, setup and numerical findings in examples where they belong. A focused task or question makes a good opening for an example. Use the actual subject in headings. Avoid generic prompts, reheating an introduction under a second heading, or instructions on how to read a page.
- Let the idea determine the layout. There is no fixed number of bullets, boxes or steps. Explain common features once and compare alternatives using equivalent criteria. Reveal the distinction visually where possible.
- Show a visible example after the mechanism, headed **Example** with a meaningful subject. Use a concise italic treatment for case prose and upright technical explanation, formulas and code. Use `worked_example` and preserve its optional art, explanation, links and figure jumps. Some examples only need prose. If `embedded_in_svg` is true, avoid a second copy of the same context.
- Introduce illustrative records once and clearly distinguish them from reported data. Prefer neutral or medical examples over automotive scenarios. Use the Luxembourg Population project where its data fit. Keep specialist datasets when they teach the point better.
- Close an example with what the reader may infer and what remains uncertain. Check the same records, units, denominators, filters, time boundaries, signs, assumptions, calculations and conclusions across the graphic, caption, code, output, links and shareable variants.

### Common frame of reference

Data science frames the data work shown in this Atlas. Analytics finds, interprets and communicates patterns. Analysis examines evidence to answer a particular question. Business analytics applies these methods to a business decision. BI supports monitoring and investigation using agreed measures. BI and business analytics overlap. Statistics and Machine Learning contribute to analytics and to broader scientific work. Neither field is confined to data science. Engineering supports multiple consumers. Systems and data stewards supply records and definitions. People retain responsibility for decisions.

Describe alternative published taxonomies explicitly as those authors’ conventions. In particular, keep the Atlas convention visible when two publishers reverse the relative scope of BI and business analytics. A sourced alternative does not redefine the opening diagram.

- Keep Data Disciplines first, using `data_disciplines` as its stable route. Preserve the existing map and accessible text. The portrait layout places the workflow below the disciplines. Give systems and steward headings links only when the target is appropriate to the visible label.
- Preserve the combined Data Science Workflow under Data Science at `data_analytics_lifecycle` with its Roles in a Data Science Project subtitle. Keep legacy destinations through aliases. Its nine activities can repeat. Prediction is optional. Retain the nine-stage map here and on Data Disciplines. The separate applied population project has eight stages and 36 registered examples.
- Keep Data Analytics as a direct chapter page comparing four purposes through a coherent hospital example. Causal evaluation asks what an action changed. A forecast alone cannot tell us this. Keep Data Mining under Data Science, accessible from related analysis topics. Keep automated reporting under BI and distinguish snapshot, refresh, rendering, delivery, failure and retry.
- Keep Open Data and SDMX in Data Sources, Preparation & Exploration. Preserve `open_data_sdmx` and the chapter’s `lesson_groups`. A linked EDA heading uses `heading_target` without duplicating a child. Keep diagnosis of imbalance in exploration and treatment through weights in Machine Learning. Data preparation can occur in several disciplines.
- Keep Data Modelling, Statistics and Data Visualization in their approved catalogue positions. Experimental design belongs to Statistics. Statistics is a mathematical reference. Put relevant implementation examples below its graphics. Retain the overview and five groups with topic downloads. Use the same A–F pairs and point colours across covariance and modelling.
- Spell out Machine Learning (ML) and Large Language Models (LLMs) at first use. AI includes ML and other approaches. Deep Learning is within ML. Distinguish architectures, learning paradigms, training and applications. A Transformer classifier such as DIET uses Deep Learning. Keep evaluation before neural networks and Deep Learning, and retain PyTorch and TensorFlow when comparing their implementations. Follow Deep Learning with Transformers, LLMs and Generative AI. Separate model performance from measured effects on people.
- Time Series Analysis & Forecasting owns `time_series_analysis`. Introduce the observation unit, index and measurement interval before methods, assumptions and calculations. Preserve the worked June forecast, chronological validation, study links, forecasting resources and legacy aliases. The menu home of `time_series_visualization` remains Data Visualization. Link to it in context.
- Keep general theory in the discipline that owns it. In Tools briefly recall the prerequisite and link to it where it first matters. Distinguish a specification such as Apache Arrow, an implementation such as PyArrow, and a format such as Parquet. Describe product behaviour, limitations and a short application. Internal variables, filenames and publishers are unsuitable subjects for teaching sections.

### Mathematical and analytical accuracy

Name a quantity before introducing its symbol. Use observed sample size n, mean x̄, variance s² and standard deviation s. Use population size N, mean μ, variance σ² and standard deviation σ. Distinguish known and estimated standard errors. State the denominator, scope and units. Introduce mathematical functions before using them and link later examples to the relevant explanation.

Show the general formula first with greater visual emphasis. Follow with the substituted values, intermediate results where useful, and interpretation. Use indexed observations, centred multiplication dots and readable operator spacing. For an ordered sample use the middle value for an odd count and the mean of the two middle values for an even count. Keep formula recaps aligned with the actual method and notation.

Use bars for discrete probabilities and areas under densities for continuous probabilities. Hold axes, distributions, thresholds and reference periods constant when comparing cases, or explain a necessary change. Differentiate correlation, prediction and effect. Distinguish observed, estimated, simulated and forecast quantities. Check missingness, duplicated keys, ties, zeros, small samples, uncertainty and temporal leakage where relevant.

### Reference entries and interactive explanations

A reader can arrive directly at any concept. Define it in plain technical language and explain the relationship or mechanism that distinguishes it. Use concise examples with stated inputs, results and limits. Include applications, tools, code and references where they help. Avoid a fixed course sequence, classroom prompts, quizzes, grading, solution reveals, badges and requests to guess a result. Use descriptive headings. Preserve authentic external resource titles, real software commands and legitimate scientific uses of words such as physical exercise.

An interaction earns space when changing a parameter, filter or record reveals a mechanism, consequence or comparison. Show a meaningful default, accessible controls, an immediate result and Reset where state changes. Use a static comparison when all values fit together and changing a button would only swap labels. Keep technical procedures, reproducible code and demonstrations. Label them by their function, example or implementation. Keep the distinction between an observed result and a simulated one.

Embedded landscape and narrow figures start with the illustration. The reader already provides the topic heading and site identity. Do not draw another branding strip, title banner or logo in the illustration. Put the title and approved branding in standalone downloads, social cards and Pinterest art. Check exported assets individually and recalculate both sets of hotspots after geometry changes.

### Data Fundamentals

Keep Data Disciplines first. Data Fundamentals opens directly on data_fundamentals and contains history_of_data. Keep the introduction short. Explain metadata through units, distinguish a missing reading from zero and show keys with a loan that adds one row. Each book ID represents a copy. Reserve storage architecture and query syntax for the linked topics. Keep history global and concise. Tie dated illustrations to their sources and distinguish a proposal or example from an invention date. Use the official Data-Science.lu logo on shared art. Keep local examples independent of the population studies.

For either page, check the landscape and narrow maps against their cards, verify links in both directions, run all choices and reset after changing readers. Keep the comparison inputs in the catalogue. History uses a linked timeline and no test. When refreshing print, show the selected noon record and a completed loan alongside the timeline and source credits.

## 3. Catalogue and reader

### Stable identity

Use `infographics.json` as the sole editorial catalogue. Regenerate the external `atlas-offline.js` mirror from that exact JSON and check deep equality. Keep it line-oriented. Never maintain a second editorial dataset or paste a competing catalogue into HTML. Both HTML viewers use the shared loader in `atlas.js`. They must open from a freshly extracted directory without installation. For HTTP loading use UTF-8 JSON and resolve asset paths relative to it.

Preserve stable snake_case file and subject IDs, public URLs, directory layout, existing anchors, optional records, related examples and compatible downloads. Keep release numbers, dates and build IDs out of runtime paths. The archive and separate change reviews can carry release identifiers. Resolve aliases before first render, preserve query strings and fragments and test old links. Treat confirmed moves as the same publication.

Follow `root_pages`, then `chapters` and their ordered children, with `landing_page`, groups, `infographics`, optional `further`, `other_tools` and `formula_summary` as applicable. Derive navigation and counts from current records. Do not copy an old list or release total. Use `show_groups`, `navigation_group`, `lesson_groups` and `heading_target` where supplied. The learning path may suggest a route without defining duplicate menu homes. An approved introduction may be a group's only landing record with no child infographics.

Keep one menu home per topic. Use `also_in` and purposeful crosslinks for shared material. Follow the same depth in breadcrumbs, menus and print navigation when printed. Keep Data Disciplines the single clickable category heading and avoid a duplicate child. Keep other level-one headings visually consistent and highlight only the current destination. Data Analytics has the same chapter treatment without an expansion control. Keep short chapters flat. Use catalogue subgroup introductions only where provided.

### Reading flow and links

1. Show the real heading and subtitle once, with a quiet date where justified. The opening infographic is the first major visual. Preserve supplied short lead text where it introduces the graphic. Follow the picture with the explanation or the tool introduction. Never duplicate a server-rendered heading, source, body, quote or image when the interactive reader starts.
2. Keep `study_topics` with their parent and preserve their fragment IDs. Resolve `study_links` and `further_topics` to existing destinations. Use `contextual_workflow` once below the concept and before examples. Resolve its one-based stage against `workflow_map.stage_definitions`. Link the label unless already at its target and show the actual application as text. In Further Reading put these rows above the articles inside the collection. Do not reproduce the whole workflow on each page.
3. Follow the main explanation with relevant comparison, experiment or worked example. Put useful local Tools before code. Preserve disclosures and saved results. Keep external resources separate. Render each optional recap after `formula_summary.after_subject` in the supplied column and row order.
4. Use a descriptive ordinary link for navigation, source files and downloads. Reserve buttons for actions. Use the legacy `next_step` target as the first Related concepts candidate. Merge it with `related` and omit duplicates already linked in context. Keep previous and next browsing controls separate. Use `related` only for distinct, useful destinations. Omit a list with no added value. Never infer it from hotspots, citations or JSON-LD. Avoid links repeated elsewhere in the same context, generic parent footers, a Related strip on the opening map or sidebar lists of related lessons.
5. Maintain continuous reading, a fixed toolbar, keyboard navigation, search aliases, spelling normalisation, topic position and the original selection across layout changes. Test direct URLs, refresh, Back, Forward, mobile navigation, editor state, anchor focus and search. Check Boxplot, box plot, OLS and Data Analytics Lifecycle. Check optional `further` and `formula_summary` before rendering. A route change must never freeze the reader or silently reset another valid setting.
6. Global opening preferences come from `display_preferences` and currently cover Python, SQL, Git, Tools and External resources. Only the user's chosen values belong to local storage. Restore by name, ignoring retired choices. Initialise Tools from its default on first use. Keep External resources initially closed except on a requested article. Shell, HTML, HTTP and JavaScript retain local disclosures. Use the task label when present and identify the language inside. Fall back to the section label. Keep Git commands under Git. Adding one example does not create a global checkbox.

For optional experiments, preserve the static illustration and show interactive controls after the explanation and before Tools. Keep density labels and core indices in radius-major order then minimum-sample order. Include merges at the tree-height cut. Retain the Iris row order, 50 observations per species and equal axis scales in projections.

### Tools chapter and DuckDB

Use the approved groups from the catalogue. Python, SQL, DuckDB, Git and Data Publishing & CMS Integration are siblings in this order, followed by the independent alphabetical Tool directory at `other-tools`. DuckDB must remain reachable with SQL collapsed. Keep SQL Basics and SQL Advanced under SQL. Keep Python libraries together, Git focused on version control and container runtime content with the relevant publishing topic.

Preserve the single `/data-atlas/duckdb/` page, the heading **DuckDB vs SQLite and PostgreSQL**, and the existing anchor order. Query execution uses `duckdb-storage`, Database comparison uses `duckdb-systems`, Python & Pandas uses `duckdb-python-pandas`, and DuckDB-Wasm uses `duckdb-wasm`. Indent File access (`duckdb-files`) and Performance (`duckdb-performance`) beneath DuckDB-Wasm. Code-only units belong to their teaching context. Do not promote them to menu entries. Keep one canonical history, share identity and blog record per page, even with separate anchored artwork.

Use the fragment on the canonical page when hosted and the fragment alone offline. Open the correct ancestors and focus the requested heading. Keep WebAssembly with DuckDB and link to Browser-Based Analytical Applications. Use “Pandas” in this topic’s prose and library syntax in code. Keep browser file registration, Python comparison, SQL counterparts, saved outputs and the optional benchmark coherent. Show comparable DuckDB timings with exactly two decimal places in milliseconds. Preserve the raw measurements and exact integer counts and years.

Keep Data Publishing & CMS Integration focused on notebook and scientific publishing, HTML generation, CMS architectures, report integration, browser analytics, Parquet performance, embedded BI, authentication and migration. Distinguish rendering, static hosting, offline availability, browser filtering, cached queries, imported models and live access. Explain cut-offs, refresh failures and what needs to be rebuilt or tested when changing platforms. Keep general data-pipeline theory in Data Engineering and BI governance in its home chapter.

## 4. Claims, quotations and sources

### Decide what the reader gains

Review every note against the actual introduction, diagram, paragraph, example, Readings and neighbouring topics. Distinguish an author's exact words, an Atlas explanation, a worked example and a destination for further study. Check whether each gives the reader information, a decision, a useful demonstration or verifiable evidence. Do not retain duplicate statements simply to display references. Preserve a valuable distinction, historical attribution, demonstration, caveat or counterexample when changing its form.

Decide on **Claims / Citations** separately for each page. A well-chosen original definition, competing published interpretations, the original formulation of an important finding or a consequential qualification can justify one disclosure. Even one source can be sufficient. Ordinary practical guidance belongs at the step that needs it. Never add, remove or fill all panels by rule. Never create an empty panel.

### Verify the author's own words

1. Open the exact destination, follow redirects and find the passage in its original language and edition. Confirm the author's name or responsible organisation, published title, version, date, chapter, heading, page or other stable locator. Check scanned pages visually when extraction is unreliable. Distinguish a glossary, quotation within another work and primary publication. Never silently credit a host for an author's work.
2. Read the surrounding passage. Verify every marked word and the scope, conditions and exceptions. Preserve the difference between a proposal and a result, a general definition and an implementation, or one author's classification and a wider consensus. A source may be relevant to only part of a paragraph. A title, search snippet, successful HTTP request, secondary summary, wrapper or preview is insufficient to certify a quote.
3. Use a short, faithful, contiguous excerpt with quotation marks. Preserve the original language, punctuation, qualifiers and emphasis. If a translation or explanation is useful, label it separately in the Atlas voice. Do not splice fragments, manufacture a sentence out of an author's list, smooth the author's wording or enclose our paraphrase in quotes.
4. Format the entire citation as *“Exact original words.” [Author — Published work · precise location]*. Italicise both the extract and its immediately following linked bracketed credit. Give the author or organisation and identifiable work, plus an edition and locator where applicable. Make the link work with a keyboard and keep the text readable at narrow widths. Each extract gets one clearly associated source.
5. For two perspectives give each its own separate, verified quotation and credit. Discuss the comparison in the Atlas voice. Never create a combined statement with a group of authors credited at the end. Never leave detached references on an entire paragraph or formula recap. Any general bibliography or documentation list must be visibly separate from evidence for a specific claim.
6. If exact words or authority cannot be confirmed, withhold the disputed quotation or attribution. Check an accessible primary source or an independently verifiable passage. Keep useful, supported explanation in our own voice. Flag unresolved factual uncertainties and identify what could not be verified. Do not keep a speculative historical attribution as unattributed fact.

### Data and rendering contract

- A quotation in `notes` uses `quote: true`, `role: source`, the faithful excerpt in `text`, and exactly one entry in `sources` with `author`, `title`, `locator`, `url` and `label`. Keep reader-facing details consistent with that source. Put it in the appropriate inline location or use `placement: claims` for a dedicated section.
- A non-quotation uses `quote: false`, `role: explanation`, `placement: inline`, actual explanatory text and `sources: []`. A practical link on an explicit phrase may use `resource_links` with `text` and `url`. Keep that action distinct from a citation. Ordinary exposition can sit directly in the lesson. Do not write a sentence summarising an author's views as though it came from that author. Keep illustrative calculations, practical advice, examples and editorial interpretations independent of quotation markup.
- For an inline note resolve `after` against the original explanation before visual transformations. The value −1 means the summary. Subsequent paragraph indices start at zero. Place notes once at their intended location. Escape text and preserve meaningful spacing. Do not emit internal fields or labels such as Method or In practice as decorative boxes.
- For selected panel entries supply a meaningful `claims_heading` explaining the specific distinction. Use `claims_context` for a separate Atlas explanation of what to compare. Identify other taxonomies as alternatives and explain how our opening map uses the terms. Show one initially collapsed native disclosure with the summary **Claims / Citations** and only its selected entries in catalogue order. Keep the essential lesson understandable with the disclosure closed.
- Put independent learning links in `readings`. Keep functional links to data, software, method documentation and access conditions at their respective actions. A training course, product overview or external link is not proof of our calculation or local example. Check that structured citation metadata and visible evidence agree. Never derive claims from a list of URLs.
- In a static introduction, `intro_paragraphs` selects plain body paragraphs by the same index as `after`. Preserve these once, without an empty citation or a copied passage in the catalogue. Review the positions when rearranging the explanation.
- Compare the final reader, generated introduction, offline mirror, on-page links, quoted credits, headings and any refreshed print material. Detect visible repetition, mixed attribution, broken anchors, stale references and lost italics. A text match alone does not establish faithful meaning.

## 5. Tools, further study and useful references

### Local recommendations and the directory

Ask which task the proposed tool performs here and what the reader would do next. Include the named subject of a tool lesson, a tool used meaningfully in the actual example or a distinct, practical capability specific to the topic. A product's broad ability to store data, run SQL or make a chart is insufficient. A familiar name, incidental mention or newly added catalogue entry does not require placement on a page. Audit in both directions, by topic and by product, and explain removals.

Keep `tool_catalogue` authoritative for product ID, official URL, name, short description, group, licence and roles. Use distinct IDs for independent products, libraries and runtimes such as DuckDB and DuckDB-Wasm. A feature belongs to the underlying product. Keep former names searchable. Avoid listing isolated commands as products.

Use `tools.intro`, `tools.items`, `local_columns` and each task-specific application in a useful local table before code. Keep the introductory role and local application distinct. Omit empty and irrelevant sections. Show group and licence at the right. Render an official product link, a separate **Overview and resources** link only for a valid `overview_id` and a **Full topic** link only for an actual `lesson_id`. Suppress self-links and duplicates. Reserve the word tutorial for a genuinely guided sequence with prerequisites, actions and a verifiable result at the destination.

Build the final alphabetical Tool directory from registered tools and references from main-page items plus the internal Further Reading `directory_tool_ids`. Keep all relevant topic and product links. Keep the directory out of ordinary topic tables. Combine and reset licence and section filters. A local `paired_with` row retains both product links, applications and licences, and either licence can match the filter. List the two products independently in the directory.

### Fair comparisons

State the shared goal once. Compare what actually runs, the necessary inputs, outputs, trade-offs, limitations, deployment and access on the same task. Include credible alternatives where they change the choice. Avoid rankings and forced equivalents. Distinguish cloud providers, products, engines, clients, file formats, protocols and independent alternatives.

If `tools.comparison` is present, follow `tools.intro` with the optional `tools.check`. Use the supplied comparison headings between Tool and the final availability or Licence column. Show the linked name, `application`, `choose_when` and `availability` or catalogue licence. Keep column labels visible on phones. Omit generic descriptions from this view. Respect `feature_group` in licence filtering and `tool_groups` as the available groups.

Classify the specific edition. Distinguish open source, partially free and commercial offerings, with actual licence and free limits where relevant. A trial alone is not a free tier. Free learning material does not guarantee free compute or access. Include account, platform and environment limitations. Use `open_source_link` only for its documented relationship. A managed service can depend on an open-source engine while having a different licence. Use comparable AWS, Microsoft and Google Cloud workloads only where meaningful.

Keep `stack_comparison` after the explanation and before Tools with ordered columns, related group links and explanatory notes. Retain the optional two-stack view and the example in `stack_flow`. Distinguish file, table format, compute, semantic model and presentation layers. For `technology_choice` use the actual operating difference and consequence for the same task. In a refreshed print edition show the complete comparison.

### Further Reading

Use a curated chapter or Tools-group collection where readers benefit from additional depth. Preserve approved anchors and the intended group order. An existing collection normally contains 1–15 relevant subjects in total. Never invent filler, delete useful content to satisfy a quota, or promote a supplementary subject into a new page without consent.

- Use the existing `gap.continue` link from the prior topic, optional starting points and, when supplied, a practical bridge with a meaningful task and a result hidden until the reader checks it.
- Use `gap.group_order` and the article’s `group`. Render only populated headings, including relevant Concepts, Methods, Tools and technologies, chapter-specific subjects and Business implementation last where present. Use semantic h2 group headings without counts, with dark blue #153952 on pale blue #e1edf6, a 5 px teal left border and bold type of 25 px, reduced to 21 px at 700 px and below. Let text wrap. Use h3 for the article.
- Give each subject a globally stable ID and descriptive title. Briefly explain the concept, its value and what it adds to the main material. Give relevant applications or practice when useful, then direct resources. Business implementation articles compare the same transferable method across industries, distinguish documented use from vendor stories and mark illustrative scenarios.
- A `tool_overview` may retain its compact `product` fields, official link, access, environment, optional application and link to a full topic. Render `practice_prompt` under **Example** with inputs, mechanism and result. A `context_link` conveys one relevant action at the end of the body. A `practice_link` wraps its matching phrase once without changing the text.
- Omit generic Tools disclosures, Tool references columns, automatic product documentation, parent or Topic/From footers and inferred lists of related subjects from these articles. Keep `lesson_id` for ownership. Keep directory indexing internal. A specific product feature guide belongs with Readings when it teaches the stated task.
- Ensure article links and browser history open the owning section, locate the correct article and expose its External resources. Check this by destination ID on wide and narrow layouts.

### Selecting resources

For new and substantively revised topics, compare the actual learning goal with the source inventory in `external_reference_sites`, book editions in `reference_policy.books`, relevant reference articles and existing course outlines. Deduplicate future source suggestions from the owner. The inventory is a review list. Select links individually. Check the final destination and heading after redirects, disambiguation, prerequisites, edition, access and locator. Never invent an anchor. Prefer a specific guide, article, chapter, course lesson or working interactive environment over an unrelated homepage. A local example may precede a managed alternative when both add value.

Show Videos, Readings and Courses in one responsive row, stacked on narrow screens. Omit empty columns and empty access groups. Put free resources first, then paid or subscription material, using quiet pale green and orange access bars. Give the real published heading with any precise section, the provider in parentheses and a short reason when useful. Keep DataCamp and LinkedIn Learning lessons with Courses. Group book sections with their correct title, authors, edition and pages under Readings. Keep legitimate free editions accessible. Never advertise a course, reference page or unworked overview as an Atlas tutorial.

## 6. Art direction, downloads and sharing

### Enjoyable, adult visual explanations

Make a point easier to see or let the reader discover a result. Use direct language, small surprises in the data and restrained wit when it helps understanding. Keep headings technical. Avoid character mascots, cartoon ducks, decorative emoji, mock window controls, forced jokes, celebration effects and filler icons. Keep the approved site branding. Preserve source titles and credits. A concise neutral display name may accompany a verbatim source_title in the catalogue.

Every mark should help the reader locate, compare, trace or test something. A repeated symbol needs a unit, an arrow needs a real relationship and a button needs a working action. Show the outcome instead of a second generic verb. Prefer an actual state such as a generated report with zero deliveries to a symbol for success. For selected rows, training windows and similar diagrams, keep visual marks that encode real distinctions.

Apply each correction to the landscape and narrow views, standalone SVG and PNG, social and Pinterest sources and rendered exports. Search for superseded art in derived assets, embedded images and any packaged historical screenshots. Preserve the original baseline separately. Label any sanitised history copy. Keep old artwork only in external review comparisons when necessary to document a change.

### Interactive explanations

Use an existing section and a locally computed example when changing one input clarifies a mechanism. Provide visible labels, keyboard control, focus, readable numeric results and a way to restore the initial state. Avoid repeating a full demonstration when selection alone teaches the point. Keep the static figure and explanation useful without scripts. Identify simulated execution explicitly. Do not fetch a runtime or modify user files for these illustrations.

Keep explorer settings and input rows in infographics.json. The reader loads atlas-explorers.js and atlas-explorers.css. Verify all branches with quality-checks/verify-v260.py. Preserve DuckDB-Wasm Run SQL and its file examples separately. Review interactive learning outcomes for editorial significance even when the chapter address is unchanged.

### Teach with the picture

Use the latest owner-approved chapter and its matched sharing artwork as the single design reference for that topic. Inspect the first screen as a reader, then compare the landscape, portrait, downloads and social artwork independently at actual reading size. Check that the focal point makes the subject inviting and a reader can explain the evidence and answer the headline. Preserve the established navy, teal, light panels, uncluttered backgrounds and consistent hierarchy. Begin with the relationship the reader should see. Use a graph for a pattern, a diagram for a mechanism and a small table for precise comparison. A decorative picture or list of prose cannot replace a necessary plot, map or calculation. Give the main idea the strongest contrast. Leave breathing room. Playfulness should reveal something about the data, such as a surprising contrast, without distracting from scale or uncertainty.

Every navigable educational topic, including anchored teaching sections, needs a relevant landscape and narrow view, a standalone SVG and PNG, a social image and a Pinterest composition. Navigation, directories, reading lists and secondary code examples do not each need a separate teaching illustration. Maintain page-level social previews for all canonical records, including Further Reading, without generating a new public page or a separate article for each anchor.

Use real editable vector text and shapes. At 1600 units landscape width, use 22–24 for prose, up to 25 for emphasis, 26–30 for panel headings, and about 39 for the standalone title, at least 36 where space allows. Use 22-unit monospace code with syntax colours and preserved indentation. At 400 portrait units use 13–14.5 for prose, up to 15.5 for emphasis and 16–17 for panel headings. Account for transforms, final viewport, symbols, subscripts and line breaks. Reflow content to preserve legibility. Never enlarge text just to fill a card.

- Match every label, edge, arrow, grid, colour, marker, value, unit, formula and conclusion to its lesson. Keep shared baselines, clear axis endpoints and comparisons aligned. Draw corresponding bar lengths from the values. Keep labels out of the way of data and connectors. Use colour plus a second cue where needed.
- Preserve meaningful steps, observed extremes, whiskers, quartiles, median and fences in a box plot. Do not confuse observed values with theoretical cutoffs. The eight-wait bootstrap example uses NumPy `default_rng(42)`, 10,000 replacement samples of eight waits and the 2.5th and 97.5th percentiles of the means.
- Retain complementary views. Comparisons of intervals need both distributions. Keep baseline and fitted values with residual examples, scores with sigmoid, odds and classification, and a nearest-neighbour plot with both distance paths and the ranked vote. Draw thresholds, ranges and distances explicitly. Start numbered steps at one and preserve all dependencies.
- Stack independent panels for narrow layouts, preserve shared comparisons together, and keep the teaching content and destination set equivalent. Compare both renderings side by side. Check first and last labels, all table rows, legends, headings, annotations and code lines for clipping, collisions, broken words or underused space.

### Viewer and exports

Keep the visible page heading outside the display SVG. Preserve the actual viewBox origin, dimensions and per-layout hotspots. Use shared `infograph.css` and the approved stacked vector logo when applicable. Retain the stencil, stacked, horizontal and text-left logo assets. Use compatible vector embedding for dependent assets. Standalone landscape SVGs in `sharable-infographs/` embed the scoped vector logo paths and styles, with the approved rounded navy title band and logo block. Render the same content to the matching landscape PNG. Preserve the established 2000 px downloads.

Use `path` and `portrait.path` for viewing, `share_path` and `png_path` for downloads in either orientation. Keep portrait reader SVGs in `portrait/` for display only. Do not create portrait reader PNG downloads. This restriction does not apply to the dedicated Pinterest PNG. Omit download controls where no artwork exists.

Support automatic and manual viewing without changing the destination. Auto uses the portrait viewport, a taller-than-wide reading pane or a width up to 45rem as narrow conditions. Keep the desktop reading width around 68rem, portrait text at most 37rem and narrow figures at most 28rem. Let the comparison view show both complete graphics initially. Check mobile through large desktop sizes including 390, 1280, 1440, 1920 and 2560 CSS pixels when layout changes.

Measure each meaningful hotspot separately in both orientations. Match the displayed phrase and the target concept. Preserve `map_links` and `diagram_topic` overrides. Supply equivalent text links under Diagram links. Keep touch targets, hover and keyboard focus clear without obscuring the art. Verify target resolution, direct access, fragment scroll, Back, reload, manual layout switching and downloads from the active topic.

### Social and Pinterest artwork

Find the matched source SVGs through `share_lesson.artwork` in `sharing-artwork/`. Compose the 1200 × 630 social image and 1000 × 1500 Pinterest Pin independently. Keep the lesson’s central relationship, evidence, labels, scale and conclusion in each. Shorten supporting prose before losing a plot or an essential step. A standalone image should be useful away from the website. Keep one coherent comparison, one dataset and labelled illustrative values. Never crop the top of a tall page as a Pin. Leave an already sound format unchanged when only its companion needs work.

Use a navy header, white logo panel at the upper right, white title and light technical subtitle. Keep the social header around 90 px. For the Pin allow about 132 px for the header, 25 px for the left inset and 710 px for the title. Preserve noun phrases, avoid isolated final words and break before “and” for paired subjects when necessary. Use light backgrounds for the analytical body and legible, contrasting code. Verify readability at feed and phone size. For chart conventions, consult the approved `descriptive_statistics` range and fence labels, `bootstrapping_confidence_intervals` distributions, `regression_diagnostics` residuals, `ai_ml_hierarchy` nested diagrams, `distance_measures_knn` comparison and `model_evaluation` confusion matrix. Keep key numbers bold and regular labels dark on a light panel.

Match `share_lesson.artwork`, steps, takeaway, example, descriptions and alt text to the two actual source SVGs and output pixels. Describe what is visible. Use `open_graph.image_path` for the social image and the separate `pinterest.image_path` for the Pin. Keep page-level identity independent of subsection artwork. Render revised artwork with the supplied generator and check exported dimensions, transparency, logo, spacing, text and values. Compare each revised image against the previous package and the main teaching graphic.
## 7. Examples readers can understand and reproduce

### Teach the operation

- Name the task precisely. Give the question, observation unit, comparison, period and relevant assumptions. Use `guide` as escaped prose directly below the title. Follow with the optional closed **Setup**, visible calculation, labelled output or figure, interpretation and limitations. Say what the result means or what the learner should check. Label excerpts and simplifications.
- Put incidental imports, seeds, file paths, fixtures and preparation in each independent Setup. Leave the teaching step visible. A threshold example may prepare scores in Setup. A model-fitting example must show the fit. Use `teaches_import` only when teaching the import. Omit an empty Setup.
- Use descriptive names, one meaningful step per line, whitespace and short comments explaining decisions. Aim for 80–88 characters and about 20 visible lines where practical. Break longer workflows at verifiable results. Keep all logic available. Identify templates and external dependencies. Leave optional commands that discard work, rewrite history or upload content commented out in every representation. Use dummy credentials and disposable fixtures.
- Match input rows, features, windows, lags, seeds, denominators, metrics and rounding across languages, charts, diagrams, demos and saved results. Check disjoint groups cover the intended population. Compute on the full relevant data before displaying an excerpt of three to five rows. Use appropriate precision, usually two or three decimal places. Preserve integer counts, text identifiers and leading zeros. Show a small nonzero probability in scientific notation.
- Choose one helpful plot. Match the taught method, scale, encoding and panel count. Label axes, groups, units, periods and data source. Use Plotly Express when interaction such as a slider helps answer the question. Include the display step, usually `fig.show()`. Check category order, colours, map joins, geographic codes and missing regions. Avoid duplicating an existing figure without an additional insight.

### Grouping, editing and documentation

Use `example_groups` in catalogue order through the shared `example-groups.js`. Show project Python, SQL and plots followed by additional Python, SQL and plots as siblings. Match other sections by ID and omit empty groups. Preserve project role, label, original catalogue index and example ID. Open only the chosen technology or linked example. Keep Setup closed until requested.

Separate HTML templates, CSS, JavaScript, Python, SQL, shell, Git and HTTP in their own files or labelled disclosures. Store reusable markup, styles and scripts in companion files. Use named JavaScript functions and small steps for filtering, calculation and ranking. Explain the inclusion rule. Prefer an explicit record copy to dense syntax or nested callbacks. Keep third-party bundles intact.

Link the exact operation, method and receiver in the relevant official documentation. Group links by language, library or SQL dialect. Use precise section anchors. Keep Files after documentation and tutorials. Separate database and companion SQL downloads. Keep a DuckDB query in its own labelled SQL example when pairing it with Python. Explain the call from Python and ensure both paths use the same query.

Preserve indentation and line breaks. Copy and run the current Setup then the current code, excluding guides, explanations and outputs. Give each editable example its own **Reset example**. Cancel outstanding work, restore both fields and restore the original result or clear stale output without changing other examples. Leave code actions to the host where integrated. Never execute on opening or run untrusted material as part of review.

### SQL and data

Default to the supplied SQLite database for its examples. Label other engines and dialect-specific functions explicitly. Use multiline queries with indented projections, joins, subqueries and window functions. Name required columns. `COUNT(*)` is appropriate for counting rows. Make ordering deterministic for a limited result. Test empty inputs, zero denominators, ties and NULLs. Use portable SQLite operations without assuming optional maths extensions. Retain the tested recursive CTE where the square root is needed. Verify queries against the shipped database and the SQL used to recreate it. Use a disposable copy for a transaction example and verify values before, during and after rollback.

### Python and browser compatibility

Test the combined Setup and code in a clean namespace. Include plots and dependencies of local helpers. Keep both catalogue copies identical. Record these fields on every Python example, including plots.

- `required_files` lists unique input objects in order, or an empty array. A path such as `sample_data/patients.csv` is case-sensitive, package-relative and uses forward slashes. Exclude host prefixes, parent traversal and generated outputs. Declare each dynamic input. Stage `access=local` at that exact working path and preserve binary data such as NPZ files. Resolve `access=http` against the site root for actual HTTP access.
- `required_packages` lists sorted unique installable distribution names, or an empty array. Include implicit engines such as pyarrow and use scikit-learn for sklearn and beautifulsoup4 for bs4. Exclude the standard library and ordinary transitive dependencies. Keep SQL database selection in `database`.
- Assess against `python_browser_runtime` with declared packages and staged inputs. Reassess whenever an input, dependency, snippet or runtime changes. A loader awaiting implementation or a transient download failure does not establish incompatibility. Explain genuine constraints such as HTTP access, URL readers, Spark's JVM, figure display or script startup. Use the applicable `http_access`, `url_reader`, `spark_runtime`, `plotly_renderer` and `main_namespace` codes.
- Set `browser_runnable` to a boolean, `browser_blockers` to an array and `browser_reason` to a concise explanation. A runnable example has an empty blockers array and a null reason. Mirror the flag and any explanation in `data-browser-runnable` and `data-browser-reason`. Offer Python Run only for explicit true. Check before starting a worker or fetching dependencies. Keep Setup, documentation, installation guidance and saved output accessible either way. A model download is a file.
- The flags describe compatibility. Keep review status, commit IDs, approval manifests and duplicate reviewed snippets out of the examples. Distinguish source checks, isolated local execution and actual browser tests. Test file examples using only declared inputs and a local substitute for external requests where appropriate. Validate the numbers separately from successful execution.

## 8. Projects, demos, studies and benchmarks

### Distinct purposes

Maintain approved demos from `templates/full-demo` and follow each demo's README for its inputs and build. A technical demo should explain the method, what runs, where it runs, input, setup and trigger. Open with a useful saved result or a readable notebook. Keep the public study independent. Lead the study with the finding, reference dates, meaningful comparisons and a practical local lookup. Identify sources, coverage and uncertainty. Keep methodology short and link to the demonstration for code, platform comparisons, experiments and benchmarks. Use the article's own share destination.

Distinguish the nine-stage discipline map from the eight-stage, 36-example reference lifecycle. Keep its full notebook and inputs under `Demo-Luxembourg-Population/lifecycle/`. Read `applied_project` in order. Resolve `project_files` from its overview. Within each stage group examples by subject in first-appearance order. Link the subject heading once, indent example links and append the real example fragment. Confirm the selected example opens. Generate shared cells from the catalogue with preparation identified. Keep the project name inside its example.

### Population comparison

- Keep BI under `applied_project.demo_page`, DS/ML under `demo_pages` and public articles under `study_pages`. Preserve the existing routes, compatibility redirect and `workflow` targets. Use `implementation_guides.bi` and `.ds` to regenerate the shared `atlasGuides`. Keep `implementation_links`, `population_demo_links`, page IDs and settings aligned. Resolve `demo_path` locally and `public_path` on the site. Test `#analyse`, `#present`, `#compare-js`, `#compare-parquet` and `#explore`. Put documentation in `#tip` after the method explanation on first load and method changes.
- Use the supplied `sample_data/luxembourg_population.csv` snapshot with text codes, missing observations and an official source comment. Retain `sample_data/lustat_population.xml` for the optional comparison. Check reference dates, boundaries and merger mappings whenever data changes. Avoid live requests for these inputs.
- BI reconciles the 100 municipal histories and publishes `data/rows.json` and `data/population.parquet`. DS/ML consumes the saved handoff independently of any visitor session. Fit in Python. Use identical cases, periods and units to compare scores. Distinguish validation, held-out tests and illustrative projections.
- Calculate density using DF_X010 and DF_X021, cross-check against DF_X020 and use ACT polygons for maps. Run `density.py` before publication, `ds/density_analysis.py` after original model exports and `publish-density.py` after report rebuilds. Preserve compact results in all ten saved views. Rebuild all six social and Pinterest cards through `artwork/render.py` when affected.
- In method 01 give a readable saved notebook and an optional user-initiated JupyterLite session. Start with the question, source and setup. Explain each calculation in Markdown immediately before its Python. Keep teaching cells visible, incidental Setup closed in saved views and independent cells complete in live views. If generated from the notebook, place the dashboard in the final cell after the static maps. Preserve that order in saved and embedded results. The notebook occupies one full-width pane. Reserve persistent paired source and result panes for the Quarto method. Give other methods accessible source views without imposing a split. Identify SQL work and JavaScript interactions.
- In method 02 compute results in Python at publication time, including map values, ties, group summaries, scores, projections and selectable thresholds. JavaScript selects, formats and draws these values. Keep Quarto source and exports aligned. In the other three methods make the implementation and processing location explicit.
- Build live files via `stage-jupyterlite.py`. Check the staged list against served inputs. BI imports PyArrow before pandas and round-trips buffered Parquet with values, types and codes checked. Avoid global PyArrow preloads. Preserve the DS/ML JSON validation path in JupyterLite. Use Pyodide directly for Atlas snippets.
- Preserve labelled file controls, read-only status, split views, draft isolation across files and methods, **Reset file** and **Reset all files** for the current example. Refresh results from restored source. Keep native notebook Save and Export and an untouched original workspace. Preserve existing work. One Share action per context may carry allowed mode, lens, place and layout settings. Never include edits, notebook contents or storage. Test partial settings, `focusPlace`, density, refresh and history independently.
- Regenerate source and previews together. Replace a bounded generated region once. Check duplicate controllers, script imports, listeners, payloads, frames and initialisation. Reuse a pending Parquet read per input. Each DuckDB activation gets one density validation and one density query. Validate before writing refreshed reports. Verify repeated builds in a temporary copy produce identical reports in a fixed environment.

### Benchmarks

Preserve the DuckDB-Wasm comparison and the clinic benchmark of three million simulated visits. Compare CSV, JSON Lines, sorted and unsorted Parquet, DuckDB SQL and indexed SQLite on identical rows, filters and ordering. Verify result equality. Separate preparation, first view, filter and detail queries. State cache conditions precisely. Report repeated requests, database measurements and browser trials separately. Keep methods, limits, methodology links, CSV downloads, catalogue results, artwork and corresponding reports consistent.

Use one native closed `details.atlasBenchmark` per viewer with a keyboard-accessible summary and `data-viewer`. Resolve `duckdb_benchmark.path` under `/assets/data_atlas/` for `#duckdb-benchmark`. Resolve `benchmark.viewer` and related `benchmark_link.viewer` to `/sample_data/clinic_benchmark.html` for `#clinic-performance`. Preserve the publishing overview link. Open the correct ancestors and scroll to the summary on initial and later fragment navigation. Create one titled iframe on first expansion with `embed=atlas`. Retain it when closed, resize with a scrollable fallback and preserve the standalone page. Show saved results first. Only **Run locally** starts SQL. Keep **Reset / stop** functional.

## 9. Editorial history, discovery and sharing

### What counts as a publication

Ask what a reader could learn, decide or do after the change that was unavailable before it. Qualifying changes include a genuinely new topic, a substantial explanation or exercise, a significant factual or mathematical correction, an illustration teaching a different relationship, an interactive experiment demonstrating a new effect, a new analytical method or a data update changing the conclusion.

Treat equivalent rewrites, copy edits, translations, layout, styling, equivalent redraws, accessibility, performance, technical repairs, setup, dependencies, references, citations, routine tool curation, classifications, search, sharing, navigation and rebuilds as maintenance when the learning outcome stays the same. Preserve the editorial record for maintenance. Report design changes in the private handoff. A new filename, version, path or content hash does not establish a publication.

Keep `infographics.json` authoritative. Maintain `editorial` on every page, including overviews, study guides and directories. Use ISO dates in Europe/Luxembourg. Compare with the last approved package by stable ID, aliases and content. Preserve provenance, dates and prior summaries across moves, renames, splits of existing material and rebuilds. Make a historical repair only from verifiable archives. Explain the evidence privately and avoid announcing a repair.

- Set `created_on` once. Preserve `first_seen_release` and `creation_basis`. Use `confirmed` for documented creation, `release_history` for evidence between archived snapshots and `first_recorded` where the earliest snapshot already contains the page. A genuinely new record starts with `change_type` of `new` and a null `last_major_update_on`. Retain the source's earlier history when material moves.
- Record an actual major revision date only after the learning test. Write `change_summary` in two to four short plain-text lines describing the gain, a specific example and why it matters. For a revision compare the old and new capability. Preserve earlier dates when uncertain. Never manufacture dates from file times, build dates, release cadence or the desired appearance of a feed.
- Keep `editorial.date_label` as New on creation, Split for a split without a later revision and Updated after a substantial teaching revision. Record `published_on` only with evidence of public publication. Match it to `datePublished` and `article:published_time`. Match `last_major_update_on` to `dateModified` and `article:modified_time`. Omit missing properties.
- Keep all canonical pages in the sitemap. Use the recorded major update for `lastmod`. Check any explicit `editorial.sitemap_lastmod_on` against that rule. Where no major update exists, allow only an evidenced original date. Omit uncertain values. Do not equate catalogue registration with publication.

### Blog

Use `blog_policy` and the existing catalogue. Keep one public entry per eligible topic, including substantive overviews. Include genuinely new demos and studies in the host feed. Assess the teaching value of the page independently of its links and social artwork. Keep eligible records stable when moving them.

| editorial.blog_status | Decision |
| --- | --- |
| excluded | Navigation, reading lists or directories lacking an independent lesson. Record `blog_exclusion_reason` and retain the page in the Atlas. |
| new | An independently useful new subject. Check previous releases, aliases, redirects and pre-existing material first. |
| updated | A major teaching revision or an approved split with a demonstrable new learning outcome. For a split record `split_from` and the learning gain. |

Traverse `root_pages` and then `chapters`. Select eligible statuses before calculating counts, filters, order and pagination. Sort descending by major update or creation and preserve traversal order for ties. Use `blog.html` and `blog_policy.card` as references. Link `seo.h1` to `share.url`. Give the reader one sentence in `editorial.blog_excerpt` and a quiet line for the category and evidenced sitemap date when present. Omit chips, badges, hashtags, photos and disclaimers from the list. Keep one established `blog_category` per page. The overview uses Data Atlas. Map the current Tools groups to Tools. Take topic filters from `seo.keywords`. Never create a competing blog catalogue.

### Search and sharing metadata

- Give every page a specific title, summary, visible heading, language, HTTPS canonical URL, robots policy and internal links. Use the main learning subject as `seo.primary_topic` and the first keyword. Select further phrases only for substantial co-topics. Synchronise Open Graph article tags and JSON-LD keywords. Keep them distinct from social hashtags.
- Check the generated initial head before JavaScript runs. Check the generated `metadata/heads/<id>.html` for each canonical record. Match canonical, share, Open Graph, sitemap and structured URLs. Verify title, summary, type, site, locale, article section and tags, absolute image URL, MIME type, dimensions and descriptive alt text. Supply matching large-image X/Twitter data. Use applicable WebPage, Article, LearningResource, ImageObject and BreadcrumbList records with visible support. Never invent authorship, credentials, dates, ratings or social accounts.
- Start `share.hashtags` with DataScienceLU and TheDataAtlas once each, in that order. Store bare English names. Merge appropriate chapter and group tags into descendants, including supplementary pages. Keep discipline tags specific. A product confined to an overview stays local. Use DataScience only where relevant. Include useful topic and technology tags without a quota. Deduplicate ignoring case. Retain the full list for discovery.
- Use one shared draft from `share.text` or `sharing.text` with the corresponding `preferred_hashtags`. Ask a short question naming the main subject and giving a concrete reason to open the page. Reserve image descriptions for alt text. Omit worked answers, formulas, generic invitations and unrelated examples. Resolve each section's own share record, preview and destination even after scrolling without a fragment.
- Keep one action per service, native sharing where supported and **Copy link**. In the closed **Sharing details** offer a single optional editable Caption and Hashtags field for all services. Respect deliberate clearing. Keep one link and the media previews below. Keep platform-specific metadata internal. Use only supported outgoing fields. Encode raw values once and send each URL and supported tag once. Check Pinterest media separately. Make no promise that a service will prefill every field. Never post automatically.
- Within sharing, only **Copy link** writes to the clipboard. Select the URL for manual copying on denial. Service actions work independently. Test edits, cleared fields, ampersands, apostrophes, accented characters, denied clipboard access and cancelled native sharing on Boxplot, Further Reading, both population demos and any changed templates.

### Evidence for the page builder

Report new, materially revised, maintenance-only, moved and deleted records separately with stable identifiers, dates, learning evidence, blog consequences and eligible URLs. Mark both ends of a move without changing its editorial history. The delivery comparison uses the preceding package. The host notification comparison uses the last successfully processed deployment.

Keep the production procedure in SITEBUILDER.md. The handoff should distinguish a teaching-content fingerprint from a whole-file hash or an example approval record. Require normalised explanatory content, examples, relationships, findings and meaningful interactions, excluding administrative and generated noise. A difference needs editorial interpretation. Record any unresolved case.

Specify preservation of the page builder's separate `indexnow-state`, migration against the exact prior processed baseline and recovery from verified history. Missing state or an unexplained surge should suspend notifications for review. Avoid temporary exceptions and full-site resubmissions. The host's production check, targeted notifications, success-only state advance, failure retry, unchanged-build test, Search Console and sitemap preservation belong in its handoff. Describe eligibility only unless the owner has separately commissioned and authorised operational work.

## 10. Review and delivery

### Prepare the comparison

1. Confirm scope, approved baseline and the latest manual. For an audit, inspect the package without modifying it. Record page and location, finding, reader impact, evidence, uncertainty and recommended action. Distinguish keep, integrate, replace, remove and unresolved. Surface conflicts with the main instructions. Do not turn a recommendation into an undocumented release.
2. For an authorised implementation, preserve a clean baseline and work in a separate candidate. Inventory IDs, pages, links, teaching examples, sources, disclosures and assets from the actual catalogue. Explain changes. Reconcile all deliberate removals with their reader benefit and preserve useful content in its proper context. Review the actual text and the rendered result.
3. Edit source data and generators first. Regenerate all affected mirrors and derived material. Include applicable handoff changes in `SITEBUILDER.md`, `website-changes/README.md` and component instructions. Check for conflicting scope, duplicate guidance and stale review counts. Keep previous decisions in release history outside active instructions.
4. Use Python 3.9 or later with Europe/Luxembourg time zone data for the metadata comparison. From the candidate root point to the actual preceding ZIP and a temporary review file outside the package.

```sh
python -B metadata_release.py --previous ../previous.zip --preview > ../review.csv
```

Inspect every difference, undo accidental edits, synchronise the offline mirror and preview again. Compare `FIELDS` in `editorial_checks.py`. Fill the reason only for approved changes. Explain both ID rows for a move. Document old and new learning outcomes for a revision and archive evidence for a historical repair. Resolve missing, duplicate, stale and unexplained rows before generation. When decisions changed, run the reviewed comparison below. Omit the `--review` argument and its pathname when there are no decisions.

```sh
python -B metadata_release.py --previous ../previous.zip --review ../review.csv
python -B quality-checks/test_editorial.py
```

A bare `python -B metadata_release.py` checks a packaged rebuild. Complete the preceding-release comparison as well.

### Final quality audit

Run the project-wide checks after the edits. Use the appropriate release-specific check alongside the standing checks. Keep earlier tests and history. Treat fixed counts as expectations for their documented baseline. Derive new counts from approved records and explain any difference. Preserve regression coverage when updating an intentionally superseded assertion.

```sh
python -B quality-checks/verify-project.py
python -B verify-examples.py
node --test website-changes/atlas/example-groups_test.mjs
python -B quality-checks/verify-reader.py
```

- Run `python -B quality-checks/verify-project.py --browser` for the integrated reader and local demos. Use the matching `quality-checks/verify-vNNN.py`, output and editor checks as applicable. Run reader checks with Playwright and Chromium. Inspect desktop, tablet and phone layouts, the first screen of each changed chapter, both display orientations, downloads, social and Pinterest art, keyboard interaction, focus, touch, search, navigation, history, sharing, disclosure behaviour, editor isolation, copied code, output and reset. Test file previews and locally served pages. Record the scope actually seen.
- Validate catalogue structure, unique IDs, canonical routes, aliases, local files with case-sensitive paths, flags, fragments, redirects, crosslinks, contextual stage references, downloads, offline equality and generated content. Compare introductions, structured data, blog inclusion, category, sort, search, pagination, sitemap, dates and media. Check the instructional content of linked evidence separately from URL availability. Document redirects, gated material and unverified sources.
- Reconcile explanations, diagrams, methods, calculations, result caches, notebook outputs, formula summaries, explanations of limits and any refreshed print pages. Test representative edge cases, including missing municipal observations, current and prior year-to-date periods, numeric filters and comparison groups. A green validator alone cannot certify scientific meaning or usefulness.
- From the population demo folder use `python -B verify-notebooks.py`, `python -B verify-population.py` and `python -B verify-rebuild.py --check-shipped` for those components. Check all methods, final dashboards, reloaded links, saved and live paths, staging, clean and edited workspaces, compact reports and narrow layouts when affected. Distinguish checks possible in the package from host-only tests.
- Report actual results, skipped checks, assumptions, evidence gaps and limitations. Repair confirmed regressions within scope and rerun affected checks. Never equate an offline preview with a live deployment or an automated inventory with a page-by-page human review.

### Print edition when refreshed

Apply these production checks when the owner requests a print refresh or the approved change affects the accuracy or usefulness of printed material. Use a focused correction where appropriate. A routine web release can carry the last verified edition unchanged.

1. Traverse root, chapter and group landings and topics exactly once in catalogue order. Omit Further Reading and legacy Go Further records throughout, including navigation, index, bookmarks, links and QR destinations. Retain Tools introductions and `other-tools` even where historically stored in a gap container. Reattach a recap affected by the omission to the last appropriate retained topic before the directory.
2. Preserve diagrams, embedded examples, prose, teaching notes, formulas, stack columns and complete useful tool tables. Print names, descriptions, applications, roles and licences without filters beside their topics. Repeat headers, keep rows intact and balance tables with nearby explanation. Keep the alphabetical directory complete. Link an entry without a retained print topic to the online directory and mark it Online.
3. Use static examples for interactive diagrams. Omit runnable blocks, Setup, documentation lists, external resource sections and interactive controls. Preserve the sense and attribution of any included quote using the quotation rules above. Place one readable canonical URL, clickable link and QR code on the first page of each retained subject. Compare all three, decode the rendered codes and report live availability separately.
4. Provide a linked chapter overview, chapter-grouped subject index with subgroup headings where appropriate, chapter starts, formula and directory locators, hierarchical bookmarks and return links. Distinguish topic and Tools page numbers, leaving Tools blank when absent. Point to the actual table page. Verify directory, recap, procedure and cross-chapter destinations. Preserve the return to the workflow and temporal visualisation links.
5. Compose A4 in reading order with a page count divisible by four. Reflow short pages and index rows. Avoid clipped diagrams, overlap, stranded headings, missing final rows and excessive gaps. Confirm all page numbers, internal links, QR codes, chapter order, index coverage, tool coverage and exclusions after pagination. Distinguish a targeted check of corrected pages from a complete print rebuild.

### Handoff

- Supply a complete `data_atlas_vNNN.zip`. Keep one active `AGENTS.md`, current `SITEBUILDER.md`, `index.html`, catalogue, offline reader and `Data_Atlas_Print.pdf` at archive root. Include all required sources, data, assets, examples, demos, studies, metadata, generated views, integration notes and verification tools. Keep runtime paths stable. The ZIP, release comparisons, review PDFs and historical records may carry version labels. Omit caches, credentials, machine paths, temporary review files and unrelated build debris.
- Test archive integrity and inspect a clean extraction. Verify the opening reader, relative paths, data, important links and downloads. State print coverage and any differences. When delivering an updated print edition also supply the identical standalone PDF.
- Give a concise before-and-after review organised by chapter. Show the previous and current wording or actual screenshots at comparable scales. Explain what changed and why it helps. Cover text, examples, references, navigation and diagrams. Group repeated exports with the source change. For large revisions provide a searchable comparison including the changed copy and prepared posts. For revised social art show both original and revised social and Pin PNGs from the actual packages on one numbered page per topic. Label versions and formats, link the topic, preserve aspect ratios and inspect rendered PDF pages for clipping and legibility.
- State the baseline, delivered files, changes, outstanding uncertainties, checks performed and any page builder action. Always include the actual completion date and local time in Europe/Luxembourg with CET or CEST, for audits and releases alike. Keep that timestamp separate from editorial dates.
