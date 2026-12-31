const escape = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function normalizeAtlasSearch(value) {
  return String(value).toLowerCase()
    .replace(/(visual|general|standard|optim|normal|harmon|special|categor|random|organ|summar|recogn|author|regular|priorit|material)is(ation|ations|e|es|ed|ing)\b/g, "$1iz$2")
    .replace(/\bbox[ -]?plots?\b/g, "boxplot").replace(/\bmodelling\b/g, "modeling")
    .replace(/\bneighbour/g, "neighbor").replace(/\bcolour/g, "color");
}

export function renderAtlasDirectoryLink(version) {
  if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) {
    throw new Error("Invalid atlas_version");
  }
  const label = version === undefined ? "" : `Data Atlas version ${version}`;
  return `<p class="atlas-directory-link"><a href="/atlas-topics.html">All Atlas topics</a>${
    label ? `<span class="atlas-version" title="${escape(label)}"><span class="visually-hidden">${escape(label)}</span><span aria-hidden="true">v${version}</span></span>` : ""
  }</p>`;
}

export function atlasBreadcrumb(data, id) {
  const page = data.pages.find((entry) => entry.id === id);
  if (!page) throw new Error(`Unknown breadcrumb topic: ${id}`);
  const chapter = data.chapters.find((entry) => entry.id === page.chapter);
  if (!chapter) return [{ id: page.id, name: page.id === "data_disciplines" ? "Disciplines" : page.name }];
  const items = [{ id: chapter.landing, name: chapter.name }];
  // Breadcrumbs follow the sidebar: tools_navigation clusters, their child labels and sibling pages.
  const cluster = (data.tools_navigation || []).find((entry) => entry.children.some((child) => child.id === page.group));
  const group = chapter.groups.find((entry) => entry.landing === page.group);
  if (cluster) {
    items.push({ id: cluster.landing, name: cluster.label });
    const child = cluster.children.find((entry) => entry.id === page.id);
    if (!child) {
      const owner = cluster.children.find((entry) => entry.id === page.group);
      items.push({ id: owner.id, name: owner.label });
    }
    items.push({ id: page.id, name: child?.label || page.menu_title || page.name });
  } else {
    if (group) items.push({ id: group.landing, name: group.name });
    const lessonGroup = (chapter.lesson_groups || []).find((entry) => entry.lessons.includes(page.id));
    if (lessonGroup && lessonGroup.heading_target !== page.id) {
      items.push({ id: lessonGroup.heading_target || lessonGroup.lessons[0], name: lessonGroup.name });
    }
    if ((page.id !== chapter.landing || chapter.include_landing_in_list) &&
        !(page.id === group?.landing && !group.include_landing_in_list)) {
      items.push({ id: page.id, name: page.id === chapter.landing ? page.menu_title || page.name : page.name });
    }
  }
  if (chapter.landing !== "tools-overview") items.unshift({ id: "data_disciplines", name: "Disciplines" });
  return items.filter((entry, position) => !position || navigationLabel(entry.name) !== navigationLabel(items[position - 1].name));
}

// Labels that differ only in case, punctuation or "&"/"and" count as identical.
export const navigationLabel = (value) => String(value ?? "").normalize("NFKC").toLowerCase()
  .replaceAll("&", "and").replace(/[\W_]+/gu, "");

// A navigation group's overview is navigation_group_overview when supplied; otherwise (schema 57 onwards) a
// chapterless root page read immediately before the group's first chapter landing, such as Data Disciplines.
export function navigationGroupOverview(pages, chapter) {
  if (chapter.navigation_group_overview) return chapter.navigation_group_overview;
  const index = pages.findIndex((page) => page.id === chapter.landing);
  const previous = index > 0 ? pages[index - 1] : null;
  return previous && !previous.chapter ? previous.id : undefined;
}

export function renderAtlasNavigation(data, activeId, prototypeIds, query = "", index = {}, state = {}) {
  const all = data.pages;
  const byId = new Map(all.map((page) => [page.id, page]));
  const pageById = (id, context) => {
    const page = byId.get(id);
    if (!page) throw new Error(`Missing ${context}: ${id}`);
    return page;
  };
  const current = byId.get(activeId);
  const clusterFor = new Map();
  for (const cluster of data.tools_navigation || []) {
    for (const child of cluster.children) clusterFor.set(child.id, cluster);
  }
  const href = (id, anchor) => `${prototypeIds.has(id) ? `/__atlas-prototype/${id}/` : `/data-atlas/${id}/`}${
    anchor ? `#${encodeURIComponent(anchor)}` : ""}`;
  const isOpen = (kind, id, active) => state[kind]?.has(id) ? state[kind].get(id) : Boolean(query) || active;
  const matches = (page) => !query || (query === "ols"
    ? /\bols\b|ordinary least squares/.test(index[page.id] || "") : Boolean(index[page.id]?.includes(query)));
  const sectionMatches = (section) => !query || normalizeAtlasSearch(`${section.title} ${section.heading || ""}`).includes(query);
  // Each page has exactly one primary link carrying data-nav-id and aria-current. Shared copies (category
  // headings, cluster summaries, include_landing_in_list chapter summaries) are plain links, and plain
  // labels during search so that every result destination appears once.
  const item = (page, label, level, { primary = true, className = "" } = {}) => {
    const cls = className ? ` class="${className}"` : "";
    if (!primary) return query ? `<span${cls}>${escape(label)}</span>` : `<a${cls} href="${escape(href(page.id))}">${escape(label)}</a>`;
    if (query && page.display_title) label = page.display_title;
    return `<a${cls} data-nav-level="${level}" href="${escape(href(page.id))}" data-nav-id="${escape(page.id)}"${
      page.id === activeId ? ' aria-current="page"' : ""}>${escape(label)}</a>`;
  };
  // A study topic shared by several lesson groups is listed once, at its first position in reading order.
  const listedFragments = new Set();
  const fragment = (id) => {
    const owner = all.find((page) => page.fragments?.some((entry) => entry.id === id));
    const entry = owner?.fragments.find((value) => value.id === id);
    if (!entry) throw new Error(`Missing study topic: ${id}`);
    return `<a data-nav-level="3" data-atlas-example href="${escape(href(owner.id, id))}">${escape(entry.menu_title || entry.title)}</a>`;
  };
  const sectionLinks = (page, level) => (page.sections || []).filter(sectionMatches).map((section) =>
    `<a data-atlas-example data-nav-level="${level}" href="${escape(href(page.id, section.anchor))}">${escape(section.title)}</a>`).join("");
  const disclosure = (key, summary, body, open, level, className = "") => body
    ? `<details${className ? ` class="${className}"` : ""} data-tree-group="${escape(key)}"${open ? " open" : ""}><summary data-nav-level="${level}">${summary}</summary>${body}</details>`
    : summary;
  // Named implementation and DuckDB sections nest beneath the link of the page that owns them.
  const pageBranch = (page, label, level, className = "") => {
    const sections = sectionLinks(page, level + 1);
    if (!matches(page) && !sections) return "";
    return disclosure(`page-${page.id}`, item(page, label ?? (page.menu_title || page.name), level, { className }), sections,
      isOpen("groups", `page-${page.id}`, page.id === activeId), level);
  };
  const grouped = (chapter, rows, level) => {
    const done = new Set();
    return rows.map((page) => {
      const group = (chapter.lesson_groups || []).find((entry) => entry.lessons.includes(page.id));
      if (!group) return pageBranch(page, undefined, level);
      if (done.has(group.id)) return "";
      done.add(group.id);
      const lessons = rows.filter((entry) => group.lessons.includes(entry.id));
      const heading = lessons.find((entry) => entry.id === group.heading_target);
      const fragments = [...new Set([...lessons.flatMap((entry) => entry.fragments?.map((value) => value.id) || []),
        ...(group.further_topics || [])])].filter((id) => !listedFragments.has(id));
      fragments.forEach((id) => listedFragments.add(id));
      if (heading && lessons.length === 1 && !fragments.length) return pageBranch(heading, group.name, level);
      const body = (heading ? sectionLinks(heading, level + 1) : "") +
        lessons.filter((entry) => entry !== heading).map((entry) => pageBranch(entry, undefined, level + 1)).join("");
      if (!body && !(heading && matches(heading))) return "";
      const open = isOpen("groups", group.id, group.lessons.includes(activeId));
      return `<details data-tree-group="${escape(group.id)}"${open ? " open" : ""}><summary data-nav-level="${level}">${
        heading ? item(heading, group.name, level) : escape(group.name)}</summary>${body}${
        fragments.length ? `<div class="studyGroup"><strong>Further study</strong>${fragments.map(fragment).join("")}</div>` : ""}</details>`;
    }).join("");
  };
  const groupMenu = (chapter, group, children, level) => {
    const cluster = clusterFor.get(group.landing);
    if (cluster && cluster.landing !== group.landing) return "";
    if (cluster) {
      // A landing child labelled like its cluster (for example "Smart Home & IoT") becomes the cluster summary
      // itself instead of repeating the label as a nested entry.
      const merged = cluster.children.find((child) => child.id === cluster.landing &&
        navigationLabel(child.label) === navigationLabel(cluster.label));
      const mergedPage = merged ? pageById(merged.id, "Tools landing") : null;
      const nested = cluster.children.map((child) => {
        const page = pageById(child.id, "Tools page");
        if (page.chapter !== chapter.id) throw new Error(`Missing Tools page: ${child.id}`);
        // Multi-page clusters list their pages as siblings; a child group such as SQL owns its other pages.
        if (child.id !== page.group) return pageBranch(page, child.label, level + 1);
        const others = children.filter((entry) => entry.group === page.group && !clusterFor.has(entry.id));
        const body = sectionLinks(page, level + 2) + others.map((entry) => pageBranch(entry, undefined, level + 2)).join("");
        if (child === merged) return sectionLinks(page, level + 1) + others.map((entry) => pageBranch(entry, undefined, level + 1)).join("");
        if (!matches(page) && !body) return "";
        return disclosure(page.group, item(page, child.label, level + 1), body,
          isOpen("groups", page.group, page.id === activeId || others.some((entry) => entry.id === activeId)), level + 1);
      }).join("");
      if (!nested && !(mergedPage && matches(mergedPage))) return "";
      return disclosure(`tools-${cluster.landing}`, item(mergedPage || pageById(cluster.landing, "Tools landing"),
        merged ? merged.label : cluster.label, level, { primary: Boolean(merged) }),
        nested, isOpen("groups", `tools-${cluster.landing}`, clusterFor.get(current?.group) === cluster), level, "atlas-tool-cluster");
    }
    const landing = pageById(group.landing, "group landing");
    const ownsLanding = children.includes(landing) && !group.include_landing_in_list;
    const members = children.filter((entry) => entry.group === group.landing && (entry !== landing || group.include_landing_in_list));
    const body = (ownsLanding ? sectionLinks(landing, level + 1) : "") +
      members.map((entry) => pageBranch(entry, undefined, level + 1)).join("");
    if (!body && !(ownsLanding && matches(landing))) return "";
    return disclosure(group.landing, item(landing, group.name, level, { primary: ownsLanding }), body,
      isOpen("groups", group.landing, current?.group === group.landing), level);
  };
  const byReading = (a, b) => all.findIndex((page) => page.id === a.landing) - all.findIndex((page) => page.id === b.landing);
  const chapterMarkup = (chapter) => {
    const first = pageById(chapter.landing, "chapter landing");
    const children = all.filter((page) => page.chapter === chapter.id && page !== first);
    if (!children.length) return pageBranch(first, chapter.name, 1, "atlas-direct-chapter");
    const gallery = first.plot_gallery?.role === "gallery" && (!query || normalizeAtlasSearch(first.plot_gallery.title).includes(query))
      ? `<a data-atlas-example data-nav-level="2" href="${escape(href(first.id, first.plot_gallery.anchor))}">${escape(first.plot_gallery.title)}</a>`
      : "";
    const landingSections = chapter.include_landing_in_list ? "" : sectionLinks(first, 2);
    const body = chapter.show_groups
      ? [...chapter.groups].sort(byReading).map((group) => groupMenu(chapter, group, children, 2)).join("") +
        children.filter((page) => !page.group).map((page) => pageBranch(page, undefined, 2)).join("")
      : grouped(chapter, chapter.include_landing_in_list ? [first, ...children] : children, 2);
    if (chapter.id === "tools") {
      if (!body && !landingSections && !matches(first)) return "";
      return item(first, "Overview", 1, { className: "atlas-direct-chapter" }) + `<div class="atlas-tools-tree">${landingSections}${body}</div>`;
    }
    const content = gallery + landingSections + body;
    if (!content && !matches(first)) return "";
    const open = isOpen("chapters", chapter.id, current?.chapter === chapter.id);
    return `<details data-tree-chapter="${escape(chapter.id)}"${open ? " open" : ""}><summary data-nav-level="1">${
      item(first, chapter.name, 1, { primary: !chapter.include_landing_in_list })}</summary>${content}</details>`;
  };
  // Each navigation_group starts with a heading linking to its overview: navigation_group_overview when
  // supplied (also listed as the group's first entry), otherwise the first chapter landing.
  const heading = (page, label) => `<div class="atlas-tree-group" role="heading" aria-level="1">${item(page, label, 0, { primary: false })}</div>`;
  let previousGroup;
  let pendingHeading = "";
  return [...data.chapters].sort(byReading).map((chapter) => {
    let overviewEntry = "";
    const group = chapter.navigation_group;
    if (group && group !== previousGroup) {
      previousGroup = group;
      const overviewId = navigationGroupOverview(all, chapter);
      const overview = overviewId ? pageById(overviewId, "navigation group overview") : null;
      pendingHeading = heading(overview || pageById(chapter.landing, "chapter landing"),
        group.toLowerCase() === "tools and reference" ? "Tools" : group);
      if (overview) overviewEntry = pageBranch(overview, overview.menu_title || "Overview", 1, "atlas-direct-chapter");
    }
    const body = overviewEntry + chapterMarkup(chapter);
    if (!body) return "";
    const prefix = pendingHeading;
    pendingHeading = "";
    return prefix + body;
  }).join("");
}

