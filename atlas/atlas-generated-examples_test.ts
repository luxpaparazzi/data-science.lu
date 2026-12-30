import { createStaticAtlasRenderer } from "./atlas-static-render.js";
import { atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { publicAtlasCatalog } from "./public-atlas-catalog.js";
import { atlasExampleCaption } from "./runtime/atlas-example-caption.js";

const escapeHtml = (value: unknown) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const plainText = (html: string) => html.replace(/<[^>]*>/g, " ").replaceAll("&amp;", "&").replaceAll("&lt;", "<")
  .replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'");
const authoredText = (html: string) => html.replace(/<[^>]*>/g, "").replaceAll("&lt;", "<")
  .replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");
const count = (value: string, search: string) => value.split(search).length - 1;
const elementEnd = (html: string, start: number, tag: string) => {
  const tags = new RegExp(`<\\/?${tag}\\b[^>]*>`, "g");
  tags.lastIndex = start;
  let depth = 0, match: RegExpExecArray | null;
  while ((match = tags.exec(html))) {
    if (match[0].startsWith("</")) depth--;
    else depth++;
    if (!depth) return tags.lastIndex;
  }
  return -1;
};

Deno.test("generated Atlas HTML and dynamic fragments match all catalogue example boxes", async () => {
  const source = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  if (source.schema_version < 52) throw new Error(`Unsupported example-box schema: ${source.schema_version}`);
  const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const { catalog, unmatched } = mergeAtlasDeltas(source, deltas);
  if (unmatched.length) throw new Error(`Unmatched Atlas example deltas: ${unmatched.join(", ")}`);
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const pages = renderer.pages;
  const pagesById = new Map(pages.map((page: { id: string }) => [page.id, page]));
  const publicPages = new Map(atlasPages(publicAtlasCatalog(source)).map((page: { id: string }) => [page.id, page]));
  if (!pages.length || pages.length !== catalog.reading_order.length) {
    throw new Error(`Canonical Atlas pages do not match reading order: ${pages.length}`);
  }

  let boxCount = 0, introductionCount = 0, implementationCount = 0, workedCount = 0, simulationCount = 0;
  let referenceCount = 0, indexedCount = 0, indexedTopics = 0;
  const references = new Map<string, number>();
  const boxCounts = new Map<string, number>();
  const groupCounts = new Map<string, number>();

  for (const page of pages) {
    const dataPath = `_site/assets/atlas-pages/data/${page.id}.json`;
    const generated = JSON.parse(await Deno.readTextFile(dataPath));
    const fragment = generated.fragment as string;
    const directHtml = await Deno.readTextFile(`_site/data-atlas/${page.id}/index.html`);
    if (!fragment || !directHtml.includes(fragment)) {
      throw new Error(`Static route and dynamic fragment differ: ${page.id}`);
    }
    if (JSON.stringify(generated.topic?.example_boxes) !== JSON.stringify(page.example_boxes ?? [])) {
      throw new Error(`Dynamic topic data omits or changes schema 52 boxes: ${page.id}`);
    }
    const publicTopic = publicPages.get(page.id);
    if (!publicTopic || Object.entries(publicTopic).some(([field, value]) =>
      JSON.stringify(generated.topic?.[field]) !== JSON.stringify(value))) {
      throw new Error(`Dynamic topic data omits or changes public catalogue fields: ${page.id}`);
    }
    const examplesById = new Map((page.examples ?? []).map((example: { id: string }, index: number) =>
      [example.id, { ...example, index }]));
    if (examplesById.size !== (page.examples ?? []).length) throw new Error(`Duplicate example ID: ${page.id}`);
    for (const example of page.examples ?? []) {
      if (!example.example_anchor || count(fragment, `id="${escapeHtml(example.example_anchor)}"`) !== 1) {
        throw new Error(`Example anchor is missing or duplicated: ${page.id}#${example.example_anchor || example.id}`);
      }
    }
    if (fragment.includes("pinterestImageLink") || directHtml.includes("pinterestImageLink")) {
      throw new Error(`Standalone Pinterest footer remains: ${page.id}`);
    }
    const pinterestPath = new URL(page.pinterest.image_url).pathname;
    const share = directHtml.match(/<div id="prototype-share">([\s\S]*?)<\/div>/)?.[1] ?? "";
    const pinLink = share.match(/<a\b([^>]*)>([^<]*)<\/a>/);
    if (!share.includes("data-atlas-share-details") || !pinLink ||
        !pinLink[1].includes(`href="${escapeHtml(pinterestPath)}"`) ||
        !pinLink[1].includes("data-no-prefetch") || pinLink[2] !== "Pinterest image" ||
        new RegExp(`\\bsrc=["']${pinterestPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`).test(directHtml)) {
      throw new Error(`Pinterest link is missing from the initial Share menu or loads eagerly: ${page.id}`);
    }

    const expectedBoxCount = page.example_boxes?.length ?? 0;
    boxCounts.set(page.id, expectedBoxCount);
    const examplesByIndex = new Map((page.examples ?? []).map((example: { id: string }, index: number) => [example.id, index]));
    for (const [boxIndex, box] of (page.example_boxes ?? []).entries()) {
      boxCount++;
      const boxMarker = box.project_id
        ? `<fieldset class="projectExampleBox" data-example-box="${boxIndex}">`
        : `<div class="projectExampleBox nonProjectExampleBox" data-example-box="${boxIndex}">`;
      const start = fragment.indexOf(boxMarker);
      if (start < 0 || count(fragment, boxMarker) !== 1) throw new Error(`Missing or duplicated box: ${page.id}#${boxIndex}`);
      const end = elementEnd(fragment, start, box.project_id ? "fieldset" : "div");
      if (end < 0) throw new Error(`Unclosed box: ${page.id}#${boxIndex}`);
      const boxHtml = fragment.slice(start, end);
      if (boxHtml.includes('class="exampleGuide"')) {
        throw new Error(`Example guide was rendered inside a schema 52 box: ${page.id}#${boxIndex}`);
      }

      if (box.project_id) {
        const project = pagesById.get(box.project_id) as { legend_label?: string; share?: { url_path?: string } } | undefined;
        const legend = boxHtml.match(/<legend class="projectLegend">([\s\S]*?)<\/legend>/)?.[1] ?? "";
        if (!project?.legend_label || !project.share?.url_path ||
            !legend.includes(escapeHtml(project.legend_label)) ||
            !legend.includes(`href="${escapeHtml(project.share.url_path)}"`)) {
          throw new Error(`Missing linked project legend: ${page.id}#${boxIndex}`);
        }
      } else if (boxHtml.includes("<legend")) {
        throw new Error(`Non-project box has a project legend: ${page.id}#${boxIndex}`);
      }

      const firstGroup = box.groups.length ? boxHtml.indexOf(`data-example-group="${boxIndex}:0"`) : boxHtml.length;
      const actualIntroductions = [...boxHtml.slice(0, firstGroup).matchAll(/<p class="exampleLead">([\s\S]*?)<\/p>/g)]
        .map((match) => authoredText(match[1]));
      const expectedIntroductions = box.introduction ?? [];
      if (JSON.stringify(actualIntroductions) !== JSON.stringify(expectedIntroductions)) {
        throw new Error(`Box introduction text or order differs from catalogue: ${page.id}#${boxIndex}`);
      }
      introductionCount += actualIntroductions.length;

      let priorGroupPosition = -1;
      let priorDisclosureEnd = -1;
      for (const [groupIndex, group] of box.groups.entries()) {
        const marker = `data-example-group="${boxIndex}:${groupIndex}"`;
        const markerPosition = boxHtml.indexOf(marker);
        if (markerPosition < 0 || count(boxHtml, marker) !== 1 || markerPosition <= priorGroupPosition) {
          throw new Error(`Missing, duplicated or reordered group: ${page.id}#${boxIndex}:${groupIndex}`);
        }
        priorGroupPosition = markerPosition;
        const summaryStart = boxHtml.indexOf("<summary>", markerPosition);
        const summaryEnd = boxHtml.indexOf("</summary>", summaryStart);
        const expectedCaption = group.kind === "implementation"
          ? atlasExampleCaption(group.label, group.description, group.section)
          : atlasExampleCaption(group.label, group.description);
        if (summaryStart < 0 || summaryEnd < 0 ||
            boxHtml.slice(summaryStart + "<summary>".length, summaryEnd) !== expectedCaption) {
          throw new Error(`Group summary differs from catalogue: ${page.id}#${boxIndex}:${groupIndex}`);
        }
        const disclosureStart = boxHtml.lastIndexOf("<details", markerPosition);
        const disclosureEnd = disclosureStart < 0 ? -1 : elementEnd(boxHtml, disclosureStart, "details");
        const groupHtml = disclosureEnd < 0 ? "" : boxHtml.slice(disclosureStart, disclosureEnd);
        if (disclosureStart < 0 || disclosureEnd < 0 || /\sopen(?:\s|>)/.test(boxHtml.slice(disclosureStart, markerPosition))) {
          throw new Error(`Example disclosure is not initially collapsed: ${page.id}#${boxIndex}:${groupIndex}`);
        }
        if (priorDisclosureEnd >= 0 && boxHtml.slice(priorDisclosureEnd, disclosureStart).trim()) {
          throw new Error(`Unexpected content between disclosures: ${page.id}#${boxIndex}:${groupIndex}`);
        }
        priorDisclosureEnd = disclosureEnd;

        if (group.kind === "implementation") implementationCount++;
        else if (group.kind === "worked_example") workedCount++;
        else if (group.kind === "simulation") simulationCount++;
        else throw new Error(`Unknown schema 52 group kind: ${page.id} / ${group.kind}`);
        groupCounts.set(group.kind, (groupCounts.get(group.kind) ?? 0) + 1);
        for (const id of group.example_ids ?? []) {
          referenceCount++;
          references.set(id, (references.get(id) ?? 0) + 1);
          const index = examplesByIndex.get(id);
          const example = examplesById.get(id) as { example_anchor?: string; index: number; title: string } | undefined;
          if (index === undefined || !example?.example_anchor || !groupHtml.includes(`data-code="${index}"`)) {
            throw new Error(`Unresolved example reference: ${page.id} / ${id}`);
          }
          if ((group.example_ids ?? []).length > 1 && !groupHtml.includes(`<strong>${escapeHtml(example.title)}</strong>`)) {
            throw new Error(`Multi-sample group lacks its internal sample label: ${page.id} / ${id}`);
          }
        }
        if (group.kind === "simulation" && !/atlas-experiment-controls|tsInputs/.test(groupHtml)) {
          throw new Error(`Simulation controls are missing from their disclosure: ${page.id}#${boxIndex}:${groupIndex}`);
        }
      }
    }

    const summaries = [...fragment.matchAll(/<details class="fold exampleCode"[^>]*><summary>([\s\S]*?)<\/summary>/g)]
      .map((match) => plainText(match[1]).trim());
    if (summaries.some((summary) => !summary.includes(" · ") || /^[\w+#.-]+$/.test(summary))) {
      throw new Error(`A language-only or non-descriptive implementation summary remains: ${page.id}`);
    }
    if (fragment.includes('class="projectProblem"') || fragment.includes('class="exampleProblem"')) {
      throw new Error(`Obsolete standalone problem heading remains: ${page.id}`);
    }
    if (["computing_disciplines", "report_integration"].includes(page.id) &&
        [...fragment.matchAll(/<summary>([\s\S]*?)<\/summary>/g)]
          .some((match) => /^examples\s*·/i.test(plainText(match[1]).trim()))) {
      throw new Error(`Legacy generic Examples disclosure remains: ${page.id}`);
    }

    if (page.example_boxes?.some((box: { section_index?: number }) => Object.hasOwn(box, "section_index"))) {
      indexedTopics++;
      const kinds = ["duckdb_sections", "implementation_sections"].filter((key) => page[key]?.length);
      if (kinds.length !== 1) throw new Error(`Indexed box destination is ambiguous: ${page.id}`);
      const sections = page[kinds[0]];
      for (const [boxIndex, box] of page.example_boxes.entries()) {
        if (!Object.hasOwn(box, "section_index")) continue;
        indexedCount++;
        const boxPosition = fragment.indexOf(`data-example-box="${boxIndex}"`);
        const index = box.section_index;
        const target = sections[index];
        const id = box.groups?.[0]?.example_ids?.[0];
        const placeholder = `<span data-atlas-box="${id}"></span>`;
        if (target?.body?.includes(placeholder) || (page.integrated_article && page.article_revision === "8.3")) {
          const wrappers: RegExpMatchArray[] = [];
          let previousEnd = -1;
          for (const candidate of fragment.matchAll(/<(div|details) class="(?:fold )?implementationUnit(?: integratedUnit)?">/g)) {
            if (candidate.index! < previousEnd) continue;
            wrappers.push(candidate);
            previousEnd = elementEnd(fragment, candidate.index!, candidate[1]);
          }
          const wrapper = wrappers[index];
          const end = wrapper ? elementEnd(fragment, wrapper.index!, wrapper[1]) : -1;
          if (!target?.body?.includes(placeholder) || !wrapper || boxPosition < wrapper.index! ||
              boxPosition >= end || fragment.includes(placeholder)) {
            throw new Error(`Indexed box does not replace its authored placeholder: ${page.id}#${boxIndex} ` +
              `(section ${index}, placeholder in section: ${!!target?.body?.includes(placeholder)}, ` +
              `wrapper: ${wrapper?.index ?? "missing"}..${end}, box: ${boxPosition}, ` +
              `placeholder remains: ${fragment.includes(placeholder)})`);
          }
          continue;
        }
        const followingAnchor = target?.anchor;
        const followingTitle = target?.title;
        const followingPosition = followingAnchor
          ? fragment.indexOf(`id="${escapeHtml(followingAnchor)}"`)
          : followingTitle
          ? fragment.indexOf(`<h2>${escapeHtml(followingTitle)}</h2>`)
          : [...fragment.matchAll(/<(?:div|details) class="(?:fold )?implementationUnit">/g)][index]?.index ?? -1;
        if (boxPosition < 0 || (target && (followingPosition < 0 || boxPosition > followingPosition))) {
          throw new Error(`Indexed box is not before its catalogue section: ${page.id}#${boxIndex}`);
        }
        if (!target && index !== sections.length) {
          throw new Error(`Invalid terminal section index: ${page.id}#${boxIndex}`);
        }
      }
    }
  }

  for (const [topicId, requiredIds] of Object.entries({
    data_analytics_lifecycle: ["lu-data-analytics-lifecycle-1", "calc-61"],
    probability_distribution_functions: [
      "lu-probability-distribution-functions-1", "lu-probability-distribution-functions-2", "calc-64",
    ],
    data_disciplines: ["calc-1"],
  })) {
    const page = pagesById.get(topicId) as { examples?: { id: string; example_anchor?: string }[] } | undefined;
    const examples = page?.examples ?? [];
    if (!page || requiredIds.some((id) => !examples.some((example) => example.id === id))) {
      throw new Error(`Missing acceptance-case examples: ${topicId}`);
    }
    const generated = JSON.parse(await Deno.readTextFile(`_site/assets/atlas-pages/data/${topicId}.json`));
    for (const id of requiredIds) {
      const example = examples.find((item) => item.id === id);
      if (!example?.example_anchor || count(generated.fragment, `id="${escapeHtml(example.example_anchor)}"`) !== 1) {
        throw new Error(`Acceptance example anchor is not rendered once: ${topicId}#${id}`);
      }
    }
  }

  const expected = { boxCount: 0, introductionCount: 0, implementationCount: 0, workedCount: 0,
    simulationCount: 0, referenceCount: 0, indexedCount: 0, indexedTopics: 0 };
  for (const page of pages) {
    const boxes = page.example_boxes ?? [];
    if (boxes.some((box: { section_index?: number }) => Object.hasOwn(box, "section_index"))) expected.indexedTopics++;
    for (const box of boxes) {
      expected.boxCount++;
      expected.introductionCount += box.introduction.length;
      if (Object.hasOwn(box, "section_index")) expected.indexedCount++;
      for (const group of box.groups) {
        if (group.kind === "implementation") expected.implementationCount++;
        else if (group.kind === "worked_example") expected.workedCount++;
        else if (group.kind === "simulation") expected.simulationCount++;
        expected.referenceCount += group.example_ids?.length ?? 0;
      }
    }
  }
  const actual = { boxCount, introductionCount, implementationCount, workedCount, simulationCount,
    referenceCount, indexedCount, indexedTopics };
  if (!boxCount || JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Unexpected schema 52 inventory: ${JSON.stringify({
      actual, expected,
      groupCounts: Object.fromEntries(groupCounts),
    })}`);
  }
  if (references.size !== referenceCount || [...references.values()].some((value) => value !== 1)) {
    throw new Error("All example references must resolve exactly once in their own topics");
  }
});
