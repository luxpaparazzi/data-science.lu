import { createAtlasArt } from "/assets/atlas-art.js";
import { atlasBreadcrumb, normalizeAtlasSearch, renderAtlasNavigation } from "./atlas-navigation.js";
import { createAtlasPageviews } from "./atlas-pageviews.js";
import { enableToolFilters } from "/assets/atlas-tools.js";
import { initializeExperiments, initializeIntegratedArticleControls, initializeSeriesLabs } from "/assets/atlas-experiments.js";
import { enableProjectTabs, initializeProjectStages, showProjectStage } from "/assets/atlas-project-tabs.js";
import { installBenchmarks } from "/assets/atlas-benchmark.js";
import { initializeAtlasGallery } from "/assets/atlas-gallery.js";
import { initializeInteractions } from "/assets/atlas-interactions.js";

const sharedData = /*ATLAS_SHARED_DATA*/ null;
if (!sharedData) throw new Error("Missing built Atlas navigation data");
const { config, topics, galleryPages, navigation, names } = sharedData;
const content = document.querySelector("#content");
const searchOptions = document.querySelector("#quarto-search-options");
const searchShortcuts = searchOptions ? JSON.parse(searchOptions.textContent)["keyboard-shortcut"] || [] : [];
content.addEventListener("keyup", (event) => {
  const origin = event.composedPath()[0];
  if (origin !== event.target && origin instanceof HTMLElement &&
      (origin.matches("input, textarea, select") || origin.isContentEditable) &&
      searchShortcuts.includes(event.key)) event.stopPropagation();
});
const before = document.querySelector("#load-before");
const after = document.querySelector("#load-after");
const cookieFooter = document.querySelector(".cookie-consent-footer");
const paths = topics.map((topic) => `${config.topicBase}${topic.id}/`);
const prototypeIds = new Set(config.topicBase === "/__atlas-prototype/" ? topics.map((topic) => topic.id) : []);
const initial = topics.findIndex((topic) => topic.id === content.querySelector("section")?.dataset.atlasTopic);
if (initial < 0) throw new Error("The initial prototype topic is missing from its navigation");
const initialTopic = JSON.parse(document.querySelector("#atlas-initial-topic").textContent);
if (initialTopic.topic.id !== topics[initial].id) throw new Error("The initial Atlas metadata does not match the page");
Object.assign(topics[initial], initialTopic.topic);
const metadata = new Map([[initial, initialTopic.metadata]]);
const metadataSelector = 'meta[name="description"],meta[name="robots"],meta[name^="twitter:"],meta[name="fediverse:creator"],meta[property^="og:"],meta[property^="article:"],link[rel="canonical"],link[rel="me"],script[type="application/ld+json"]';
const rootMetadata = [...document.head.querySelectorAll(metadataSelector)].map((node) => node.outerHTML).join("\n");
const rootTitle = document.title;
const legacyHash = location.pathname === "/data-atlas/" ? decodeURIComponent(location.hash.slice(1)) : "";
const legacyIndex = topics.findIndex((topic) => topic.id === (config.aliases[legacyHash] || legacyHash));

let first = initial;
let last = initial;
let current = initial;
let navigating = false;
let navigationId = 0;
let generation = 0;
let retryNavigation;
let positionTimer;
const pending = new Map();
const topicRequests = new Map();
const topicInitializations = new Map();
let exampleAlignment = 0;
const sections = new Map([[initial, content.querySelector("section")]]);
let headingUpdateFrame;
let preservingPrepend = 0;
let readingInteraction = 0;
let prependInteraction = 0;
const sectionHeights = new WeakMap();
// Scroll anchoring (#content disables native overflow-anchor): when content above the current topic changes size,
// restore the remembered reading position (topic and offset within it). Restoring the reader's intent, rather than
// adding measured differences, cannot double-count overlapping corrections or inherit an unsettled measurement,
// which misaligned prepended topics in Firefox and Chromium.
function restoreReadingPosition() {
  const position = readingPosition;
  const section = position?.index === current ? sections.get(current) : undefined;
  if (!section?.isConnected) return false;
  const target = section.offsetTop + position.offset;
  if (Math.abs(content.scrollTop - target) >= 1) content.scrollTop = target;
  return true;
}
function compensateResizeAbove() {
  let changed = false;
  for (const [index, section] of sections) {
    if (index >= current || !section.isConnected) continue;
    const height = section.getBoundingClientRect().height;
    if (sectionHeights.has(section) && sectionHeights.get(section) !== height) changed = true;
    sectionHeights.set(section, height);
  }
  return changed && restoreReadingPosition();
}
const headingResizeObserver = new ResizeObserver((entries) => {
  const anchor = sections.get(current);
  let above = false;
  for (const { target } of entries) {
    if (!target.isConnected) {
      sectionHeights.delete(target);
      continue;
    }
    const height = target.getBoundingClientRect().height;
    const previous = sectionHeights.get(target);
    sectionHeights.set(target, height);
    if (anchor && target !== anchor && previous !== undefined && height !== previous &&
        (target.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      above = true;
    }
  }
  if (!navigating && above) restoreReadingPosition();
  scheduleHeadingUpdate();
});
function scheduleHeadingUpdate() {
  if (headingUpdateFrame) return;
  headingUpdateFrame = requestAnimationFrame(() => {
    headingUpdateFrame = undefined;
    const pane = content.getBoundingClientRect();
    const top = pane.top + parseFloat(getComputedStyle(content).paddingTop);
    const minimumReadingSpace = 2 * parseFloat(getComputedStyle(content).fontSize);
    for (const section of content.querySelectorAll(":scope > section[data-atlas-topic]")) {
      const heading = section.querySelector(".subject");
      if (!heading) continue;
      const bounds = section.getBoundingClientRect();
      const height = heading.getBoundingClientRect().height;
      heading.classList.toggle("atlas-heading-unpinned",
        (bounds.top < top && bounds.bottom < top + height + minimumReadingSpace) ||
        content.clientHeight - height < 3 * minimumReadingSpace);
    }
    updateScrollPadding();
  });
}
function positionInContent(element) {
  return element.getBoundingClientRect().top - content.getBoundingClientRect().top;
}
let readingPosition;
function rememberPosition(index, offset) {
  const section = sections.get(index);
  const figure = section.querySelector(":scope > figure");
  readingPosition = {
    index, offset, height: figure?.offsetHeight || 0,
    top: figure ? figure.getBoundingClientRect().top - section.getBoundingClientRect().top : 0,
  };
}
const recordPageview = createAtlasPageviews({
  doc: document, win: window, initialPath: `/data-atlas/${topics[initial].id}/`,
});
const exampleData = new Map();
const addExamples = window.createAtlasExamplesController(document);
enableToolFilters(content);
enableProjectTabs(content);

function restoreBrowserActionDestinations() {
  // Quarto normalizes index.html links after parsing; browser actions need their supplied paths.
  content.querySelectorAll(".atlasBrowserAction a[data-original-href]").forEach((link) => {
    const original = new URL(link.dataset.originalHref);
    if (original.origin === location.origin) {
      link.setAttribute("href", original.pathname + original.search + original.hash);
    }
  });
}
document.addEventListener("DOMContentLoaded", restoreBrowserActionDestinations, { once: true });

function getTopicData(index) {
  if (!topicRequests.has(index)) {
    const request = fetch(`${config.assetBase}data/${topics[index].id}.json?v=${config.assetVersion}`).then(async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.topic?.id !== topics[index].id || typeof data.metadata !== "string" || typeof data.fragment !== "string" ||
          !Array.isArray(data.topic?.example_boxes) || !Array.isArray(data.examples) || !data.python || !data.sql) {
        throw new Error(`Invalid topic data for ${topics[index].id}`);
      }
      Object.assign(topics[index], data.topic);
      metadata.set(index, data.metadata);
      return data;
    }).catch((error) => {
      topicRequests.delete(index);
      throw error;
    });
    topicRequests.set(index, request);
  }
  return topicRequests.get(index);
}
const tree = document.querySelector("#tree");
const searchButton = document.querySelector("#prototype-search-toggle");
const searchPanel = document.querySelector("#prototype-search-panel");
const searchInput = document.querySelector("#prototype-search");
const searchStatus = document.querySelector("#prototype-search-status");
const navigationState = { roots: new Map(), chapters: new Map(), groups: new Map() };
let revealActiveWhenOpened = false;
let sidebarScrollWhenOpened;
const searchState = { roots: new Map(), chapters: new Map(), groups: new Map() };
const choices = document.querySelector("#choices");
const technologies = new Set([...choices.querySelectorAll("input")].map((input) => input.value));
let wanted = new Set();
try {
  const saved = JSON.parse(localStorage.getItem("dataAtlas.openExamples") || "[]");
  if (!Array.isArray(saved)) throw new Error("The saved display preferences are not a list");
  wanted = new Set(saved.filter((value) => technologies.has(value)));
} catch (error) {
  console.warn("Could not read Atlas example display preferences", error);
}
[...choices.querySelectorAll("input")].forEach((input) => { input.checked = wanted.has(input.value); });
let searchIndex;
let searchRequest;
let searching = false;
const byId = new Map(Object.entries(names).map(([id, name]) => [id, { name }]));
const fragmentOwners = new Map(navigation.pages.flatMap((page) =>
  (page.fragments || []).map((fragment) => [fragment.id, page.id])));
const sectionAliases = new Map(navigation.pages.flatMap((page) =>
  (page.section_topic_aliases || []).flatMap((fragment) => {
    if (navigation.supplementary_routes?.[fragment]?.source === page.id ||
        (!fragmentOwners.has(fragment) && navigation.further_aliases?.[fragment])) return [];
    const owner = fragmentOwners.get(fragment);
    if (!owner) throw new Error(`Missing study topic for section alias ${fragment}`);
    return [[`${page.id}\0${fragment}`, owner]];
  })));
// Catalogue anchor_redirects move a single fragment ("topic/#anchor") to another topic; other fragments stay put.
function anchorRedirect(index, hash) {
  if (!hash) return null;
  const destination = navigation.anchor_redirects?.[`${topics[index].id}/${hash}`];
  const match = /^([^/#]+)\/(#.*)?$/.exec(destination || "");
  if (!match) return null;
  const target = topics.findIndex((topic) => topic.id === match[1]);
  if (target < 0) throw new Error(`Missing anchor redirect destination ${destination}`);
  return { index: target, hash: match[2] || "" };
}
function resolveSectionAlias(index, hash) {
  const moved = anchorRedirect(index, hash);
  if (moved) {
    history.replaceState(history.state, "", paths[moved.index] + location.search + moved.hash);
    return moved.index;
  }
  let fragment;
  try { fragment = decodeURIComponent(hash.slice(1)); }
  catch { return index; }
  const route = navigation.supplementary_routes?.[fragment];
  if (route?.source === topics[index].id) {
    const target = topics.findIndex((topic) => topic.id === route.destination);
    if (target < 0) throw new Error(`Missing supplementary destination ${route.destination}`);
    const suffix = route.fragment ? `#${encodeURIComponent(route.fragment)}` : "";
    history.replaceState(history.state, "", paths[target] + location.search + suffix);
    return target;
  }
  const alias = navigation.further_aliases?.[fragment];
  if (alias && (fragment.startsWith(`${topics[index].id}--`) ||
      navigation.pages[index].section_topic_aliases?.includes(fragment))) {
    const target = topics.findIndex((topic) => topic.id === alias);
    if (target < 0) throw new Error(`Missing further-reading destination ${alias}`);
    history.replaceState(history.state, "", paths[target] + location.search);
    return target;
  }
  const owner = sectionAliases.get(`${topics[index].id}\0${fragment}`);
  if (!owner) return index;
  const target = topics.findIndex((topic) => topic.id === owner);
  if (target < 0) throw new Error(`Missing study topic owner ${owner}`);
  history.replaceState(history.state, "", paths[target] + location.search + hash);
  return target;
}
const { art } = createAtlasArt({
  catalog: { url: new URL("/assets/data_atlas/atlas-content.json", location.href).href },
  byId, topicUrl: (id) => {
    const route = navigation.supplementary_routes?.[id];
    if (route) return `https://www.data-science.lu/data-atlas/${route.destination}/` +
      (route.fragment ? `#${encodeURIComponent(route.fragment)}` : "");
    return fragmentOwners.has(id)
      ? `https://www.data-science.lu/data-atlas/${fragmentOwners.get(id)}/#${encodeURIComponent(id)}`
      : `https://www.data-science.lu/data-atlas/${id}/`;
  },
  sectionUrl: (id, fragment) => `/data-atlas/${id}/#${encodeURIComponent(fragment)}`, eager: true,
});
const viewer = document.querySelector(".atlas-view");
const readerFontSize = document.createElement("span");
readerFontSize.hidden = true;
readerFontSize.style.fontSize = "medium";
document.body.append(readerFontSize);
function wantsPortrait() {
  if (!content.clientWidth || !content.clientHeight) return false;
  return viewer.clientWidth <= viewer.clientHeight ||
    content.clientWidth <= 45 * parseFloat(getComputedStyle(readerFontSize).fontSize);
}
let portraitLayout = wantsPortrait();
content.dataset.layout = portraitLayout ? "portrait" : "original";
const headingTopics = new WeakMap();
let shareIndex = initial;
const shareImages = { png: document.createElement("a"), svg: document.createElement("a") };
const shareContainer = document.querySelector("#prototype-share");
let siteShare;
const share = window.initAtlasSharing({
  doc: document, container: shareContainer, reader: new URL("/assets/", location.href),
  imageLinks: shareImages, language: "en", getTopic: () => topics[shareIndex],
  idSuffix: config.topicBase === "/data-atlas/" ? "-reader" : "",
  onOpen: (button) => {
    closeSearch(false);
    siteShare?.close();
    shareIndex = headingTopics.get(button) ?? current;
    for (const [format, path] of [["png", topics[shareIndex].png_path], ["svg", topics[shareIndex].share_path]]) {
      shareImages[format].hidden = !path;
      if (path) shareImages[format].href = new URL(`data_atlas/${path}`, new URL("/assets/", location.href)).href;
    }
  },
});
shareContainer.prepend(share.button);
if (config.topicBase === "/data-atlas/") {
  const navbar = document.querySelector("#quarto-header nav");
  const container = document.createElement("div");
  container.className = "site-share-item";
  const images = { png: document.createElement("a"), svg: document.createElement("a") };
  siteShare = window.initAtlasSharing({
    doc: document, container, reader: new URL("/assets/", location.href), imageLinks: images,
    language: navbar.lang || document.documentElement.lang, getTopic: () => topics[current],
    onOpen: () => {
      closeSearch(false);
      share.close();
      for (const [format, path] of [["png", topics[current].png_path], ["svg", topics[current].share_path]]) {
        images[format].hidden = !path;
        if (path) images[format].href = new URL(`data_atlas/${path}`, new URL("/assets/", location.href)).href;
      }
    },
  });
  container.prepend(siteShare.button);
  navbar.querySelector("#navbarCollapse").append(container);
}

function drawNavigation() {
  const query = normalizeAtlasSearch(searchInput.value.trim());
  if (Boolean(query) !== searching) {
    searchState.roots.clear();
    searchState.chapters.clear();
    searchState.groups.clear();
    searching = Boolean(query);
  }
  if (query && !searchIndex) return;
  const scrollTop = tree.scrollTop;
  tree.innerHTML = renderAtlasNavigation(navigation, topics[current].id, prototypeIds, query,
    searchIndex, query ? searchState : navigationState);
  tree.scrollTop = scrollTop;
}

function revealActiveTopic() {
  if (!tree.clientHeight) {
    revealActiveWhenOpened = true;
    return;
  }
  revealActiveWhenOpened = false;
  const active = tree.querySelector('[aria-current="page"]');
  if (!active?.getClientRects().length) return;
  let branch = active;
  while (branch.parentElement !== tree) branch = branch.parentElement;
  let target = branch.previousElementSibling;
  while (target && !target.classList.contains("atlas-tree-group")) target = target.previousElementSibling;
  target ||= active.closest('[data-nav-level="1"]') || active;
  tree.scrollTop += target.getBoundingClientRect().top - tree.getBoundingClientRect().top;
}

function closeSearch(restoreFocus) {
  if (searchPanel.hidden) return;
  searchPanel.hidden = true;
  searchButton.setAttribute("aria-expanded", "false");
  panel.append(tree);
  searchInput.value = "";
  searchStatus.textContent = "";
  drawNavigation();
  if (restoreFocus) searchButton.focus();
}

searchButton.addEventListener("click", () => {
  if (!searchPanel.hidden) return closeSearch(true);
  share.close();
  siteShare?.close();
  panel.classList.remove("show");
  menu.setAttribute("aria-expanded", "false");
  searchPanel.append(tree);
  searchPanel.hidden = false;
  searchButton.setAttribute("aria-expanded", "true");
  searchInput.focus();
});
searchInput.addEventListener("input", async () => {
  if (!searchInput.value.trim()) {
    searchStatus.textContent = "";
    drawNavigation();
    return;
  }
  try {
    if (!searchRequest) {
      searchStatus.textContent = "Loading search…";
      searchRequest = fetch(`${config.assetBase}search.json?v=${config.assetVersion}`).then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      });
    }
    const data = await searchRequest;
    if (!data || navigation.pages.some((page) => typeof data[page.id] !== "string")) {
      throw new Error("The Atlas search index is incomplete");
    }
    searchIndex = data;
    searchStatus.textContent = "";
    drawNavigation();
  } catch (error) {
    console.error("Could not load Atlas search", error);
    searchRequest = undefined;
    searchStatus.textContent = "Search could not be loaded. Change the search text to retry.";
  }
});
tree.addEventListener("click", (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const state = searchInput.value.trim() ? searchState : navigationState;
  const summary = event.target.closest("summary");
  const details = summary?.parentElement;
  const chapter = details?.dataset.treeChapter;
  const group = details?.dataset.treeGroup;
  const root = details?.dataset.treeRoot;
  const mapFor = (saved, element) => element.dataset.treeRoot ? saved.roots : element.dataset.treeChapter ? saved.chapters : saved.groups;
  const idFor = (element) => element.dataset.treeRoot || element.dataset.treeChapter || element.dataset.treeGroup;
  if (event.target.closest("a")) {
    const states = state === searchState ? [searchState, navigationState] : [navigationState];
    for (const expanded of tree.querySelectorAll("details[data-tree-root][open], details[data-tree-chapter][open], details[data-tree-group][open]")) {
      for (const saved of states) {
        mapFor(saved, expanded).set(idFor(expanded), true);
      }
    }
    if (root || chapter || group) {
      for (const saved of states) mapFor(saved, details).set(idFor(details), true);
      details.open = true;
    }
  } else if (root || chapter || group) {
    mapFor(state, details).set(idFor(details), !details.open);
  }
});

function updateArt(index, section) {
  const topic = topics[index];
  if (!topic.path) return;
  const figure = section.querySelector(":scope > figure");
  if (!figure) throw new Error(`Missing prototype graphic for ${topic.id}`);
  const update = (node, graphic) => {
    const edition = portraitLayout && graphic.portrait ? { ...graphic.portrait, id: graphic.id, name: graphic.name,
      image_alt: graphic.portrait.image_alt || graphic.image_alt, lesson_context: graphic.lesson_context,
      diagram_topic: graphic.diagram_topic } : graphic;
    node.style.aspectRatio = edition.wide?.length ? "" : `${edition.width} / ${edition.height}`;
    node.innerHTML = art(edition);
  };
  update(figure, topic);
  const example = section.querySelector(".workedExample > figure.exampleFigure");
  if (example && topic.worked_example?.path) update(example, topic.worked_example);
  const concept = section.querySelector("figure.conceptFigure");
  if (concept && topic.concept_figure?.path) update(concept, topic.concept_figure);
  const supportingCase = section.querySelector(".hospitalWorkflow > figure.caseFigure");
  if (supportingCase && topic.supporting_case?.path) update(supportingCase, topic.supporting_case);
}

function decorateTopic(index, section) {
  scheduleHeadingUpdate();
  updateArt(index, section);
  globalThis.AtlasPresentation.orderPanels(section, { example_groups: config.exampleGroups });
  initializeProjectStages(section);
  for (const group of section.querySelectorAll("details.exampleCode[hidden]")) {
    if ([...group.querySelectorAll(".snippet")].some((snippet) => !snippet.closest(".directSample"))) group.hidden = false;
  }
  if (section.querySelector("atlas-tool-block") && !document.querySelector('script[data-atlas-tool-blocks]')) {
    const script = document.createElement("script");
    script.dataset.atlasToolBlocks = "";
    script.src = "/assets/data_atlas/browser-labs/atlas-tools.js";
    script.onerror = () => {
      console.error("Could not load Atlas interactive tools");
      section.insertAdjacentHTML("afterbegin", '<p role="alert">Could not load the interactive tools. Reload to try again.</p>');
    };
    document.head.append(script);
  }
  const chapter = navigation.pages[index].chapter;
  const nextChapter = navigation.pages[index + 1]?.chapter;
  if (chapter && nextChapter && chapter !== nextChapter) section.dataset.atlasChapterEnd = "true";
  section.querySelectorAll("details[data-tech]").forEach((details) => {
    if (technologies.has(details.dataset.tech)) details.open = wanted.has(details.dataset.tech);
  });
  const heading = section.querySelector(".subject");
  if (!heading) throw new Error(`Missing prototype heading for ${topics[index].id}`);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "atlas-heading-share";
  button.innerHTML = share.button.innerHTML;
  const label = `Share: ${heading.querySelector("h1").textContent}`;
  button.setAttribute("aria-label", label);
  button.title = label;
  headingTopics.set(button, index);
  share.addTrigger(button);
  if (heading.tagName === "SUMMARY") heading.insertAdjacentElement("afterend", button);
  else heading.append(button);
  initializeSeriesLabs(section);
  initializeIntegratedArticleControls(section, topics[index]);
  topicInitializations.set(index, initializeTopic(index, section));
  installBenchmarks(section, config.browserLoadPolicy);
  initializeInteractions(section);
  initializeAtlasGallery(section.querySelector("atlas-plot-gallery"), galleryPages,
    new URLSearchParams(location.search).get("plot"));
  sectionHeights.set(section, section.getBoundingClientRect().height);
  headingResizeObserver.observe(section);
}

function rotateLayout() {
  if (!content.clientWidth || !content.clientHeight) return;
  const next = wantsPortrait();
  if (next === portraitLayout) return;
  const section = sections.get(current);
  const figure = section.querySelector(":scope > figure");
  const { offset, height, top } = readingPosition;
  portraitLayout = next;
  content.dataset.layout = next ? "portrait" : "original";
  for (const [index, node] of sections) updateArt(index, node);
  const newHeight = figure?.offsetHeight || 0;
  const newTop = figure ? figure.getBoundingClientRect().top - section.getBoundingClientRect().top : 0;
  const relative = offset - top;
  content.scrollTop = section.offsetTop + (!height || relative <= 0 ? offset :
    newTop + (relative >= height ? relative + newHeight - height : relative * newHeight / height));
  for (const node of sections.values()) {
    sectionHeights.set(node, node.getBoundingClientRect().height);
  }
  rememberPosition(current, Math.max(0, content.scrollTop - section.offsetTop));
}

async function initializeTopic(index, section) {
  const snippets = section.querySelectorAll(".snippet");
  const experiment = section.querySelector(".atlas-experiment");
  if (!snippets.length && !experiment) return;
  const buttons = [...section.querySelectorAll(".copycode")];
  buttons.forEach((button) => { button.disabled = true; });
  let notice = section.querySelector(".prototype-example-error");
  if (notice) notice.remove();
  try {
    const data = await getTopicData(index);
    if (experiment) initializeExperiments(section, [{ id: topics[index].id, experiment: data.experiment }]);
    const anchor = sections.get(current);
    const top = anchor && positionInContent(anchor);
    addExamples(section, (copy) => data.examples[Number(copy.dataset.code)],
      { results: data.python }, { results: { examples: data.sql } });
    exampleData.set(index, data.examples);
    if (anchor && index < current && !restoreReadingPosition()) content.scrollTop += positionInContent(anchor) - top;
    buttons.forEach((button) => { button.disabled = false; });
  } catch (error) {
    console.error("Could not initialize prototype examples", error);
    notice = document.createElement("p");
    notice.className = "prototype-example-error";
    notice.setAttribute("role", "alert");
    notice.append("Could not load interactive examples. ");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Retry";
    retry.addEventListener("click", () => initializeTopic(index, section));
    notice.append(retry);
    section.prepend(notice);
  }
}

function update(index, offset = 0) {
  if (index !== current) {
    document.dispatchEvent(new Event("atlas-navigation"));
    revealActiveWhenOpened = false;
    share.close();
    siteShare?.close();
  }
  current = index;
  share.refresh();
  siteShare?.refresh();
  updateScrollPadding();
  rememberPosition(index, offset);
  recordPageview(`/data-atlas/${topics[index].id}/`, topics[index].documentTitle);
  document.querySelector("#position").textContent = `${index + 1} / ${topics.length}`;
  drawNavigation();
  document.dispatchEvent(new CustomEvent("atlas:topicchange", {
    detail: { chapter: navigation.pages[index].chapter },
  }));
  const crumb = document.querySelector("#crumb");
  crumb.replaceChildren();
  atlasBreadcrumb(navigation, topics[index].id).forEach((item, position) => {
    if (position) crumb.append(document.createTextNode(" / "));
    const link = document.createElement("a");
    link.href = prototypeIds.has(item.id) ? `/__atlas-prototype/${item.id}/` : `/data-atlas/${item.id}/`;
    link.textContent = item.name;
    crumb.append(link);
  });
  crumb.scrollLeft = crumb.scrollWidth;
  const path = location.pathname === "/data-atlas/" && index === initial && legacyIndex < 0 ? "/data-atlas/" : paths[index];
  document.title = path === "/data-atlas/" ? rootTitle : topics[index].documentTitle;
  if (config.topicBase === "/data-atlas/") {
    const markup = path === "/data-atlas/" ? rootMetadata : metadata.get(index);
    if (!markup) throw new Error(`Missing metadata for ${topics[index].id}`);
    const head = new DOMParser().parseFromString(`<head>${markup}</head>`, "text/html").head;
    document.head.querySelectorAll(metadataSelector).forEach((node) => node.remove());
    [...head.children].forEach((node) => document.head.append(document.importNode(node, true)));
  }
  const hash = path === location.pathname && !(path === "/data-atlas/" && legacyIndex >= 0) ? location.hash : "";
  history.replaceState({ index, offset }, "", path + location.search + hash);
}

function updateScrollPadding() {
  const heading = sections.get(current)?.querySelector(".subject");
  if (heading && getComputedStyle(heading).position === "sticky") {
    content.style.scrollPaddingTop = `${heading.getBoundingClientRect().height + 10}px`;
  } else {
    content.style.removeProperty("scroll-padding-top");
  }
}

function savePosition() {
  const section = sections.get(current);
  const path = location.pathname === "/data-atlas/" ? "/data-atlas/" : paths[current];
  history.replaceState({ index: current, offset: Math.max(0, content.scrollTop - section.offsetTop) }, "", path + location.search + location.hash);
}

function boundary(button, index) {
  const available = index >= 0 && index < topics.length;
  button.hidden = !available;
  if (available) button.textContent = `Load ${topics[index].name}`;
}

function refreshBoundaries() {
  boundary(before, first - 1);
  boundary(after, last + 1);
  if (cookieFooter) {
    const atEnd = last === topics.length - 1;
    cookieFooter.hidden = !atEnd;
    const destination = atEnd ? sections.get(last) : document.body;
    if (cookieFooter.parentElement !== destination) destination.append(cookieFooter);
  }
}

async function getSection(index) {
  const cached = sections.get(index);
  if (cached) return { section: cached, fresh: false };
  const data = await getTopicData(index);
  const template = document.createElement("template");
  template.innerHTML = data.fragment;
  const children = [...template.content.children];
  if (children.length !== 1 || children[0].tagName !== "SECTION" ||
      children[0].dataset.atlasTopic !== topics[index].id) {
    throw new Error(`Invalid topic fragment: ${topics[index].id}`);
  }
  return { section: children[0], fresh: true };
}

async function load(direction) {
  const index = direction < 0 ? first - 1 : last + 1;
  if (index < 0 || index >= topics.length) return;
  if (pending.has(index)) return pending.get(index);
  const button = direction < 0 ? before : after;
  const version = generation;
  const request = (async () => {
    button.disabled = true;
    let preserving = false;
    try {
      const { section, fresh } = await getSection(index);
      if (version !== generation) return;
      let anchor;
      let top;
      const interaction = readingInteraction;
      const navigation = navigationId;
      if (direction < 0) {
        anchor = sections.get(first);
        top = positionInContent(anchor);
        if (!preservingPrepend++) prependInteraction = readingInteraction;
        preserving = true;
        before.after(section);
        first = index;
      } else {
        after.before(section);
        last = index;
      }
      sections.set(index, section);
      refreshBoundaries();
      if (fresh) decorateTopic(index, section);
      if (anchor) {
        if (navigating || !restoreReadingPosition()) content.scrollTop += positionInContent(anchor) - top;
        await topicInitializations.get(index);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (version === generation && navigation === navigationId && interaction === readingInteraction && anchor.isConnected) {
          if (navigating || !restoreReadingPosition()) content.scrollTop += positionInContent(anchor) - top;
          sectionHeights.set(section, section.getBoundingClientRect().height);
        }
      }
      observer.unobserve(button);
      observer.observe(button);
    } catch (error) {
      console.error("Could not load prototype topic", error);
      button.textContent = `Could not load ${topics[index].name}. Retry`;
      observer.unobserve(button);
      throw error;
    } finally {
      if (preserving && --preservingPrepend === 0) content.dispatchEvent(new Event("scroll"));
      button.disabled = false;
      if (pending.get(index) === request) pending.delete(index);
    }
  })();
  pending.set(index, request);
  return request;
}

function showExample(index, hash) {
  if (!hash) return false;
  const alignment = ++exampleAlignment;
  const navigation = navigationId;
  const section = sections.get(index);
  let fragment;
  try { fragment = decodeURIComponent(hash.slice(1)); }
  catch (error) { fragment = ""; }
  if (fragment) {
    const target = document.getElementById(fragment);
    if (target && section.contains(target) && target.matches("details.atlasBenchmark")) {
    for (let node = target.parentElement; node && node !== section; node = node.parentElement) {
      if (node.classList.contains("directSample") || node.matches("details.exampleCode")) node.hidden = false;
      if (node.tagName === "DETAILS") node.open = true;
    }
    target.open = true;
    const summary = target.querySelector("summary");
    const heading = section.querySelector(".subject");
    const inset = heading && getComputedStyle(heading).position === "sticky" ? heading.getBoundingClientRect().height : 0;
    content.scrollTop += target.getBoundingClientRect().top - content.getBoundingClientRect().top - inset - 10;
    summary?.focus({ preventScroll: true });
    return true;
    }
  }
  let id;
  try { id = decodeURIComponent(hash.slice(1)); }
  catch (error) {
    console.warn("Invalid Atlas example fragment", error);
    return false;
  }
  const target = document.getElementById(id);
  if (!target || !section.contains(target)) return false;
  const stage = target.closest(".projectStage");
  if (stage) showProjectStage(stage.closest(".stageProject"), Number(stage.dataset.stage));
  for (let node = target.parentElement; node && node !== section; node = node.parentElement) {
    if (node.classList.contains("directSample") || node.matches("details.exampleCode")) node.hidden = false;
    if (node.tagName === "DETAILS") node.open = true;
  }
  const box = target.closest(".projectExampleBox");
  const disclosure = target.closest("details.exampleCode, details.workedExample, details.simulation");
  const summary = disclosure?.querySelector(":scope > summary");
  if (box && summary) {
    content.querySelectorAll(".atlas-example-jump").forEach((link) => link.remove());
    content.querySelectorAll(".atlas-example-selected").forEach((item) => item.classList.remove("atlas-example-selected"));
    summary.classList.add("atlas-example-selected");
    summary.focus({ preventScroll: true });
    const finish = async () => {
      await topicInitializations.get(index);
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (alignment !== exampleAlignment || navigation !== navigationId || !section.isConnected || location.hash !== hash) return;
      const heading = section.querySelector(".subject");
      const inset = heading && getComputedStyle(heading).position === "sticky" ? heading.getBoundingClientRect().height : 0;
      content.scrollTop += box.getBoundingClientRect().top - content.getBoundingClientRect().top - inset - 10;
      summary.focus({ preventScroll: true });
      const pane = content.getBoundingClientRect();
      const sample = target.getBoundingClientRect();
      if (sample.top >= pane.bottom || sample.bottom <= pane.top + inset) {
        const jump = document.createElement("a");
        jump.className = "atlas-example-jump";
        jump.href = `#${encodeURIComponent(id)}`;
        jump.textContent = "Jump to selected sample";
        jump.addEventListener("click", (event) => {
          event.preventDefault();
          const currentInset = heading && getComputedStyle(heading).position === "sticky"
            ? heading.getBoundingClientRect().height : 0;
          content.scrollTop += target.getBoundingClientRect().top - content.getBoundingClientRect().top - currentInset - 10;
          target.focus({ preventScroll: true });
        });
        summary.after(jump);
      }
    };
    finish().catch((error) => console.error("Could not align Atlas example", error));
    return true;
  }
  const heading = section.querySelector(".subject");
  const inset = heading && getComputedStyle(heading).position === "sticky" ? heading.getBoundingClientRect().height : 0;
  content.scrollTop += target.getBoundingClientRect().top - content.getBoundingClientRect().top - inset - 10;
  target.focus({ preventScroll: true });
  return true;
}

async function go(index, push, offset = 0, hash = "", revealInSidebar = false) {
  if (index < 0 || index >= topics.length) return;
  document.dispatchEvent(new Event("atlas-navigation"));
  revealActiveWhenOpened = false;
  clearTimeout(positionTimer);
  positionTimer = undefined;
  if (push && !navigating) savePosition();
  const request = ++navigationId;
  navigating = true;
  try {
    if (index < first - 1 || index > last + 1) {
      generation++;
      pending.clear();
      const { section, fresh } = await getSection(index);
      if (request !== navigationId) return;
      content.querySelectorAll(":scope > section, :scope > .atlas-chapter-ad").forEach((node) => node.remove());
      before.after(section);
      first = last = index;
      sections.set(index, section);
      if (fresh) decorateTopic(index, section);
      refreshBoundaries();
    } else {
      while (index < first && request === navigationId) await load(-1);
      while (index > last && request === navigationId) await load(1);
    }
    if (request !== navigationId) return;
    if (push) history.pushState({ index, offset }, "", paths[index] + location.search + hash);
    content.scrollTop = sections.get(index).offsetTop + offset;
    if (hash && showExample(index, hash)) offset = Math.max(0, content.scrollTop - sections.get(index).offsetTop);
    update(index, offset);
    if (revealInSidebar) revealActiveTopic();
    retryNavigation = undefined;
  } catch (error) {
    console.error(`Could not navigate to ${topics[index].name}`, error);
    const button = index < first ? before : after;
    button.hidden = false;
    button.textContent = `Could not load ${topics[index].name}. Retry`;
    retryNavigation = { button, index, push, offset, hash, revealInSidebar };
  } finally {
    if (request === navigationId) {
      navigating = false;
      observer.unobserve(before);
      observer.unobserve(after);
      observer.observe(before);
      observer.observe(after);
    }
  }
}

const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting && !entry.target.hidden && !navigating && entry.target !== retryNavigation?.button) {
      load(entry.target === before ? -1 : 1).catch(() => {});
    }
  }
}, { root: content, rootMargin: "600px" });
observer.observe(before);
observer.observe(after);
for (const [button, direction] of [[before, -1], [after, 1]]) {
  button.addEventListener("click", () => {
    if (retryNavigation?.button === button) {
      const { index, push, offset, hash, revealInSidebar } = retryNavigation;
      go(index, push, offset, hash, revealInSidebar);
    } else load(direction).catch(() => {});
  });
}
document.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download") ||
      event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (link.id === "open_preferences_center") {
    event.preventDefault();
    return;
  }
  const url = new URL(link.href, location.href);
  if (url.hash && !link.hasAttribute("data-atlas-example")) return;
  const index = topics.findIndex((topic, i) =>
    (url.origin === location.origin && url.pathname === paths[i]) ||
    ((url.origin === location.origin || url.origin === "https://www.data-science.lu") &&
      url.pathname === `/data-atlas/${topic.id}/`));
  if (index < 0) return;
  event.preventDefault();
  const sidebarScroll = tree.contains(link) && tree.clientHeight ? tree.scrollTop : undefined;
  closeSearch(false);
  panel.classList.remove("show");
  menu.setAttribute("aria-expanded", "false");
  sidebarScrollWhenOpened = !tree.clientHeight ? sidebarScroll : undefined;
  const moved = anchorRedirect(index, url.hash);
  go(moved?.index ?? index, true, 0, moved ? moved.hash : url.hash, Boolean(link.closest("#quarto-header")));
});
content.addEventListener("scroll", () => {
  scheduleHeadingUpdate();
  if (navigating) return;
  if (preservingPrepend) {
    // Scroll events caused by the insertion's own corrections arrive after further layout changes and would record
    // a wrong reading position; only a reader's scroll (wheel, touch, keys) updates it while a topic is inserted.
    const section = sections.get(current);
    if (readingInteraction !== prependInteraction && section?.isConnected) {
      rememberPosition(current, Math.max(0, content.scrollTop - section.offsetTop));
    }
    return;
  }
  // Scroll events run before ResizeObserver callbacks: apply outstanding growth above the current topic first, or
  // the stale layout makes the reader switch to the topic above and stop compensating.
  if (compensateResizeAbove()) return;
  const reference = content.scrollTop + Math.min(24, content.clientHeight * 0.1);
  let index = first;
  while (index < last && sections.get(index + 1).offsetTop <= reference) index++;
  const offset = Math.max(0, content.scrollTop - sections.get(index).offsetTop);
  if (index !== current) {
    clearTimeout(positionTimer);
    positionTimer = undefined;
    update(index, offset);
  } else {
    rememberPosition(index, offset);
    if (!positionTimer) {
      positionTimer = setTimeout(() => {
        positionTimer = undefined;
        if (!navigating) savePosition();
      }, 500);
    }
  }
});
content.addEventListener("click", async (event) => {
  const copy = event.target.closest(".copycode");
  if (!copy) return;
  const section = copy.closest("section[data-atlas-topic]");
  const index = topics.findIndex((topic) => topic.id === section?.dataset.atlasTopic);
  const example = exampleData.get(index)?.[Number(copy.dataset.code)];
  if (!example) {
    console.error("Prototype example data is missing", copy);
    copy.textContent = "Copy unavailable";
    return;
  }
  try {
    await navigator.clipboard.writeText([example.setup, example.code].filter(Boolean).join("\n\n"));
    copy.textContent = "Copied";
  } catch (error) {
    console.error("Could not copy the prototype example", error);
    copy.textContent = "Copy failed";
  }
  setTimeout(() => { copy.textContent = "Copy"; }, 2000);
});
window.addEventListener("popstate", (event) => {
  let index = location.pathname === "/data-atlas/" ? initial : paths.indexOf(location.pathname);
  if (index >= 0) index = resolveSectionAlias(index, location.hash);
  if (index >= 0) go(index, false, event.state?.index === index ? event.state.offset : 0, location.hash);
});
window.addEventListener("hashchange", () => {
  if (navigating) return;
  const index = location.pathname === "/data-atlas/" ? initial : paths.indexOf(location.pathname);
  if (index < 0) return;
  const target = resolveSectionAlias(index, location.hash);
  if (target !== index) go(target, false, 0, location.hash);
  else showExample(index, location.hash);
});
for (const event of ["pointerdown", "wheel", "touchstart", "keydown"]) {
  content.addEventListener(event, () => { exampleAlignment++; readingInteraction++; }, { passive: true });
}
function move(direction) {
  go((current + direction + topics.length) % topics.length, true);
}
document.querySelector("#prev").addEventListener("click", () => move(-1));
document.querySelector("#next").addEventListener("click", () => move(1));
let touchStart;
content.addEventListener("touchstart", (event) => {
  touchStart = undefined;
  if (event.touches.length !== 1 || event.target.closest("button,input,select,textarea,pre,[contenteditable]")) return;
  const scrollers = [];
  for (let element = event.target; element && element !== content; element = element.parentElement) {
    const overflow = getComputedStyle(element).overflowX;
    if ((overflow === "auto" || overflow === "scroll") && element.scrollWidth > element.clientWidth + 1) {
      scrollers.push({ element, left: element.scrollLeft, max: element.scrollWidth - element.clientWidth });
    }
  }
  touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY, time: Date.now(), scrollers };
}, { passive: true });
content.addEventListener("touchend", (event) => {
  if (!touchStart || event.touches.length || event.changedTouches.length !== 1) {
    touchStart = undefined;
    return;
  }
  const dx = event.changedTouches[0].clientX - touchStart.x;
  const dy = event.changedTouches[0].clientY - touchStart.y;
  const panning = touchStart.scrollers.some(({ element, left, max }) =>
    Math.abs(element.scrollLeft - left) > 1 || (dx > 0 ? left > 1 : left < max - 1));
  if (!panning && Math.abs(dx) >= 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - touchStart.time < 1000) {
    move(dx < 0 ? 1 : -1);
  }
  touchStart = undefined;
}, { passive: true });
content.addEventListener("touchcancel", () => { touchStart = undefined; }, { passive: true });
choices.addEventListener("change", (event) => {
  const input = event.target;
  if (!technologies.has(input.value)) return;
  const section = sections.get(current);
  const offset = content.scrollTop - section.offsetTop;
  if (input.checked) wanted.add(input.value);
  else wanted.delete(input.value);
  try {
    localStorage.setItem("dataAtlas.openExamples", JSON.stringify([...wanted]));
  } catch (error) {
    console.warn("Could not save Atlas example display preferences", error);
  }
  content.querySelectorAll("details[data-tech]").forEach((details) => {
    if (details.dataset.tech === input.value) details.open = input.checked;
  });
  content.scrollTop = section.offsetTop + Math.min(offset, section.offsetHeight - 1);
});
const menu = document.querySelector("#menu");
const panel = document.querySelector("#panel");
const bars = document.querySelector("#atlas-bars-toggle");
const restore = document.querySelector(".prototype-restore");
let expanded = false;
document.querySelector("#toggle").addEventListener("click", () => {
  expanded = !expanded;
  const state = searchInput.value.trim() ? searchState : navigationState;
  tree.querySelectorAll("details[data-tree-root], details[data-tree-chapter], details[data-tree-group]").forEach((details) => {
    if (details.dataset.treeChapter === "tools") return;
    details.open = expanded;
    const chapter = details.dataset.treeChapter;
    const root = details.dataset.treeRoot;
    (root ? state.roots : chapter ? state.chapters : state.groups).set(root || chapter || details.dataset.treeGroup, expanded);
  });
});
document.querySelector(".atlas-close").addEventListener("click", () => {
  panel.classList.remove("show");
  menu.setAttribute("aria-expanded", "false");
  menu.focus();
});
function toggleNavigation() {
  const index = current;
  const section = sections.get(index);
  const fraction = Math.max(0, content.scrollTop - section.offsetTop) / section.offsetHeight;
  const hidden = document.body.classList.toggle("atlas-navigation-hidden");
  closeSearch(false);
  share.close();
  siteShare?.close();
  panel.classList.remove("show");
  menu.setAttribute("aria-expanded", "false");
  bars.setAttribute("aria-expanded", String(!hidden));
  const label = hidden ? "Show navigation" : "Hide navigation";
  bars.setAttribute("aria-label", label);
  bars.title = label;
  bars.focus();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (current === index) content.scrollTop = section.offsetTop + fraction * section.offsetHeight;
  }));
}
bars.addEventListener("click", toggleNavigation);
restore.addEventListener("click", toggleNavigation);
menu.addEventListener("click", () => {
  panel.classList.toggle("show");
  menu.setAttribute("aria-expanded", String(panel.classList.contains("show")));
  if (panel.classList.contains("show")) {
    if (revealActiveWhenOpened) revealActiveTopic();
    else if (sidebarScrollWhenOpened !== undefined) tree.scrollTop = sidebarScrollWhenOpened;
    sidebarScrollWhenOpened = undefined;
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !searchPanel.hidden) {
    closeSearch(true);
    event.preventDefault();
    return;
  }
  if (event.key === "Escape" && panel.classList.contains("show")) {
    panel.classList.remove("show");
    menu.setAttribute("aria-expanded", "false");
    menu.focus();
    return;
  }
  if (event.key === "Escape" && document.body.classList.contains("atlas-navigation-hidden") &&
      !document.fullscreenElement) {
    toggleNavigation();
    event.preventDefault();
    return;
  }
  if (event.target.closest("input,textarea,select,summary,button,[contenteditable]") ||
      event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  }
});
window.addEventListener("resize", () => {
  rotateLayout();
  updateScrollPadding();
  const crumb = document.querySelector("#crumb");
  crumb.scrollLeft = crumb.scrollWidth;
});
new ResizeObserver(() => {
  rotateLayout();
  scheduleHeadingUpdate();
}).observe(content);
refreshBoundaries();
content.scrollTop = sections.get(initial).offsetTop;
update(initial);
revealActiveTopic();
decorateTopic(initial, sections.get(initial));
const aliasedInitial = resolveSectionAlias(initial, location.hash);
if (aliasedInitial !== initial) go(aliasedInitial, false, 0, location.hash, true);
else if (legacyIndex >= 0 && legacyIndex !== initial) go(legacyIndex, false, 0, "", true);
else if (showExample(initial, location.hash)) {
  const offset = Math.max(0, content.scrollTop - sections.get(initial).offsetTop);
  update(initial, offset);
}
