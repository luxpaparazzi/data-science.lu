import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { updateSiteAtlasMenu, validateSiteToolsMenu } from "./site-atlas-menu.js";
import { CATALOGUE_FILE } from "./catalogue.js";

const escapeHtml = (text) => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const directoryGroups = [
  { name: "demos", collection: "demo_pages" },
  { name: "studies", collection: "study_pages" },
];
const applicationMarker = "<!-- Generated Atlas application mount; maintained by atlas/build-directories.mjs. -->";

export function renderApplicationMount(page, routes) {
  const title = requiredString(page.seo?.display_title, page.id, "seo.display_title");
  const description = requiredString(page.seo?.description, page.id, "seo.description");
  const canonical = requiredString(page.seo?.canonical_url, page.id, "seo.canonical_url");
  return `---
title: ${JSON.stringify(title)}
pagetitle: ${JSON.stringify(page.seo.title)}
description: ${JSON.stringify(description)}
canonical-url: ${JSON.stringify(canonical)}
page-layout: full
toc: false
body-classes: atlas-application-page
---

${applicationMarker}

\`\`\`{=html}
<link rel="stylesheet" href="/assets/atlas-application-frame.css">
<iframe class="atlas-application-frame" title="${escapeHtml(title)}" data-source="${escapeHtml(`/assets/data_atlas/${page.source_path}`)}" data-routes="${escapeHtml(JSON.stringify(routes))}"></iframe>
<script type="module" src="/assets/atlas-application-frame.js"></script>
\`\`\`
`;
}

function requiredString(value, id, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Invalid catalogue record ${id}: ${field}`);
  }
  return value;
}

function validateSourcePath(path, id, field, assetExists) {
  if (typeof path !== "string" || path.startsWith("/") ||
      path.split("/").some((part) => !part || part === "." || part === "..") ||
      !assetExists(path)) {
    throw new Error(`Invalid catalogue record ${id}: ${field} (${path})`);
  }
}

function imageDimensions(image, id) {
  const width = image?.width ?? image?.image_width;
  const height = image?.height ?? image?.image_height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error(`Invalid catalogue record ${id}: open_graph dimensions`);
  }
  return { width, height };
}

function replaceMarkedRegion(template, group, begin, end, content) {
  if (template.split(begin).length !== 2 || template.split(end).length !== 2) {
    throw new Error(`Expected one ${begin} and ${end} marker in ${group}/index.qmd`);
  }
  const escapePattern = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escapePattern(begin)}\\r?\\n[\\s\\S]*?^${escapePattern(end)}$`, "m");
  if (!pattern.test(template)) throw new Error(`Invalid marker order in ${group}/index.qmd`);
  return template.replace(pattern, `${begin}\n${content}\n${end}`);
}

function renderDirectoryTemplate(template, group, overview, cards) {
  const titleMarker = "# ATLAS_DIRECTORY_TITLE";
  const titlePattern = /^title: .* # ATLAS_DIRECTORY_TITLE$/m;
  if (template.split(titleMarker).length !== 2 || !titlePattern.test(template)) {
    throw new Error(`Expected one ${titleMarker} marker in ${group}/index.qmd`);
  }
  let output = template.replace(titlePattern, `title: ${JSON.stringify(overview.title)} ${titleMarker}`);
  const metadata = [
    `pagetitle: ${JSON.stringify(overview.seo.title)}`,
    `description: ${JSON.stringify(overview.seo.description)}`,
    `canonical-url: ${JSON.stringify(overview.seo.canonical_url)}`,
  ].join("\n");
  output = replaceMarkedRegion(output, group, "# BEGIN ATLAS DIRECTORY SEO", "# END ATLAS DIRECTORY SEO", metadata);
  return replaceMarkedRegion(
    output,
    group,
    "<!-- BEGIN ATLAS DIRECTORY CARDS -->",
    "<!-- END ATLAS DIRECTORY CARDS -->",
    cards,
  );
}

export function buildDirectories(atlas, config, assetExists, templates = {}, { includePrivate = false } = {}) {
  if (!Array.isArray(atlas.site_tools_menu) || !atlas.site_tools_menu.length) {
    throw new Error("Missing catalogue site_tools_menu");
  }
  if (!Array.isArray(atlas.reading_order)) throw new Error("Missing catalogue reading_order");
  const toolsChapter = atlas.chapters?.find((chapter) => chapter.id === "tools");
  if (typeof toolsChapter?.name !== "string" || !toolsChapter.name.trim() ||
      typeof toolsChapter.landing !== "string" || !atlas.reading_order.includes(toolsChapter.landing)) {
    throw new Error("Invalid catalogue Tools chapter landing");
  }
  const toolTargets = new Set([toolsChapter.landing]);
  for (const entry of atlas.site_tools_menu) {
    if (!entry?.label || typeof entry.label !== "string" ||
        typeof entry.target !== "string" || !atlas.reading_order.includes(entry.target)) {
      throw new Error(`Invalid catalogue Tools destination: ${entry?.target}`);
    }
    if (toolTargets.has(entry.target)) throw new Error(`Duplicate catalogue Tools destination: ${entry.target}`);
    toolTargets.add(entry.target);
  }

  if (!atlas.directory_pages || typeof atlas.directory_pages !== "object") {
    throw new Error("Missing catalogue directory_pages");
  }

  const allIds = new Set();
  const allRoutes = new Set();
  const records = {};
  const overviews = {};
  for (const group of directoryGroups) {
    const overview = atlas.directory_pages[group.name];
    if (!overview || overview.collection !== group.collection ||
        !Array.isArray(atlas[group.collection])) {
      throw new Error(`Invalid directory collection for ${group.name}: expected ${group.collection}`);
    }
    const overviewId = requiredString(overview.id, group.name, "id");
    requiredString(overview.title, overviewId, "title");
    requiredString(overview.menu_title, overviewId, "menu_title");
    requiredString(overview.overview_label, overviewId, "overview_label");
    requiredString(overview.public_path, overviewId, "public_path");
    validateSourcePath(overview.source_path, overviewId, "source_path", assetExists);
    if (overview.public_path !== `/${group.name}/`) {
      throw new Error(`Invalid catalogue record ${overviewId}: public_path (${overview.public_path})`);
    }
    for (const field of ["title", "description", "canonical_url"]) {
      requiredString(overview.seo?.[field], overviewId, `seo.${field}`);
    }
    let canonical;
    try {
      canonical = new URL(overview.seo.canonical_url);
    } catch {
      throw new Error(`Invalid catalogue record ${overviewId}: seo.canonical_url`);
    }
    if (canonical.protocol !== "https:" || canonical.pathname !== overview.public_path ||
        canonical.search || canonical.hash) {
      throw new Error(`Invalid catalogue record ${overviewId}: seo.canonical_url`);
    }
    if (allIds.has(overviewId)) throw new Error(`Duplicate catalogue ID: ${overviewId}`);
    allIds.add(overviewId);
    overviews[group.name] = overview;
    records[group.name] = atlas[group.collection];
  }

  for (const group of directoryGroups) {
    for (const item of records[group.name]) {
      const id = requiredString(item?.id, group.name, "id");
      if (allIds.has(id)) throw new Error(`Duplicate catalogue ID: ${id}`);
      allIds.add(id);
      requiredString(item.public_path, id, "public_path");
      if (!new RegExp(`^/${group.name}/[a-z0-9_-]+/$`, "i").test(item.public_path) ||
          allRoutes.has(item.public_path)) {
        throw new Error(`Invalid catalogue record ${id}: public_path (${item.public_path})`);
      }
      allRoutes.add(item.public_path);
      validateSourcePath(item.source_path, id, "source_path", assetExists);
      const label = item.menu_title || item.name;
      requiredString(label, id, "menu_title/name");
      requiredString(item.directory_description, id, "directory_description");
      validateSourcePath(item.open_graph?.image_path, id, "open_graph.image_path", assetExists);
      requiredString(item.open_graph?.image_alt, id, "open_graph.image_alt");
      imageDimensions(item.open_graph, id);
      if (item.dataset_note !== undefined) requiredString(item.dataset_note, id, "dataset_note");
    }
  }

  const demosById = new Map(records.demos.map((item) => [item.id, item]));
  const studiesById = new Map(records.studies.map((item) => [item.id, item]));
  function validateReferences(ids, available, source, field) {
    if (ids === undefined) return;
    if (!Array.isArray(ids)) throw new Error(`Invalid catalogue reference list ${source}.${field}`);
    for (const id of ids ?? []) {
      if (!available.has(id)) throw new Error(`Invalid catalogue reference ${source}.${field}: ${id}`);
    }
  }
  validateReferences(atlas.applied_project?.related_demos, demosById, "applied_project", "related_demos");
  for (const demo of records.demos) {
    validateReferences(demo.builds_on === undefined ? [] :
      Array.isArray(demo.builds_on) ? demo.builds_on : [demo.builds_on], demosById, demo.id, "builds_on");
    validateReferences(demo.study_id ? [demo.study_id] : [], studiesById, demo.id, "study_id");
  }
  for (const study of records.studies) {
    validateReferences(study.related_demos, demosById, study.id, "related_demos");
  }

  const pages = {};
  let menu = "";
  for (const group of directoryGroups) {
    const overview = overviews[group.name];
    const items = records[group.name].filter((item) =>
      includePrivate || item.publication_status !== "private_evaluation");
    const cards = items.map((item) => {
      const { width, height } = imageDimensions(item.open_graph, item.id);
      return `<a href="${escapeHtml(item.public_path)}" data-id="${escapeHtml(item.id)}"><img loading="lazy" decoding="async" src="/assets/data_atlas/${escapeHtml(item.open_graph.image_path)}" alt="${escapeHtml(item.open_graph.image_alt)}" width="${width}" height="${height}"><h2>${escapeHtml(item.menu_title || item.name)}</h2><p>${escapeHtml(item.directory_description)}</p>${item.dataset_note ? `<small>${escapeHtml(item.dataset_note)}</small>` : ""}</a>`;
    }).join("\n");
    if (!cards) throw new Error(`Empty ${overview.title}`);
    const template = templates[group.name] ?? readFileSync(`${group.name}/index.qmd`, "utf8");
    pages[group.name] = renderDirectoryTemplate(
      template,
      group.name,
      overview,
      `<div class="atlas-cards atlas-cards-${group.name}" data-atlas-directory="${group.name}">\n${cards}\n</div>`,
    );
    menu += `      - text: ${JSON.stringify(overview.menu_title)}\n        menu:\n`;
    menu += `          - href: ${JSON.stringify(overview.public_path)}\n            text: ${JSON.stringify(overview.overview_label)}\n`;
    for (const item of items) {
      menu += `          - href: ${JSON.stringify(item.public_path)}\n            text: ${JSON.stringify(item.menu_title || item.name)}\n`;
    }
  }
  const block = /^      # BEGIN ATLAS DIRECTORIES\r?\n[\s\S]*?^      # END ATLAS DIRECTORIES/m;
  if (!block.test(config)) throw new Error("Missing Atlas directory menu markers in _quarto.yml");
  const toolsBlock = [
    "      # BEGIN ATLAS TOOLS", "      - text: Tools", "        menu:",
    `          - href: ${JSON.stringify(`/data-atlas/${toolsChapter.landing}/`)}`,
    `            text: ${JSON.stringify(toolsChapter.name)}`,
    ...atlas.site_tools_menu.flatMap((entry) => [
      `          - href: ${JSON.stringify(`/data-atlas/${entry.target}/`)}`,
      `            text: ${JSON.stringify(entry.label)}`,
    ]),
    "      # END ATLAS TOOLS",
  ].join("\n");
  const toolsPattern = /^      # BEGIN ATLAS TOOLS\r?\n[\s\S]*?^      # END ATLAS TOOLS/m;
  if (!toolsPattern.test(config)) throw new Error("Missing Atlas Tools menu markers in _quarto.yml");
  const updated = updateSiteAtlasMenu(config, atlas.site_atlas_menu).replace(toolsPattern, () => toolsBlock)
    .replace(block, () => `      # BEGIN ATLAS DIRECTORIES\n${menu}      # END ATLAS DIRECTORIES`);
  validateSiteToolsMenu(updated, atlas.reading_order);
  return { pages, config: updated };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = "assets/data_atlas/";
  const atlas = JSON.parse(readFileSync(`${root}${CATALOGUE_FILE}`, "utf8"));
  const config = readFileSync("_quarto.yml", "utf8");
  const output = buildDirectories(atlas, config, (path) => existsSync(root + path));
  for (const [group, content] of Object.entries(output.pages)) {
    const path = `${group}/index.qmd`;
    if (readFileSync(path, "utf8") !== content) writeFileSync(path, content);
  }
  if (output.config !== config) writeFileSync("_quarto.yml", output.config);
  const publicPages = [...atlas.demo_pages, ...atlas.study_pages]
    .filter((page) => page.publication_status !== "private_evaluation");
  const routes = publicPages.map(({ source_path, public_path }) => ({ source_path, public_path }));
  for (const page of publicPages) {
    const path = `.${page.public_path}index.qmd`;
    const existing = existsSync(path) ? readFileSync(path, "utf8") : null;
    if (existing !== null && !existing.includes(applicationMarker)) continue;
    const content = renderApplicationMount(page, routes);
    if (existing !== content) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
  }
}
