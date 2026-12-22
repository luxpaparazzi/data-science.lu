import { createAtlasRenderParts } from "./runtime/atlas-render-parts.js";

Deno.test("Atlas architecture fields render responsive graphics, summaries and examples", () => {
  const catalog = {
    url: "https://example.test/assets/data_atlas/infographics.json",
    tool_directory: { subject: "other-tools" },
    tool_catalogue: { fake: { name: "Fake", url: "https://example.test/fake" } },
    sections: [{ id: "tools", label: "Tools" }, { id: "resources", label: "External resources" }],
  };
  const topic = {
    id: "browser_analytics",
    name: "Browser analytics",
    heading: { title: "Browser analytics", subtitles: [] },
    c: { name: "Publishing" },
    related: [],
    tools: { intro: "", items: [{ tool_id: "fake", application: "Test" }] },
    architecture: {
      title: "Run analytical SQL in the browser",
      summary: "The browser worker queries a snapshot.",
      rows: [["Parquet snapshot", "DuckDB worker", "SQL measures"]],
      path: "Demo-Luxembourg-Population/diagrams/query-in-browser.svg",
      vertical: "Demo-Luxembourg-Population/diagrams/query-in-browser-vertical.svg",
      example: "Demo-Luxembourg-Population/index.html#explore",
    },
  };
  const link = (page: { id: string; name: string }) => `<a href="#${page.id}">${page.name}</a>`;
  const render = createAtlasRenderParts({
    catalog, all: [topic], wanted: new Set(), link, formatted: () => "",
    toolTable: () => "<details><summary>Tools</summary></details>", art: () => "", edition: (value: unknown) => value,
    experimentMarkup: () => "",
  });
  const { html } = render.renderTopic(topic, 0);
  if (!html.includes("Run analytical SQL in the browser") ||
      !html.includes("The browser worker queries a snapshot.") ||
      !html.includes('media="(max-width:600px)"') ||
      !html.includes("query-in-browser-vertical.svg") ||
      !html.includes("DuckDB worker") ||
      !html.includes("Demo-Luxembourg-Population/index.html#explore")) {
    throw new Error("Architecture is missing a required field or responsive asset");
  }
  if (html.indexOf("architecture") > html.indexOf("Tools")) {
    throw new Error("Architecture must render before Tools");
  }
});

Deno.test("Luxembourg project files render with working asset URLs", () => {
  const catalog = {
    url: "https://example.test/assets/data_atlas/infographics.json",
    tool_directory: { subject: "other-tools" },
    tool_catalogue: {},
    sections: [{ id: "tools", label: "Tools" }, { id: "resources", label: "External resources" }],
  };
  const topic = {
    id: "data_analytics_lifecycle",
    name: "Lifecycle",
    heading: { title: "Lifecycle", subtitles: [] },
    c: { name: "Data Analytics" },
    related: [],
    project_files: {
      title: "Open Data to Decision Making",
      files: [
        { name: "Luxembourg Population · Demo", path: "Demo-Luxembourg-Population/index.html" },
        { name: "Explore the map", path: "Demo-Luxembourg-Population/explore.html" },
      ],
    },
  };
  const render = createAtlasRenderParts({
    catalog, all: [topic], wanted: new Set(),
    link: (page: { name: string }) => `<a>${page.name}</a>`, formatted: () => "",
    toolTable: () => "", art: () => "", edition: (value: unknown) => value,
    experimentMarkup: () => "",
  });
  const { html } = render.renderTopic(topic, 0);
  if (!html.includes('href="https://example.test/assets/data_atlas/Demo-Luxembourg-Population/index.html"') ||
      !html.includes('href="https://example.test/assets/data_atlas/Demo-Luxembourg-Population/explore.html"') ||
      !html.includes("Luxembourg Population · Demo")) {
    throw new Error("Project files do not have working catalogue-derived links");
  }
});

Deno.test("topic and directory resources include feature, reference and catalogue readings", () => {
  const catalog = {
    url: "https://example.test/assets/data_atlas/infographics.json",
    tool_directory: { subject: "other-tools" },
    tool_catalogue: {
      forecast: {
        name: "Forecast",
        url: "https://example.test/forecast",
        reference_url: "https://example.test/forecast/reference",
        readings: [{ name: "Forecast reading", url: "https://example.test/forecast/reading", provider: "R" }],
      },
    },
    sections: [{ id: "tools", label: "Tools" }, { id: "resources", label: "External resources" }],
  };
  const topic = {
    id: "forecast_topic",
    name: "Forecast",
    heading: { title: "Forecast", subtitles: [] },
    c: { name: "Statistics" },
    gap: { topics: [] },
    tools: {
      items: [{
        tool_id: "forecast",
        feature_name: "Forecast ARIMA",
        feature_url: "https://example.test/forecast/arima",
      }],
    },
  };
  const directory = { ...topic, id: "other-tools", name: "Tool directory" };
  const render = createAtlasRenderParts({
    catalog, all: [topic, directory], wanted: new Set(),
    link: (page: { name: string }) => `<a>${page.name}</a>`, formatted: () => "",
    toolTable: () => "", art: () => "", edition: (value: unknown) => value,
    experimentMarkup: () => "",
  });
  const topicHtml = render.resources(topic);
  if (!topicHtml.includes("Forecast ARIMA") ||
      !topicHtml.includes("Forecast · Reference") ||
      !topicHtml.includes("Forecast reading") ||
      (topicHtml.match(/forecast\/reading/g) || []).length !== 1) {
    throw new Error("Topic tool resources are incomplete or duplicated");
  }
  const directoryHtml = render.resources(directory);
  if (!directoryHtml.includes("https://example.test/forecast/arima") ||
      !directoryHtml.includes("https://example.test/forecast/reference") ||
      !directoryHtml.includes("https://example.test/forecast/reading")) {
    throw new Error("Directory tool resources omit catalogue or feature links");
  }
});

Deno.test("architecture colour summaries precede diagrams and publishing demo files remain direct", () => {
  const catalog = {
    url: "https://example.test/assets/data_atlas/infographics.json",
    tool_directory: { subject: "other-tools" },
    tool_catalogue: {},
    sections: [{ id: "tools", label: "Tools" }, { id: "resources", label: "External resources" }],
  };
  const topic = {
    id: "publishing-overview",
    name: "Data Publishing & CMS Integration",
    intro: "Choose a publication route.",
    heading: { title: "Data Publishing & CMS Integration", subtitles: [] },
    c: { name: "Tools" },
    related: [],
    architecture: {
      title: "Choose how to publish",
      summary: "Teal means static delivery. Purple means a live service.",
      path: "Demo-Luxembourg-Population/diagrams/choose-publishing.svg",
      vertical: "Demo-Luxembourg-Population/diagrams/choose-publishing-vertical.svg",
    },
    publishing_demo: {
      title: "Luxembourg population demos",
      text: "Open each direct demo.",
      files: [
        { name: "Population demo", path: "Demo-Luxembourg-Population/index.html" },
        { name: "Map", path: "Demo-Luxembourg-Population/explore.html" },
      ],
    },
  };
  const render = createAtlasRenderParts({
    catalog, all: [topic], wanted: new Set(),
    link: (page: { name: string }) => `<a>${page.name}</a>`, formatted: () => "",
    toolTable: () => "", art: () => "", edition: (value: unknown) => value,
    experimentMarkup: () => "",
  });
  const { html } = render.renderTopic(topic, 0);
  const summary = html.indexOf("Teal means static delivery");
  const figure = html.indexOf("architectureFigure");
  if (summary < 0 || figure < 0 || summary > figure) {
    throw new Error("The catalogue colour explanation must appear above the architecture diagram");
  }
  if (!html.includes("https://example.test/assets/data_atlas/Demo-Luxembourg-Population/index.html") ||
      !html.includes("https://example.test/assets/data_atlas/Demo-Luxembourg-Population/explore.html")) {
    throw new Error("publishing_demo files are not direct catalogue asset links");
  }
});

Deno.test("applied project stages group subjects in first appearance order", () => {
  const lessonA = {
    id: "lesson_a",
    name: "Lesson A",
    heading: { title: "Lesson A", subtitles: [] },
    c: { name: "Data Analytics" },
    related: [],
    examples: [{ id: "a-one", title: "A one" }, { id: "a-two", title: "A two" }],
  };
  const lessonB = {
    id: "lesson_b",
    name: "Lesson B",
    heading: { title: "Lesson B", subtitles: [] },
    c: { name: "Data Analytics" },
    related: [],
    examples: [{ id: "b-one", title: "B one" }],
  };
  const overview = {
    id: "data_analytics_lifecycle",
    name: "Lifecycle",
    heading: { title: "Lifecycle", subtitles: [] },
    c: { name: "Data Analytics" },
    intro: "",
    related: [],
  };
  const catalog = {
    url: "https://example.test/assets/data_atlas/infographics.json",
    tool_directory: { subject: "other-tools" },
    tool_catalogue: {},
    sections: [{ id: "tools", label: "Tools" }, { id: "resources", label: "External resources" }],
    applied_project: {
      title: "Luxembourg Population",
      overview: "data_analytics_lifecycle",
      file: "sample_data/luxembourg_population.csv",
      source_url: "https://example.test/source",
      stages: [{
        title: "Frame",
        examples: [
          { subject: "lesson_a", example: "a-one" },
          { subject: "lesson_b", example: "b-one" },
          { subject: "lesson_a", example: "a-two" },
        ],
      }],
    },
  };
  const link = (page: { id: string; name: string }, label = page.name) =>
    `<a href="/data-atlas/${page.id}/">${label}</a>`;
  const exampleLink = (page: { id: string }, id: string, label: string) =>
    `<a href="/data-atlas/${page.id}/#${id}">${label}</a>`;
  const render = createAtlasRenderParts({
    catalog, all: [overview, lessonA, lessonB], wanted: new Set(), link, exampleLink,
    formatted: () => "", toolTable: () => "", art: () => "",
    edition: (value: unknown) => value, experimentMarkup: () => "",
  } as any);
  const { html } = render.renderTopic(overview, 0);
  const lessonAHeading = html.indexOf('<h4><a href="/data-atlas/lesson_a/">Lesson A</a></h4>');
  const lessonBHeading = html.indexOf('<h4><a href="/data-atlas/lesson_b/">Lesson B</a></h4>');
  if (lessonAHeading < 0 || lessonBHeading < 0 || lessonAHeading > lessonBHeading) {
    throw new Error("Stage subjects are not in first-appearance order");
  }
  const aOne = html.indexOf("/data-atlas/lesson_a/#a-one");
  const bOne = html.indexOf("/data-atlas/lesson_b/#b-one");
  const aTwo = html.indexOf("/data-atlas/lesson_a/#a-two");
  if (aOne < 0 || bOne < 0 || aTwo < 0 || aOne > aTwo || aTwo > bOne) {
    throw new Error("Grouped example anchors are missing or reordered");
  }
});
