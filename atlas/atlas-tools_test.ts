import { enableToolFilters, toolItems, toolTable } from "./runtime/atlas-tools.js";
import { createStaticAtlasRenderer } from "./atlas-static-render.js";

const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
const pages = [
  ...catalog.root_pages,
  ...catalog.chapters.flatMap((chapter: {
    id: string; name: string; landing_page: object; infographics?: object[];
    groups?: { landing_page: object; infographics: object[]; further?: object }[];
    other_tools?: object; further?: object;
  }) => [
    chapter.landing_page,
    ...(chapter.groups
      ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics, group.further].filter(Boolean))
      : chapter.infographics ?? []),
    chapter.other_tools ?? chapter.further,
  ].filter(Boolean).map((page) => ({ ...page, c: chapter }))),
];
const topicLink = (page: { id: string; name: string }) => `<a href="#${page.id}">${page.name}</a>`;
const routedTopicLink = (page: { share: { url_path: string } }, label: string, fragment?: string, className?: string) =>
  `<a${className ? ` class="${className}"` : ""} href="${page.share.url_path}${fragment ? `#${fragment}` : ""}">${label}</a>`;

Deno.test("tool tables use catalogue order, applications and directory references", () => {
  const topic = pages.find((page: { id: string }) => page.id === "data_analytics_introduction");
  const items = toolItems(catalog, topic);
  const local = toolTable(catalog, pages, topic, false, topicLink);
  const localNames = [...local.matchAll(/<th scope="row" data-label="[^"]*"><a [^>]+>(.*?)<\/a>/g)].map((match) => match[1]);
  const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  if (!items.length || !local.includes(topic.tools.intro) ||
      !items.every((item: { name: string; application: string; licence: string }) =>
        local.includes(escape(item.application)) && local.includes(escape(item.licence))) ||
      localNames.join("\0") !== items.map((item: { name: string }) => escape(item.name)).join("\0")) {
    throw new Error("Local tool table does not match the topic's ordered recommendations");
  }
  const directory = toolTable(catalog, pages, pages.find((page: { id: string }) => page.id === "other-tools"), true, topicLink);
  const names = Object.values<{ name: string }>(catalog.tool_catalogue).map((tool) => tool.name)
    .sort((a, b) => a.localeCompare(b, "en")).map((name) =>
      name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"));
  const renderedNames = [...directory.matchAll(/<th scope="row" data-label="[^"]*"><a [^>]+>(.*?)<\/a>/g)].map((match) => match[1]);
  if (renderedNames.join("\0") !== names.join("\0") ||
      !directory.includes('href="#data_analytics_introduction"') ||
      !directory.includes('data-field="query"') || !directory.includes('data-field="provider"') ||
      !catalog.tool_directory.columns.every((column: string) => directory.includes(`data-label="${escape(column)}"`)) ||
      !(topic.tools.columns || catalog.tool_directory.local_columns).every((column: string) => local.includes(`data-label="${escape(column)}"`))) {
    throw new Error("Tool directory is missing entries, alphabetical order, or topic links");
  }
  const unsafe = { ...topic, tools: { intro: "<intro>", items: [{ tool_id: "excel", application: "<task>" }] } };
  const escaped = toolTable(catalog, pages, unsafe, false, topicLink);
  if (!escaped.includes("&lt;intro&gt;") || !escaped.includes("&lt;task&gt;")) {
    throw new Error("Tool table must escape catalogue text");
  }
});

Deno.test("local tool tables retain feature names, groups and application guidance", () => {
  const topic = pages.find((page: { id: string }) => page.id === "generalization_optimization");
  const html = toolTable(catalog, pages, topic, false, routedTopicLink);
  for (const item of topic.tools.items) {
    if (!html.includes(item.display_name) || !html.includes(item.choose_when)) {
      throw new Error(`Missing feature name or guidance: ${item.tool_id}`);
    }
  }
  if (!html.includes('class="toolGroup"') || !html.includes(topic.tools.columns[2])) {
    throw new Error("Missing catalogue group or application column");
  }
  const noGuidance = { ...topic, tools: { ...topic.tools,
    items: topic.tools.items.map((item: object) => ({ ...item, choose_when: undefined })) } };
  if (toolTable(catalog, pages, noGuidance, false, routedTopicLink).includes(`data-label="${topic.tools.columns[2]}"`)) {
    throw new Error("An empty application column must be omitted");
  }
});

Deno.test("standalone tool introductions remain visible without a table", () => {
  const renderer = createStaticAtlasRenderer({
    ...catalog, url: "https://www.data-science.lu/assets/data_atlas/infographics.json",
  });
  const topic = pages.find((page: { id: string }) => page.id === "pipelines_overview");
  const html = renderer.render(topic.id);
  for (const text of Object.values<string>(topic.tool_introductions)) {
    if (!html.includes(text) && !html.includes(text.slice(text.indexOf(" ") + 1))) {
      throw new Error(`Missing tool introduction: ${text}`);
    }
  }
});

Deno.test("tool links resolve catalogue lessons and routed Further Reading subjects", () => {
  const topic = pages.find((page: { id: string }) => page.id === "publishing-overview");
  const local = toolTable(catalog, pages, topic, false, routedTopicLink);
  const subject = pages.find((page: { id: string }) => page.id === "publishing-further").gap.topics[0];
  const tutorialUrl = `/data-atlas/publishing-further/#${subject.id}`;
  const tutorial = `<br><a class="tutorialLink" href="${tutorialUrl}">(check our Tutorial)</a>`;
  if (!local.includes('href="https://quarto.org/" target="_blank" rel="noopener noreferrer">Quarto</a>') ||
      !local.includes('href="/data-atlas/scientific_publishing/"')) {
    throw new Error("Publishing tools must retain their catalogue lesson links");
  }
  const withTutorial = { ...topic, tools: { ...topic.tools, items: topic.tools.items.map((item: { tool_id: string }) =>
    item.tool_id === "quarto" ? { ...item, tutorial_id: subject.id } : item) } };
  if (!toolTable(catalog, pages, withTutorial, false, routedTopicLink).includes(tutorial)) {
    throw new Error("A configured supplementary tutorial must link to its parent and fragment");
  }
  const directory = toolTable(catalog, pages, pages.find((page: { id: string }) => page.id === "other-tools"),
    true, routedTopicLink);
  if (!directory.includes('href="/data-atlas/publishing-overview/"')) {
    throw new Error("The tool directory must link each tool and tutorial");
  }
  const rendered = createStaticAtlasRenderer({
    ...catalog, url: "https://www.data-science.lu/assets/data_atlas/infographics.json",
  }).render("publishing-overview");
  if (!rendered.includes('href="/data-atlas/scientific_publishing/"')) {
    throw new Error("Static Atlas pages must resolve the catalogue lesson to its canonical route");
  }
});

Deno.test("tool references stay in local tables and the central directory", () => {
  const fixture = {
    ...catalog,
    tool_catalogue: {
      alpha: { name: "Alpha", url: "https://example.com/product", group: "OpenSource",
        licence: "MIT", introduction: "A tool", reference_url: "https://example.com/reference",
        readings: [{ name: "Guide", url: "https://example.com/guide" }] },
    },
  };
  const subject = { id: "lesson", name: "Lesson", tools: { intro: "Tools", items: [{
    tool_id: "alpha", application: "Explore", feature_url: "https://example.com/feature", feature_name: "Feature",
  }] } };
  const article = { id: "article", title: "Article", tools: { intro: "Tools", items: [{
    tool_id: "alpha", feature_url: "https://example.com/article-feature", feature_name: "Article feature",
  }] } };
  const all = [{ ...subject, gap: { topics: [article] } }];
  const local = toolTable(fixture, all, subject, false, topicLink);
  const directory = toolTable(fixture, all, { id: "other-tools" }, true, topicLink);
  for (const url of ["https://example.com/product", "https://example.com/reference",
    "https://example.com/guide", "https://example.com/feature"]) {
    if (!local.includes(`href="${url}"`) || !directory.includes(`href="${url}"`)) {
      throw new Error(`Missing tool reference ${url}`);
    }
  }
  if (!local.includes("MIT") || !directory.includes('href="https://example.com/article-feature"')) {
    throw new Error("Tool licences and Further Reading references must remain available");
  }
});

Deno.test("tool tutorials respect overrides, direct pages and the current subject", () => {
  const parent = pages.find((page: { id: string }) => page.id === "publishing-further");
  const subject = parent.gap.topics[0];
  const makeTopic = (id: string, tutorial_id?: string) => ({
    ...subject, id, tools: { intro: "Tools", items: [{ tool_id: "quarto", application: "Publish", tutorial_id }] },
  });
  const render = (id: string, tutorialId?: string) =>
    toolTable(catalog, pages, makeTopic(id, tutorialId), false, routedTopicLink);
  if (render(subject.id, subject.id).includes(`href="/data-atlas/publishing-further/#${subject.id}"`) ||
      render("different-subject", "publishing-overview").indexOf(
        '<br><a class="tutorialLink" href="/data-atlas/publishing-overview/">(check our Tutorial)</a>',
      ) < 0 ||
      render("publishing-overview", "publishing-overview").includes('href="/data-atlas/publishing-overview/"')) {
    throw new Error("Tutorial overrides must resolve to another topic and suppress self-links");
  }
});

Deno.test("tool lessons retain their catalogue anchor", () => {
  const topic = {
    ...pages.find((page: { id: string }) => page.id === "browser_analytics"),
    tools: { intro: "Tools", items: ["graphic-walker", "perspective", "huey"]
      .map((tool_id) => ({ tool_id, application: "Explore" })) },
  };
  const html = toolTable(catalog, pages, topic, false, routedTopicLink);
  for (const anchor of ["bi-graphic-walker", "bi-perspective", "bi-huey"]) {
    if (!html.includes(`href="/data-atlas/self_service_bi/#${anchor}"`)) {
      throw new Error(`Missing tool lesson anchor ${anchor}`);
    }
  }
});

Deno.test("tool filters search, combine, reset, and report empty results", () => {
  const handlers: Record<string, (event: object) => void> = {};
  const root = { addEventListener: (type: string, handler: (event: object) => void) => { handlers[type] = handler; } };
  const query = { value: "" }, licence = { value: "" }, section = { value: "" }, provider = { value: "" };
  const output = { textContent: "" }, empty = { hidden: true };
  const rows = [
    { dataset: { licence: "OpenSource", section: "stat data-science", provider: "AWS" }, textContent: "Alpha statistical modelling", hidden: false },
    { dataset: { licence: "Commercial", section: "stat", provider: "Microsoft" }, textContent: "Beta reporting", hidden: false },
    { dataset: { licence: "OpenSource", section: "tools", provider: "AWS" }, textContent: "Gamma reporting", hidden: false },
  ];
  const directory = { querySelectorAll: () => rows, querySelector: () => empty };
  const bar = {
    querySelector: (selector: string) => ({
      '[data-field="query"]': query,
      '[data-field="licence"]': licence,
      '[data-field="section"]': section,
      '[data-field="provider"]': provider,
      output,
    })[selector],
    closest: () => directory,
  };
  const event = (type: string) => ({
    type, target: { closest: () => bar, matches: () => type === "click" },
  });

  enableToolFilters(root);
  licence.value = "OpenSource"; section.value = "stat"; provider.value = "AWS";
  query.value = "  STATISTICAL  "; handlers.input(event("input"));
  if (rows.map((row) => row.hidden).join() !== "false,true,true" || output.textContent !== "1 of 3" || !empty.hidden) {
    throw new Error("Combined search and filters did not select the expected tool");
  }
  query.value = "reporting"; handlers.input(event("input"));
  if (String(output.textContent) !== "0 of 3" || empty.hidden) throw new Error("Empty filter result was not reported");
  section.value = "tools"; handlers.change(event("change"));
  if (rows.map((row) => row.hidden).join() !== "true,true,false" || String(output.textContent) !== "1 of 3") {
    throw new Error("Changing the section must reapply the text and provider filters");
  }
  handlers.click(event("click"));
  if (query.value || licence.value || section.value || provider.value || rows.some((row) => row.hidden) ||
      String(output.textContent) !== "3 of 3" || !empty.hidden) {
    throw new Error("Reset did not restore all tools");
  }
});

Deno.test("tool tables show filters only for ten or more entries", () => {
  const topic = pages.find((page: { id: string }) => page.id === "data_analytics_introduction");
  const ids = Object.keys(catalog.tool_catalogue);
  for (const count of [9, 10]) {
    const items = ids.slice(0, count).map((tool_id) => ({ tool_id, application: "Example" }));
    const local = toolTable(catalog, pages, { ...topic, tools: { ...topic.tools, items } }, false, topicLink);
    const limitedCatalog = { ...catalog, tool_catalogue: Object.fromEntries(ids.slice(0, count).map((id) => [id, catalog.tool_catalogue[id]])) };
    const directory = toolTable(limitedCatalog, pages, topic, true, topicLink);
    for (const html of [local, directory]) {
      if ((html.match(/<tr data-licence=/g) ?? []).length !== count ||
          html.includes('class="toolFilters"') !== (count >= 10) ||
          html.includes('data-field="query"') !== (count >= 10) ||
          html.includes('class="noTools"') !== (count >= 10)) {
        throw new Error(`Incorrect filters or rows for a ${count}-tool table`);
      }
    }
  }
});

Deno.test("Atlas search finds recommended tools and the directory", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-reader.html");
  const source = reader.match(/function matchesTopic\(v,q\)\{[\s\S]*?\n\}/)?.[0];
  if (!source) throw new Error("Missing Atlas search");
  const matches = new Function("catalog", "toolItems", `${source}; return matchesTopic;`)(catalog, toolItems);
  const topic = pages.find((page: { id: string }) => page.id === "data_analytics_introduction");
  const directory = pages.find((page: { id: string }) => page.id === catalog.tool_directory.subject);
  if (!matches(topic, "microsoft excel") || !matches(directory, "microsoft excel") ||
      matches(topic, "nonexistent tool name")) {
    throw new Error("Tool names are not searchable on their topic and directory");
  }
});
