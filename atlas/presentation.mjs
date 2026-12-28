import "../assets/data_atlas/example-groups.js";

export function presentationFor(catalog, resolveTopic, resolveDemo = page => page.public_path) {
  const shared = globalThis.AtlasPresentation;
  const context = shared.context(catalog, resolveTopic, resolveDemo);
  return {
    ...context,
    order: page => shared.orderPanels(page, catalog),
    installGroups: shared.installGroups,
    code(page, renderSnippet) {
      return globalThis.groupAtlasExamples(catalog, page).map(group => {
        const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
        return `<details class="fold exampleCode" data-section="${escape(group.section)}" data-tech="${escape(group.technology)}"><summary>${escape(group.label)}</summary>` +
          group.list.map(({ e, k }) => renderSnippet(e, k, group)).join("") + "</details>";
      }).join("");
    },
  };
}
