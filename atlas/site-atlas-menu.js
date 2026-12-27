export function updateSiteAtlasMenu(config, entries) {
  if (!Array.isArray(entries) || !entries.length) throw new Error("Missing site_atlas_menu in the Atlas catalogue");
  const items = entries.map(({ label, targets }) => {
    if (typeof label !== "string" || !label || !Array.isArray(targets) ||
        typeof targets[0] !== "string" || !/^[a-z0-9_-]+$/i.test(targets[0])) {
      throw new Error("Invalid site_atlas_menu entry");
    }
    return `          - href: /data-atlas/${targets[0]}/\n            text: ${JSON.stringify(label)}\n`;
  }).join("");
  const pattern = /(      - text: "The data atlas"\r?\n        menu:\r?\n)[\s\S]*?(?=      - text: Tools\r?\n)/;
  if (!pattern.test(config)) throw new Error("Missing Data Atlas menu in _quarto.yml");
  return config.replace(pattern, (_, heading) => heading.replaceAll("\r\n", "\n") + items);
}
