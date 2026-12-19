import { sampleSetup } from "./atlas-example-data.js";
import { outputStatements } from "./atlas-example-output.js";
import { displayCode } from "./atlas-example-code.js";
import { sharedPythonSetup } from "./atlas-shared-python-data.js";
import { sqliteCode } from "./atlas-sql-code.js";

export function atlasPages(catalog) {
  return [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((chapter) => [
      chapter.landing_page,
      ...(chapter.groups
        ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics, group.further].filter(Boolean))
        : chapter.infographics || []),
      chapter.other_tools || chapter.further,
    ].filter(Boolean)),
  ];
}

export function mergeAtlasDeltas(catalog, gitOutputs) {
  const merged = structuredClone(catalog);
  const pending = new Set(Object.entries(gitOutputs).flatMap(([id, examples]) =>
    Object.keys(examples).map((title) => `${id}\0${title}`)));
  for (const page of atlasPages(merged)) {
    for (const example of page.examples || []) {
      const site = {};
      if (example.language === "Python") {
        site.sharedSetup = sharedPythonSetup(page.name, example.title);
        site.sampleSetup = sampleSetup(page.name, example.title);
        site.displayed = displayCode(page.name, example.title, example.code);
        site.extra = outputStatements(page.name, example.title);
      } else if (example.language === "SQL") {
        site.sqliteCode = sqliteCode(example.title, example.code);
      }
      const git = gitOutputs[page.id]?.[example.title];
      if (git && git.source === example.code) {
        site.output = git.output;
        pending.delete(`${page.id}\0${example.title}`);
      }
      example.site = site;
    }
  }
  return { catalog: merged, unmatched: [...pending] };
}
