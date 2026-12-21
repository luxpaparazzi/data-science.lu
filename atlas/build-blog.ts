import { catalogTopics } from "./catalog-topics.ts";

type Topic = {
  id: string;
  blog_category: string;
  open_graph: { image_url: string; image_path: string; image_alt: string };
  seo: { h1: string; primary_topic: string; keywords: string[] };
  share: { url: string; url_path: string; hashtags: string[] };
  editorial: {
    created_on: string;
    creation_basis: string;
    last_major_update_on: string | null;
    change_type: string;
    blog_status: "new" | "updated" | "excluded";
    change_summary: string[];
  };
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        closed = true;
      } else field += char;
    } else if (char === '"' && !field && !closed) {
      quoted = true;
    } else if (char === "," || char === "\n" || char === "\r") {
      row.push(field);
      field = "";
      closed = false;
      if (char !== ",") {
        rows.push(row);
        row = [];
        if (char === "\r" && text[i + 1] === "\n") i++;
      }
    } else {
      if (char === '"' || closed) throw new Error("Invalid Pinterest CSV quoting");
      field += char;
    }
  }
  if (quoted) throw new Error("Unterminated Pinterest CSV field");
  if (row.length || field || closed) rows.push([...row, field]);
  return rows;
}

const [header, ...pinterestRows] = parseCsv(await Deno.readTextFile("assets/data_atlas/Pinterest.csv"));
const filenameColumn = header?.indexOf("Filename") ?? -1;
const altColumn = header?.indexOf("Alt text") ?? -1;
if (filenameColumn < 0 || altColumn < 0) throw new Error("Missing Pinterest CSV columns");
const pinterestAlt = new Map<string, string>();
for (const row of pinterestRows) {
  const filename = row[filenameColumn];
  const alt = row[altColumn]?.trim();
  if (row.length !== header.length || !filename || !alt || pinterestAlt.has(filename)) {
    throw new Error(`Invalid Pinterest CSV row for ${filename || "(missing filename)"}`);
  }
  pinterestAlt.set(filename, alt);
}
const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
const topics = catalogTopics<Topic>(catalog).map(({ topic }) => topic);
const entries = [];
for (const topic of topics) {
  const { id, seo, share, editorial, open_graph: og } = topic;
  if (!["new", "updated", "excluded"].includes(editorial?.blog_status)) {
    throw new Error(`Invalid Atlas blog status for ${id}`);
  }
  if (editorial.blog_status === "excluded") continue;
  const date = editorial?.last_major_update_on ?? editorial?.created_on;
  const validStrings = (items: unknown) => Array.isArray(items) && items.length > 0 &&
    items.every((value) => typeof value === "string" && value.trim());
  if (!/^[a-z0-9_-]+$/.test(id) || share?.url_path !== `/data-atlas/${id}/` ||
      share.url !== `https://www.data-science.lu${share.url_path}` ||
      !topic.blog_category?.trim() || !seo?.h1?.trim() || !seo.primary_topic?.trim() ||
      !validStrings(seo.keywords) || !validStrings(share.hashtags) ||
      !og?.image_alt?.trim() || !/^png\/[a-z0-9_-]+\.png$/.test(og.image_path) ||
      og.image_url !== `https://www.data-science.lu/data-atlas/${og.image_path}` ||
      !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      !["confirmed", "release_history", "first_recorded"].includes(editorial.creation_basis) ||
      !validStrings(editorial.change_summary) || editorial.change_summary.length < 2 ||
      editorial.change_summary.length > 4) {
    throw new Error(`Invalid Atlas blog metadata for ${id}`);
  }
  await Deno.stat(`assets/data_atlas/${og.image_path}`);
  const pinterestFilename = `${id}_pinterest.png`;
  let image = `/data-atlas/${og.image_path}`;
  let imageAlt = og.image_alt;
  try {
    const file = await Deno.stat(`assets/data_atlas/pinterest/${pinterestFilename}`);
    if (!file.isFile) throw new Error(`Pinterest image is not a file: ${pinterestFilename}`);
    const alt = pinterestAlt.get(pinterestFilename);
    if (!alt) throw new Error(`Missing Pinterest alt text for ${id}`);
    image = `/data-atlas/pinterest/${pinterestFilename}`;
    imageAlt = alt;
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
  entries.push({
    title: seo.h1, path: share.url_path, image,
    "image-alt": imageAlt, date, description: editorial.change_summary.join(" "),
    categories: [topic.blog_category],
    "atlas-summary": editorial.change_summary,
    "atlas-keywords": [...new Set(seo.keywords)],
    "atlas-hashtags": [...new Set(share.hashtags.map((tag) => tag.replace(/^#+/, "")))],
    "atlas-change-type": editorial.blog_status,
    "atlas-creation-basis": editorial.creation_basis,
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
