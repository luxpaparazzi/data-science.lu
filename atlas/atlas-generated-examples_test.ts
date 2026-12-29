import { createStaticAtlasRenderer } from "./atlas-static-render.js";
import { mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { atlasExampleCaption } from "./runtime/atlas-example-caption.js";

const escapeHtml = (value: unknown) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const normalize = (value: string) => String(value ?? "").normalize("NFC").toLocaleLowerCase().replace(/\s+/g, " ").trim()
  .replace(/[.!?]+$/g, "");
const plainText = (html: string) => html.replace(/<[^>]*>/g, " ").replaceAll("&amp;", "&").replaceAll("&lt;", "<")
  .replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'");
const paragraphText = (html: string) => normalize([...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)]
  .map((match) => plainText(match[1])).join(" "));
const occurrences = (value: string, search: string) => value.split(search).length - 1;

Deno.test("published Atlas HTML and dynamic fragments match every schema 51 example record", async () => {
  const source = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  if (source.schema_version !== 51) throw new Error(`Expected schema 51, got ${source.schema_version}`);
  const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const { catalog, unmatched } = mergeAtlasDeltas(source, deltas);
  if (unmatched.length) throw new Error(`Unmatched Atlas example deltas: ${unmatched.join(", ")}`);
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const pages = renderer.pages;
  const pagesById = new Map(pages.map((page: { id: string }) => [page.id, page]));
  if (pages.length !== 226) throw new Error(`Expected 226 canonical Atlas pages, got ${pages.length}`);

  let boxCount = 0, problemCount = 0, groupCount = 0, referenceCount = 0, exampleCount = 0;
  let workedCount = 0, attachedCount = 0, independentCount = 0, simulationCount = 0;
  const references = new Map<string, number>();

  for (const page of pages) {
    const path = `_site/assets/atlas-pages/data/${page.id}.json`;
    const generated = JSON.parse(await Deno.readTextFile(path));
    const fragment = generated.fragment as string;
    const directHtml = await Deno.readTextFile(`_site/data-atlas/${page.id}/index.html`);
    if (!fragment || !directHtml.includes(fragment)) {
      throw new Error(`Static route and dynamic fragment differ: ${page.id}`);
    }
    const examplesById = new Map((page.examples ?? []).map((example: { id: string }, index: number) =>
      [example.id, { ...example, index }]));
    if (examplesById.size !== (page.examples ?? []).length) throw new Error(`Duplicate example ID: ${page.id}`);
    exampleCount += examplesById.size;
    for (const example of page.examples ?? []) {
      if (!example.example_anchor || occurrences(fragment, `id="${escapeHtml(example.example_anchor)}"`) !== 1) {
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

    const expectedSummaries = new Map<string, number>();
    let boxCursor = 0;
    let additionalContextShown = false;
    const renderedBoxes = new Map<object, number>();
    for (const box of page.example_boxes ?? []) {
      boxCount++;
      const boxMarker = box.project_id
        ? '<fieldset class="projectExampleBox">'
        : '<div class="projectExampleBox nonProjectExampleBox">';
      const boxStart = fragment.indexOf(boxMarker, boxCursor);
      if (boxStart < boxCursor) throw new Error(`Missing or misplaced example box: ${page.id}`);
      renderedBoxes.set(box, boxStart);
      boxCursor = boxStart + boxMarker.length;
      if (box.project_id) {
        const projectPage = pagesById.get(box.project_id) as { share?: { url_path?: string } } | undefined;
        const legend = `<legend class="projectLegend">`;
        const legendPosition = fragment.indexOf(legend, boxStart);
        const legendEnd = fragment.indexOf("</legend>", legendPosition);
        if (!projectPage?.share?.url_path || legendPosition < boxStart || legendEnd < legendPosition ||
            !fragment.slice(legendPosition, legendEnd).includes(escapeHtml(box.title)) ||
            !fragment.slice(legendPosition, legendEnd).includes(`href="${escapeHtml(projectPage.share.url_path)}"`)) {
          throw new Error(`Missing linked project legend: ${page.id} / ${box.title}`);
        }
      }
      let problemCursor = boxCursor;
      const additional = !additionalContextShown && page.additional_context &&
        (box.problems ?? []).some((problem: { groups?: { example_ids?: string[] }[] }) =>
          (problem.groups ?? []).some((group) => (group.example_ids ?? []).some((id) =>
            (examplesById.get(id) as { demo_role?: string } | undefined)?.demo_role === "additional")));
      if (additional) additionalContextShown = true;
      const visibleProse = new Set([box.intro, additional ? page.additional_context : ""].map(normalize).filter(Boolean));
      for (const problem of box.problems ?? []) {
        problemCount++;
        if (fragment.includes(`<h3>${escapeHtml(problem.title)}</h3>`) ||
            fragment.includes(`class="projectProblem"`)) {
          throw new Error(`Obsolete problem heading: ${page.id} / ${problem.title}`);
        }
        const firstGroup = problem.groups?.[0];
        if (!firstGroup) throw new Error(`Problem has no implementation groups: ${page.id} / ${problem.title}`);
        const caption = atlasExampleCaption(firstGroup.label, firstGroup.description, firstGroup.section);
        const summary = `<summary>${caption}</summary>`;
        const rowPosition = fragment.indexOf(summary, problemCursor);
        if (rowPosition < problemCursor) throw new Error(`Missing first implementation row: ${page.id} / ${firstGroup.label}`);
        const problemStart = fragment.indexOf('<div class="exampleProblem">', problemCursor);
        if (problemStart < problemCursor) throw new Error(`Missing problem container: ${page.id} / ${problem.title}`);
        const disclosurePosition = fragment.lastIndexOf('<details class="fold exampleCode"', rowPosition);
        const priorProse = paragraphText(fragment.slice(boxStart, problemStart));
        const problemProse = paragraphText(fragment.slice(problemStart, disclosurePosition));
        for (const introduction of [problem.lead, problem.intro].filter(Boolean)) {
          const key = normalize(String(introduction));
          if (!problemProse.includes(key) && !priorProse.includes(key)) {
            throw new Error(`Problem introduction is not visible above closed rows: ${page.id} / ${problem.title}`);
          }
          visibleProse.add(normalize(String(introduction)));
        }
        const workedId = page.worked_example?.before_example_id;
        if (workedId && problem.groups.some((group: { example_ids?: string[] }) => group.example_ids?.includes(workedId))) {
          visibleProse.add(normalize(String(page.worked_example.lead ?? "")));
        }
        let groupCursor = rowPosition;
        for (const group of problem.groups ?? []) {
          groupCount++;
          const expected = atlasExampleCaption(group.label, group.description, group.section);
          expectedSummaries.set(expected, (expectedSummaries.get(expected) ?? 0) + 1);
          const groupSummary = `<summary>${expected}</summary>`;
          const groupPosition = fragment.indexOf(groupSummary, groupCursor);
          if (groupPosition < groupCursor) {
            throw new Error(`Group summaries are not in catalogue order: ${page.id} / ${group.label}`);
          }
          groupCursor = groupPosition + groupSummary.length;
          const sharedProse = new Set([...visibleProse, normalize(String(group.description ?? ""))]);
          const seenGuides = new Set<string>();
          for (const id of group.example_ids ?? []) {
            referenceCount++;
            references.set(id, (references.get(id) ?? 0) + 1);
            const example = examplesById.get(id) as { example_anchor?: string; guide?: string; index: number } | undefined;
            if (!example) throw new Error(`Unresolved example reference: ${page.id} / ${id}`);
            const guide = String(example.guide ?? "").trim(), guideKey = normalize(guide);
            if (guideKey && !sharedProse.has(guideKey) && !seenGuides.has(guideKey)) {
              const guideMarkup = `<p class="exampleGuide">${escapeHtml(guide)}</p>`;
              const guidePosition = fragment.indexOf(guideMarkup, groupPosition + groupSummary.length);
              const copyPosition = fragment.indexOf(`data-code="${example.index}"`, groupPosition);
              const snippetPosition = fragment.lastIndexOf('<div class="snippet"', copyPosition);
              if (guidePosition < groupPosition + groupSummary.length || guidePosition > snippetPosition || snippetPosition < 0) {
                throw new Error(`Example guide is missing or inside its code panel: ${page.id} / ${id}`);
              }
              seenGuides.add(guideKey);
            }
            const anchor = example.example_anchor;
            if (!anchor || occurrences(fragment, `id="${escapeHtml(anchor)}"`) !== 1) {
              throw new Error(`Example anchor is missing or duplicated: ${page.id}#${anchor || id}`);
            }
          }
        }
        problemCursor = groupCursor;
      }
      boxCursor = problemCursor;
    }

    const actualSummaries = [...fragment.matchAll(/<details class="fold exampleCode"[^>]*><summary>([\s\S]*?)<\/summary>/g)]
      .map((match) => match[1]);
    if (actualSummaries.length !== (page.example_boxes ?? []).flatMap((box: { problems?: { groups?: unknown[] }[] }) =>
      box.problems ?? []).reduce((count: number, problem: { groups?: unknown[] }) => count + (problem.groups?.length ?? 0), 0)) {
      throw new Error(`Unexpected implementation disclosure count: ${page.id}`);
    }
    const actualCounts = new Map<string, number>();
    for (const summary of actualSummaries) {
      if (!summary.includes("<strong>") || !summary.includes(" · ")) {
        throw new Error(`Implementation summary lacks a descriptive label: ${page.id} / ${summary}`);
      }
      actualCounts.set(summary, (actualCounts.get(summary) ?? 0) + 1);
    }
    for (const [summary, count] of expectedSummaries) {
      if (actualCounts.get(summary) !== count) {
        throw new Error(`Rendered summary does not match the catalogue: ${page.id} / ${summary}`);
      }
    }
    if (["computing_disciplines", "report_integration"].includes(page.id) &&
        [...fragment.matchAll(/<summary>([\s\S]*?)<\/summary>/g)]
          .some((match) => /^examples\s*·/i.test(plainText(match[1]).trim()))) {
      throw new Error(`Legacy generic Examples disclosure remains: ${page.id}`);
    }

    if (page.worked_example) {
      workedCount++;
      if (page.worked_example.before_example_id) attachedCount++;
      else independentCount++;
      const summary = `<summary>${atlasExampleCaption(page.worked_example.label, page.worked_example.description)}</summary>`;
      if (occurrences(fragment, summary) !== 1) {
        throw new Error(`Worked-example caption is missing or duplicated: ${page.id}`);
      }
      if (page.worked_example.before_example_id) {
        const owner = (page.example_boxes ?? []).flatMap((box: {
          problems?: { groups?: { label: string; description: string; section: string; example_ids?: string[] }[] }[];
        }) => (box.problems ?? []).flatMap((problem) => (problem.groups ?? []).map((group) =>
          group.example_ids?.includes(page.worked_example.before_example_id) ? { box, group } : null)))
          .find(Boolean) as { box: object; group: { label: string; description: string; section: string } } | undefined;
        const casePosition = fragment.indexOf(summary);
        const example = examplesById.get(page.worked_example.before_example_id) as { example_anchor?: string } | undefined;
        const samplePosition = example?.example_anchor
          ? fragment.indexOf(`id="${escapeHtml(example.example_anchor)}"`) : -1;
        if (owner) {
          const boxStart = renderedBoxes.get(owner.box) ?? -1;
          const followingBoxStart = [...renderedBoxes.values()].filter((position) => position > boxStart)
            .sort((left, right) => left - right)[0] ?? fragment.length;
          const rowPosition = fragment.indexOf(
            `<summary>${atlasExampleCaption(owner.group.label, owner.group.description, owner.group.section)}</summary>`,
            boxStart,
          );
          if (casePosition < boxStart || casePosition >= followingBoxStart || rowPosition < 0 ||
              casePosition > rowPosition || samplePosition < 0) {
            throw new Error(`Worked example is outside or after its owning project box: ${page.id}`);
          }
        } else if (casePosition < 0 || samplePosition < 0 || casePosition > samplePosition) {
          throw new Error(`Worked example is not before its implementation: ${page.id}`);
        }
      } else {
        const lead = String(page.worked_example.lead ?? "").trim();
        if (lead && !paragraphText(fragment.slice(0, fragment.indexOf(summary))).includes(normalize(lead))) {
          throw new Error(`Independent worked-example introduction is missing: ${page.id}`);
        }
        if (page.worked_example.project_id) {
          const projectPage = pagesById.get(page.worked_example.project_id) as {
            name?: string; share?: { url_path?: string };
          } | undefined;
          const boxStart = fragment.indexOf('<fieldset class="projectExampleBox standaloneWorkedExample">');
          const boxEnd = fragment.indexOf("</fieldset>", boxStart);
          const standalone = boxStart >= 0 && boxEnd > boxStart ? fragment.slice(boxStart, boxEnd) : "";
          if (!projectPage?.share?.url_path || !projectPage.name ||
              !standalone.includes('<legend class="projectLegend">') ||
              !standalone.includes(`href="${escapeHtml(projectPage.share.url_path)}"`) ||
              !standalone.includes(escapeHtml(`Project: ${projectPage.name}`))) {
            throw new Error(`Independent worked example lacks its project badge: ${page.id}`);
          }
        }
      }
    }
    if (page.simulation) {
      simulationCount++;
      const summary = `<summary>${atlasExampleCaption(page.simulation.label, page.simulation.description)}</summary>`;
      const casePosition = fragment.indexOf(summary);
      const leadPosition = fragment.indexOf(`<p class="problemLead">${escapeHtml(page.simulation.lead)}</p>`);
      if (casePosition < 0 || leadPosition < 0 || leadPosition > casePosition) {
        throw new Error(`Simulation lead or caption is misplaced: ${page.id}`);
      }
    }
  }

  if (boxCount !== 281 || problemCount !== 442 || groupCount !== 538 || referenceCount !== 586 || exampleCount !== 586 ||
      workedCount !== 71 || attachedCount !== 61 || independentCount !== 10 || simulationCount !== 5) {
    throw new Error(`Unexpected catalogue inventory: ${JSON.stringify({
      boxCount, problemCount, groupCount, referenceCount, exampleCount, workedCount, attachedCount, independentCount, simulationCount,
    })}`);
  }
  if (references.size !== 586 || [...references.values()].some((count) => count !== 1)) {
    throw new Error("The 586 example references must resolve exactly once in their own topics");
  }
});
