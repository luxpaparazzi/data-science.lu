# Data Atlas project instructions

- Maintain the Data Atlas source files, instructions and complete ZIP exports. Read and follow INSTRUCTIONS.md for the detailed editorial and technical requirements.
- Do not manage the Data-Science.lu website or GitHub repository, create branches, or submit pull requests unless the owner explicitly requests that action.
- Use infographics.json as the single authoritative catalogue. Generate atlas-offline.js from it for offline use, with line-oriented formatting to keep Git diffs readable.
- Do not introduce or retain example-review manifests, content fingerprints, repository revision identifiers, or duplicate reviewed-code snapshots. Do not gate runnable examples on a separate code approval mechanism.
- Preserve browser_runnable, browser_blockers, browser_reason, required_files and required_packages as technical compatibility and dependency metadata, not review status. Keep meaningful validation and honest error reporting; do not execute untrusted code.
- Preserve existing paths, graphics, explanations, examples, resources, and offline navigation. Verify the archive and return the complete ZIP for the owner to integrate.

- Review image maps block by block in both layouts without a link quota or cap. Cover all directly relevant labels and comparison headings. Keep map_links unique while allowing repeated destinations across distinct labels and sections.

- Rank related by learning value. Keep the best next step even if it is also on the image map. Do not copy or subtract the map destinations automatically. Follow the Related guidance in INSTRUCTIONS.md.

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
6. Verify all internal destinations, index and recap numbers, chapter order, tool coverage, QR codes and exclusions. Compare rendered pages with the catalogue, including the last row of each table. Ship Data_Atlas_Print_vNNN.pdf inside data_atlas_vNNN.zip with AGENTS.md at the archive root. Include the same PDF as a separate deliverable. Do not publish or edit a repository unless requested.


## Tools recommendations

Each chapter landing page includes a Tools disclosure. Add it to a narrower subject only when a specific feature helps readers perform a task in the diagram. Keep the directory at the end of Tools. Omit empty disclosures, open Tools initially before examples. Keep External resources collapsed.

Read the label from sections with id tools. Render each page's tools.intro followed by tools.items in order. Resolve each item.tool_id against tool_catalogue for name, url and introduction. Show the linked name, introduction and item.application. Escape text before rendering. Include tool names in search. Use the same content on the main reader and share pages. These are software suggestions, separate from runnable example dependencies. Keep Talaxie distinct from Qlik's commercial Talend Studio and the retired Talend Open Studio.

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

1. Begin every share.hashtags array with DataScienceLU and TheDataAtlas, once each, in that order. Store bare names. Generate #DataScienceLU #TheDataAtlas when composing the post. Merge all chapter.hashtags and group.hashtags into every descendant, including supplementary pages. Keep these shared lists specific to the discipline. A tool shown only on an overview stays local to that overview. Include every useful subject, method, application and directly relevant technology tag without a quota. Deduplicate ignoring case. Include DataScience for related subjects and avoid automatically attaching it to Data Engineering.
2. Maintain a distinct, descriptive search title, page-specific summary, natural keyword phrases, heading, language, canonical HTTPS URL, robots policy and internal links. Give each Go Further page a recognisable topic. Keep keyword phrases separate from hashtags. Never invent publication dates, ratings, authors, credentials or social handles. Use verified authorship and actual publication and modification dates when available. Derive counts from the catalogue.
3. Render a complete head in the initial HTML. Keep the canonical, share URL, og:url, sitemap and JSON-LD URLs identical. Include Open Graph title, description, type, site, locale, article section and tags, absolute image URL, MIME type, dimensions and descriptive alt text. Supply matching large-image X/Twitter metadata. Use accurate WebPage, Article, LearningResource, ImageObject and BreadcrumbList structured data consistent with visible content. Expose a real heading, visible text, accessible image descriptions and crawlable links. Include canonical pages in the sitemap. Avoid duplicate theme metadata, fragment-only URLs and client-only replacements.
4. Every 1200 × 630 PNG social preview must prominently display the original Data-Science.lu logo, legible topic title, concise explanatory text and a meaningful excerpt of the actual infographic. For text-only pages use a closely related Atlas graphic, record the source and verify the connection. Preserve complete labels and diagrams, with safe margins. Keep png/<id>_social.png separate from the full download. Rebuild previews after changing text, counts, graphics, navigation, branding or crops. Review every rendered card at full size and feed scale.
5. Regenerate the offline catalogue, head fragments, sitemap and preview gallery. Run python metadata_release.py in the extracted Atlas root. Review the rendered result and resolve warnings. Confirm the deployment asset base before publishing. On the deployed build check actual HTML responses, image availability, redirects, canonical links, crawl permissions, structured data and social previews. Report local checks separately from live verification.

## Editorial history and blog display

Maintain an editorial object on every page in infographics.json, including chapter introductions, study guides and the directory. Use ISO dates (YYYY-MM-DD) in Europe/Luxembourg.

- Set created_on once, on creation. Use creation_basis confirmed for documented dates. The historical import uses release_history for dates inferred between archived snapshots and first_recorded where the earliest snapshot already contains the page. Display these as approximate or first recorded respectively. Keep first_seen_release as provenance. Correct inferred dates only with stronger evidence.
- For a new page set change_type to new and last_major_update_on to null. Describe the new material in change_summary, an array of two to four short plain-text lines. Say what the reader can learn and give a concrete example.
- Only a substantive teaching change warrants updated. Examples include a new concept, a worked example, an expanded comparison or a substantially revised explanation. Set last_major_update_on to the day of that change even if it is the creation day. Replace the summary with a specific description of what changed and why it matters. Review the content diff before release.
- Preserve the entire editorial object through typo corrections, bug fixes, clipping and layout repairs, new URLs and resources, routine tool list maintenance, SEO, social metadata, hashtags, rebuilds and version changes. Never derive editorial dates from file timestamps or build dates.
- Use infographics.json as the sole catalogue. Never generate or distribute a separate blog JSON. Traverse page records with share and editorial in root_pages then chapters. Render one entry per page, sorted newest first by editorial.last_major_update_on or editorial.created_on when null. Keep traversal order for ties. Link seo.h1 to share.url, use open_graph.image_url for the image and display editorial.change_type and editorial.change_summary. Preserve creation_basis qualifiers. Compare editorial records against the previous release, synchronise atlas-offline.js and run python metadata_release.py with assertions enabled.

## Blog categories and search topics

Use blog_category for the blog category filter. Choose one established discipline per page. Group Python, SQL and Git under Tools. Keep Data Atlas for the overview. Use seo.keywords for topic filters. Never turn hashtags, tools mentioned in passing, examples or names from resource lists into categories.

Choose the specific subject a reader comes to learn as seo.primary_topic and the first seo.keywords entry. Include additional phrases only for substantial co-topics. Most pages need one to three. Test each phrase by asking whether a reader searching for that topic would learn it here. Avoid quotas, redundant variants and keyword stuffing. Keep JSON-LD keywords and Open Graph article tags in sync. Preserve the separate social hashtag rules.

For each standalone canonical lesson, use metadata/heads/{id}.html in the initial document head and metadata/introductions/{id}.html as its visible heading and lead before the infographic. Alternatively render seo.h1 and seo.description directly with HTML escaping. Replace any duplicate heading or lead. Keep the lesson explanation as visible HTML. Link to canonical lessons with descriptive anchor text using real href links. Use accurate image descriptions. Avoid meta keywords tags. The combined Atlas keeps its own heading hierarchy. Verify rendered pages after publishing.
