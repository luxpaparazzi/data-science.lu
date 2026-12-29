import { presentationFor } from "./presentation.mjs";
import { contextualAtlasPages } from "./runtime/atlas-catalog-deltas.js";
import { createAtlasArt } from "./runtime/atlas-art.js";
import { formatted } from "./runtime/atlas-code-format.js";
import { createAtlasRenderParts } from "./runtime/atlas-render-parts.js";
import { toolTable } from "./runtime/atlas-tools.js";
import { experimentMarkup, seriesMarkup } from "./runtime/atlas-experiments.js";
import { benchmarkMarkup } from "./runtime/atlas-benchmark.js";

const escape = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function createStaticAtlasRenderer(catalog) {
  const pages = contextualAtlasPages(catalog);
  const byId = new Map(pages.map(page => [page.id, page]));
  const fragmentOwners = new Map(pages.flatMap(page =>
    [...(page.study_topics ?? []), ...(page.gap?.topics ?? [])].map(fragment => [fragment.id, page])));
  if (byId.size !== pages.length) throw new Error("Duplicate Atlas topic IDs");
  const topicUrl = id => {
    const topic = byId.get(id);
    if (!topic || topic.share?.url_path !== `/data-atlas/${id}/`) {
      throw new Error(`Missing or invalid Atlas topic URL: ${id}`);
    }
    return topic.share.url_path;
  };
  const link = (topic, label, fragment, className) =>
    `<a${className ? ` class="${escape(className)}"` : ""}${fragment ? " data-atlas-example" : ""} href="${escape(topicUrl(topic.id) + (fragment ? `#${encodeURIComponent(fragment)}` : ""))}">${escape(label ?? topic.name)}</a>`;
  const exampleLink = (topic, id, label) =>
    `<a data-atlas-example href="${escape(topicUrl(topic.id))}#${escape(encodeURIComponent(id))}">${escape(label)}</a>`;
  const artTopicUrl = id => {
    const route = catalog.supplementary_routes?.[id];
    if (route) return topicUrl(route.destination) + (route.fragment ? `#${encodeURIComponent(route.fragment)}` : "");
    if (!byId.has(id) && !fragmentOwners.has(id) && catalog.further_aliases?.[id]) return topicUrl(catalog.further_aliases[id]);
    return fragmentOwners.has(id)
      ? `${topicUrl(fragmentOwners.get(id).id)}#${encodeURIComponent(id)}` : topicUrl(id);
  };
  const presentation = presentationFor(catalog, artTopicUrl);
  const { art } = createAtlasArt({ catalog, byId, topicUrl: artTopicUrl, eager: true });
  const renderer = createAtlasRenderParts({
    catalog, all: pages, wanted: new Set(), link, exampleLink, formatted, toolTable, art,
    edition: topic => topic, experimentMarkup: topic => experimentMarkup(topic, false) + seriesMarkup(topic, false), benchmarkMarkup, presentation,
  });
  return {
    pages,
    render(id) {
      const topic = byId.get(id);
      if (!topic) throw new Error(`Unknown Atlas topic: ${id}`);
      const { className, html } = renderer.renderTopic(topic, pages.indexOf(topic));
      return `<section class="${escape(className)}" data-atlas-topic="${escape(id)}" aria-label="${escape(topic.name)}">${html}</section>`;
    },
  };
}
