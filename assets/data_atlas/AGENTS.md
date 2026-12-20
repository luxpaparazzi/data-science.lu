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

Use the ordered sections in schema 33. Match examples by their section ID. Render Python coding, Plotting with Python, SQL queries and External resources in that order, omitting empty sections. Git lessons retain Git commands before resources. Keep Setup with its example. Use heading.title and heading.subtitles for both layouts. Resolve heading.links by zero-based subtitle line, label and target. Give Go Further the same heading style with its group or chapter name and keep the disclosure control.

The online landscape and portrait SVGs omit the title band. Respect each display file's viewBox origin, width and height. The percentage hotspots and portrait wide strips already refer to the displayed area. Place overlays on the artwork alone. Use share_path and png_path for standalone branded downloads, and open_graph.image_path for social previews.

Append each chapter's formula_summary after its after_subject record. Use columns and rows in order. Each row has a label linked to subject, a formula and a short meaning. Keep this table outside disclosures. Use all relevant share.hashtags in order, deduplicated without a leading hash. Include DataScience for related subjects and omit it in Data Engineering. Keep the offline catalogue synchronized.

## Print edition and site hashtag

Keep DataScienceLU once at the beginning of every share.hashtags array, including Data Engineering. This site identifier is independent of the subject tag DataScience. Use the spelling without punctuation and add the leading hash only when composing a post.

Use share.url for the printed address, hyperlink and QR code of each subject. Keep it synchronized with sharing.base_url and share.url_path. Verify the destination and decode the printed code before release. Keep diagrams, explanatory prose, exercises, internal navigation and formula summaries in the booklet. Omit example blocks, setup, documentation and external reading, video and course lists from print. Preserve those sections online and in the offline reader.
