function catalogPages(catalog, contextual) {
  const page = (topic, c, g) => {
    if (!contextual || !c) return topic;
    return g ? { ...topic, c, g } : { ...topic, c };
  };
  return [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((chapter) => [
      page(chapter.landing_page, chapter),
      ...(chapter.groups
        ? chapter.groups.flatMap((group) =>
          [group.landing_page, ...group.infographics, group.further].filter(Boolean)
            .map((topic) => page(topic, chapter, group)))
        : (chapter.infographics || []).map((topic) => page(topic, chapter))),
      ...[chapter.other_tools || chapter.further].filter(Boolean).map((topic) => page(topic, chapter)),
    ].filter(Boolean)),
  ];
}

export function atlasPages(catalog) {
  return catalogPages(catalog, false);
}

export function contextualAtlasPages(catalog) {
  return catalogPages(catalog, true);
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
