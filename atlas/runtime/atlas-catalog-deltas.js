import { displayCode } from "./atlas-example-code.js";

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
        site.displayed = displayCode(page.name, example.title, example.code);
        if (page.name === "Python Package Development" &&
            example.title === "Unit tests — check the mean and reject empty samples") {
          site.sampleSetup = `# Standalone in-memory substitute for the example package.
import sys
import types
import numpy as np

patient_tools = types.ModuleType("patient_tools")
def mean_days(values):
    if len(values) == 0:
        raise ValueError("Empty sample")
    return float(np.mean(values))
patient_tools.mean_days = mean_days
sys.modules["patient_tools"] = patient_tools`;
        }
      } else if (example.language === "SQL") {
        site.sqliteCode = example.dialect === "SQLite" ? example.code : undefined;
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
