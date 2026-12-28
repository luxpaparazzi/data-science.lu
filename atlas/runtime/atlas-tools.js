const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function toolItems(catalog, topic) {
  return (topic.tools?.items || []).map((item) => {
    const tool = catalog.tool_catalogue[item.tool_id];
    if (!tool) throw new Error(`Unknown tool ${item.tool_id} in ${topic.id}`);
    return {
      ...tool,
      name: item.display_name || tool.name,
      application: item.application,
      tutorial_id: item.overview_id ?? item.tutorial_id ?? tool.overview_id ?? tool.tutorial_id,
      lesson_id: item.lesson_id ?? tool.lesson_id,
      lesson_anchor: item.lesson_anchor ?? tool.lesson_anchor,
    };
  });
}

function tutorialLink(pages, id, currentId, topicLink, label = "(check our Tutorial)", fragment) {
  if (!id || (id === currentId && !fragment)) return "";
  const page = pages.find((candidate) => candidate.id === id);
  if (page) return `<br>${topicLink(page, label, fragment, "tutorialLink")}`;
  const target = pages.flatMap((page) => (page.gap?.topics ?? [])
    .filter((subject) => subject.id === id)
    .map((subject) => ({ page, subject })))[0];
  if (!target) throw new Error(`Unknown tutorial ${id}`);
  return `<br>${topicLink(target.page, label, target.subject.id, "tutorialLink")}`;
}

export function toolTable(catalog, pages, topic, full, topicLink) {
  const directory = catalog.tool_directory;
  const configuredColumns = topic.tools?.columns || directory.local_columns;
  const hasApplication = !full && configuredColumns.length >= 4 &&
    topic.tools.items.some((item) => item.choose_when);
  const columns = full ? directory.columns : hasApplication ? configuredColumns :
    configuredColumns.length >= 4 ? [configuredColumns[0], configuredColumns[1], configuredColumns.at(-1)] : configuredColumns;
  const entries = full ? Object.keys(catalog.tool_catalogue).map((tool_id) => ({ tool_id })) : topic.tools.items;
  const rows = entries.map((item) => {
    const tool = catalog.tool_catalogue[item.tool_id];
    if (!tool) throw new Error(`Unknown tool ${item.tool_id} in ${topic.id}`);
    const references = new Map();
    const addReference = (url, label) => {
      if (url && url !== tool.url && !references.has(url)) references.set(url, label);
    };
    const addItemReferences = (entry) => {
      addReference(entry.reference_url, "Reference documentation");
      addReference(entry.feature_url, entry.feature_name || "Feature documentation");
    };
    addItemReferences(item);
    addReference(tool.reference_url, "Reference documentation");
    for (const reading of tool.readings || []) addReference(reading.url, reading.name);
    const tutorialId = item.overview_id ?? item.tutorial_id ?? tool.overview_id ?? tool.tutorial_id;
    const uses = new Map();
    for (const page of pages) {
      if (page.tools?.items.some((entry) => entry.tool_id === item.tool_id)) {
        uses.set(page.id, { page, link: topicLink(page) });
      }
      for (const subject of page.gap?.topics ?? []) {
        if (subject.id !== tutorialId && subject.tools?.items.some((entry) => entry.tool_id === item.tool_id)) {
          uses.set(subject.id, { page, link: topicLink(page, subject.title, subject.id) });
        }
      }
      if (full) {
        for (const subject of [page, ...(page.gap?.topics ?? []), ...(page.study_topics ?? [])]) {
          for (const entry of subject.tools?.items ?? []) {
            if (entry.tool_id === item.tool_id) addItemReferences(entry);
          }
        }
      }
    }
    const chapters = [...new Set([...uses.values()].map(({ page }) => page.c?.id).filter(Boolean))];
    return { tool, references, uses: [...uses.values()].map(({ link }) => link), chapters, application: item.application,
      displayName: item.display_name || tool.name, chooseWhen: item.choose_when, groupTitle: item.group_title,
      tutorial_id: tutorialId, lesson_id: item.lesson_id ?? tool.lesson_id,
      lesson_anchor: item.lesson_anchor ?? tool.lesson_anchor };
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
  let previousGroup;
  const body = rows.map(({ tool, references, uses, chapters, application, displayName, chooseWhen, groupTitle, tutorial_id, lesson_id, lesson_anchor }) => {
    const example = full && tool.example ? `<div class="toolExample">${esc(tool.example)}</div>` : "";
    const task = full ? example : hasApplication ? esc(application) :
      `${esc(tool.introduction)}<div class="toolExample">${esc(application)}</div>`;
    const tutorial = tutorialLink(pages, tutorial_id, topic.id, topicLink);
    const lesson = lesson_id !== tutorial_id || lesson_anchor
      ? tutorialLink(pages, lesson_id, topic.id, topicLink, "(Atlas topic)", lesson_anchor) : "";
    const documentation = [...references].map(([url, label]) =>
      `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join(" · ");
    const topics = full ? `<td data-label="${esc(columns[2])}">${uses.join(" · ")}</td>` : "";
    const group = !full && groupTitle && groupTitle !== previousGroup
      ? `<tr class="toolGroup"><th colspan="${columns.length}" scope="colgroup">${esc(groupTitle)}</th></tr>` : "";
    previousGroup = groupTitle;
    const applicationCell = hasApplication ? `<td data-label="${esc(columns[2])}">${esc(chooseWhen)}</td>` : "";
    return `${group}<tr data-licence="${esc(tool.group)}" data-section="${esc(chapters.join(" "))}" data-provider="${esc(tool.provider || "")}"><th scope="row" data-label="${esc(columns[0])}"><a href="${esc(tool.url)}" target="_blank" rel="noopener noreferrer">${esc(displayName)}</a>${lesson}${tutorial}${documentation ? `<br><small>${documentation}</small>` : ""}</th><td data-label="${esc(columns[1])}">${full ? esc(tool.introduction) + task : task}</td>${topics}${applicationCell}<td data-label="${esc(columns.at(-1))}"><b class="licenceTag">${esc(tool.group)}</b><small>${esc(tool.licence)}</small></td></tr>`;
  }).join("");
  const introductions = full ? "" : Object.entries({ ...topic.tool_introductions, ...topic.tools.parent_introductions })
    .map(([id, text]) => {
      const tool = catalog.tool_catalogue[id];
      if (!tool) throw new Error(`Unknown tool introduction ${id} in ${topic.id}`);
      const name = tool.name;
      const prose = String(text);
      const rest = prose.toLocaleLowerCase().startsWith(name.toLocaleLowerCase()) ? prose.slice(name.length) : ` ${prose}`;
      return `<p><a href="${esc(tool.url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>${esc(rest)}</p>`;
    }).join("");
  return `<div class="directory">${topic.tools?.intro || full ? `<p>${esc(full ? directory.intro : topic.tools.intro)}</p>` : ""}${introductions}${controls}${rows.length ? `<div class="toolTableScroll" role="region" aria-label="${esc(full ? directory.title : catalog.sections.find((section) => section.id === "tools").label)}" tabindex="0"><table><thead><tr>${columns.map((column) => `<th scope="col">${esc(column)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>` : ""}${controls ? '<p hidden class="noTools">No matching tools. Try another combination or reset the filters.</p>' : ""}</div>`;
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
    const rows = directory.querySelectorAll("tbody tr[data-licence]");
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
