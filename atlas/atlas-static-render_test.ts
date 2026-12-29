import { createStaticAtlasRenderer } from "./atlas-static-render.js";
import { contextualAtlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { createAtlasArt } from "./runtime/atlas-art.js";
import { atlasExampleCaption } from "./runtime/atlas-example-caption.js";

const escapeHtml = (value: unknown) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

Deno.test("Atlas reading order follows the navigation groups without duplicate topics", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const ids = contextualAtlasPages(catalog).map((page: { id: string }) => page.id);
  const expected = ["data_fundamentals", "history_of_data", "data_disciplines", "computing_disciplines",
    "data_science_introduction", "data_analytics_introduction", "bi_overview", "analysis_overview", "data_engineering_introduction"];
  if (new Set(ids).size !== ids.length) throw new Error("Duplicate Atlas topics in reading order");
  if (JSON.stringify(ids) !== JSON.stringify(catalog.reading_order)) {
    throw new Error("Atlas pages must follow the catalogue reading_order");
  }
  if (!expected.every((id, index) => ids.includes(id) && (!index || ids.indexOf(expected[index - 1]) < ids.indexOf(id)))) {
    throw new Error("Atlas chapters are not in the required reading order");
  }
  if (ids[0] !== "data_fundamentals" || ids[1] !== "history_of_data") {
    throw new Error("Atlas must start with the introduction followed by the disciplines overview");
  }
});

Deno.test("graphic context is available once in both flat and wide layouts", () => {
  const topic = {
    name: "Example", path: "example.svg", width: 400, height: 800, hotspots: [],
    lesson_context: {
      technical_objective: "Compare rates", business_question: "Which place?", example_data: "Two places",
      embedded_in_svg: true,
    },
  };
  const { art } = createAtlasArt({ catalog: { url: "https://example.test/infographics.json" }, byId: new Map() });
  for (const graphic of [topic, { ...topic, wide: [[200, 300, 800]] }]) {
    const html = art(graphic);
    for (const text of ["Compare rates", "Which place?", "Two places"]) {
      if (html.split(text).length !== 2) throw new Error(`Graphic summary must include ${text} once`);
    }
    if ("wide" in graphic && !html.includes('aria-hidden="true"')) throw new Error("Repeated graphic panels must be hidden from assistive technology");
  }
});

Deno.test("static Atlas topics use the reader renderer and permanent links", async () => {
  const source = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const { catalog, unmatched } = mergeAtlasDeltas(source, deltas);
  if (unmatched.length) throw new Error(`Unmatched Atlas example deltas: ${unmatched.join(", ")}`);
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const ids = new Set(renderer.pages.map((topic: { id: string }) => topic.id));
  for (const topic of renderer.pages) {
    const html = renderer.render(topic.id);
    const day = Object.hasOwn(topic.editorial, "sitemap_lastmod_on")
      ? topic.editorial.sitemap_lastmod_on
      : topic.editorial.last_major_update_on;
    const dateCount = html.match(/class="atlas-date"/g)?.length ?? 0;
    if (!day) {
      if (dateCount !== 0) throw new Error(`Unexpected visible editorial date for ${topic.id}`);
    } else if (dateCount !== 1 ||
        !html.includes(`class="atlas-date">Last updated: <time datetime="${day}">${day.split("-").reverse().join(".")}</time>`)) {
      throw new Error(`Incorrect visible editorial date for ${topic.id}`);
    }
    if (topic.lesson_context?.embedded_in_svg) {
      for (const text of [topic.lesson_context.technical_objective, topic.lesson_context.business_question, topic.lesson_context.example_data]) {
        const escaped = String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
        if (text && html.split(escaped).length !== 2) throw new Error(`Embedded context must appear once: ${topic.id}`);
      }
    }
    if (!html.startsWith("<section ") || !html.includes(`data-atlas-topic="${topic.id}"`) ||
        !html.includes('<h1>') || (html.match(/data-atlas-topic=/g) ?? []).length !== 1) {
      throw new Error(`Missing static topic content for ${topic.id}`);
    }
    if (topic.path && (!html.includes(`data="https://www.data-science.lu/assets/data_atlas/${topic.path}"`) ||
        !html.includes("<figure>"))) {
      throw new Error(`The static graphic must load without JavaScript: ${topic.id}`);
    }
    for (const path of [topic.path, topic.portrait?.path, topic.share_path, topic.png_path].filter(Boolean)) {
      if (path.startsWith("/") || path.split("/").includes("..")) {
        throw new Error(`Invalid graphic path in ${topic.id}: ${path}`);
      }
      await Deno.stat(`assets/data_atlas/${path}`);
    }
    for (const hotspot of topic.hotspots ?? []) {
      const target = topic.diagram_topic?.[hotspot.target];
      const owner = target && renderer.pages.find((page: { id: string; study_topics?: { id: string }[]; gap?: { topics?: { id: string }[] } }) =>
        [...(page.study_topics ?? []), ...(page.gap?.topics ?? [])].some((item) => item.id === target));
      const href = owner ? `/data-atlas/${owner.id}/#${target}` : `/data-atlas/${hotspot.target}/`;
      if (!html.includes(`href="${href}"`)) {
        throw new Error(`Missing graphic link from ${topic.id} to ${hotspot.target}`);
      }
    }
    for (const match of html.matchAll(/href="\/data-atlas\/([^"]+)"/g)) {
      const path = match[1].split(/[?#]/)[0];
      if (path === new URL(topic.pinterest.image_url).pathname.slice("/data-atlas/".length)) continue;
      if (!path.endsWith("/") || !ids.has(path.slice(0, -1))) {
        throw new Error(`Invalid static topic link in ${topic.id}: ${match[1]}`);
      }
    }
    for (const example of topic.examples ?? []) {
      if (!html.includes(`data-code="${topic.examples.indexOf(example)}"`)) {
        throw new Error(`Missing example in ${topic.id}: ${example.title}`);
      }
    }
    for (const match of html.matchAll(/href="#([a-z0-9_-]+)"/gi)) {
      const fragment = match[1];
      if (!html.includes(`id="${fragment}"`) && !html.includes(`id='${fragment}'`)) {
        throw new Error(`A topic link points to a missing fragment: ${topic.id}: ${fragment}`);
      }
    }
  }
  let failed = false;
  try {
    renderer.render("missing-topic");
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("Unknown Atlas topic")) throw error;
    failed = true;
  }
  if (!failed) throw new Error("Unknown topics must not produce an empty static page");
});

Deno.test("external resources use only educational categories across the Atlas", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const allowed = new Set(["Videos", "Readings", "Courses"]);
  let resourceCount = 0;
  for (const page of renderer.pages) {
    const html = renderer.render(page.id);
    if (html.includes("<b>Tool references</b>")) throw new Error(`Unexpected tool references: ${page.id}`);
    for (const [, heading] of html.matchAll(/class="rescell"><b>([^<]+)<\/b>/g)) {
      if (!allowed.has(heading)) throw new Error(`Unexpected resource category ${heading}: ${page.id}`);
      resourceCount++;
    }
  }
  if (!resourceCount) throw new Error("No external resources were rendered");
});

Deno.test("project pages preserve sections and input links without a reverse-index directory", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  for (const id of catalog.project_order) {
    const page = renderer.pages.find((entry: { id: string }) => entry.id === id);
    if (!page) throw new Error(`Missing project page ${id}`);
    const html = renderer.render(id);
    for (const section of page.project_sections ?? []) {
      if (!html.includes(section.title.replaceAll("&", "&amp;"))) throw new Error(`Missing project section ${id}: ${section.title}`);
      for (const paragraph of section.paragraphs ?? []) {
        for (const link of paragraph.links ?? []) {
          if (!html.includes(`>${link.label.replaceAll("&", "&amp;")}</a>`)) throw new Error(`Missing project link ${id}: ${link.label}`);
        }
      }
    }
    for (const path of page.downloads ?? []) {
      const expected = path.startsWith("sample_data/") ? `/${path}` :
        `https://www.data-science.lu/assets/data_atlas/${path}`;
      if (!html.includes(`href="${expected}"`)) throw new Error(`Missing project input ${id}: ${path}`);
    }
    if (html.includes("Examples by chapter")) throw new Error(`Unexpected reverse index on ${id}`);
  }
});

Deno.test("chapter endings render catalogue recaps and formula rows once", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const rows = new Set<string>();
  let endingCount = 0;
  let subjectCount = 0;
  for (const page of renderer.pages) {
    const html = renderer.render(page.id);
    const endings = html.match(/class="more atlasEnding/g)?.length ?? 0;
    if (endings !== (page.chapter_end ? 1 : 0)) throw new Error(`Incorrect chapter ending count: ${page.id}`);
    for (const match of html.matchAll(/<tr id="(formula-[^"]+)"/g)) {
      if (rows.has(match[1])) throw new Error(`Duplicate formula row: ${match[1]}`);
      rows.add(match[1]);
    }
    if (page.chapter_end) {
      endingCount++;
      const subjects = page.study_topics ?? page.gap?.topics ?? [];
      subjectCount += subjects.length;
      if (!html.includes(`id="${page.chapter_end.anchor}"`) ||
          !html.includes("Chapter recap") || !html.includes("Explore other Atlas chapters and Demos")) {
        throw new Error(`Missing chapter ending content: ${page.id}`);
      }
      for (const subject of subjects) {
        const article = html.match(new RegExp(`<article id="${subject.id}"[\\s\\S]*?</article>`))?.[0] ?? "";
        if ((article.match(/<details class="fold" data-tech="External resources">/g) ?? []).length !== 1) {
          throw new Error(`Missing closed subject resources: ${page.id}#${subject.id}`);
        }
      }
      for (const number of page.chapter_end.formula_numbers) {
        if (!html.includes(`id="formula-${page.c.id}-${number}"`)) {
          throw new Error(`Missing formula row ${number}: ${page.id}`);
        }
      }
    }
    if (page.worked_example?.presentation === "narrative" &&
        (!page.example_placement || page.example_placement === "case") && !html.includes("atlasCase")) {
      throw new Error(`Missing narrative example: ${page.id}`);
    }
  }
  if (endingCount !== 14 || subjectCount !== 69) throw new Error(`Unexpected chapter endings or subjects: ${endingCount}, ${subjectCount}`);
});

Deno.test("example boxes preserve catalogue order and example anchors", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  let boxCount = 0;
  for (const page of renderer.pages) {
    if (!page.example_boxes?.length) continue;
    const html = renderer.render(page.id);
    let position = 0;
    for (const box of page.example_boxes) {
      const boxMarker = box.project_id
        ? '<fieldset class="projectExampleBox">'
        : '<div class="projectExampleBox nonProjectExampleBox">';
      const boxPosition = html.indexOf(boxMarker, position);
      if (boxPosition < position) throw new Error(`Missing or misplaced box ${page.id}: ${box.title}`);
      position = boxPosition + boxMarker.length;
      boxCount++;
      if (box.project_id && !html.includes(`<legend class="projectLegend">`)) {
        throw new Error(`Missing project legend: ${page.id} / ${box.title}`);
      }
      for (const problem of box.problems) {
        if (!problem.groups.length) throw new Error(`Example problem has no groups: ${page.id} / ${problem.title}`);
        const firstGroup = problem.groups[0];
        const firstSummary = `<summary>${atlasExampleCaption(firstGroup.label, firstGroup.description, firstGroup.section)}</summary>`;
        const summaryPosition = html.indexOf(firstSummary, position);
        if (summaryPosition < position) throw new Error(`Missing example group ${page.id}: ${firstGroup.label}`);
        if (problem.lead && !html.includes(`<p class="exampleLead">${escapeHtml(problem.lead)}</p>`)) {
          throw new Error(`Missing problem introduction: ${page.id} / ${problem.lead}`);
        }
        if (problem.intro && !html.includes(`<p class="exampleLead">${escapeHtml(problem.intro)}</p>`)) {
          throw new Error(`Missing additional problem introduction: ${page.id} / ${problem.intro}`);
        }
        if (html.includes(`<h3>${escapeHtml(problem.title)}</h3>`)) {
          throw new Error(`Obsolete problem heading: ${page.id} / ${problem.title}`);
        }
        for (const group of problem.groups) {
          const summary = `<summary>${atlasExampleCaption(group.label, group.description, group.section)}</summary>`;
          const summaryAt = html.indexOf(summary, position);
          if (summaryAt < position) throw new Error(`Missing or misplaced group summary: ${page.id} / ${group.label}`);
          const disclosureStart = html.lastIndexOf('<details class="fold exampleCode"', summaryAt);
          if (disclosureStart < 0 || /\sopen(?:\s|>)/.test(html.slice(disclosureStart, summaryAt))) {
            throw new Error(`Implementation disclosure should start closed: ${page.id} / ${group.label}`);
          }
          position = summaryAt + summary.length;
          for (const id of group.example_ids) {
            const index = page.examples.findIndex((example: { id: string }) => example.id === id);
            const anchor = page.examples[index]?.example_anchor;
            const matches = html.split(`id="${anchor}"`).length - 1;
            if (index < 0 || !anchor || matches !== 1 || !html.includes(`data-code="${index}"`)) {
              throw new Error(`Missing or duplicated example ${page.id}#${id}`);
            }
          }
        }
      }
    }
  }
  if (!boxCount) throw new Error("No catalogue example boxes were checked");
});

Deno.test("topic fragments omit Pinterest footers and eager image requests", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  for (const page of renderer.pages) {
    const path = new URL(page.pinterest.image_url).pathname;
    const html = renderer.render(page.id);
    if (html.includes("pinterestImageLink") ||
        html.includes(`src="${path}"`) || html.includes(`src="${page.pinterest.image_url}"`)) {
      throw new Error(`Pinterest footer or eager image loading remains: ${page.id}`);
    }
  }
});

Deno.test("concept introductions and diagrams remain visible", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  let introductions = 0;
  for (const page of renderer.pages) {
    if (!page.concept_intro && !page.concept_figure) continue;
    const html = renderer.render(page.id);
    if (page.concept_intro && !html.includes(page.concept_intro.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"))) {
      throw new Error(`Missing concept introduction: ${page.id}`);
    }
    if (page.concept_intro) introductions++;
    if (page.concept_figure) {
      if (!html.includes(page.concept_figure.path)) throw new Error(`Missing concept diagram: ${page.id}`);
      for (const hotspot of page.concept_figure.hotspots ?? []) {
        if (!html.includes(`/data-atlas/${hotspot.target}/`)) throw new Error(`Missing concept link: ${page.id}#${hotspot.target}`);
      }
    }
  }
  if (!introductions) throw new Error("No concept introductions were checked");
});

Deno.test("Git labs retain saved output and on-demand destinations", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  let labs = 0;
  for (const page of renderer.pages) {
    for (const example of page.examples ?? []) {
      if (!example.git_lab) continue;
      const html = renderer.render(page.id);
      const destination = `/${example.browser_action.destination}`;
      if (example.browser_runnable !== true || example.code !== example.git_lab.commands || !example.saved_text ||
          !html.includes(`href="${destination}"`) ||
          !html.includes(example.saved_text.split("\n")[0]) ||
          !html.includes('class="atlasBrowserAction atlasBrowserEmbed"') ||
          !html.includes("Local shell script")) {
        throw new Error(`Missing saved Git lab or action: ${page.id}#${example.id}`);
      }
      labs++;
    }
  }
  if (labs !== 13) throw new Error(`Expected 13 Git labs, found ${labs}`);
});

Deno.test("project steps retain their catalogue IDs, links and example indices", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const merged = mergeAtlasDeltas(catalog, deltas).catalog;
  merged.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(merged);
  const steps = merged.applied_project.stages.flatMap((stage: { examples: unknown[] }) => stage.examples);
  if (steps.length !== 36) throw new Error("Missing Luxembourg project steps");
  const overview = renderer.render(merged.applied_project.overview);
  for (const [i, step] of steps.entries()) {
    const topic = renderer.pages.find((page: { id: string }) => page.id === step.subject);
    const exampleIndex = topic.examples.findIndex((example: { id?: string }) => example.id === step.example);
    const html = renderer.render(step.subject);
    const url = `/data-atlas/${step.subject}/#${step.example}`;
    if (!overview.includes(`href="${url}"`) || !html.includes(`id="${step.example}"`) ||
        !html.includes(`data-code="${exampleIndex}"`)) throw new Error(`Missing project step ${step.example}`);
    const next = steps[(i + 1) % steps.length];
    if (!html.includes(`href="/data-atlas/${next.subject}/#${next.example}"`)) {
      throw new Error(`Missing next project step after ${step.example}`);
    }
    if (i && !html.includes(`href="/data-atlas/${steps[i - 1].subject}/#${steps[i - 1].example}"`)) {
      throw new Error(`Missing previous project step before ${step.example}`);
    }
  }
  const html = renderer.render("data_cleaning");
  const topic = renderer.pages.find((page: { id: string }) => page.id === "data_cleaning");
  if (!html.includes('data-section="python" data-tech="Python"') ||
      !html.includes(topic.example_boxes[1].title)) throw new Error("Missing additional project examples");
  const lesson = renderer.render("descriptive_statistics");
  if (!lesson.includes('class="savedOutput"') || !lesson.includes("lu-descriptive-statistics-2") ||
      lesson.includes("Save this plot as SVG")) {
    throw new Error("Population plots must appear in the example output, not after its documentation");
  }
  const preparation = renderer.render("feature_preparation");
  if (!preparation.includes("Standardised") || preparation.includes("lu-feature-preparation-3.svg")) {
    throw new Error("Standardisation must retain its text output without an unrelated plot");
  }
});

Deno.test("population placements and project files resolve to their public destinations", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const pages = [...catalog.demo_pages, ...catalog.study_pages];
  for (const topic of renderer.pages) {
    for (const placement of [topic.population_demo, ...(topic.population_demo_links ?? [])].filter(Boolean)) {
      const page = pages.find((item: { id: string }) => item.id === placement.page_id);
      if (!page) throw new Error(`Unknown population demo on ${topic.id}`);
      const url = page.public_path.replace(/\/?$/, "/") + placement.settings;
      if (!renderer.render(topic.id).includes(`href="${url.replaceAll("&", "&amp;")}"`)) {
        throw new Error(`Missing population placement on ${topic.id}: ${url}`);
      }
    }
  }
  const overview = renderer.render(catalog.applied_project.overview);
  const explorer = catalog.demo_pages.find((page: { modes?: { perspective?: unknown } }) => page.modes?.perspective);
  for (const [index, stage] of catalog.applied_project.stages.entries()) {
    if (!overview.includes(`id="stagePanel${index}"`) ||
        !overview.includes(`href="${explorer.public_path}?tool=perspective&amp;dataset=${stage.dataset}"`)) {
      throw new Error(`Missing project stage or data view ${index}`);
    }
  }
});

Deno.test("inline notes follow their specified paragraphs and claims remain separate", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const topic = catalog.root_pages.find((page: { id: string }) => page.id === "data_disciplines");
  topic.explanation = { summary: "Unique summary marker", paragraphs: ["First paragraph marker", "Second paragraph marker"] };
  topic.notes = [
    { kind: "Summary", text: "Summary note marker", placement: "inline", after: -1, sources: [] },
    { kind: "Paragraph", text: "Paragraph note marker", placement: "inline", after: 0, sources: [] },
    { kind: "Source", text: "Claim note marker", placement: "claims", sources: [] },
  ];
  const html = createStaticAtlasRenderer(catalog).render(topic.id);
  const positions = ["Unique summary marker", "Summary note marker", "First paragraph marker",
    "Paragraph note marker", "Second paragraph marker"].map((text) => html.indexOf(text));
  const claims = html.match(/<details class="fold claims furtherCitations">[\s\S]*?<\/details>/)?.[0] ?? "";
  if (positions.some((position, i) => position < 0 || (i > 0 && position <= positions[i - 1])) ||
      !claims.includes("Claim note marker") || claims.includes("Summary note marker") ||
      (html.match(/Paragraph note marker/g) ?? []).length !== 1) {
    throw new Error("Notes must appear once at their catalogue positions, with claims in the closed panel");
  }
});

Deno.test("implementation sections retain demo links, examples and explorers", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const bi = renderer.render("self_service_bi");
  for (const [anchor, query] of [
    ["bi-graphic-walker", "?tool=graphic-walker"],
    ["bi-perspective", "?tool=perspective"],
    ["bi-huey", "?tool=huey"],
  ]) {
    if (!bi.includes(`id="${anchor}"`) || !bi.includes(`href="/demos/self-service-bi/${query}&amp;dataset=`)) {
      throw new Error(`Missing Self-Service BI section ${anchor}`);
    }
  }
  const wearable = renderer.render("wearables_fitness_data");
  if (!wearable.includes("<atlas-explorer ") ||
      (wearable.match(/id="wearable-summary"/g) ?? []).length !== 1) {
    throw new Error("Implementation explorers and examples must be rendered once");
  }
  const sensor = renderer.render(catalog.page_aliases.integrating_sensor_data);
  if (!sensor.includes('srcset="/assets/data_atlas/tools-graphs/web-api/home_narrow.svg"')) {
    throw new Error("Responsive implementation graphics must use published Atlas paths");
  }
  const validation = renderer.render("training_validation_testing");
  if (!validation.includes('href="/data-atlas/temporal_backtesting/">rolling evaluation</a>')) {
    throw new Error("Inline links must use the current catalogue destination");
  }
  const python = renderer.render("python-overview");
  if (!python.includes('data-viewer="/assets/data_atlas/browser-labs/pyodide.html"') ||
      !python.includes('data-viewer="/assets/data_atlas/browser-labs/py-lab.html"')) {
    throw new Error("Implementation panels must use local published assets");
  }
});

Deno.test("v286 gallery and v284 examples retain catalogue navigation", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const gallery = renderer.render("data_visualization_principles");
  if ((gallery.match(/id="python-plot-gallery"/g) ?? []).length !== 1) {
    throw new Error("The plot gallery must have one catalogue-defined host");
  }
  const sampling = renderer.render("sampling_methods");
  if (!sampling.includes('data-kind="sampling_design"')) {
    throw new Error("The sampling design explorer is missing");
  }
  const pandas = renderer.render("pandas_advanced");
  if ((pandas.match(/id="code-regex-precedence"/g) ?? []).length !== 1 ||
      !pandas.includes('<caption>Apply the first matching expression in column order</caption>') ||
      !pandas.includes(`/data-atlas/${catalog.supplementary_routes["python-further--regular-expressions"].destination}/`)) {
    throw new Error("Example anchors, rule tables and method links must be retained");
  }
  const clustering = renderer.render("clustering");
  if (!clustering.includes('id="clustering-comparison"') ||
      !clustering.includes('/assets/data_atlas/png/clustering_comparison_social.png') ||
      !clustering.includes('/sample_data/clustering_comparison.py') ||
      !clustering.includes(`/data-atlas/${catalog.supplementary_routes["machine-learning-further--gaussian-mixture-models"].destination}/`)) {
    throw new Error("Clustering comparison artwork and references must resolve locally");
  }
  const plots = renderer.pages.flatMap((page: { examples?: { section: string; id: string; example_anchor?: string }[] }) =>
    (page.examples ?? []).filter((entry) => entry.section === "plot"));
  if (!plots.length || new Set(plots.map((entry: { example_anchor?: string }) => entry.example_anchor)).size !== plots.length) {
    throw new Error("The catalogue must provide unique plot example anchors");
  }
});

Deno.test("Atlas v246 renders the workflow, time-series chapter and independent citations", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const overview = renderer.render("time_series_analysis");
  const forecasting = renderer.render("time_series_forecasting");
  const study = renderer.render(catalog.supplementary_routes.rolling_origin_validation.destination);
  const map = renderer.render("data_disciplines");
  const project = renderer.render("data_analytics_lifecycle");
  if (!overview.includes('id="series_fundamentals"') ||
      !overview.includes('/data-atlas/time_series_visualization/') ||
      !overview.includes('<th scope="col">What it helps you do</th>') ||
      !study.includes('data-atlas-topic="temporal_backtesting"') ||
      forecasting.includes('class="openClaims"') ||
      forecasting.includes('<summary>Claims / Citations</summary>') ||
      (project.match(/class="projectStage"/g) ?? []).length !== 8 ||
      !project.includes('select data-project-stage') ||
      !project.includes('class="fold supportingCase"') ||
      !project.includes('worked-examples/analytical_disciplines_together.svg') ||
      !map.includes('class="visually-hidden workflow-description"') ||
      !catalog.workflow_map.stage_definitions.every((stage: { label: string }) => map.includes(stage.label.replaceAll("&", "&amp;")))) {
    throw new Error("Missing Atlas v243 chapter, study content, project tabs, citations or workflow: " +
      JSON.stringify({
        fundamentals: overview.includes('id="series_fundamentals"'),
        visualisation: overview.includes('/data-atlas/time_series_visualization/'),
        rollingOrigin: study.includes('data-atlas-topic="temporal_backtesting"'),
        unexpectedClaims: forecasting.includes('<summary>Claims / Citations</summary>'),
        overviewPurpose: overview.includes('<th scope="col">What it helps you do</th>'),
        projectPanels: (project.match(/class="projectStage"/g) ?? []).length,
        supportingCase: project.includes("class=\"fold supportingCase\""),
        mapWorkflow: map.includes("class=\"visually-hidden workflow-description\""),
      }));
  }
  const dependence = renderer.render("temporal_dependence");
  const acf = renderer.render("autocorrelation_pacf");
  if (!dependence.includes('data-series-plot="path"') ||
      !acf.includes('data-series-plot="acf"') ||
      !acf.includes("Population patterns for stationary models") ||
      !renderer.render("data_sources_preparation_exploration").includes('/data-atlas/planning_data_collection/') ||
      !renderer.render("group_comparisons_reverse").includes('data-atlas-topic="group_comparisons_reverse"')) {
    throw new Error("Missing v243 topics, reference table or interactive controls");
  }
});
