function catalogPages(catalog, contextual) {
  const page = (topic, c, g) => {
    if (!contextual || !c) return topic;
    return g ? { ...topic, c, g } : { ...topic, c };
  };
  const chapterPages = (chapter) => [
      page(chapter.landing_page, chapter),
      ...(chapter.groups
        ? chapter.groups.flatMap((group) =>
          [group.landing_page, ...group.infographics, group.further].filter(Boolean)
            .map((topic) => page(topic, chapter, group)))
        : (chapter.infographics || []).map((topic) => page(topic, chapter))),
      ...[chapter.other_tools || chapter.further].filter(Boolean).map((topic) => page(topic, chapter)),
    ].filter(Boolean);
  const pages = [...catalog.root_pages, ...catalog.chapters.flatMap(chapterPages)];
  if (!catalog.reading_order) return pages;
  const byId = new Map(pages.map((topic) => [topic.id, topic]));
  if (byId.size !== pages.length || catalog.reading_order.length !== pages.length ||
      new Set(catalog.reading_order).size !== pages.length ||
      catalog.reading_order.some((id) => !byId.has(id))) {
    throw new Error("Atlas reading_order must contain every catalogue page exactly once");
  }
  return catalog.reading_order.map((id) => byId.get(id));
}

export function atlasPages(catalog) {
  return catalogPages(catalog, false);
}

export function contextualAtlasPages(catalog) {
  return catalogPages(catalog, true);
}

export function atlasExampleResultKey(page, example, index) {
  return `${page.id}\0${example.id ? `id:${example.id}` : `index:${index}`}`;
}

export function mergeAtlasDeltas(catalog, gitOutputs) {
  const merged = structuredClone(catalog);
  const pending = new Set(Object.entries(gitOutputs).flatMap(([id, examples]) =>
    Object.keys(examples).map((title) => `${id}\0${title}`)));
  for (const page of atlasPages(merged)) {
    for (const [index, example] of (page.examples || []).entries()) {
      const site = { resultKey: atlasExampleResultKey(page, example, index) };
      if (example.language === "Python") {
        site.displayed = example.code;
      } else if (example.language === "SQL") {
        site.sqliteCode = example.dialect === "SQLite" ? example.code : undefined;
      }
      const git = gitOutputs[page.id]?.[example.title];
      if (git && example.runner === "isomorphic-git" && example.browser_runnable === true &&
          example.code === example.git_lab?.commands && git.source === example.local_source) {
        pending.delete(`${page.id}\0${example.title}`);
      } else if (git && git.source === example.code) {
        site.output = git.output;
        pending.delete(`${page.id}\0${example.title}`);
      }
      example.site = site;
    }
  }
  return { catalog: merged, unmatched: [...pending] };
}
