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
  const group = chapter.groups.find((entry) => entry.landing === page.group);
  if (group) items.push({ id: group.landing, name: group.name });
  const lessonGroup = (chapter.lesson_groups || []).find((entry) => entry.lessons.includes(page.id));
  if (lessonGroup && lessonGroup.heading_target !== page.id) {
    items.push({ id: lessonGroup.heading_target || lessonGroup.lessons[0], name: lessonGroup.name });
  }
  if (page.id !== chapter.landing && !(page.id === group?.landing && !group.include_landing_in_list)) {
    items.push({ id: page.id, name: page.name });
  }
  if (chapter.landing !== "tools-overview") items.unshift({ id: "data_disciplines", name: "Disciplines" });
  return items;
}

export function renderAtlasNavigation(data, activeId, prototypeIds, query = "", index = {}, state = {}) {
  const all = data.pages;
  const isOpen = (kind, id, active) => state[kind]?.has(id) ? state[kind].get(id) : Boolean(query) || active;
  const item = (page, label = page.name, className = "", level = 2) => {
    const url = prototypeIds.has(page.id) ? `/__atlas-prototype/${page.id}/` : `/data-atlas/${page.id}/`;
    if (query && page.display_title) label = page.display_title;
    return `<a${className ? ` class="${className}"` : ""} data-nav-level="${level}" href="${escape(url)}" data-nav-id="${escape(page.id)}"${page.id === activeId ? ' aria-current="page"' : ""}>${escape(label)}</a>`;
  };
  const fragment = (id) => {
    const owner = all.find((page) => page.fragments?.some((entry) => entry.id === id));
    const entry = owner?.fragments.find((value) => value.id === id);
    if (!entry) throw new Error(`Missing study topic: ${id}`);
    const url = prototypeIds.has(owner.id) ? `/__atlas-prototype/${owner.id}/` : `/data-atlas/${owner.id}/`;
    return `<a data-nav-level="3" data-atlas-example href="${escape(url)}#${escape(encodeURIComponent(id))}">${escape(entry.menu_title || entry.title)}</a>`;
  };
  const active = all.find((page) => page.id === activeId);
  const chapterMarkup = (chapter) => {
    const first = all.find((page) => page.id === chapter.landing);
    if (!first) throw new Error(`Missing chapter landing: ${chapter.id}`);
    const shown = all.filter((page) => page.chapter === chapter.id &&
      (!query || (query === "ols" ? /\bols\b|ordinary least squares/.test(index[page.id] || "") : index[page.id]?.includes(query))));
    if (!shown.length) return "";
    const children = shown.filter((page) => page !== first);
    const gallery = first.plot_gallery?.role === "gallery"
      ? `<a data-atlas-example data-nav-level="2" href="${escape(prototypeIds.has(first.id) ? `/__atlas-prototype/${first.id}/#${first.plot_gallery.anchor}` : `/data-atlas/${first.id}/#${first.plot_gallery.anchor}`)}">${escape(first.plot_gallery.title)}</a>`
      : "";
    if (!all.some((page) => page.chapter === chapter.id && page !== first)) return item(first, first.menu_title || chapter.name, "atlas-direct-chapter", 1);
    const grouped = (rows) => {
      const done = new Set();
      return rows.map((page) => {
        const group = (chapter.lesson_groups || []).find((entry) => entry.lessons.includes(page.id));
        if (!group) return item(page, page.name, "", 2);
        if (done.has(group.id)) return "";
        done.add(group.id);
        const lessons = rows.filter((entry) => group.lessons.includes(entry.id));
        const heading = lessons.find((entry) => entry.id === group.heading_target);
        const fragments = [...new Set([...lessons.flatMap((entry) => entry.fragments?.map((value) => value.id) || []),
          ...(group.further_topics || [])])];
        const open = isOpen("groups", group.id, group.lessons.includes(activeId));
        if (heading && lessons.length === 1 && !fragments.length) return item(heading, group.name, "", 2);
        return `<details data-tree-group="${escape(group.id)}"${open ? " open" : ""}><summary data-nav-level="2">${heading ? item(heading, group.name, "", 2) : escape(group.name)}</summary>${
          lessons.filter((entry) => entry !== heading).map((entry) => item(entry, entry.menu_title || entry.name, "", 3)).join("")
        }${fragments.length ? `<div class="studyGroup"><strong>Further study</strong>${fragments.map(fragment).join("")}</div>` : ""}</details>`;
      }).join("");
    };
    const renderGroup = (group, level = 2, label = group.name) => {
      const rows = children.filter((page) => page.group === group.landing);
      if (!rows.length) return "";
      const landing = all.find((page) => page.id === group.landing);
      if (!landing) throw new Error(`Missing group landing: ${group.landing}`);
      const url = prototypeIds.has(landing.id) ? `/__atlas-prototype/${landing.id}/` : `/data-atlas/${landing.id}/`;
      const sections = (landing.sections || []).map((section) =>
        `<a data-atlas-example data-nav-level="${level + 1}" href="${escape(url)}#${escape(encodeURIComponent(section.anchor))}">${escape(section.title)}</a>`).join("");
      if (all.filter((page) => page.group === group.landing).length === 1 && !sections) return item(landing, label, "", level);
      const open = isOpen("groups", group.landing, active?.group === group.landing);
      return `<details data-tree-group="${escape(group.landing)}"${open ? " open" : ""}><summary data-nav-level="${level}">${item(landing, label, "", level)}</summary>${
        rows.filter((page) => page.id !== group.landing).map((page) => item(page, page.menu_title || page.name, "", level + 1)).join("")
      }${sections}</details>`;
    };
    const projectPages = (data.project_order || []).map((id) => all.find((page) => page.id === id));
    if (projectPages.some((page) => !page)) throw new Error("Missing project navigation page");
    const projectChapter = projectPages.some((page) => page.chapter === chapter.id);
    if (projectChapter && projectPages.some((page) => page.chapter !== chapter.id)) {
      throw new Error("Project navigation pages must belong to one chapter");
    }
    const body = projectChapter
      ? projectPages.filter((page) => shown.includes(page)).map((page) => item(page, page.menu_title || page.name, "", 2)).join("")
      : chapter.show_groups
      ? [...chapter.groups].sort((a, b) => all.findIndex((page) => page.id === a.landing) -
        all.findIndex((page) => page.id === b.landing)).map((group) => {
        const cluster = chapter.id === "tools" && (data.tools_navigation || []).find((entry) =>
          entry.children.some((child) => child.id === group.landing));
        if (!cluster) return renderGroup(group, 2, all.find((page) => page.id === group.landing)?.menu_title || group.name);
        if (group.landing !== cluster.landing) return "";
        // A cluster child is either a separate Tools group or, since schema 55, a page of the cluster's own group.
        const memberOf = (child) => chapter.groups.find((entry) => entry.landing === child.id);
        const pageBased = cluster.children.some((child) => child.id !== cluster.landing && !memberOf(child));
        let parts;
        if (pageBased) {
          const landingUrl = prototypeIds.has(group.landing) ? `/__atlas-prototype/${group.landing}/` : `/data-atlas/${group.landing}/`;
          const landingPage = all.find((page) => page.id === group.landing);
          const landingSections = (landingPage?.sections || []).map((section) =>
            `<a data-atlas-example data-nav-level="4" href="${escape(landingUrl)}#${escape(encodeURIComponent(section.anchor))}">${escape(section.title)}</a>`).join("");
          parts = cluster.children.map((child) => {
            const page = all.find((entry) => entry.id === child.id);
            if (!page || page.group !== group.landing) throw new Error(`Missing Tools page: ${child.id}`);
            if (!shown.includes(page)) return "";
            // Landing sections belong beneath the landing entry rather than after the last cluster page.
            if (page.id !== group.landing || !landingSections) return item(page, child.label, "", 3);
            const sectionsOpen = isOpen("groups", `tools-${group.landing}-sections`, activeId === group.landing);
            return `<details data-tree-group="tools-${escape(group.landing)}-sections"${sectionsOpen ? " open" : ""}><summary data-nav-level="3">${item(page, child.label, "", 3)}</summary>${landingSections}</details>`;
          }).join("");
          if (parts && !cluster.children.some((child) => child.id === group.landing)) parts += landingSections;
        } else {
          parts = cluster.children.map((child) => {
            const member = memberOf(child);
            if (!member) throw new Error(`Missing Tools group: ${child.id}`);
            return renderGroup(member, 3, child.label);
          }).join("");
        }
        if (!parts) return "";
        const landing = all.find((page) => page.id === cluster.landing);
        if (!landing) throw new Error(`Missing Tools landing: ${cluster.landing}`);
        const url = prototypeIds.has(landing.id) ? `/__atlas-prototype/${landing.id}/` : `/data-atlas/${landing.id}/`;
        const open = isOpen("groups", `tools-${cluster.landing}`, cluster.children.some((child) => child.id === active?.group) ||
          (pageBased && active?.group === cluster.landing));
        return `<details class="atlas-tool-cluster" data-tree-group="tools-${escape(cluster.landing)}"${open ? " open" : ""}><summary data-nav-level="2"><a href="${escape(url)}">${escape(cluster.label)}</a></summary>${parts}</details>`;
      }).join("") + children.filter((page) => page.gap && !page.group).map((page) => item(page, page.name, "", 2)).join("")
      : grouped(children);
    if (chapter.id === "tools") {
      return item(first, "Overview", "atlas-direct-chapter", 1) + `<div class="atlas-tools-tree">${body}</div>`;
    }
    const open = isOpen("chapters", chapter.id, active?.chapter === chapter.id);
    const heading = projectChapter
      ? `<a href="${escape(prototypeIds.has(first.id) ? `/__atlas-prototype/${first.id}/` : `/data-atlas/${first.id}/`)}">${escape(chapter.name)}</a>`
      : item(first, first.menu_title || chapter.name, "", 1);
    return `<details data-tree-chapter="${escape(chapter.id)}"${open ? " open" : ""}><summary data-nav-level="1">${heading}</summary>${gallery}${body}</details>`;
  };
  const root = all.find((page) => !page.chapter);
  let previousGroup;
  const branches = [...data.chapters].sort((a, b) => all.findIndex((page) => page.id === a.landing) -
    all.findIndex((page) => page.id === b.landing)).map((chapter) => {
    const body = chapterMarkup(chapter);
    if (!body) return "";
    const group = chapter.navigation_group;
    let heading = "";
    if (group && group !== previousGroup) {
      const first = all.find((page) => page.id === data.chapters.find((entry) => entry.navigation_group === group)?.landing);
      const label = group.toLowerCase() === "tools and reference" ? "Tools" : group;
      const headingLink = (page, text) => `<a href="${escape(prototypeIds.has(page.id) ? `/__atlas-prototype/${page.id}/` : `/data-atlas/${page.id}/`)}">${escape(text)}</a>`;
      heading = root && group === root.name
        ? `<div class="atlas-tree-group" role="heading" aria-level="1">${headingLink(root, label)}</div>${item(root, "Overview", "atlas-direct-chapter", 1)}`
        : first
        ? `<div class="atlas-tree-group" role="heading" aria-level="1">${headingLink(first, label)}</div>`
        : `<div class="atlas-tree-group" role="heading" aria-level="1">${escape(label)}</div>`;
    }
    previousGroup = group;
    return heading + body;
  }).join("");
  return branches;
}
