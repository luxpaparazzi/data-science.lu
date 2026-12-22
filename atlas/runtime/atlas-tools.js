const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function toolItems(catalog, topic) {
  return (topic.tools?.items || []).map((item) => {
    const tool = catalog.tool_catalogue[item.tool_id];
    if (!tool) throw new Error(`Unknown tool ${item.tool_id} in ${topic.id}`);
    return { ...tool, application: item.application };
  });
}

export function toolTable(catalog, pages, topic, full, topicLink) {
  const directory = catalog.tool_directory;
  const columns = full ? directory.columns : directory.local_columns;
  const entries = full ? Object.keys(catalog.tool_catalogue).map((tool_id) => ({ tool_id })) : topic.tools.items;
  const rows = entries.map((item) => {
    const tool = catalog.tool_catalogue[item.tool_id];
    if (!tool) throw new Error(`Unknown tool ${item.tool_id} in ${topic.id}`);
    const uses = pages.filter((page) => page.tools?.items.some((entry) => entry.tool_id === item.tool_id));
    const chapters = [...new Set(uses.map((page) => page.c.id))];
    return { tool, uses, chapters, application: item.application };
  });
  if (full) rows.sort((a, b) => a.tool.name.localeCompare(b.tool.name, "en"));
  const select = (field, label, options) => `<label>${esc(label)}<select data-field="${field}"><option value="">All</option>${
    options.map(([value, name]) => `<option value="${esc(value)}">${esc(name)}</option>`).join("")
  }</select></label>`;
  const providers = [...new Set(rows.map((row) => row.tool.provider).filter(Boolean))].sort();
  if (providers.length && !directory.filters[2]) throw new Error("Missing cloud provider filter label");
  const controls = rows.length >= 10 ? `<div class="toolFilters"><label>Search tools<input type="search" data-field="query" placeholder="Search tools"></label>${select("licence", directory.filters[0], catalog.tool_groups
    .filter((group) => rows.some((row) => row.tool.group === group)).map((group) => [group, group])) +
    select("section", directory.filters[1], catalog.chapters
      .filter((chapter) => rows.some((row) => row.chapters.includes(chapter.id))).map((chapter) => [chapter.id, chapter.name])) +
    (providers.length ? select("provider", directory.filters[2], providers.map((provider) => [provider, provider])) : "")}<button type="button">Reset</button><output aria-live="polite">${rows.length} of ${rows.length}</output></div>` : "";
  const body = rows.map(({ tool, uses, chapters, application }) => {
    const readings = (tool.readings || []).map((reading) =>
      `<a href="${esc(reading.url)}" target="_blank" rel="noopener noreferrer">${esc(reading.name)}</a>`).join(" ");
    const example = full && (tool.example || readings)
      ? `<div class="toolExample">${esc(tool.example || "")}${readings ? ` ${readings}` : ""}</div>` : "";
    const task = full ? example : `<div class="toolExample">${esc(application)}</div>`;
    const topics = full ? `<td data-label="${esc(columns[2])}">${uses.map((page) => topicLink(page)).join(" · ")}</td>` : "";
    return `<tr data-licence="${esc(tool.group)}" data-section="${esc(chapters.join(" "))}" data-provider="${esc(tool.provider || "")}"><th scope="row" data-label="${esc(columns[0])}"><a href="${esc(tool.url)}" target="_blank" rel="noopener noreferrer">${esc(tool.name)}</a></th><td data-label="${esc(columns[1])}">${esc(tool.introduction)}${task}</td>${topics}<td data-label="${esc(columns.at(-1))}"><b class="licenceTag">${esc(tool.group)}</b><small>${esc(tool.licence)}</small></td></tr>`;
  }).join("");
  return `<div class="directory"><p>${esc(full ? directory.intro : topic.tools.intro)}</p>${controls}<div class="toolTableScroll" role="region" aria-label="${esc(full ? directory.title : catalog.sections.find((section) => section.id === "tools").label)}" tabindex="0"><table><thead><tr>${columns.map((column) => `<th scope="col">${esc(column)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>${controls ? '<p hidden class="noTools">No matching tools. Try another combination or reset the filters.</p>' : ""}</div>`;
}

export function enableToolFilters(root) {
  const filter = (event) => {
    const bar = event.target.closest(".toolFilters");
    if (!bar || (event.type === "click" && !event.target.matches("button"))) return;
    const query = bar.querySelector('[data-field="query"]');
    const licence = bar.querySelector('[data-field="licence"]');
    const section = bar.querySelector('[data-field="section"]');
    const provider = bar.querySelector('[data-field="provider"]');
    if (event.type === "click") {
      query.value = licence.value = section.value = "";
      if (provider) provider.value = "";
    }
    const search = query.value.trim().toLocaleLowerCase();
    const directory = bar.closest(".directory");
    const rows = directory.querySelectorAll("tbody tr");
    let count = 0;
    for (const row of rows) {
      row.hidden = Boolean((licence.value && licence.value !== row.dataset.licence) ||
        (section.value && !row.dataset.section.split(" ").includes(section.value)) ||
        (provider?.value && provider.value !== row.dataset.provider) ||
        (search && !row.textContent.toLocaleLowerCase().includes(search)));
      if (!row.hidden) count++;
    }
    bar.querySelector("output").textContent = `${count} of ${rows.length}`;
    directory.querySelector(".noTools").hidden = count > 0;
  };
  root.addEventListener("input", filter);
  root.addEventListener("change", filter);
  root.addEventListener("click", filter);
}
