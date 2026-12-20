type Chapter = { id: string; name: string };
type Catalog = { root_pages: unknown; chapters: Chapter[] };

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
