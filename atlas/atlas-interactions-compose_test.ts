function assert(condition: unknown, message = "assertion failed"): asserts condition {
  if (!condition) throw new Error(message);
}
function assertEquals(actual: unknown, expected: unknown, message = "") {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) throw new Error(`${message} expected ${right}, got ${left}`.trim());
}
import { composeInteractions, loadInteractionFragments, parseHtml } from "./atlas-interactions-compose.js";
import { CATALOGUE_PATH } from "./catalogue.js";

const atlasRoot = new URL("../assets/data_atlas/", import.meta.url);

async function composed() {
  const source = JSON.parse(await Deno.readTextFile(new URL(`../${CATALOGUE_PATH}`, import.meta.url)));
  const fragments = await loadInteractionFragments(source, (path: string) => Deno.readTextFile(new URL(path, atlasRoot)));
  return { source, ...composeInteractions(source, fragments) };
}

Deno.test("parser keeps offsets for nested, void and raw elements", () => {
  const html = '<div id="a"><p>x<img alt="y"></p><textarea><b></textarea><source></source></div>';
  // deno-lint-ignore no-explicit-any
  const root: any = parseHtml(html);
  const div = root.children[0];
  assertEquals(html.slice(div.start, div.end), html);
  assertEquals(div.children.map((child: { tag: string }) => child.tag), ["p", "textarea", "source"]);
});

Deno.test("every supplied interaction placement resolves into its catalogue section", async () => {
  const { source, catalog, report } = await composed();
  const reportPath = Deno.env.get("ATLAS_INTERACTION_REPORT");
  if (reportPath) {
    await Deno.mkdir(reportPath.replace(/[\\/][^\\/]*$/, "") || ".", { recursive: true });
    await Deno.writeTextFile(reportPath, JSON.stringify(report, null, 1));
  }
  assertEquals(report.errors, []);
  assertEquals(report.unresolvedLinks, []);
  const placements = source.interaction_placements;
  assertEquals(report.placements.length, placements.length);
  // connected_chapters and per-record connected revisions are preview indexes; the native sections are composed.
  const bodies = JSON.stringify(catalog, (key, value) => key === "connected" || key === "connected_chapters" ? undefined : value);
  assert(!bodies.includes("data-atlas-interaction=\\\""), "no unresolved interaction spans remain");
  for (const placement of placements) {
    // deno-lint-ignore no-explicit-any
    const entry: any = report.placements.find((item: { id: string }) => item.id === placement.id);
    assert(entry, placement.id);
    // Controls must always bring their interactive markup or link to the unit's shared instance.
    const isControl = !["reading", "python"].includes(placement.action);
    const shared = report.sharedLinks.some((link: string) => link.startsWith(`${placement.id} → `));
    if (isControl) assert(entry.islands + entry.exampleParts.length > 0 || shared, `${placement.id} has no interactive markup`);
  }
  const roc = report.placements.find((item: { id: string }) => item.id === "classification_thresholds_roc--roc");
  // deno-lint-ignore no-explicit-any
  const rocExample = JSON.stringify(catalog).match(/"interaction_markup":"((?:[^"\\]|\\.)*)"/);
  assert(roc && rocExample, "the ROC example receives its slider markup");
  assert(rocExample[1].includes("type=\\\"range\\\"") && rocExample[1].includes("numbers"), "ROC slider and reading attach to the example");
  for (const match of bodies.matchAll(/data-atlas-interaction-part=\\"([^"\\]+)\\"/g)) {
    assert(placements.some((placement: { id: string }) => placement.id === match[1]), match[1]);
  }
});

Deno.test("every supplied form field survives composition with its scoped id", async () => {
  const { source, catalog } = await composed();
  const bodies = JSON.stringify(catalog).replace(/\\"/g, '"');
  const fragments = await loadInteractionFragments(source, (path: string) => Deno.readTextFile(new URL(path, atlasRoot)));
  const missing: string[] = [];
  for (const placement of source.interaction_placements) {
    for (const match of String(fragments[placement.fragment]).matchAll(/<(?:textarea|select|input)\b[^>]*\sid="([^"]+)"/g)) {
      if (!bodies.includes(`id="${placement.id}-${match[1]}"`)) missing.push(`${placement.id}#${match[1]}`);
    }
  }
  assertEquals(missing, []);
});

Deno.test("composed interaction ids are unique within each section", async () => {
  const { catalog } = await composed();
  const sections: { body?: string }[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (Array.isArray(record.implementation_sections)) sections.push(...record.implementation_sections as { body?: string }[]);
      Object.values(record).forEach(visit);
    }
  };
  visit(catalog);
  const dump = Deno.env.get("ATLAS_INTERACTION_DUMP");
  if (dump) {
    await Deno.mkdir(dump, { recursive: true });
    for (const [index, section] of sections.entries()) {
      if (section.body?.includes("data-atlas-interaction-part")) {
        const id = section.body.match(/data-atlas-interaction-part="([^"]+)"/)![1];
        await Deno.writeTextFile(`${dump}/${id}-${index}.html`, section.body.replace(/></g, ">\n<"));
      }
    }
  }
  for (const section of sections) {
    if (!section.body?.includes("data-atlas-interaction-part")) continue;
    const ids = [...section.body.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    assertEquals(ids.length, new Set(ids).size, `duplicate ids: ${ids.filter((id, index) => ids.indexOf(id) !== index)}`);
  }
});
