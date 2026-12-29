type Chapter = { id: string; name: string };
type Catalog = { root_pages: unknown; chapters: Chapter[] };

export function atlasDisplayTitle(displayTitle: unknown, id: string): string {
  if (typeof displayTitle !== "string" || !displayTitle.trim()) {
    throw new Error(`Invalid ${id} seo.display_title`);
  }
  return displayTitle;
}

export type Editorial = {
  created_on: string;
  creation_basis: string;
  change_type: string;
  last_major_update_on: string | null;
  published_on?: string | null;
  sitemap_lastmod_on?: string | null;
};

export function editorialDates(editorial: Editorial, id: string): { published?: string; modified?: string; sitemapModified?: string } {
  const { created_on: created, creation_basis: basis, change_type: change, last_major_update_on: updated,
    published_on: published, sitemap_lastmod_on: sitemap } = editorial;
  const validDate = (date: string) => {
    const time = Date.parse(`${date}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(time) &&
      new Date(time).toISOString().slice(0, 10) === date;
  };
  if (!validDate(created) || !["confirmed", "first_recorded", "release_history"].includes(basis) ||
      !["new", "updated"].includes(change) || (updated !== null && !validDate(updated)) ||
      (published != null && !validDate(published)) || (sitemap != null && !validDate(sitemap)) ||
      (change === "updated") !== (updated !== null) ||
      (basis === "confirmed" && updated !== null && updated < created)) {
    throw new Error(`Invalid editorial dates for ${id}`);
  }
  return { published: published ?? undefined, modified: updated ?? undefined,
    sitemapModified: (sitemap === undefined ? updated : sitemap) ?? undefined };
}

export function catalogTopics<T extends { id: string }>(catalog: Catalog): { topic: T; chapter?: Chapter }[] {
  const result: { topic: T; chapter?: Chapter }[] = [];
  const ids = new Set<string>();
  const order = ["landing_page", "groups", "infographics", "further", "other_tools"];
  const visit = (value: unknown, chapter?: Chapter): void => {
    if (Array.isArray(value)) {
      value.forEach((item) => visit(item, chapter));
    } else if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if ("share" in record && "editorial" in record) {
        const topic = record as T;
        if (!topic.id || ids.has(topic.id)) throw new Error(`Invalid or duplicate Atlas ID: ${topic.id}`);
        ids.add(topic.id);
        result.push({ topic, chapter });
      } else {
        for (const key of order) if (key in record) visit(record[key], chapter);
        for (const [key, nested] of Object.entries(record)) if (!order.includes(key)) visit(nested, chapter);
      }
    }
  };
  visit(catalog.root_pages);
  for (const chapter of catalog.chapters) visit(chapter, chapter);
  return result;
}
