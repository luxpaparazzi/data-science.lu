import { createStaticAtlasRenderer } from "./atlas-static-render.js";
import { mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { createAtlasArt } from "./runtime/atlas-art.js";

Deno.test("graphic context is available once in both flat and wide layouts", () => {
  const topic = {
    name: "Example",
    path: "example.svg",
    width: 400,
    height: 800,
    hotspots: [],
    lesson_context: {
      technical_objective: "Compare rates",
      business_question: "Which place?",
      example_data: "Two places",
      embedded_in_svg: true,
    },
  };
  const { art } = createAtlasArt({
    catalog: { url: "https://example.test/infographics.json" },
    byId: new Map(),
  });
  for (const graphic of [topic, { ...topic, wide: [[200, 300, 800]] }]) {
    const html = art(graphic);
    for (const text of ["Compare rates", "Which place?", "Two places"]) {
      if (html.split(text).length !== 2) {
        throw new Error(`Graphic summary must include ${text} once`);
      }
    }
    if ("wide" in graphic && !html.includes('aria-hidden="true"')) {
      throw new Error(
        "Repeated graphic panels must be hidden from assistive technology",
      );
    }
  }
});

Deno.test("static Atlas topics use the reader renderer and permanent links", async () => {
  const source = JSON.parse(
    await Deno.readTextFile("assets/data_atlas/infographics.json"),
  );
  const deltas = JSON.parse(
    await Deno.readTextFile("atlas/runtime/atlas-git-output.json"),
  );
  const { catalog, unmatched } = mergeAtlasDeltas(source, deltas);
  if (unmatched.length) throw new Error("Unmatched Atlas example deltas");
  catalog.url =
    "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const ids = new Set(renderer.pages.map((topic: { id: string }) => topic.id));
  for (const topic of renderer.pages) {
    const html = renderer.render(topic.id);
    if (topic.lesson_context?.embedded_in_svg) {
      for (
        const text of [
          topic.lesson_context.technical_objective,
          topic.lesson_context.business_question,
          topic.lesson_context.example_data,
        ]
      ) {
        const escaped = String(text).replaceAll("&", "&amp;").replaceAll(
          "<",
          "&lt;",
        ).replaceAll(">", "&gt;").replaceAll('"', "&quot;");
        if (text && html.split(escaped).length !== 2) {
          throw new Error(`Embedded context must appear once: ${topic.id}`);
        }
      }
    }
    if (
      !html.startsWith("<section ") ||
      !html.includes(`data-atlas-topic="${topic.id}"`) ||
      !html.includes("<h1>") ||
      (html.match(/data-atlas-topic=/g) ?? []).length !== 1
    ) {
      throw new Error(`Missing static topic content for ${topic.id}`);
    }
    if (
      topic.path &&
      (!html.includes(
        `data="https://www.data-science.lu/assets/data_atlas/${topic.path}"`,
      ) ||
        !html.includes("<figure>"))
    ) {
      throw new Error(
        `The static graphic must load without JavaScript: ${topic.id}`,
      );
    }
    for (
      const path of [
        topic.path,
        topic.portrait?.path,
        topic.share_path,
        topic.png_path,
      ].filter(Boolean)
    ) {
      if (path.startsWith("/") || path.split("/").includes("..")) {
        throw new Error(`Invalid graphic path in ${topic.id}: ${path}`);
      }
      await Deno.stat(`assets/data_atlas/${path}`);
    }
    for (const hotspot of topic.hotspots ?? []) {
      if (!html.includes(`href="/data-atlas/${hotspot.target}/"`)) {
        throw new Error(
          `Missing graphic link from ${topic.id} to ${hotspot.target}`,
        );
      }
    }
    for (const match of html.matchAll(/href="\/data-atlas\/([^"]+)"/g)) {
      const path = match[1].split("#")[0];
      if (!path.endsWith("/") || !ids.has(path.slice(0, -1))) {
        throw new Error(
          `Invalid static topic link in ${topic.id}: ${match[1]}`,
        );
      }
    }
    for (const example of topic.examples ?? []) {
      if (!html.includes(`data-code="${topic.examples.indexOf(example)}"`)) {
        throw new Error(`Missing example in ${topic.id}: ${example.title}`);
      }
    }
    if (/href="#[a-z0-9_-]+"/i.test(html)) {
      throw new Error(`A topic link is not a permanent URL: ${topic.id}`);
    }
  }
  let failed = false;
  try {
    renderer.render("missing-topic");
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !error.message.includes("Unknown Atlas topic")
    ) throw error;
    failed = true;
  }
  if (!failed) {
    throw new Error("Unknown topics must not produce an empty static page");
  }
});

Deno.test("project steps retain their catalogue IDs, links and example indices", async () => {
  const catalog = JSON.parse(
    await Deno.readTextFile("assets/data_atlas/infographics.json"),
  );
  const deltas = JSON.parse(
    await Deno.readTextFile("atlas/runtime/atlas-git-output.json"),
  );
  const merged = mergeAtlasDeltas(catalog, deltas).catalog;
  merged.url =
    "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(merged);
  const steps = merged.applied_project.stages.flatMap((
    stage: { examples: unknown[] },
  ) => stage.examples);
  if (steps.length !== 36) throw new Error("Missing Luxembourg project steps");
  const overview = renderer.render(merged.applied_project.overview);
  for (const [i, step] of steps.entries()) {
    const topic = renderer.pages.find((page: { id: string }) =>
      page.id === step.subject
    );
    const exampleIndex = topic.examples.findIndex((example: { id?: string }) =>
      example.id === step.example
    );
    const html = renderer.render(step.subject);
    const url = `/data-atlas/${step.subject}/#${step.example}`;
    if (
      !overview.includes(`href="${url}"`) ||
      !html.includes(`id="${step.example}"`) ||
      !html.includes(`data-code="${exampleIndex}"`)
    ) throw new Error(`Missing project step ${step.example}`);
    const next = steps[(i + 1) % steps.length];
    if (!html.includes(`href="/data-atlas/${next.subject}/#${next.example}"`)) {
      throw new Error(`Missing next project step after ${step.example}`);
    }
    if (
      i &&
      !html.includes(
        `href="/data-atlas/${steps[i - 1].subject}/#${steps[i - 1].example}"`,
      )
    ) {
      throw new Error(`Missing previous project step before ${step.example}`);
    }
  }
  // The host and the offline reader share the same ordering and source indices.
  await import("../assets/data_atlas/example-groups.js");
  type Group = {
    section: string;
    label: string;
    list: { k: number }[];
  };
  const groupExamples = (globalThis as typeof globalThis & {
    groupAtlasExamples: (catalog: unknown, page: unknown) => Group[];
  }).groupAtlasExamples;

  for (const topic of renderer.pages) {
    if (!topic.examples?.length) continue;
    const html = renderer.render(topic.id);
    const groups = groupExamples(merged, topic);
    const actual = [...html.matchAll(/data-code="(\d+)"/g)].map((match) =>
      Number(match[1])
    );
    const indices = groups.flatMap((group) => group.list.map((row) => row.k));
    if (JSON.stringify(actual) !== JSON.stringify(indices)) {
      throw new Error(
        `Missing, duplicated or misordered examples in ${topic.id}`,
      );
    }
    for (const group of groups) {
      const label = group.label.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      const normalised = html.replaceAll("&quot;", '"').replaceAll(
        "&#34;",
        '"',
      );
      if (
        !normalised.includes(`<summary>${label}</summary>`) ||
        !html.includes(`data-section="${group.section}"`)
      ) {
        throw new Error(`Missing section ${group.section} in ${topic.id}`);
      }
    }
    const setup = [
      ...html.matchAll(/<details\b[^>]*class="[^"]*\binputs\b[^"]*"[^>]*>/g),
    ];
    const expected = topic.examples.filter((e: { setup?: string }) =>
      e.setup?.trim()
    ).length;
    if (
      setup.length !== expected ||
      setup.some((match) => /\sopen\b/.test(match[0]))
    ) {
      throw new Error(
        `Expected ${expected} separate closed Setup disclosures in ${topic.id}`,
      );
    }
  }
  for (const topic of renderer.pages) {
    if (!topic.examples?.length) continue;
    const html = renderer.render(topic.id);
    // Hosted figures are owned by the runtime output panel.
    if (/Save this plot as SVG|class="[^"]*\bluPlot\b|(?:src|href)="[^"]*population_plots\//i.test(html)) {
      throw new Error("Repeated or downloadable exercise plot in " + topic.id);
    }
  }
});

Deno.test("population placements and project files resolve to their public destinations", async () => {
  const catalog = JSON.parse(
    await Deno.readTextFile("assets/data_atlas/infographics.json"),
  );
  catalog.url =
    "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const pages = [
    catalog.applied_project.demo_page,
    ...catalog.demo_pages,
    ...catalog.study_pages,
  ];
  for (const topic of renderer.pages) {
    const links = [
      topic.population_demo,
      ...(topic.population_demo_links || []),
    ];
    for (const link of links.filter(Boolean)) {
      const page = pages.find((item: { id: string }) =>
        item.id === link.page_id
      );
      if (!page) throw new Error(`Unknown population demo on ${topic.id}`);
      const url = page.public_path.replace(/\/?$/, "/") + link.settings;
      if (
        !renderer.render(topic.id).includes(
          `href="${url.replaceAll("&", "&amp;")}"`,
        )
      ) {
        throw new Error(`Missing population placement on ${topic.id}: ${url}`);
      }
    }
  }
  const overview = renderer.render(catalog.applied_project.overview);
  for (const page of pages) {
    if (!overview.includes(`href="${page.public_path.replace(/\/?$/, "/")}"`)) {
      throw new Error(`Missing project destination ${page.id}`);
    }
  }
});
