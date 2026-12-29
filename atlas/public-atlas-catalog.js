export function publicAtlasCatalog(catalog) {
  if (!Array.isArray(catalog.demo_pages)) throw new Error("Missing catalogue demo pages");
  const privatePages = catalog.demo_pages.filter((page) => page.publication_status === "private_evaluation");
  for (const page of privatePages) {
    if (typeof page.id !== "string" || !page.id ||
        !/^demos\/[a-z0-9_-]+\/index\.html$/i.test(page.source_path ?? "") ||
        !/^\/demos\/[a-z0-9_-]+\/$/i.test(page.public_path ?? "")) {
      throw new Error("Invalid private demo record");
    }
  }
  const privateIds = new Set(privatePages.map((page) => page.id));
  const privateLink = (href) => {
    let url;
    try {
      url = new URL(href, "https://www.data-science.lu/assets/data_atlas/");
    } catch (error) {
      if (error instanceof TypeError) return false;
      throw error;
    }
    if (url.origin !== "https://www.data-science.lu") return false;
    return privatePages.some((page) => url.pathname === `/assets/data_atlas/${page.source_path}` ||
      url.pathname === page.public_path || url.pathname === `${page.public_path}index.html`);
  };
  const clean = (value, key = "") => {
    if (typeof value === "string") {
      return value.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (match, attributes, content) => {
        const href = attributes.match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2]?.replaceAll("&amp;", "&");
        return href && privateLink(href) ? content : match;
      });
    }
    if (Array.isArray(value)) {
      return value.filter((item) => {
        if (key === "demo_pages" && privateIds.has(item?.id)) return false;
        if (key === "related_demos" && privateIds.has(item)) return false;
        return !(item && typeof item === "object" && privateIds.has(item.page_id));
      }).map((item) => clean(item));
    }
    if (!value || typeof value !== "object") return value;
    if (privateIds.has(value.demo_id)) {
      if (typeof value.text !== "string" || !value.text) throw new Error("Missing private demo link text");
      return value.text;
    }
    return Object.fromEntries(Object.entries(value).map(([field, item]) => [field, clean(item, field)]));
  };
  const result = clean(catalog);
  const serialized = JSON.stringify(result);
  for (const page of privatePages) {
    if (serialized.includes(page.id) || serialized.includes(page.source_path) || serialized.includes(page.public_path)) {
      throw new Error(`Unresolved private demo reference: ${page.id}`);
    }
  }
  return result;
}
