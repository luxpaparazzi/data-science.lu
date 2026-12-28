import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { updateSiteAtlasMenu, validateSiteToolsMenu } from "./site-atlas-menu.js";

const cardCss = `.atlas-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,305px),1fr));gap:22px;align-items:start}.atlas-cards a{display:block;color:#17394d!important;text-decoration:none!important;background:#fff;border:1px solid #ccdfe5;border-radius:12px;overflow:hidden;height:100%}.atlas-cards img{width:100%;display:block;aspect-ratio:1200/630;object-fit:contain;background:#eef5f8}.atlas-cards h2{color:#006e66;font-size:1.26rem;margin:20px 20px 8px;padding:0;border:0}.atlas-cards p{margin:10px 20px 22px;line-height:1.5}.atlas-cards small{display:block;margin:10px 20px 22px;color:#496578}.atlas-cards a:hover h2,.atlas-cards a:focus-visible h2{text-decoration:underline}.atlas-cards a:focus-visible{outline:3px solid #138671}`;
const escapeHtml = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export function buildDirectories(atlas, config, assetExists) {
  if (!Array.isArray(atlas.site_tools_menu) || !atlas.site_tools_menu.length) {
    throw new Error("Missing catalogue site_tools_menu");
  }
  const toolTargets = new Set();
  for (const entry of atlas.site_tools_menu) {
    if (!entry?.label || typeof entry.label !== "string" ||
        typeof entry.target !== "string" || !atlas.reading_order.includes(entry.target)) {
      throw new Error(`Invalid catalogue Tools destination: ${entry?.target}`);
    }
    if (toolTargets.has(entry.target)) throw new Error(`Duplicate catalogue Tools destination: ${entry.target}`);
    toolTargets.add(entry.target);
  }

  const demoIds = new Set();
  const demos = [atlas.applied_project.demo_page, ...atlas.demo_pages].filter((item) => {
    if (!item.id) throw new Error("Missing catalogue demo ID");
    if (demoIds.has(item.id)) return false;
    demoIds.add(item.id);
    return true;
  });
  const groups = { demos, studies: atlas.study_pages };
  const pages = {};
  let menu = "";
  for (const [group, items] of Object.entries(groups)) {
    const title = group === "demos" ? "Demos" : "Studies";
    const seen = new Set();
    const cards = items.map((item) => {
      if (!item.public_path.startsWith(`/${group}/`) || seen.has(item.public_path) ||
          !assetExists(item.demo_path) || !assetExists(item.open_graph.image_path)) {
        throw new Error(`Check record ${item.id}`);
      }
      seen.add(item.public_path);
      return `<a href="${escapeHtml(item.public_path)}"><img loading="lazy" src="/assets/data_atlas/${escapeHtml(item.open_graph.image_path)}" alt=""><h2>${escapeHtml(item.menu_title || item.name)}</h2><p>${escapeHtml(item.directory_description || item.seo.description)}</p>${item.dataset_note ? `<small>${escapeHtml(item.dataset_note)}</small>` : ""}</a>`;
    }).join("\n");
    if (!cards) throw new Error(`Empty ${title}`);
    pages[group] = `---\ntitle: ${title}\npage-layout: full\n---\n\n\`\`\`{=html}\n<style>${cardCss}</style>\n<div class="atlas-cards">${cards}</div>\n\`\`\`\n`;
    menu += `      - text: ${title}\n        menu:\n`;
    if (group !== "demos") menu += `          - href: ${group}/index.qmd\n            text: All ${group}\n`;
    for (const item of items) {
      menu += `          - href: ${JSON.stringify(item.public_path)}\n            text: ${JSON.stringify(item.menu_title || item.name)}\n`;
    }
  }
  const block = /^      # BEGIN ATLAS DIRECTORIES\r?\n[\s\S]*?^      # END ATLAS DIRECTORIES/m;
  if (!block.test(config)) throw new Error("Missing Atlas directory menu markers in _quarto.yml");
  const toolsBlock = [
    "      # BEGIN ATLAS TOOLS", "      - text: Tools", "        menu:",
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
  const atlas = JSON.parse(readFileSync(`${root}infographics.json`, "utf8"));
  const config = readFileSync("_quarto.yml", "utf8");
  const output = buildDirectories(atlas, config, (path) => existsSync(root + path));
  for (const [group, content] of Object.entries(output.pages)) {
    mkdirSync(group, { recursive: true });
    const path = `${group}/index.qmd`;
    if (!existsSync(path) || readFileSync(path, "utf8") !== content) writeFileSync(path, content);
  }
  if (output.config !== config) writeFileSync("_quarto.yml", output.config);
}
