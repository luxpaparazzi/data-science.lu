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

export function contextualAtlasPages(catalog) {
  return [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((c) => [
      { ...c.landing_page, c },
      ...(c.groups
        ? c.groups.flatMap((g) =>
          [g.landing_page, ...g.infographics, g.further].filter(Boolean).map((page) => ({ ...page, c, g })))
        : (c.infographics || []).map((page) => ({ ...page, c }))),
      ...[c.other_tools || c.further].filter(Boolean).map((page) => ({ ...page, c })),
    ]),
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
        site.displayed = example.code;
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
