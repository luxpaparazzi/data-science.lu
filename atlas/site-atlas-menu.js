export function updateSiteAtlasMenu(config, entries) {
  if (!Array.isArray(entries) || !entries.length) throw new Error("Missing site_atlas_menu in the Atlas catalogue");
  const items = entries.map(({ label, targets }) => {
    if (typeof label !== "string" || !label || !Array.isArray(targets) ||
        typeof targets[0] !== "string" || !/^[a-z0-9_-]+$/i.test(targets[0])) {
      throw new Error("Invalid site_atlas_menu entry");
    }

    return `          - href: /data-atlas/${targets[0]}/\n            text: ${JSON.stringify(label)}\n`;
  }).join("");
  const pattern = /(      - text: "The data atlas"\r?\n        menu:\r?\n)[\s\S]*?(?=      # BEGIN ATLAS TOOLS\r?\n)/;
  if (!pattern.test(config)) throw new Error("Missing Data Atlas menu in _quarto.yml");
  return config.replace(pattern, (_, heading) => heading.replaceAll("\r\n", "\n") + items);
}

export function validateSiteToolsMenu(config, readingOrder) {
  const blocks = [...config.matchAll(/^      # BEGIN ATLAS TOOLS\r?\n([\s\S]*?)^      # END ATLAS TOOLS\r?$/gm)];
  if (blocks.length !== 1) throw new Error("Expected one marked Tools menu in _quarto.yml");
  if (!Array.isArray(readingOrder) || !readingOrder.length) throw new Error("Missing catalogue reading_order");
  const lines = blocks[0][1].split(/\r?\n/).filter((line) => /^\s*- href:/.test(line));
  if (!lines.length) throw new Error("The Tools menu has no destinations");
  const targets = new Set();
  for (const line of lines) {
    const match = line.match(/^\s*- href: ["']?\/data-atlas\/([a-z0-9_-]+)\/["']?\s*$/i);
    if (!match || !readingOrder.includes(match[1])) throw new Error(`Invalid Tools menu destination: ${line.trim()}`);
    if (targets.has(match[1])) throw new Error(`Duplicate Tools menu destination: ${match[1]}`);
    targets.add(match[1]);
  }
}
