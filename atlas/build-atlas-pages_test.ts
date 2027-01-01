import { createStaticAtlasRenderer } from "./atlas-static-render.js";
import { atlasBreadcrumb, navigationGroupOverview, normalizeAtlasSearch, renderAtlasDirectoryLink, renderAtlasNavigation } from "./atlas-navigation.js";
import { mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { buildAtlasPages, exampleTechnologies, galleryIndexPages } from "./build-atlas-pages.ts";
import { CATALOGUE_PATH, CATALOGUE_PUBLIC_URL, readCatalogue } from "./catalogue.js";

type NavigationRow = { key: string; label: string; path: string[]; parents: string[]; category: string };
const decodeHtml = (value: string) => value.replace(/<[^>]*>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">")
  .replaceAll("&quot;", '"').replaceAll("&amp;", "&").trim();
const linkKey = (href: string) => {
  const [path, anchor] = href.split("#");
  return anchor ? decodeURIComponent(anchor) : path.replace(/^\/(?:data-atlas|__atlas-prototype)\//, "").replace(/\/$/, "");
};

// Mirrors the supplier's verify-navigation.py browser walk: every link with the summaries of the disclosures that
// contain it (excluding the disclosure whose summary holds the link) and the destinations of those summaries.
function navigationRows(html: string): NavigationRow[] {
  const rows: NavigationRow[] = [];
  const stack: { summary: string; summaryKey: string; inSummary: boolean; summaryStart: number }[] = [];
  let link: { key: string; start: number; frames: typeof stack } | null = null;
  // Category headings are not disclosures, but entries beneath different headings occupy different positions.
  let category = "";
  let inCategory = false;
  for (const match of html.matchAll(/<(\/?)(details|summary|a|div)\b([^>]*)>/g)) {
    const [, close, name, attrs] = match;
    const end = match.index! + match[0].length;
    const top = stack.at(-1);
    if (name === "div") {
      if (!close && attrs.includes('class="atlas-tree-group"')) inCategory = true;
    } else if (name === "details") {
      if (close) stack.pop();
      else stack.push({ summary: "", summaryKey: "", inSummary: false, summaryStart: 0 });
    } else if (name === "summary" && top) {
      if (close) {
        top.inSummary = false;
        top.summary = decodeHtml(html.slice(top.summaryStart, match.index));
      } else Object.assign(top, { inSummary: true, summaryStart: end });
    } else if (name === "a" && !close) {
      const key = linkKey(/href="([^"]*)"/.exec(attrs)?.[1] ?? "");
      if (top?.inSummary && !top.summaryKey) top.summaryKey = key.split("#")[0];
      link = { key, start: end, frames: stack.filter((frame) => !frame.inSummary) };
    } else if (name === "a" && link) {
      const label = decodeHtml(html.slice(link.start, match.index));
      if (inCategory) [category, inCategory] = [label, false];
      rows.push({ key: link.key, label, category,
        path: link.frames.map((frame) => frame.summary), parents: link.frames.map((frame) => frame.summaryKey) });
      link = null;
    }
  }
  return rows;
}

// deno-lint-ignore no-explicit-any
function assertCatalogueNavigation(nav: any, catalog: any, search: Record<string, string>) {
  const normal = (value: string) => value.normalize("NFKC").toLowerCase().replaceAll("&", "and").replace(/[\W_]+/gu, "");
  const order: string[] = catalog.reading_order;
  const ids = new Set(order);
  const sections = new Map<string, [string, string]>();
  for (const page of nav.pages) {
    for (const section of page.sections) {
      if (sections.has(section.anchor) || ids.has(section.anchor)) throw new Error(`Duplicate section anchor ${section.anchor}`);
      sections.set(section.anchor, [page.id, section.title]);
    }
  }
  const shared = new Set<string>();
  const categories = new Map<string, string>();
  for (const chapter of catalog.chapters) {
    if (!categories.has(chapter.navigation_group)) {
      categories.set(chapter.navigation_group, navigationGroupOverview(nav.pages, chapter) ?? chapter.landing);
    }
    if (chapter.include_landing_in_list) shared.add(chapter.landing);
  }
  for (const id of categories.values()) shared.add(id);
  for (const cluster of catalog.tools_navigation) {
    // A landing child labelled like its cluster is the cluster summary itself and appears once.
    const merged = cluster.children.some((child: { id: string; label: string }) =>
      child.id === cluster.landing && normal(child.label) === normal(cluster.label));
    if (!merged) shared.add(cluster.landing);
  }
  const empty = new Set<string>();
  const rows = navigationRows(renderAtlasNavigation(nav, order[0], empty));
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  for (const row of rows) {
    const label = normal(row.label);
    if (!label || row.path.some((entry) => normal(entry) === label)) {
      throw new Error(`Navigation label repeats an ancestor: ${JSON.stringify(row)}`);
    }
    const position = JSON.stringify([row.category, row.path, label]);
    if (seen.has(position)) throw new Error(`Duplicate navigation entry: ${JSON.stringify(row)}`);
    seen.add(position);
    counts.set(row.key, (counts.get(row.key) ?? 0) + 1);
    const owner = sections.get(row.key);
    if (owner && (row.parents.at(-1) !== owner[0] || row.label !== owner[1])) {
      throw new Error(`Section ${row.key} must be "${owner[1]}" beneath ${owner[0]}: ${JSON.stringify(row)}`);
    }
  }
  const visited = [...new Set(rows.map((row) => row.key).filter((key) => ids.has(key)))];
  if (JSON.stringify(visited) !== JSON.stringify(order)) throw new Error("Sidebar order must follow reading_order");
  for (const [key, count] of counts) {
    if (count !== (shared.has(key) ? 2 : 1)) throw new Error(`${key} appears ${count} times in the sidebar`);
  }
  const missing = [...sections.keys()].filter((anchor) => !counts.has(anchor));
  if (missing.length) throw new Error(`Missing named sections: ${missing.join(", ")}`);
  for (const id of order) {
    const current = [...renderAtlasNavigation(nav, id, empty).matchAll(/<a [^>]*aria-current="page"[^>]*>([^<]*)<\/a>/g)];
    if (current.length !== 1 || !current[0][0].includes(`data-nav-id="${id}"`)) {
      throw new Error(`${id} must be the only current sidebar destination`);
    }
  }
  // Acceptance labels and search hits; Tools cluster landings take their catalogue tools_navigation label and
  // chapter landings their chapter name unless include_landing_in_list lists them under their own name.
  const smartHomeLabel = catalog.tools_navigation.flatMap((cluster: { children: { id: string; label: string }[] }) => cluster.children)
    .find((child: { id: string }) => child.id === "smart_home_iot")?.label;
  const projects = catalog.chapters.find((chapter: { landing: string }) => chapter.landing === "project_luxembourg_population");
  const projectLabel = projects?.include_landing_in_list ? "Luxembourg Population" : projects?.name;
  const flowMapsGroup = catalog.chapters.flatMap((chapter: { groups?: { name: string; landing: string; include_landing_in_list?: boolean }[] }) =>
    chapter.groups ?? []).find((group: { landing: string }) => group.landing === "flow_maps");
  // A tools_navigation child label overrides the page and group names.
  const flowMapsChild = catalog.tools_navigation.flatMap((cluster: { children: { id: string; label: string }[] }) => cluster.children)
    .find((child: { id: string }) => child.id === "flow_maps")?.label;
  const flowMapsLabel = flowMapsChild ??
    (flowMapsGroup && !flowMapsGroup.include_landing_in_list ? flowMapsGroup.name : "Flow maps & Flowmap City");
  for (const [id, label] of [["smart_home_iot", smartHomeLabel], ["project_luxembourg_population", projectLabel],
    ["data_disciplines", "Overview"], ["flow_maps", flowMapsLabel]]) {
    const current = /<a [^>]*aria-current="page"[^>]*>([^<]*)<\/a>/.exec(renderAtlasNavigation(nav, id, empty))?.[1];
    if (decodeHtml(current ?? "") !== label) throw new Error(`${id} current label is "${current}", expected "${label}"`);
  }
  for (const [query, wanted] of [["Smart Home & IoT", "smart_home_iot"], ["Data Fundamentals", "data_fundamentals"],
    ["SQL", "sql-overview"], ["Responsive design", "responsive-design"], ["Device compatibility", "smart_home_iot-part-5"],
    ["Hugging Face", "hf_ecosystem"], ["History and pagination", "web_api_data_import-part-3"]]) {
    const hits = navigationRows(renderAtlasNavigation(nav, order[0], empty, normalizeAtlasSearch(query), search))
      .map((row) => row.key);
    if (new Set(hits).size !== hits.length) throw new Error(`Duplicate search results for "${query}": ${hits.join(", ")}`);
    if (!hits.includes(wanted)) throw new Error(`Search "${query}" must find ${wanted}: ${hits.join(", ")}`);
  }
  for (const id of order) {
    const labels = atlasBreadcrumb(nav, id).map((entry: { name: string }) => normal(entry.name));
    if (labels.some((label: string, position: number) => position && label === labels[position - 1])) {
      throw new Error(`Breadcrumb for ${id} repeats a label: ${labels.join(" / ")}`);
    }
  }
}

Deno.test("gallery data retains all plot examples and their owning pages", async () => {
  const source = await readCatalogue();
  const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const { catalog } = mergeAtlasDeltas(source, deltas);
  const pages = createStaticAtlasRenderer(catalog).pages;
  const gallery = galleryIndexPages(pages);
  const expected = pages.flatMap((page: { id: string; examples?: { section?: string; id: string }[] }) =>
    (page.examples ?? []).filter((example) => example.section === "plot").map((example) => [page.id, example.id]));
  const actual = gallery.flatMap((page) =>
    page.examples.map((example) => [page.id, example.id]));
  if (!expected.length || JSON.stringify(actual) !== JSON.stringify(expected) ||
      !gallery.some((page) => page.plot_gallery?.role === "gallery")) {
    throw new Error("Gallery data must preserve all catalogue plots, owners and configuration in order");
  }
});

Deno.test("Atlas display choices use example section technologies", async () => {
  const catalog = await readCatalogue();
  const technologies = exampleTechnologies(catalog.sections, createStaticAtlasRenderer(catalog).pages);
  if (technologies.includes("Publishing") || !technologies.includes("Shell")) {
    throw new Error(`Unexpected Atlas display technologies: ${technologies.join(", ")}`);
  }
});

Deno.test("Atlas search normalizes spelling and box-plot variants", () => {
  for (const [left, right] of [["Boxplot", "box plots"], ["modelling", "modeling"], ["colour", "color"],
    ["visualisation", "visualization"], ["neighbourhood", "neighborhood"]]) {
    if (normalizeAtlasSearch(left) !== normalizeAtlasSearch(right)) throw new Error(`Search mismatch: ${left}, ${right}`);
  }
});

Deno.test("Atlas directory link displays only the supplied release version", () => {
  const html = renderAtlasDirectoryLink(318);
  if (!html.includes('href="/atlas-topics.html"') || !html.includes('title="Data Atlas version 318"') ||
      !html.includes('aria-hidden="true">v318</span>') || renderAtlasDirectoryLink(undefined).includes("atlas-version")) {
    throw new Error("The release indicator must preserve the directory link and use the supplied version");
  }
  try {
    renderAtlasDirectoryLink("54");
    throw new Error("Invalid release metadata must fail");
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "Invalid atlas_version") throw error;
  }
});

Deno.test("Atlas titles open branches without collapsing them; arrows toggle them", async () => {
  const source = await Deno.readTextFile("atlas/atlas-page.js");
  const body = source.match(/tree\.addEventListener\("click", \(event\) => \{([\s\S]*?)\n\}\);/)?.[1];
  if (!body) throw new Error("Missing Atlas disclosure handler");
  const maps = () => ({ roots: new Map<string, boolean>(), chapters: new Map<string, boolean>(), groups: new Map<string, boolean>() });
  const navigationState = maps(), searchState = maps();
  const searchInput = { value: "" };
  const chapter = { dataset: { treeChapter: "engineering" }, open: true };
  const group = { dataset: { treeGroup: "databases" }, open: true };
  const root = { dataset: { treeRoot: "data_disciplines" }, open: true };
  const tree = { querySelectorAll: () => [root, chapter, group].filter((details) => details.open) };
  const click = new Function("tree", "searchInput", "searchState", "navigationState",
    `return (event) => {${body}\n};`)(tree, searchInput, searchState, navigationState);
  const event = (details: typeof chapter | typeof group | typeof root, link: boolean) => ({
    button: 0,
    target: { closest: (selector: string) => selector === "summary"
      ? { parentElement: details } : link ? {} : null },
  });

  click(event(group, true));
  if (!group.open || navigationState.roots.get("data_disciplines") !== true || navigationState.chapters.get("engineering") !== true ||
      navigationState.groups.get("databases") !== true) {
    throw new Error("Following an open title must preserve its open ancestors and group");
  }
  group.open = false;
  click(event(group, true));
  if (!group.open || navigationState.groups.get("databases") !== true) {
    throw new Error("Following a closed title must expand it");
  }
  group.open = false;
  click(event(group, false));
  if (navigationState.groups.get("databases") !== true) throw new Error("The arrow must expand the group");
  group.open = true;
  click(event(group, false));
  if (navigationState.groups.get("databases") !== false) throw new Error("The arrow must collapse the group");
  searchInput.value = "database";
  click(event(group, true));
  if (searchState.groups.get("databases") !== true || navigationState.groups.get("databases") !== true) {
    throw new Error("Title navigation from search must preserve expanded groups");
  }
});

Deno.test("Tools keeps its catalogue groups when disciplines are collapsed or searched", async () => {
  const data = {
    chapters: [{ id: "tools", name: "Tools", landing: "tools-overview", show_groups: true,
      navigation_group: "Tools and reference", groups: [{ name: "Python", landing: "python-overview" }] }],
    pages: [
      { id: "data_disciplines", name: "Data Disciplines" },
      { id: "tools-overview", name: "Tools", chapter: "tools" },
      { id: "python-overview", name: "Python", chapter: "tools", group: "python-overview" },
      { id: "python_basics", name: "Python Basics", chapter: "tools", group: "python-overview" },
    ],
  };
  for (const [query, state] of [
    ["", {}],
    ["", { chapters: new Map([["tools", false]]) }],
    ["python", { chapters: new Map([["tools", false]]) }],
  ] as const) {
    const html = renderAtlasNavigation(data, "unrelated", new Set(), query,
      { "python-overview": "python", python_basics: "python" }, state);
    if (!html.includes('data-nav-id="tools-overview"') ||
        !html.includes('<div class="atlas-tools-tree">') ||
        !html.includes('data-tree-group="python-overview"') ||
        !html.includes('data-nav-id="python_basics"')) {
      throw new Error("Tools and its matching catalogue groups must remain visible independently of discipline state");
    }
  }

  const source = await Deno.readTextFile("atlas/atlas-page.js");
  const body = source.match(/document\.querySelector\("#toggle"\)\.addEventListener\("click", \(\) => \{([\s\S]*?)\n\}\);/)?.[1];
  if (!body) throw new Error("Missing Atlas expand/collapse handler");
  const tools = { dataset: { treeChapter: "tools" }, open: true };
  const group = { dataset: { treeGroup: "python-overview" }, open: true };
  const tree = { querySelectorAll: () => [tools, group] };
  const state = { roots: new Map(), chapters: new Map(), groups: new Map() };
  const collapse = new Function("tree", "searchInput", "searchState", "navigationState",
    `let expanded = true; return () => {${body}\n};`)(tree, { value: "" }, state, state);
  collapse();
  if (!tools.open || group.open || state.groups.get("python-overview") !== false) {
    throw new Error("Collapse all must retain the Tools entry while closing its groups");
  }
});

Deno.test("topic search displays the authored title without changing navigation labels", () => {
  const data = {
    chapters: [{ id: "chapter", name: "Chapter", landing: "first", groups: [] }],
    pages: [
      { id: "first", name: "First", chapter: "chapter", display_title: "First display" },
      { id: "second", name: "Menu label", chapter: "chapter", display_title: "Authored & exact | title" },
    ],
  };
  const normal = renderAtlasNavigation(data, "first", new Set());
  const search = renderAtlasNavigation(data, "first", new Set(), "match", { second: "match" });
  if (!normal.includes(">Menu label</a>") || !search.includes(">Authored &amp; exact | title</a>")) {
    throw new Error("Search results must use the authored display title without changing the normal menu");
  }
});

Deno.test("Data Disciplines and Tools have aligned sidebar headings", async () => {
  const catalog = await readCatalogue();
  const renderer = createStaticAtlasRenderer(catalog);
  const navigation = {
    chapters: catalog.chapters.map((chapter: { groups?: unknown[] }) => ({ ...chapter, groups: chapter.groups ?? [] })),
    pages: renderer.pages.map((page: { id: string; name: string; c?: { id: string }; g?: { landing: string };
      gap?: { topics?: { id: string; title: string }[] }; study_topics?: { id: string; title: string }[] }) => ({
      id: page.id, name: page.name, chapter: page.c?.id, group: page.g?.landing, gap: Boolean(page.gap),
      fragments: [...(page.study_topics ?? []), ...(page.gap?.topics ?? [])],
    })),
  };
  const html = renderAtlasNavigation(navigation, "tools-overview", new Set());
  const root = html.indexOf('data-nav-id="data_disciplines"');
  const tools = html.indexOf('data-nav-id="tools-overview"');
  const finalDiscipline = html.lastIndexOf('<details data-tree-chapter="machine-learning"');
  if (root < 0 || finalDiscipline < root || tools < finalDiscipline ||
      !html.includes('>Shared methods</a></div>') ||
      !html.includes('data-nav-id="tools-overview"') ||
      html.includes('Tools and reference')) {
    throw new Error("The discipline groups and Tools must be separate, ordered sidebar roots: " + JSON.stringify({
      root, tools, finalDiscipline, sharedMethods: html.includes('>Shared methods</a></div>'),
      toolsAndReference: html.includes('Tools and reference'),
    }));
  }
  const toolsChapter = catalog.chapters.find((chapter: { id: string }) => chapter.id === "tools");
  for (const group of toolsChapter.groups) {
    const label = group.name.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    if (!html.includes(`data-nav-id="${group.landing}"`) || !html.includes(`>${label}</a>`)) {
      throw new Error(`Missing Tools group ${group.name}`);
    }
  }
});

Deno.test("project sidebar follows the catalogue project order after history", async () => {
  const catalog = await readCatalogue();
  const pages = createStaticAtlasRenderer(catalog).pages;
  const navigation = {
    project_order: catalog.project_order,
    chapters: catalog.chapters.map((chapter: { groups?: unknown[] }) => ({ ...chapter, groups: chapter.groups ?? [] })),
    pages: pages.map((page: { id: string; name: string; menu_title?: string; c?: { id: string }; g?: { landing: string };
      gap?: { topics?: { id: string; title: string }[] }; study_topics?: { id: string; title: string }[] }) => ({
      id: page.id, name: page.name, menu_title: page.menu_title, chapter: page.c?.id, group: page.g?.landing,
      gap: Boolean(page.gap), fragments: [...(page.study_topics ?? []), ...(page.gap?.topics ?? [])],
    })),
  };
  const html = renderAtlasNavigation(navigation, catalog.project_order[0], new Set());
  let position = html.indexOf('data-nav-id="history_of_data"');
  if (position < 0 || !html.includes(">Example Projects</a>")) throw new Error("Missing project navigation heading");
  for (const id of catalog.project_order) {
    const marker = `data-nav-id="${id}"`;
    const next = html.indexOf(marker);
    if (next <= position || html.indexOf(marker, next + marker.length) !== -1) {
      throw new Error(`Missing, duplicated or out-of-order project: ${id}`);
    }
    position = next;
  }
});

Deno.test("Atlas navigation gives v243 topics one home and groups the chapters", async () => {
  const catalog = await readCatalogue();
  const renderer = createStaticAtlasRenderer(catalog);
  const navigation = {
    chapters: catalog.chapters.map((chapter: { groups?: unknown[] }) => ({ ...chapter, groups: chapter.groups ?? [] })),
    pages: renderer.pages.map((page: { id: string; name: string; menu_title?: string; c?: { id: string }; g?: { landing: string };
      gap?: { topics?: { id: string; title: string }[] }; study_topics?: { id: string; title: string }[] }) => ({
      id: page.id, name: page.name, menu_title: page.menu_title, chapter: page.c?.id, group: page.g?.landing, gap: Boolean(page.gap),
      fragments: [...(page.study_topics ?? []), ...(page.gap?.topics ?? [])],
    })),
  };
  const html = renderAtlasNavigation(navigation, "time_series_forecasting", new Set());
  if (!html.includes('data-tree-chapter="time-series" open') ||
      !html.includes('data-tree-group="forecasting_methods" open') ||
      !html.includes('/data-atlas/time_series_forecasting/') ||
      html.includes('class="shortcuts"') || html.includes('Related lessons') ||
      html.includes('data-tree-chapter="data-analytics"') ||
      !html.includes('data-nav-id="data_analytics_introduction"') ||
      (html.match(/data-nav-id="exploratory_data_analysis"/g) ?? []).length !== 1 ||
      (html.match(/data-nav-id="time_series_visualization"/g) ?? []).length !== 1 ||
      !html.includes('href="/data-atlas/exploratory_data_analysis/" data-nav-id="exploratory_data_analysis"')) {
    throw new Error("Incorrect v243 chapter navigation, topic placement or section heading");
  }
  const breadcrumb = atlasBreadcrumb(navigation, "time_series_forecasting");
  if (!breadcrumb.some((item: { name: string }) => item.name === "Forecasting methods")) {
    throw new Error("The time-series breadcrumb must include its section");
  }
});

Deno.test("every catalogue Tools cluster child has one labelled sidebar home", async () => {
  const catalog = await readCatalogue();
  const renderer = createStaticAtlasRenderer(catalog);
  const navigation = {
    tools_navigation: catalog.tools_navigation ?? [],
    project_order: catalog.project_order ?? [],
    chapters: catalog.chapters.map((chapter: { groups?: unknown[] }) => ({ ...chapter, groups: chapter.groups ?? [] })),
    pages: renderer.pages.map((page: { id: string; name: string; menu_title?: string; c?: { id: string }; g?: { landing: string };
      gap?: { topics?: { id: string; title: string }[] }; study_topics?: { id: string; title: string }[] }) => ({
      id: page.id, name: page.name, menu_title: page.menu_title, chapter: page.c?.id, group: page.g?.landing, gap: Boolean(page.gap),
      fragments: [...(page.study_topics ?? []), ...(page.gap?.topics ?? [])],
    })),
  };
  const clusters: { landing: string; children: { id: string; label: string }[] }[] = catalog.tools_navigation ?? [];
  if (!clusters.length) throw new Error("The catalogue supplies no tools_navigation");
  const escapeLabel = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  for (const cluster of clusters) {
    const activeId = cluster.children.at(-1)!.id;
    const html = renderAtlasNavigation(navigation, activeId, new Set());
    if (!html.includes(`data-tree-group="tools-${cluster.landing}" open`)) {
      throw new Error(`Tools cluster ${cluster.landing} must open for ${activeId}`);
    }
    for (const child of cluster.children) {
      const links = [...html.matchAll(new RegExp(`data-nav-id="${child.id}"[^>]*>([^<]*)</a>`, "g"))];
      if (links.length !== 1 || links[0][1] !== escapeLabel(child.label)) {
        throw new Error(`Tools child ${cluster.landing}/${child.id} needs one link labelled "${child.label}": ${
          JSON.stringify(links.map((link) => link[1]))}`);
      }
    }
  }
});

Deno.test("page-based Tools clusters nest landing sections beneath the landing entry", () => {
  const navigation = {
    tools_navigation: [{ label: "Cluster", landing: "hub", children: [{ id: "hub", label: "Hub" }, { id: "leaf", label: "Leaf" }] }],
    chapters: [{ id: "tools", landing: "tools-overview", show_groups: true, groups: [{ landing: "hub", name: "Hub" }] }],
    pages: [
      { id: "tools-overview", name: "Tools", chapter: "tools" },
      { id: "hub", name: "Hub", chapter: "tools", group: "hub", sections: [{ anchor: "part", title: "Part" }] },
      { id: "leaf", name: "Leaf", chapter: "tools", group: "hub" },
    ],
  };
  const html = renderAtlasNavigation(navigation, "hub", new Set());
  const nested = html.match(/<details data-tree-group="hub" open><summary data-nav-level="3"><a[^>]*data-nav-id="hub"[^>]*>Hub<\/a><\/summary><a[^>]*data-nav-level="4"[^>]*href="\/data-atlas\/hub\/#part">Part<\/a><\/details>/);
  if (!nested || html.indexOf('data-nav-id="leaf"') < html.indexOf("#part")) {
    throw new Error(`Landing sections must be nested under the landing entry: ${html}`);
  }
});

Deno.test("Atlas display preferences update matching disclosures and remain saved", async () => {
  const source = await Deno.readTextFile("atlas/atlas-page.js");
  const body = source.match(/choices\.addEventListener\("change", \(event\) => \{([\s\S]*?)\n\}\);/)?.[1];
  if (!body) throw new Error("Missing Atlas display preference handler");
  const technologies = new Set(["SQL", "Python", "Git", "Tools", "External resources"]);
  const wanted = new Set(["Python"]);
  const storage = new Map<string, string>();
  const localStorage = { setItem: (key: string, value: string) => storage.set(key, value) };
  const disclosures = ["Tools", "External resources", "Tools", "Python"].map((tech) => ({
    dataset: { tech }, open: tech === "Python",
  }));
  const content = { scrollTop: 140, querySelectorAll: () => disclosures };
  const sections = new Map([[0, { offsetTop: 100, offsetHeight: 500 }]]);
  const change = new Function("technologies", "sections", "current", "content", "wanted", "localStorage",
    `return (event) => {${body}\n};`)(technologies, sections, 0, content, wanted, localStorage);

  change({ target: { value: "Tools", checked: true } });
  change({ target: { value: "External resources", checked: true } });
  if (disclosures.some((item) => !item.open) || content.scrollTop !== 140 ||
      JSON.parse(storage.get("dataAtlas.openExamples") ?? "[]").sort().join() !==
        ["External resources", "Python", "Tools"].sort().join()) {
    throw new Error("Selected display options must open matching sections and be saved");
  }
  change({ target: { value: "Tools", checked: false } });
  if (disclosures[0].open || disclosures[2].open || !disclosures[1].open || !disclosures[3].open ||
      JSON.parse(storage.get("dataAtlas.openExamples") ?? "[]").includes("Tools")) {
    throw new Error("Clearing Tools must close only Tools sections and update the saved selection");
  }
});

Deno.test("direct reader chooses orientation from the viewport and available width", async () => {
  const source = await Deno.readTextFile("atlas/atlas-page.js");
  const start = source.indexOf("function wantsPortrait() {");
  const end = source.indexOf("\nlet portraitLayout", start);
  if (start < 0 || end < 0) throw new Error("Missing automatic orientation logic");
  const wantsPortrait = new Function("viewer", "content", "getComputedStyle", "readerFontSize",
    `${source.slice(start, end)}\nreturn wantsPortrait();`);
  const choose = (view: number[], pane: number[], fontSize = "16px") => wantsPortrait(
    { clientWidth: view[0], clientHeight: view[1] },
    { clientWidth: pane[0], clientHeight: pane[1] },
    () => ({ fontSize }), {},
  );
  if (choose([760, 492], [745, 398]) || choose([760, 692], [745, 598]) ||
      !choose([390, 750], [375, 650]) || !choose([700, 400], [685, 300]) ||
      choose([1200, 1000], [910, 972]) || choose([2680, 1482], [1277, 1443]) ||
      !choose([700, 1000], [685, 972]) || choose([760, 492], [0, 0])) {
    throw new Error("Automatic orientation must use the viewport aspect ratio and 45rem pane-width rule");
  }
});

Deno.test("direct reader reserves graphic space and preserves wide panels", async () => {
  const source = await Deno.readTextFile("atlas/atlas-page.js");
  const start = source.indexOf("function updateArt(");
  const end = source.indexOf("\nfunction decorateTopic(", start);
  if (start < 0 || end < 0) throw new Error("Missing graphic update logic");
  const topic = { id: "example", path: "example.svg", width: 1600, height: 800, wide: [] as number[][] };
  const figure = { style: { aspectRatio: "" }, innerHTML: "" };
  const updateArt = new Function("topics", "portraitLayout", "art",
    `${source.slice(start, end)}\nreturn updateArt;`)([topic], false, () => "graphic");
  const section = { querySelector: () => figure };
  updateArt(0, section);
  if (figure.style.aspectRatio !== "1600 / 800") throw new Error("Graphic space was not reserved before loading");
  topic.wide = [[0, 100, 800]];
  updateArt(0, section);
  if (figure.style.aspectRatio) throw new Error("Wide graphic panels must determine their own height");
});

Deno.test("orientation changes preserve the last reading position across reflow", async () => {
  const source = await Deno.readTextFile("atlas/atlas-page.js");
  const start = source.indexOf("function rotateLayout()");
  const end = source.indexOf("\nasync function initializeTopic(", start);
  if (start < 0 || end < 0) throw new Error("Missing orientation update logic");
  let figureTop = 100;
  const figure = { offsetHeight: 1000, getBoundingClientRect: () => ({ top: figureTop }) };
  const section = { offsetTop: 2000, querySelector: () => figure, getBoundingClientRect: () => ({ top: 0, height: 2500 }) };
  const content = { clientWidth: 1000, clientHeight: 500, scrollTop: 800, dataset: { layout: "" } };
  const sections = new Map([[0, section]]);
  const sectionHeights = new WeakMap();
  const position = { index: 0, offset: 200, height: 1000, top: 100 };
  const updateArt = () => { figureTop = 80; figure.offsetHeight = 2000; };
  const rotate = new Function("content", "wantsPortrait", "sections", "sectionHeights", "readingPosition", "updateArt", "rememberPosition",
    `let current = 0, portraitLayout = false;\n${source.slice(start, end)}\nreturn rotateLayout;`)(
      content, () => true, sections, sectionHeights, position, updateArt, () => {},
    );
  rotate();
  if (content.scrollTop !== 2280 || content.dataset.layout !== "portrait") {
    throw new Error("Reflow changed the reader's relative position in the graphic");
  }
  if (sectionHeights.get(section) !== 2500) {
    throw new Error("Reflow did not update the recorded section height");
  }
});

Deno.test("cookie preferences appear only at the end of the Atlas", async () => {
  const source = await Deno.readTextFile("atlas/atlas-page.js");
  const start = source.indexOf("function refreshBoundaries()");
  const end = source.indexOf("\nasync function getSection(", start);
  if (start < 0 || end < 0) throw new Error("Missing Atlas boundary logic");
  const footer = { hidden: false };
  const destinations: string[] = [];
  const body = { append: () => { destinations.push("body"); } };
  const endSection = { append: () => { destinations.push("last topic"); } };
  const controls = new Function("boundary", "before", "after", "topics", "cookieFooter", "sections", "document",
    `let first = 0, last = 0;\n${source.slice(start, end)}
    return { refreshBoundaries, setLast: (value) => { last = value; } };`)(
      () => {}, {}, {}, [{}, {}, {}], footer, new Map([[2, endSection]]), { body },
    );
  controls.refreshBoundaries();
  if (!footer.hidden || destinations.at(-1) !== "body") throw new Error("Cookie preferences appeared before the end");
  controls.setLast(2);
  controls.refreshBoundaries();
  if (footer.hidden || destinations.at(-1) !== "last topic") throw new Error("Cookie preferences are missing at the end");
  controls.setLast(0);
  controls.refreshBoundaries();
  if (!footer.hidden || destinations.at(-1) !== "body") throw new Error("Cookie preferences remained visible after leaving the end");
});

Deno.test("prototype contains five direct, unpublished static topic pages", async () => {
  const root = await Deno.makeTempDir({ prefix: "atlas-prototype-" });
  try {
    const command = new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-read", "--allow-write", new URL("./build-atlas-pages.ts", import.meta.url).href, root],
      stdout: "piped",
      stderr: "piped",
    });
    const result = await command.output();
    if (!result.success) throw new Error(new TextDecoder().decode(result.stderr));
    const source = await readCatalogue();
    const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
    const { catalog } = mergeAtlasDeltas(source, deltas);
    catalog.url = `http://127.0.0.1:18766/${CATALOGUE_PATH}`;
    const renderer = createStaticAtlasRenderer(catalog);
    const topics = renderer.pages.slice(0, 5);
    const firstHtml = await Deno.readTextFile(`${root}/${topics[0].id}/index.html`);
    const readerCss = await Deno.readTextFile(`${root}/atlas-page-reader.css`);
    const integrationCss = (await Deno.readTextFile("atlas/runtime/atlas-integration.css"))
      .replace(/^ *@import url\("atlas-share\.css"\);\s*/m, "");
    if (!readerCss.includes(integrationCss) || !firstHtml.includes("data-atlas-page quarto-light") ||
        !firstHtml.includes('href="/assets/atlas-page.css?v=') ||
        !firstHtml.includes('href="/assets/atlas-example-styles.css?v=') ||
        !firstHtml.includes("data-atlas-example-styles")) {
      throw new Error("The prototype must use the existing Atlas layout without Quarto's margin-grid placement");
    }
    if (!firstHtml.includes('<span id="atlas-display-label" class="atlas-display-label">Display</span>') ||
        !firstHtml.includes('id="prefs" role="group" aria-labelledby="atlas-display-label"') ||
        !firstHtml.includes('value="Tools"> Tools</label>') ||
        !firstHtml.includes('value="External resources" aria-label="Resources"> Resources</label>') ||
        firstHtml.includes('value="Publishing"> Publishing</label>') ||
        !firstHtml.includes('value="JavaScript"> JS</label>') ||
        !firstHtml.includes('value="Shell"> Shell</label>')) {
      throw new Error("The Atlas display controls must use the current section technologies");
    }
    const sharedScript = await Deno.readTextFile(`${root}/atlas-page.js`);
    const sharedJson = sharedScript.match(/const sharedData = (.*);/)?.[1];
    if (!sharedJson) throw new Error("Missing shared Atlas navigation data");
    const shared = JSON.parse(sharedJson);
    const nav = shared.navigation;
    assertCatalogueNavigation(nav, catalog, JSON.parse(await Deno.readTextFile(`${root}/search.json`)));
    const expectedPlots = renderer.pages.flatMap((page: { examples?: { section?: string; id: string }[] }) =>
      (page.examples ?? []).filter((example) => example.section === "plot").map((example) => example.id));
    const builtPlots = shared.galleryPages.flatMap((page: { examples: { id: string }[] }) =>
      page.examples.map((example) => example.id));
    if (JSON.stringify(builtPlots) !== JSON.stringify(expectedPlots) ||
        !shared.galleryPages.some((page: { plot_gallery?: { role?: string } }) => page.plot_gallery?.role === "gallery")) {
      throw new Error("The shared gallery data must contain the catalogue's plots and gallery configuration in order");
    }
    if (shared.topics.length !== topics.length || shared.config.topicBase !== "/__atlas-prototype/" ||
        !/^[a-f0-9]{16}$/.test(shared.config.assetVersion) ||
        !firstHtml.includes(`atlas-page.js?v=${shared.config.assetVersion}`) ||
        !firstHtml.includes(`atlas-page-reader.css?v=${shared.config.assetVersion}`) ||
        !sharedScript.includes(`atlas-art.js?v=${shared.config.assetVersion}`) ||
        !firstHtml.includes('<script src="/assets/site-navigation.js"></script>') ||
        /id="(?:prototype-topics|prototype-names|prototype-navigation|atlas-page-config)"/.test(firstHtml)) {
      throw new Error("Shared Atlas data and navigation must be loaded from cacheable scripts");
    }
    const ids = new Set([...firstHtml.matchAll(/data-nav-id="([^"]+)"/g)].map((match) => match[1]));
    if (renderer.pages.some((page: { id: string }) => !ids.has(page.id))) {
      throw new Error("Catalogue topics are missing from the prototype navigation");
    }
    const activeGroup = (state = {}) => renderAtlasNavigation(nav, "distribution_shape", new Set(), "", {}, state)
      .match(/<details data-tree-group="descriptive_statistics_intro"[^>]*>/)?.[0] ?? "";
    if (!/\bopen\b/.test(activeGroup()) ||
        /\bopen\b/.test(activeGroup({ groups: new Map([["descriptive_statistics_intro", false]]) }))) {
      throw new Error("The active Statistics group must open by default while respecting an explicit collapse");
    }
    for (const page of nav.pages) {
      const crumb = atlasBreadcrumb(nav, page.id);
      if (page.chapter === "tools" ? crumb[0].id !== "tools-overview" : crumb[0].id !== "data_disciplines") {
        throw new Error(`Incorrect breadcrumb root for ${page.id}`);
      }
    }
    const search = JSON.parse(await Deno.readTextFile(`${root}/search.json`));
    const explained = topics.find((topic: { explanation?: { summary?: string } }) => topic.explanation?.summary);
    if (!explained || !search[explained.id].includes(normalizeAtlasSearch(explained.explanation.summary))) {
      throw new Error("Catalogue explanation is missing from topic search");
    }
    const matches = renderAtlasNavigation(nav, topics[0].id, new Set(topics.map((topic: { id: string }) => topic.id)),
      "experimental design", search);
    if (!matches.includes('data-nav-id="experimental_design"') ||
        (!search.business_question_to_decision.includes("experimental design") &&
          matches.includes('data-nav-id="business_question_to_decision"'))) {
      throw new Error("Catalogue search did not filter the navigation");
    }
    const python = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-example-results.json"));
    const sql = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-sql-results.json")).examples;
    for (const topic of topics) {
      const html = await Deno.readTextFile(`${root}/${topic.id}/index.html`);
      const data = JSON.parse(await Deno.readTextFile(`${root}/data/${topic.id}.json`));
      const fragment = data.fragment;
      if (fragment !== renderer.render(topic.id) || !html.includes(fragment) ||
          !html.includes('name="robots" content="noindex,nofollow"') ||
          !html.includes(`rel="canonical" href="https://www.data-science.lu/data-atlas/${topic.id}/"`) ||
          !html.includes('property="og:title"') || !html.includes('type="application/ld+json"') ||
          /<iframe\b|http-equiv="refresh"|<script\b[^>]*\bsrc=["'][^"']*infographics\.json/i.test(html) ||
          data.examples.length !== (topic.examples ?? []).length) {
        throw new Error(`Prototype page is not a direct static topic: ${topic.id}; ` +
          `fragment=${fragment === renderer.render(topic.id)} embedded=${html.includes(fragment)} ` +
          `forbidden=${html.match(/<iframe\b|http-equiv="refresh"|<script\b[^>]*\bsrc=["'][^"']*infographics\.json/i)?.[0] ?? "none"}`);
      }
      const keys = new Set<string>((renderer.pages.find((page: { id: string }) => page.id === topic.id).examples ?? [])
        .map((example: { site: { resultKey: string } }) => example.site.resultKey));
      for (const [actual, source] of [[data.python, python], [data.sql, sql]]) {
        const expected = Object.fromEntries([...keys].filter((key) => Object.hasOwn(source, key))
          .map((key) => [key, source[key]]));
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
          throw new Error(`Incorrect per-topic example results for ${topic.id}`);
        }
      }
    }
    const next = renderer.pages[5];
    try {
      await Deno.stat(`${root}/${next.id}/index.html`);
      throw new Error("The prototype must contain only five topic pages");
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});

Deno.test("prototype generator refuses output inside the repository", async () => {
  const command = new Deno.Command(Deno.execPath(), {
    args: ["run", "--allow-read", "--allow-write", new URL("./build-atlas-pages.ts", import.meta.url).href,
      Deno.cwd() + (Deno.build.os === "windows" ? "\\_site\\__atlas-prototype" : "/_site/__atlas-prototype")],
    stdout: "piped",
    stderr: "piped",
  });
  const result = await command.output();
  if (result.success || !new TextDecoder().decode(result.stderr).includes("outside the repository")) {
    throw new Error("Prototype generation must not write into the repository");
  }
});

Deno.test("production publishes every topic as an indexable direct Atlas page", async () => {
    const root = await Deno.makeTempDir({ prefix: "atlas-publication-" });
    try {
      const catalog = await readCatalogue();
      const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
      const merged = mergeAtlasDeltas(catalog, deltas).catalog;
      merged.url = CATALOGUE_PUBLIC_URL;
      const renderer = createStaticAtlasRenderer(merged);
      await Deno.mkdir(`${root}/data-atlas`, { recursive: true });
      await Deno.copyFile("_site/data-atlas/index.html", `${root}/data-atlas/index.html`);
      const previousHome = await Deno.readTextFile(`${root}/data-atlas/index.html`);
      await Deno.writeTextFile(`${root}/data-atlas/index.html`, previousHome.replace("</head>",
        '<script>const alias=({} )[decodeURIComponent(location.hash.slice(1))];if(alias)location.replace("/data-atlas/"+alias+"/"+location.search+location.hash);</script>' +
        '<link rel="stylesheet" href="/assets/atlas-pages/atlas-page-reader.css?v=old">' +
        '<link rel="stylesheet" href="/assets/atlas-page.css?v=old"></head>'));
      for (const topic of renderer.pages) {
        await Deno.mkdir(`${root}/data-atlas/${topic.id}`, { recursive: true });
        await Deno.copyFile(`_site/data-atlas/${topic.id}/index.html`, `${root}/data-atlas/${topic.id}/index.html`);
      }
      await buildAtlasPages(`${root}/assets/atlas-pages`, true);
      for (const topic of renderer.pages) {
        const html = await Deno.readTextFile(`${root}/data-atlas/${topic.id}/index.html`);
        const data = JSON.parse(await Deno.readTextFile(`${root}/assets/atlas-pages/data/${topic.id}.json`));
        const heading = topic.heading.title.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
        if (!html.includes(data.fragment) || !html.includes(`data-atlas-topic="${topic.id}"`) ||
            !data.fragment.includes(`<h1>${heading}</h1>`) ||
            !html.includes(`<title>${topic.seo.title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")}</title>`) ||
            data.topic.seo.h1 !== topic.seo.h1 || data.topic.share.url !== topic.share.url ||
            !html.includes(`rel="canonical" href="https://www.data-science.lu/data-atlas/${topic.id}/"`) ||
            !html.includes('cookie-consent="tracking"') || !html.includes('cookie-consent="targeting"') ||
            !html.includes('id="open_preferences_center"') || !html.includes('id="quarto-search-results"') ||
            /id="(?:save|png)"/.test(html) ||
            /http-equiv="refresh"|name="robots" content="noindex/i.test(html) ||
            data.topic.id !== topic.id || !Array.isArray(data.topic.example_boxes) ||
            JSON.stringify(data.topic.example_boxes) !== JSON.stringify(topic.example_boxes ?? []) ||
            !Array.isArray(data.examples)) {
          throw new Error(`Invalid direct Atlas page: ${topic.id}`);
        }
        if ((html.match(/<script>const alias=/g) ?? []).length !== 1 ||
            (html.match(/href="\/assets\/atlas-pages\/atlas-page-reader\.css\?/g) ?? []).length !== 1 ||
            (html.match(/href="\/assets\/atlas-page\.css\?/g) ?? []).length !== 1) {
          throw new Error(`Repeated publication duplicated generated assets: ${topic.id}`);
        }
      }
      const home = await Deno.readTextFile(`${root}/data-atlas/index.html`);
      if (!home.includes('rel="canonical" href="https://www.data-science.lu/data-atlas/"') ||
          !home.includes('data-atlas-topic="data_fundamentals"') || /<iframe\b|http-equiv="refresh"/i.test(home)) {
        throw new Error("The Atlas introduction must use the direct reader and retain its canonical URL");
      }
    } finally {
      await Deno.remove(root, { recursive: true });
    }
});
