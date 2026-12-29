import { atlasDisplayTitle, catalogTopics } from "./catalog-topics.ts";

type Topic = {
  id: string;
  blog_category: string;
  seo: { title: string; display_title: string; primary_topic: string; keywords: string[] };
  pinterest: { image_path: string; image_alt: string };
  share: { url: string; url_path: string; hashtags: string[] };
  editorial: {
    created_on: string;
    last_major_update_on: string | null;
    blog_status: "new" | "updated" | "excluded";
    date_label: "New" | "Split" | "Updated";
    blog_excerpt: string;
  };
};

const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
const policy = catalog.blog_policy;
if (JSON.stringify(policy?.card?.fields) !== JSON.stringify(["blog_category", "sitemap_lastmod", "seo.display_title", "editorial.blog_excerpt"]) ||
    policy.card.max_keywords !== 0 || policy.card.max_hashtags !== 0 ||
    policy.card.show_image !== false || policy.card.show_status !== false ||
    JSON.stringify(policy.include_statuses) !== JSON.stringify(["new", "updated"])) {
  throw new Error("Unsupported Atlas blog policy");
}
const topics = catalogTopics<Topic>(catalog).map(({ topic }) => topic);
const entries = [];
for (const topic of topics) {
  const { id, seo, share, editorial, pinterest } = topic;
  if (!["new", "updated", "excluded"].includes(editorial?.blog_status)) {
    throw new Error(`Invalid Atlas blog status for ${id}`);
  }
  if (!policy.include_statuses.includes(editorial.blog_status)) continue;
  const date = editorial?.last_major_update_on ?? editorial?.created_on;
  const validStrings = (items: unknown) => Array.isArray(items) && items.length > 0 &&
    items.every((value) => typeof value === "string" && value.trim());
  if (!/^[a-z0-9_-]+$/.test(id) || share?.url_path !== `/data-atlas/${id}/` ||
      share.url !== `https://www.data-science.lu${share.url_path}` ||
      !topic.blog_category?.trim() || !seo?.title?.trim() || !seo.primary_topic?.trim() ||
      !/^png\/[a-z0-9_-]+_pinterest\.png$/.test(pinterest?.image_path ?? "") ||
      !pinterest?.image_alt?.trim() ||
      !validStrings(seo.keywords) ||
      !editorial.blog_excerpt?.trim() ||
      !["New", "Split", "Updated"].includes(editorial.date_label) ||
      !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      !editorial.created_on) {
    throw new Error(`Invalid Atlas blog metadata for ${id}`);
  }
  if (!(await Deno.stat(`assets/data_atlas/${pinterest.image_path}`)).isFile) {
    throw new Error(`Invalid Atlas blog image for ${id}`);
  }
  entries.push({
    title: atlasDisplayTitle(seo.display_title, id), path: share.url_path, date, description: editorial.blog_excerpt,
    "atlas-date-label": editorial.date_label,
    "atlas-image": `/data-atlas/${pinterest.image_path}`, "atlas-image-alt": pinterest.image_alt,
    categories: [topic.blog_category],
    "atlas-keywords": [...new Set(seo.keywords)],
    "atlas-hashtags": [...new Set(share.hashtags.map((tag) => tag.replace(/^#+/, "")))],
    "atlas-generated": true,
  });
}
entries.sort((a, b) => b.date.localeCompare(a.date));
for (const language of ["en", "fr", "de"]) {
  const path = `_translations/blog-${language}.yml`;
  const metadata = JSON.parse(await Deno.readTextFile(path));
  if (!Array.isArray(metadata.listing?.contents)) throw new Error(`Invalid blog listing: ${path}`);
  metadata.listing.contents = metadata.listing.contents.filter((entry: unknown) =>
    !entry || typeof entry !== "object" || !("atlas-generated" in entry) ||
    entry["atlas-generated"] !== true
  );
  metadata.listing.contents.push(...entries);
  await Deno.writeTextFile(path, JSON.stringify(metadata, null, 2) + "\n");
}
