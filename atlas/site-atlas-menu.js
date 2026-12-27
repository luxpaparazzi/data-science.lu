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

export function updateSiteToolsMenu(config, chapters) {
  const tools = chapters.find((chapter) => chapter.id === "tools");
  if (!tools?.groups) throw new Error("Missing Tools groups in the Atlas catalogue");
  const labels = new Map(tools.groups.map((group) => [group.landing, group.name]));
  if (tools.other_tools) labels.set(tools.other_tools.id, tools.other_tools.menu_title || tools.other_tools.name);
  const pattern = /(      - text: Tools\r?\n        menu:\r?\n)([\s\S]*?)(?=      # BEGIN ATLAS DIRECTORIES)/;
  if (!pattern.test(config)) throw new Error("Missing Tools menu in _quarto.yml");
  return config.replace(pattern, (_, heading, body) => heading + body.replace(
    /(          - href: \/data-atlas\/([a-z0-9_-]+)\/\r?\n            text: )[^\r\n]+/gi,
    (match, prefix, id) => {
      if (!labels.has(id)) throw new Error(`Unknown Tools menu page: ${id}`);
      return prefix + JSON.stringify(labels.get(id));
    },
  ));
}
