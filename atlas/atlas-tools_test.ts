import { enableToolFilters, toolItems, toolTable } from "./runtime/atlas-tools.js";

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
      !catalog.tool_directory.local_columns.every((column: string) => local.includes(`data-label="${escape(column)}"`))) {
    throw new Error("Tool directory is missing entries, alphabetical order, or topic links");
  }
  const unsafe = { ...topic, tools: { intro: "<intro>", items: [{ tool_id: "excel", application: "<task>" }] } };
  const escaped = toolTable(catalog, pages, unsafe, false, topicLink);
  if (!escaped.includes("&lt;intro&gt;") || !escaped.includes("&lt;task&gt;")) {
    throw new Error("Tool table must escape catalogue text");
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
