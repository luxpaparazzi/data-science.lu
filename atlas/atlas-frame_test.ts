import "./runtime/example-groups.js";
import { createAtlasRenderParts } from "./runtime/atlas-render-parts.js";
import { formatted } from "./runtime/atlas-code-format.js";
import { createAtlasArt } from "./runtime/atlas-art.js";
import { CATALOGUE_FILE, CATALOGUE_PATH, readCatalogue } from "./catalogue.js";

Deno.test("standalone deep links remain aligned through initial layout and respect user input", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-reader.html");
  const start = reader.indexOf("let alignment;");
  const end = reader.indexOf("function revealGallery(", start);
  if (start < 0 || end < 0) throw new Error("Missing standalone deep-link handling");

  const frames: Array<() => void> = [];
  const timers: Array<() => void> = [];
  const events = new Map<string, () => void>();
  const pane = {
    scrollTop: 0,
    addEventListener(name: string, handler: () => void) { events.set(name, handler); },
    getBoundingClientRect() { return { top: 50 }; },
  };
  let targetTop = 100;
  const target = {
    parentElement: pane,
    focus() {},
    getBoundingClientRect() { return { top: targetTop - pane.scrollTop }; },
  };
  let resized = () => {};
  const ResizeObserver = class {
    constructor(callback: () => void) { resized = callback; }
    observe() {}
    disconnect() {}
  };
  const run = new Function(
    "$", "pane", "pages", "active", "location", "history", "window", "ResizeObserver",
    "requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "clearTimeout",
    `${reader.slice(start, end)}; return {showExample};`,
  );
  const { showExample } = run(
    (id: string) => id === "example" ? target : { classList: { remove() {} } },
    pane, [{ contains: (node: object) => node === target }], () => {},
    { hash: "#example" }, { pushState() {} }, { ResizeObserver }, ResizeObserver,
    (callback: () => void) => frames.push(callback), () => {},
    (callback: () => void) => timers.push(callback), () => {},
  );

  showExample("example", false);
  if (pane.scrollTop !== 40 || timers.length !== 0) throw new Error("Alignment expired before initial paint");
  frames.shift()?.();
  frames.shift()?.();
  if (Number(timers.length) !== 1) throw new Error("Alignment timeout did not start after initial paint");
  targetTop = 160;
  resized();
  frames.shift()?.();
  if (Number(pane.scrollTop) !== 100) throw new Error("Layout changes did not realign the deep link");

  showExample("example", false);
  events.get("wheel")?.();
  frames.shift()?.();
  frames.shift()?.();
  if (Number(timers.length) !== 1) throw new Error("User input did not cancel pending alignment");
});

Deno.test("integrated atlas keeps topic navigation and browser history in sync", async () => {
  const source = await Deno.readTextFile("data-atlas/index.qmd");
  const script = source.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  if (!script) throw new Error("Missing atlas integration script");

  const location = new URL("https://example.com/data-atlas/?source=test#data_analytics_introduction");
  const childLocation = new URL("https://example.com/assets/atlas-reader.html#data_analytics_introduction");
  const events: Record<string, () => void> = {};
  const visits: string[] = [];
  let childRoutes = 0;
  const bodyClasses = new Set<string>();
  const childBodyClasses = new Set<string>();
  const toggles = (values: Set<string>) => ({
    contains(name: string) { return values.has(name); },
    toggle(name: string, force?: boolean) {
      const active = force ?? !values.has(name);
      if (active) values.add(name);
      else values.delete(name);
      return active;
    },
  });
  let toggleBars = () => {};
  const bars = {
    hidden: true,
    focused: false,
    textContent: "⛶",
    attributes: new Map<string, string>(),
    addEventListener(_name: string, callback: () => void) { toggleBars = callback; },
    setAttribute(name: string, value: string) { this.attributes.set(name, value); },
    focus() { this.focused = true; },
  };
  const classes = new Set<string>();
  const attributes: Record<string, string> = {};
  const stylesheets: MockElement[] = [];
  const childEvents: Record<string, (event: { target?: object; key?: string; preventDefault(): void; stopPropagation(): void }) => void> = {};
  let reloaded = false;
  Object.assign(location, { reload: () => { reloaded = true; } });
  type MockEvent = { target: { closest(selector: string): object | null } };
  type MockElement = {
    textContent: string; type: string; className: string; href: string; hreflang: string; target: string; src: string;
    id: string; innerHTML: string; rel: string; placeholder: string; value: string; download: string; hidden: boolean; focused: boolean;
    children: MockElement[];
    attributes: Map<string, string>;
    callbacks: Map<string, (event: MockEvent) => void>;
    setAttribute: (name: string, value: string) => void;
    getAttribute: (name: string) => string | null;
    hasAttribute: (name: string) => boolean;
    removeAttribute: (name: string) => void;
    addEventListener: (name: string, callback: (event: MockEvent) => void) => void;
    append: (element: MockElement) => void;
    prepend: (element: MockElement) => void;
    contains: (element: object) => boolean;
    focus: () => void;
    dispatchEvent: (event: Event) => void;
  };
  let searchInputEvents = 0;
  const createElement = (): MockElement => ({
    textContent: "", type: "", className: "", href: "", hreflang: "", target: "", src: "",
    id: "", innerHTML: "", rel: "", placeholder: "", value: "", download: "", hidden: false, focused: false,
    children: [], attributes: new Map(),
    callbacks: new Map<string, (event: MockEvent) => void>(),
    setAttribute(name: string, value: string) { this.attributes.set(name, value); },
    getAttribute(name: string) { return this.attributes.get(name) ?? (name === "href" ? this.href : null); },
    hasAttribute(name: string) { return this.attributes.has(name); },
    removeAttribute(name: string) { this.attributes.delete(name); },
    addEventListener(name: string, callback: (event: MockEvent) => void) { this.callbacks.set(name, callback); },
    append(element: MockElement) { this.children.push(element); },
    prepend(element: MockElement) { this.children.unshift(element); },
    contains(element: object) { return this === element || this.children.some((child) => child === element); },
    focus() { this.focused = true; },
    dispatchEvent(event: Event) { if (event.type === "input") searchInputEvents++; },
  });
  let menuFocused = false;
  const created: MockElement[] = [];
  const imageLinks = { save: createElement(), png: createElement() };
  imageLinks.save.id = "save";
  imageLinks.png.id = "png";
  imageLinks.save.setAttribute("download", "");
  imageLinks.png.setAttribute("download", "");
  const search = createElement();
  const topicLink = {
    textContent: "Data Analytics",
    closest: () => null,
    getAttribute: () => "#data_analytics_introduction",
  };
  const tree = Object.assign(createElement(), { querySelectorAll: () => [topicLink] });
  const treeToggle = createElement();
  const sidebarTitle = createElement();
  const preferenceSummary = createElement();
  const preferences = { querySelector: () => preferenceSummary };
  let sidebarHeader: MockElement | undefined;
  const bar = createElement();
  const crumb = {
    first: Object.assign(createElement(), { href: "#data_analytics_introduction", textContent: "Data Analytics" }),
    parentElement: { insertBefore() {}, append() {} },
    querySelector() { return this.first; },
    prepend(element: MockElement) { this.first = element; },
  };
  let updateBreadcrumb = () => {};
  let contentScrolled = () => {};
  type TouchElement = {
    closest(selector: string): object | null; parentElement: TouchElement | null;
    scrollWidth: number; clientWidth: number; scrollLeft: number; overflow: string;
  };
  type TouchEvent = {
    target: TouchElement; touches: { clientX: number; clientY: number }[];
    changedTouches: { clientX: number; clientY: number }[];
  };
  const touchEvents = new Map<string, (event: TouchEvent) => void>();
  let recap: { getBoundingClientRect(): { top: number; bottom: number }; querySelectorAll(): object[] } | null = null;
  let recapRow: object | null = null;
  let headingButton: MockElement | undefined;
  const heading = {
    querySelector: () => ({ textContent: "Data Analytics" }),
    insertAdjacentElement(_position: string, button: MockElement) { headingButton = button; },
  };
  const content = {
    children: [{
      tagName: "SECTION",
      offsetTop: 0, offsetHeight: 1000,
      getAttribute: () => "Data Analytics",
      querySelector: (selector: string) => selector === ".subject" ? heading : recap,
      contains: (element: object) => element === recapRow,
    }, {
      tagName: "FOOTER",
      offsetTop: 1000, offsetHeight: 50,
      getAttribute: () => null,
      querySelector: () => null,
    }],
    clientHeight: 400,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 0 }),
    addEventListener(name: string, callback: (event: TouchEvent) => void) {
      if (name === "scroll") contentScrolled = () => callback({} as TouchEvent);
      else touchEvents.set(name, callback);
    },
  };
  const moves: string[] = [];
  const previous = Object.assign(createElement(), { id: "prev", click() { moves.push("prev"); } });
  const next = Object.assign(createElement(), { id: "next", click() { moves.push("next"); } });
  const position = Object.assign(createElement(), { id: "position" });
  let layoutChanged = () => {};
  const layout = { hidden: false, addEventListener(_name: string, callback: () => void) { layoutChanged = callback; } };
  let updateMenu = () => {};
  const panel = {
    classList: {
      contains: (name: string) => classes.has(name),
      remove: (name: string) => { classes.delete(name); },
      toggle(name: string) {
        if (classes.has(name)) { classes.delete(name); return false; }
        classes.add(name);
        return true;
      },
    },
    contains: () => false,
    prepend: (element: MockElement) => { sidebarHeader = element; },
    querySelector: () => sidebarTitle,
    append: (element: MockElement) => { if (element === tree) treeInPanel = true; },
  };
  let treeInPanel = true;
  const menu = {
    textContent: "",
    setAttribute: (name: string, value: string) => { attributes[name] = value; },
    contains: () => false,
    focus: () => { menuFocused = true; },
  };
  const childDocument = {
    getElementById: (id: string) => {
      if (id === "panel") return panel;
      if (id === "prefs") return preferences;
      if (id === "menu") return menu;
      if (id === "review") return null;
      if (id === "content") return content;
      if (id === "layout") return layout;
      if (id === "search") return search;
      if (id === "tree") return tree;
      if (id === "toggle") return treeToggle;
      if (id === "save" || id === "png") return imageLinks[id];
      if (id === "prev") return previous;
      if (id === "next") return next;
      if (id === "position") return position;
      if (id === "crumb") return crumb;
      return {};
    },
    body: { classList: toggles(childBodyClasses) },
    createElement() { const element = createElement(); created.push(element); return element; },
    createTextNode: (text: string) => text,
    querySelector: () => bar,
    head: { append: (element: MockElement) => { stylesheets.push(element); } },
    addEventListener: (name: string, callback: typeof childEvents[string]) => { childEvents[name] = callback; },
  };
  class Observer {
    constructor(private callback: () => void) {}
    observe(target: object) {
      if (target === panel) updateMenu = this.callback;
      else if (target === crumb) updateBreadcrumb = this.callback;
    }
  }
  const replaceChild = (_state: unknown, _unused: string, url: string) => {
    childLocation.hash = url;
  };
  let markReady = () => {};
  const ready = new Promise<void>((resolve) => { markReady = resolve; });
  const child = {
    atlasReady: ready,
    atlasPages: [{ id: "data_analytics_introduction", name: "Data Analytics", png_path: "png/analytics.png", share_path: "graphics/analytics.svg" }],
    location: childLocation,
    document: childDocument,
    matchMedia: () => ({ matches: true }),
    getComputedStyle: (element: TouchElement) => ({ overflowX: element.overflow }),
    history: { replaceState: replaceChild, pushState: replaceChild },
    dispatchEvent: () => { childRoutes++; content.scrollTop = 0; },
  };
  let loaded: () => Promise<void> = async () => {};
  const frame = {
    src: "",
    contentWindow: child,
    addEventListener: (_name: string, callback: () => Promise<void>) => { loaded = callback; },
  };
  let languageClick: (event: { preventDefault(): void }) => void = () => {};
  const languageLink = {
    href: "https://example.com/data-atlas/?source=test",
    addEventListener(_name: string, callback: typeof languageClick) { languageClick = callback; },
  };
  const languages = { querySelectorAll: () => [languageLink] };
  const navbarControls = createElement();
  const navbar = {
    lang: "fr",
    querySelector(selector: string) {
      if (selector === ".language-selector") return languages;
      if (selector === "#navbarCollapse") return navbarControls;
      if (selector === "a.navbar-brand") return {
        href: "https://example.com/fr/index.html", getAttribute: () => "Accueil",
        querySelector: (selector: string) => selector === "picture"
          ? null : ({ src: "https://example.com/logo.png", cloneNode: () => createElement() }),
      };
      return {};
    },
  };
  const document = {
    getElementById: (id: string) => {
      if (id === "atlas-reader") return frame;
      if (id === "atlas-bars-toggle") return bars;
      return null;
    },
    body: { classList: toggles(bodyClasses) },
    readyState: "complete",
    querySelector: () => navbar,
    createElement,
    addEventListener: () => {},
  };
  const history = {
    pushState: (_state: unknown, _unused: string, url: string) => {
      visits.push(url);
      location.hash = new URL(url, location).hash;
    },
    replaceState: (_state: unknown, _unused: string, url: string) => {
      location.hash = new URL(url, location).hash;
    },
  };
  let sharedImageLinks: { png: MockElement; svg: MockElement } | undefined;
  let siteImageLinks: { png: MockElement; svg: MockElement } | undefined;
  let headingImageLinks: { png: MockElement; svg: MockElement } | undefined;
  let headingOpen: (button: MockElement) => void = () => {};
  let selectedHeading: () => { id: string } | undefined = () => undefined;
  const headingTriggers: MockElement[] = [];
  let openSiteShare = () => {};
  const window = {
    addEventListener: (name: string, callback: () => void) => { events[name] = callback; },
    initAtlasSharing: ({ doc, imageLinks, onOpen, idSuffix, getTopic }: {
      doc: object; imageLinks: { png: MockElement; svg: MockElement }; onOpen: (button: MockElement) => void;
      idSuffix?: string; getTopic?: () => { id: string } | undefined;
    }) => {
      if (doc === document) {
        siteImageLinks = imageLinks;
        openSiteShare = () => onOpen(createElement());
      } else if (idSuffix === "-heading") {
        headingImageLinks = imageLinks;
        headingOpen = onOpen;
        selectedHeading = getTopic!;
      } else sharedImageLinks = imageLinks;
      const button = Object.assign(createElement(), { id: "atlas-share-toggle" });
      button.setAttribute("aria-label", "Partager");
      return { button, close() {}, addTrigger(trigger: MockElement) { headingTriggers.push(trigger); } };
    },
  };
  new Function("document", "window", "location", "history", "MutationObserver", "requestAnimationFrame", script)(
    document, window, location, history, Observer, (callback: () => void) => callback(),
  );
  if (!frame.src.endsWith("#data_analytics_introduction")) throw new Error("Initial topic was lost");
  const integration = loaded();
  if (layout.hidden) throw new Error("Atlas integration must wait for catalogue rendering");
  markReady();
  await integration;
  if (!layout.hidden) throw new Error("Manual layout control must be hidden");
  if (crumb.first.href !== "#data_disciplines" || crumb.first.textContent !== "Disciplines") {
    throw new Error("Non-Tools breadcrumbs must start with Disciplines");
  }
  crumb.first = Object.assign(createElement(), { href: "#data_disciplines", textContent: "Data Disciplines" });
  updateBreadcrumb();
  if (crumb.first.textContent !== "Disciplines") throw new Error("The root breadcrumb must be shortened");
  crumb.first = Object.assign(createElement(), { href: "#tools-overview", textContent: "Tools" });
  updateBreadcrumb();
  if (crumb.first.href !== "#tools-overview") throw new Error("Tools breadcrumbs must not gain a Disciplines root");
  if (!treeToggle.innerHTML.includes("<svg") ||
      treeToggle.attributes.get("aria-label") !== "Développer ou réduire tous les sujets") {
    throw new Error("The tree toggle must have an accessible localized icon");
  }
  if (sidebarHeader?.className !== "atlas-sidebar-header" ||
      sidebarHeader.children[0] !== sidebarTitle || sidebarHeader.children[1] !== treeToggle ||
      sidebarHeader.children[2]?.className !== "atlas-close") {
    throw new Error("The sidebar controls must share the sticky header");
  }
  if (preferenceSummary.textContent !== "Afficher :") {
    throw new Error("Atlas example preferences must use the localized snippet label");
  }
  if (sharedImageLinks?.png !== imageLinks.png || sharedImageLinks?.svg !== imageLinks.save) {
    throw new Error("The reader's image links must be passed to the sharing panel");
  }
  if (!headingButton || headingButton.className !== "atlas-heading-share" ||
      headingButton.attributes.get("aria-label") !== "Partager: Data Analytics" || headingTriggers[0] !== headingButton) {
    throw new Error("The topic heading must have an accessible share trigger");
  }
  headingOpen(headingButton);
  if (selectedHeading()?.id !== "data_analytics_introduction" ||
      headingImageLinks?.png.href !== "https://example.com/assets/data_atlas/png/analytics.png" ||
      headingImageLinks.svg.href !== "https://example.com/assets/data_atlas/graphics/analytics.svg") {
    throw new Error("The heading must share its own topic and landscape downloads");
  }
  if (navbarControls.children[0]?.className !== "site-share-item" ||
      navbarControls.children[0]?.children[0]?.id !== "atlas-share-toggle" || !siteImageLinks) {
    throw new Error("Atlas sharing must appear in the site navigation");
  }
  imageLinks.png.href = "https://example.com/image.png";
  imageLinks.save.hidden = true;
  openSiteShare();
  if (siteImageLinks.png.href !== imageLinks.png.href || siteImageLinks.png.download ||
      siteImageLinks.png.hidden || !siteImageLinks.svg.hidden) {
    throw new Error("Header sharing must use the current topic's available image links without forcing downloads");
  }
  const searchPopup = created.find((element) => element.id === "atlas-search-panel");
  const searchButton = created.find((element) => element.id === "atlas-search-toggle");
  if (bar.children.map((element) => element.id).join(",") !== "atlas-share-toggle,atlas-search-toggle,prev,next,position") {
    throw new Error("Toolbar keyboard order must match its visual order");
  }
  if (!searchPopup?.hidden || !searchButton || searchButton.attributes.get("aria-label") !== "Rechercher dans l'atlas") {
    throw new Error("Missing localized toolbar search");
  }
  const clickEvent = { target: { closest: () => null } };
  searchButton.callbacks.get("click")?.(clickEvent);
  if (searchPopup.hidden || !search.focused || !searchPopup.children.includes(tree) ||
      searchButton.attributes.get("aria-expanded") !== "true") {
    throw new Error("Search did not open with the topic tree and input focus");
  }
  treeInPanel = false;
  search.value = "numpy";
  childEvents.keydown({ key: "Escape", preventDefault() {}, stopPropagation() {} });
  if (!searchPopup.hidden || !treeInPanel || search.value || searchInputEvents !== 1 || !searchButton.focused) {
    throw new Error("Closing search must clear the filter, restore topics and return focus");
  }
  content.scrollTop = 250;
  contentScrolled();
  content.children[0].offsetHeight = 2000;
  events.resize();
  if (content.scrollTop !== 500 || childLocation.hash !== location.hash) {
    throw new Error("Resizing must retain the current atlas topic and relative position");
  }
  layoutChanged();
  if (content.scrollTop !== 500 || childLocation.hash !== location.hash) {
    throw new Error("Changing the atlas layout must retain the topic and relative position");
  }
  let rowTop = 260;
  recapRow = { getBoundingClientRect: () => ({ top: rowTop - content.scrollTop, bottom: rowTop - content.scrollTop + 40 }) };
  recap = {
    getBoundingClientRect: () => ({ top: -100, bottom: 1000 }),
    querySelectorAll: () => [recapRow!],
  };
  content.scrollTop = 250;
  contentScrolled();
  rowTop = 600;
  events.resize();
  if (content.scrollTop !== 590) throw new Error("Resizing must retain the visible formula recap row");
  recap = null;
  recapRow = null;
  const restoreNavigation = created.find((element) => element.className === "atlas-restore");
  if (!stylesheets.some((element) => element.rel === "stylesheet" &&
      element.href === "https://example.com/assets/atlas-integration.css")) {
    throw new Error("Missing Atlas integration stylesheet");
  }
  if (!stylesheets.some((element) => element.rel === "stylesheet" &&
      element.href === "https://example.com/site_libs/bootstrap/bootstrap-icons.css")) {
    throw new Error("Missing built-in sharing icons");
  }
  if (!languageLink.href.endsWith("#data_analytics_introduction") ||
      attributes["aria-label"] !== "Sujets de l'atlas" ||
      restoreNavigation?.type !== "button" || restoreNavigation.href ||
      restoreNavigation.attributes.get("aria-label") !== "Afficher la navigation" ||
      restoreNavigation.children[0]?.src !== "https://example.com/logo.png") {
    throw new Error("Top-bar languages or localized atlas menu were not initialized");
  }
  let prevented = false;
  languageClick({ preventDefault() { prevented = true; } });
  if (!prevented || !reloaded) throw new Error("Selecting a language on the current atlas page must reload it");
  if (attributes["aria-controls"] !== "panel" || attributes["aria-expanded"] !== "false") {
    throw new Error("Missing accessible atlas menu state");
  }
  classes.add("show");
  updateMenu();
  if (String(attributes["aria-expanded"]) !== "true") throw new Error("Atlas menu did not report its open state");
  childEvents.keydown({ key: "Escape", preventDefault() {}, stopPropagation() {} });
  if (classes.has("show") || !menuFocused) throw new Error("Escape did not close the menu and restore focus");
  toggleBars();
  if (!bodyClasses.has("atlas-navigation-hidden") || !childBodyClasses.has("atlas-navigation-hidden") ||
      bars.hidden || !bars.focused ||
      bars.attributes.get("aria-expanded") !== "false" || bars.textContent !== "⛶" ||
      bars.attributes.get("aria-label") !== "Show navigation" || bars.attributes.get("title") !== "Show navigation") {
    throw new Error("Focus view did not hide the site navigation");
  }
  const target: TouchElement = { closest: () => null, parentElement: null, scrollWidth: 100, clientWidth: 100, scrollLeft: 0, overflow: "visible" };
  const swipe = (dx: number, dy: number, element = target) => {
    touchEvents.get("touchstart")?.({ target: element, touches: [{ clientX: 120, clientY: 100 }], changedTouches: [] });
    touchEvents.get("touchend")?.({ target: element, touches: [], changedTouches: [{ clientX: 120 + dx, clientY: 100 + dy }] });
  };
  swipe(-100, 5);
  swipe(100, 5);
  swipe(-40, 5);
  swipe(-100, 100);
  swipe(-100, 5, { ...target, overflow: "auto", scrollWidth: 200 });
  swipe(100, 5, { ...target, overflow: "auto", scrollWidth: 200 });
  swipe(-100, 5, { ...target, closest: () => ({}) });
  if (moves.join(",") !== "next,prev,prev") {
    throw new Error(`Unexpected swipe navigation: ${moves.join(",")}`);
  }
  restoreNavigation.callbacks.get("click")?.(clickEvent);
  if (bodyClasses.has("atlas-navigation-hidden") || childBodyClasses.has("atlas-navigation-hidden") ||
      bars.hidden || !bars.focused ||
      bars.attributes.get("aria-expanded") !== "true" || String(bars.textContent) !== "⛶" ||
      bars.attributes.get("aria-label") !== "Hide navigation" || bars.attributes.get("title") !== "Hide navigation") {
    throw new Error("Site navigation was not restored");
  }
  toggleBars();
  childEvents.keydown({ key: "Escape", preventDefault() {}, stopPropagation() {} });
  if (bodyClasses.has("atlas-navigation-hidden") || !bars.focused) {
    throw new Error("Escape must restore navigation and focus the visible toggle");
  }

  child.history.pushState(null, "", "#python_basics");
  if (location.hash !== "#python_basics" || visits[0] !== "/data-atlas/?source=test#python_basics") {
    throw new Error("Reader navigation did not create an integrated-page history entry");
  }
  if (!languageLink.href.endsWith("#python_basics")) throw new Error("Language links did not follow the current topic");
  child.history.replaceState(null, "", "#numpy");
  if (String(location.hash) !== "#numpy" || visits.length !== 1) {
    throw new Error("Scrolling should update the current history entry");
  }
  location.hash = "#data_analytics_introduction";
  const routesBeforePopstate = childRoutes;
  events.popstate();
  if (childLocation.hash !== "#data_analytics_introduction" || childRoutes !== routesBeforePopstate + 1) {
    throw new Error("Browser history did not restore the reader topic");
  }
});

Deno.test("catalogue explanations are rendered", async () => {
  type Topic = { id: string; name: string; path?: string; integrated_article?: boolean; explanation?: { summary: string; paragraphs: string[] }; seo?: { title: string; description: string } };
  type Group = { landing_page: Topic; infographics: Topic[] };
  type Chapter = { landing_page: Topic; further?: Topic; infographics?: Topic[]; groups?: Group[] };
  const catalog: { root_pages: Topic[]; chapters: Chapter[] } =
    await readCatalogue();
  const topics = [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((chapter) => [
      chapter.landing_page,
      ...(chapter.groups
        ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics])
        : chapter.infographics ?? []),
      ...(chapter.further ? [chapter.further] : []),
    ]),
  ];
  const graphics = topics.filter((topic) => topic.path);
  const missing = graphics.filter((topic) =>
    !topic.seo?.title || !topic.seo.description ||
    (!(topic.integrated_article && !topic.explanation) &&
      (typeof topic.explanation?.summary !== "string" || !Array.isArray(topic.explanation.paragraphs) ||
       (!topic.explanation.summary.trim() && !topic.explanation.paragraphs.some((paragraph) => paragraph.trim())))));
  if (!graphics.length || missing.length) {
    throw new Error(`Catalogue graphics missing explanation or search metadata: ${missing.map((topic) => `${topic.id} (integrated=${topic.integrated_article === true})`).join(", ")}`);
  }
  const reader = await Deno.readTextFile("atlas/runtime/atlas-render-parts.js");
  const functions = ["notesFor", "linkedProse", "explanation"].map((name) => {
    const body = reader.match(new RegExp(`function ${name}\\([^\\n]*\\)\\{[\\s\\S]*?\\n\\}`))?.[0];
    if (!body) throw new Error(`Missing reader function ${name}`);
    return body;
  }).join("\n");
  const render = new Function(`
    const esc = s => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const catalog = { tool_directory: { subject: "other-tools" }, tool_catalogue: {} };
    const toolItems = () => [];
    const diagramChoices = () => "";
    ${functions}
    return { explanation };
  `)() as { explanation: (topic: object) => string };
  const topic = {
    id: "example", name: "Example <topic>", explanation: { summary: "Find <summary>", paragraphs: ["First & second", "Last paragraph"] },
    seo: { description: "Searchable metadata" },
  };
  const html = render.explanation(topic);
  const withoutSummary = render.explanation({ explanation: { summary: "", paragraphs: ["Project introduction"] } });
  if (html.includes("<h2") || !html.includes("Find &lt;summary&gt;") ||
      !html.includes("First &amp; second") || html.indexOf("First &amp; second") > html.indexOf("Last paragraph") ||
      !withoutSummary.includes("Project introduction") || withoutSummary.includes("concept-summary") ||
      render.explanation({}) !== "" ||
      !reader.includes("const intro=concept+explanation(v)+connected+demoContext(v,'prose')") ||
      !reader.includes("+intro+lessonContext(v)+(benchmarkMarkup?.") ||
      !reader.includes("const projectContent=applied?projectBlock(v):''") ||
      !reader.includes("const boxed=exampleBoxes(v,i,workedCase,examplesById,exampleIndices,experimentMarkup)") ||
      !reader.includes("box.introduction") ||
      !reader.includes("+files+remainingExperiment+architecture(v)+notesFor(v,true)")) {
    throw new Error("Catalogue explanation or search metadata was not integrated correctly");
  }
});

Deno.test("highlighted catalogue code is usable in static and browser rendering", async () => {
  const catalog = await readCatalogue();
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const record = value as Record<string, unknown>;
    for (const [markup, code] of [["highlighted", "code"], ["setuphtml", "setup"]]) {
      if (typeof record[markup] === "string" && record[markup] && typeof record[code] === "string") {
        const result = formatted(record[code], record[markup]);
        const escaped = record[code].replaceAll("&", "&amp;").replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
        if (result !== record[markup] && result !== escaped && /<(?!\/?span\b)|\b(style|on\w+)=/i.test(result)) {
          throw new Error(`Unsafe catalogue highlighting for ${code}`);
        }
      }
    }
    Object.values(record).forEach(walk);
  };
  walk(catalog);
  const code = "<script>alert(1)</script>";
  if (formatted(code, code).includes("<script>") ||
      formatted("<", "&#60;") !== "&#60;" || formatted("&lt", "&lt") !== "&amp;lt" ||
      formatted("different", '<span class="k">text</span>') !== "different" ||
      formatted("x", '<span class="k" onclick="alert(1)">x</span>') !== "x" ||
      formatted("x", '<span style="color: #000; background: url(x)">x</span>') !== "x") {
    throw new Error("Untrusted or mismatched highlighting must be escaped");
  }
  if (formatted("def f", '<span style="color: #007020; font-weight: bold">def</span><span style="color: #BBB"> </span>f') !==
      '<span class="k">def</span><span class="w"> </span>f') {
    throw new Error("Pygments inline styles must map to token classes for the site code theme");
  }
});

Deno.test("Atlas navigation remembers disclosure choices across redraws and search", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-reader.html");
  const tree = reader.slice(reader.indexOf("function tree(){"), reader.indexOf("function external("));
  const catalog = await readCatalogue();
  const chapters = catalog.chapters.filter((item: { id: string }) => ["stat", "machine-learning", "tools"].includes(item.id));
  const all = [
    catalog.root_pages[0],
    ...chapters.flatMap((chapter: { landing_page: object; groups: { landing_page: object; infographics: object[]; further?: object }[]; further?: object; other_tools?: object }) => [
      { ...chapter.landing_page, c: chapter },
      ...chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics, group.further]
        .filter(Boolean).map((topic) => ({ ...topic, c: chapter, g: group }))),
      { ...(chapter.other_tools ?? chapter.further), c: chapter },
    ]),
  ];
  const render = new Function("catalog", "all", `
    let onClick;
    const nodes = { search: { value: "" }, tree: { innerHTML: "", addEventListener: (_, listener) => { onClick = listener; } } };
    const $ = id => nodes[id], esc = value => String(value);
    const navigationState = { roots: new Map(), chapters: new Map(), groups: new Map() }, searchState = { roots: new Map(), chapters: new Map(), groups: new Map() };
    const treeState = () => nodes.search.value ? searchState : navigationState;
    let current = all.find(topic => topic.id === "descriptive_statistics"), expanded = false, searching = false;
    const matchesTopic = (topic, query) => topic.name.toLowerCase().includes(query);
    ${tree}
    return {
      tree, nodes,
      setCurrent: id => { current = all.find(topic => topic.id === id); },
      click: (kind, id, open, link) => {
        const details = { dataset: { [kind]: id }, open }, summary = { parentElement: details };
        const target = { closest: selector => selector === "summary" ? summary : link ? {} : null };
        onClick({ target, button: 0 });
        return details.open;
      },
    };
  `)({ chapters }, all);
  render.tree();
  const tag = (kind: string, id: string) => render.nodes.tree.innerHTML.match(
    new RegExp(`<details data-tree-${kind}="${id}"[^>]*>`),
  )?.[0] ?? "";
  const open = (kind: string, id: string) => /\bopen\b/.test(tag(kind, id));
  const group = render.nodes.tree.innerHTML.match(/<details data-tree-group="supervised_overview"[\s\S]*?<\/details>/)?.[0] ?? "";
  if ((group.match(/href="#supervised_overview"/g) ?? []).length !== 1 ||
      !group.includes('href="#logistic_regression"') ||
      !group.includes('href="#distance_measures_knn"') ||
      tag("group", "reinforcement_learning") ||
      !render.nodes.tree.innerHTML.includes('href="#reinforcement_learning"')) {
    throw new Error("Grouped lessons or the single Reinforcement Learning link are missing");
  }
  if (!tag("group", "descriptive_statistics_intro") || open("group", "descriptive_statistics_intro")) {
    throw new Error("Statistics group should start collapsed");
  }
  if (!render.click("treeGroup", "descriptive_statistics_intro", false, true)) throw new Error("Group link did not open");
  render.tree();
  if (!open("group", "descriptive_statistics_intro")) throw new Error("Opened Statistics group did not remain open");
  if (!render.click("treeGroup", "descriptive_statistics_intro", true, true)) throw new Error("Group link should remain open");
  render.click("treeGroup", "descriptive_statistics_intro", true, false);
  render.tree();
  if (open("group", "descriptive_statistics_intro")) throw new Error("Statistics group reopened after redraw");
  render.click("treeGroup", "descriptive_statistics_intro", false, false);
  render.tree();
  if (!open("group", "descriptive_statistics_intro")) throw new Error("Disclosure arrow did not stay open");
  render.click("treeGroup", "descriptive_statistics_intro", true, false);
  render.tree();
  if (open("group", "descriptive_statistics_intro")) throw new Error("Disclosure arrow did not stay closed");
  render.click("treeChapter", "stat", true, false);
  render.tree();
  if (open("chapter", "stat")) throw new Error("Current chapter reopened after redraw");
  render.nodes.search.value = "descriptive";
  render.tree();
  if (!open("chapter", "stat") || !open("group", "descriptive_statistics_intro")) {
    throw new Error("Search did not reveal the matching Statistics group");
  }
  render.click("treeGroup", "descriptive_statistics_intro", true, false);
  render.tree();
  if (open("group", "descriptive_statistics_intro")) throw new Error("Search group did not stay collapsed");
  render.nodes.search.value = "";
  render.setCurrent("sql-overview");
  render.tree();
  if (open("chapter", "stat") || open("group", "descriptive_statistics_intro")) {
    throw new Error("Search changed the normal navigation state");
  }
  if (!open("group", "sql-overview")) throw new Error("Active Tools group should start open");
  render.click("treeGroup", "sql-overview", true, false);
  render.tree();
  if (open("group", "sql-overview")) throw new Error("Tools group reopened after redraw");
  render.nodes.search.value = "reinforcement learning";
  render.tree();
  if (tag("group", "reinforcement_learning") || !render.nodes.tree.innerHTML.includes('href="#reinforcement_learning"')) {
    throw new Error("Search did not show Reinforcement Learning as a direct link");
  }
  render.nodes.search.value = "distance";
  render.tree();
  const filteredGroup = render.nodes.tree.innerHTML.match(/<details data-tree-group="supervised_overview"[\s\S]*?<\/details>/)?.[0] ?? "";
  if (!filteredGroup.includes('href="#distance_measures_knn"') ||
      (filteredGroup.match(/href="#supervised_overview"/g) ?? []).length !== 1) {
    throw new Error("Searching a grouped lesson did not retain the group heading");
  }
});

Deno.test("breadcrumbs include a group's landing lesson when it appears in the list", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-reader.html");
  const line = reader.match(/\$\('crumb'\)\.innerHTML=.*;/)?.[0];
  if (!line) throw new Error("Missing breadcrumb renderer");
  const catalog = await readCatalogue();
  const chapter = catalog.chapters.find((item: { id: string }) => item.id === "data-visualization");
  const group = {
    ...chapter.groups.find((item: { landing: string }) => item.landing === "specialised_views_overview"),
    include_landing_in_list: true,
  };
  const current = { ...group.landing_page, c: chapter, g: group };
  const all = [current];
  const byId = new Map([[chapter.landing, chapter.landing_page], [current.id, current]]);
  const render = new Function("v", "all", "byId", `
    const crumb = {};
    const $ = () => crumb;
    const link = (item, label) => (label || item.name);
    ${line}
    return crumb.innerHTML;
  `);
  const breadcrumb = render(current, all, byId);
  if (breadcrumb !== `${chapter.name} / ${group.name} / ${current.name}`) {
    throw new Error(`Missing lesson in breadcrumb: ${breadcrumb}`);
  }
  const introGroup = { ...group, include_landing_in_list: false };
  const intro = { ...current, g: introGroup };
  if (render(intro, [intro], byId) !== `${chapter.name} / ${introGroup.name}`) {
    throw new Error("Group introductions should not be duplicated in breadcrumbs");
  }
});

Deno.test("website Tools menu follows the catalogue", async () => {
  const config = await Deno.readTextFile("_quarto.yml");
  const tools = config.match(/      - text: Tools\r?\n        menu:\r?\n([\s\S]*?)(?=^      - (?:text|href):)/m)?.[1];
  if (!tools) throw new Error("Missing Tools menu");
  const links = [...tools.matchAll(/href: "?\/data-atlas\/([^/\s]+)\/"?\s+text: ([^\r\n]+)/g)]
    .map((match) => ({ id: match[1], name: match[2].startsWith('"') ? JSON.parse(match[2]) : match[2] }));
  const catalog: {
    chapters: { id: string; name: string; landing: string }[];
    site_tools_menu: { target: string; label: string }[];
  } =
    await readCatalogue();
  const chapter = catalog.chapters.find(({ id }) => id === "tools");
  if (!chapter) throw new Error("Missing Tools chapter");
  const expected = [
    { id: chapter.landing, name: chapter.name },
    ...catalog.site_tools_menu.map(({ target, label }) => ({ id: target, name: label })),
  ];
  if (JSON.stringify(links) !== JSON.stringify(expected)) {
    throw new Error(`Unexpected Tools menu: ${JSON.stringify(links)}`);
  }
});

Deno.test("atlas portrait paths and landscape image links follow the catalog", async () => {
  type ImagePaths = { path: string; share_path: string; png_path: string };
  type Topic = ImagePaths & { id: string; portrait: { path: string } };
  type Group = { landing_page: Topic; infographics: Topic[] };
  type Chapter = { landing_page: Topic; infographics?: Topic[]; groups?: Group[] };
  const root = "assets/data_atlas";
  const catalogText = await Deno.readTextFile(`${root}/${CATALOGUE_FILE}`);
  const catalog: { root_pages: Topic[]; chapters: Chapter[] } = JSON.parse(catalogText);
  const config = await Deno.readTextFile("_quarto.yml");
  if (/^\s+- assets\/data_atlas\s*$/m.test(config)) {
    throw new Error("Atlas resources must not import the entire supplier directory");
  }
  const resources = [...config.matchAll(/^\s+- assets\/data_atlas\/([^\s#]+)\s*$/gm)]
    .map((match) => match[1]);
  const reader = await Deno.readTextFile("atlas/runtime/atlas-reader.html");
  const loader = await Deno.readTextFile("atlas/runtime/atlas-catalog.js");
  if (!reader.includes('src="atlas-catalog.js"') || !loader.includes(CATALOGUE_PATH.replace(/^assets\//, ""))) {
    throw new Error("The site reader must load the supplied catalogue independently");
  }
  const graphics = [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((chapter) => [
      chapter.landing_page,
      ...(chapter.groups
        ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics])
        : chapter.infographics ?? []),
    ]),
  ].filter((topic) => topic.path);
  for (const graphic of graphics) {
    if (!graphic.portrait.path.startsWith("portrait/") ||
        !graphic.share_path.startsWith("sharable-infographs/")) {
      throw new Error(`Unexpected atlas asset paths for ${graphic.id}`);
    }
    for (const path of [
      graphic.path, graphic.share_path, graphic.png_path,
      graphic.portrait.path,
    ]) {
      if (!(await Deno.stat(`${root}/${path}`)).isFile) throw new Error(`Missing atlas asset ${path}`);
      if (!resources.some((resource) => path === resource || path.startsWith(`${resource}/`))) {
        throw new Error(`Atlas graphic is not included in the resource allowlist: ${path}`);
      }
    }
  }
  const downloadBody = reader.match(/function downloads\(v\)\{([\s\S]*?)\r?\n\}/)?.[1];
  if (!downloadBody) throw new Error("Missing atlas download routing");
  const imageLink = () => ({
    href: "", hidden: false, target: "", rel: "", title: "", hasDownload: true,
    removeAttribute(name: string) { if (name === "download") this.hasDownload = false; },
  });
  const links: Record<string, ReturnType<typeof imageLink>> = {
    review: imageLink(), png: imageLink(), save: imageLink(),
  };
  const graphic = graphics[0];
  const catalogUrl = `https://example.com/${CATALOGUE_PATH}`;
  new Function("$", "catalog", "v", downloadBody)(
    (id: string) => links[id], { url: catalogUrl }, graphic,
  );
  if (links.save.href !== new URL(graphic.share_path, catalogUrl).href ||
      links.png.href !== new URL(graphic.png_path, catalogUrl).href ||
      [links.save, links.png].some((link) => link.hasDownload || link.target !== "_blank" ||
        link.rel !== "noopener noreferrer")) {
    throw new Error("Portrait display must retain landscape image links without forcing downloads");
  }
});

Deno.test("example interpretations and Go further resources are rendered directly", async () => {
  // Every URL in this test is a reserved fixture and must not enter shipped data.
  const reader = await Deno.readTextFile("atlas/runtime/atlas-render-parts.js") +
    await Deno.readTextFile("atlas/runtime/atlas-code-format.js");
  const functions = ["resources", "documentation", "fold", "formatted", "exampleSnippet", "normalizeProse", "exampleIndex",
    "examplesForIds", "examples", "references", "furtherCards", "connectedPassages", "connectedStrip", "renderTopic"]
    .map((name) => {
      const source = reader.match(new RegExp(`function ${name}\\([^\\n]*\\)\\{[\\s\\S]*?\\n\\}`))?.[0];
      if (!source) throw new Error(`Missing reader function ${name}`);
      return source;
    }).join("\n");
  const { referenceLanguagesFor, renderReferenceAlternatives } = await import("./runtime/atlas-reference-links.js");
  const render = new Function("referenceLanguagesFor", "renderReferenceAlternatives", `
    const esc = s => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const technologies = ["Python", "SQL"];
    const wanted = new Set();
    const catalog = {
      url: "https://example.com/assets/data_atlas/atlas-content.json",
      applied_project: { title: "Project", stages: [] },
      example_groups: [],
      tool_directory: { subject: "other-tools" },
      tool_catalogue: {
        alpha: {
          name: "Alpha tool", url: "https://example.com/alpha-product",
          reference_url: "https://example.com/shared-reference",
          readings: [{ name: "Getting started", url: "https://example.com/alpha-guide", provider: "Alpha" }],
        },
        beta: {
          name: "Beta tool", url: "https://example.com/beta-product",
          reference_url: "https://example.com/shared-reference",
          readings: [{ name: "Getting started", url: "https://example.com/beta-guide", provider: "Beta" }],
        },
      },
      sections: [
        { id: "python", label: "Python coding", technology: "Python" },
        { id: "plot", label: "Plotting with Python", technology: "Python" },
        { id: "sql", label: "SQL queries", technology: "SQL" },
        { id: "git", label: "Git commands", technology: "Git" },
        { id: "resources", label: "External resources", technology: null },
      ],
    };
    const project = catalog.applied_project;
    const all = [{ id: "topic", tools: { items: [
      { tool_id: "alpha", feature_name: "Export guide", feature_url: "https://example.com/shared-feature" },
      { tool_id: "beta", feature_name: "Embedding guide", feature_url: "https://example.com/shared-feature" },
    ] } }];
    const byId = new Map([["core", { id: "core", name: "Core lesson" }]]);
    const link = (topic, label) => '<a href="#' + topic.id + '">' + (label || topic.name) + '</a>';
    const headline = () => '<h1>Tool directory</h1>';
    const experimentMarkup = () => "";
    const demoContext = () => "";
    const projectFiles = () => "";
    const projectSections = () => "", projectResources = () => "";
    const exampleBoxes = () => ({ html: "", ids: new Set(), hasSimulation: false, at: () => "" });
    const explanation = () => "";
    const toolTable = () => '<table>directory</table>';
    const toolSection = () => '<details class="fold">Tools</details>';
    const topicLinks = () => "";
    const notesFor = () => "", lessonContext = () => "", followUp = () => "";
    const exampleLinks = () => "", targetLink = () => "", gallerySlot = () => "", galleryOwner = null;
    const browserAction = () => "";
    const supplements = () => "", additionalDemoLinks = () => "";
    const stepMap = new Map(), sectionOwners = new Map(), projectNav = () => "", sampleUrl = path => path.startsWith("sample_data/") ? "/" + path : path;
    ${functions}
    return { examples, references, documentation, furtherCards, renderTopic };
  `)(referenceLanguagesFor, renderReferenceAlternatives) as {
    examples: (topic: object, index: number, excluded: Set<string>, examplesById: Map<string, object>,
      exampleIndices: Map<string, number>) => string;
    references: (topic: object, direct?: boolean) => string;
    documentation: (example: object) => string;
    furtherCards: (topic: object) => string;
    renderTopic: (topic: object, index: number) => { html: string };
  };
  const exampleRecords = [
    { id: "plot", example_anchor: "code-plot", title: "Plot", language: "Python", section: "plot", code: "plot()", guide: "Do not display this guide.", docs: [] },
    { id: "query", example_anchor: "code-query", title: "Query", language: "SQL", section: "sql", setup: " \n\t", code: "SELECT 1", saved_text: "Saved row", interpretation: "One row", dialect_note: "Dialect note", docs: [
      { group: "SQLite", label: "SQLite SELECT", url: "https://example.com/sqlite" },
      { group: "SQL Server", label: "SELECT", url: "https://example.com/select" },
      { group: "Files", label: "sales.sql", url: "sample_data/sales.sql" },
    ] },
    { id: "test", example_anchor: "code-test", title: "Test", language: "Python", section: "python", setup: "value = 1", code: "print(value)", browser_runnable: false,
      browser_reason: 'Needs "external" runtime', interpretation: "Use <results>", docs: [
      { name: "print", url: "https://example.com/print" },
    ] },
  ];
  const examplesById = new Map<string, object>(exampleRecords.map((example) => [example.id, example]));
  const exampleIndices = new Map(exampleRecords.map((example, index) => [example.id, index]));
  const examples = render.examples({ id: "topic", examples: exampleRecords }, 0, new Set(), examplesById, exampleIndices);
  const samplePositions = ["Plot", "Query", "Test"].map((title) =>
    examples.indexOf(`<p class="exampleSampleLabel"><strong>${title}</strong></p>`));
  const documentationPositions = [...examples.matchAll(/External documentation:/g)].map((match) => match.index);
  const exampleChecks = {
    interpretation: examples.indexOf("<b>Interpretation:</b> One row") < documentationPositions[0] &&
      examples.indexOf("Use &lt;results&gt;") < documentationPositions[1] &&
      examples.includes('<div class="atlas-example-result atlas-example-output"><div class="savedOutput"><pre>Saved row</pre></div><p class="interpretation"><b>Interpretation:</b> One row</p></div>'),
    documentation: (examples.match(/External documentation:/g) || []).length === 2 &&
      examples.includes("<b>External documentation:</b>"),
    runnableMetadata: examples.includes('data-browser-runnable="false"') &&
      examples.includes('data-browser-reason="Needs &quot;external&quot; runtime"'),
    setupAndCode: examples.includes("value = 1") && examples.includes("print(value)"),
    setupDisclosure: (examples.match(/<details class="inputs">/g) || []).length === 1,
    sql: examples.includes("<b>SQL</b>") && examples.includes("SQLite SELECT"),
    exampleFiles: examples.includes("<b>Example files:</b>") && examples.includes('href="/sample_data/sales.sql"'),
    dialect: examples.includes("Dialect note"),
    sampleOrder: samplePositions.every((position, index) => position >= 0 && (!index || samplePositions[index - 1] < position)),
    guideOmitted: !examples.includes("Do not display this guide."),
    oldGitLabelRemoved: !examples.includes("Git commands"),
  };
  if (Object.values(exampleChecks).some((check) => !check)) {
    throw new Error(`Example rendering checks failed: ${JSON.stringify(exampleChecks)}`);
  }
  const filesOnly = render.documentation({ language: "SQL", docs: [
    { group: "Files", label: "sales.sql", url: "sample_data/sales.sql" },
  ] });
  if (!filesOnly.includes("<b>Example files:</b>") || filesOnly.includes("External documentation:") ||
      render.documentation({ language: "SQL", docs: [] }) !== "" ||
      examples.includes("<dt>Files</dt>")) {
    throw new Error("Example files should be separate from external documentation");
  }
  const topic = { readings: [{ name: "Guide", url: "https://example.com/guide", free: true }] };
  if (!render.references(topic, true).includes("Guide") || render.references(topic, true).includes("<details") ||
      !render.references(topic).includes("<details")) {
    throw new Error("Go further should reveal resources directly without changing ordinary resource disclosures");
  }
  const toolItems = [
    { tool_id: "alpha", feature_name: "Export guide", feature_url: "https://example.com/shared-feature" },
    { tool_id: "beta", feature_name: "Embedding guide", feature_url: "https://example.com/shared-feature" },
  ];
  const topicReferences = render.references({ id: "topic", tools: { items: toolItems },
    readings: [{ name: "Selected documentation", url: "https://example.com/selected", free: true }] }, true);
  const directoryReferences = render.references({ id: "other-tools" }, true);
  const directoryPage = render.renderTopic({ id: "other-tools", gap: { topics: [] } }, 0).html;
  const card = render.furtherCards({ id: "further", gap: { topics: [{
    id: "further-card", title: "Further lesson", body: "A useful workflow", lesson_id: "core",
    tools: { items: [toolItems[0]] },
    readings: [{ name: "Article reading", url: "https://example.com/article", free: true }],
  }] } });
  if (!topicReferences.includes("Selected documentation") || !topicReferences.includes("<b>Readings</b>") ||
      topicReferences.includes("Tool references") || topicReferences.includes("shared-feature") ||
      topicReferences.includes("<b>Videos</b>") || topicReferences.includes("<b>Courses</b>") ||
      directoryReferences || !directoryPage.includes("<table>directory</table>") ||
      !card.includes('<details class="fold">Tools</details>') || !card.includes("Article reading") ||
      card.includes("Tool references") || card.includes("shared-feature")) {
    throw new Error("External resources must contain selected educational resources, not tool references");
  }
});

Deno.test("Atlas headings and chapter recaps use the supplied catalogue", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-render-parts.js");
  const functions = ["headline", "recap"].map((name) => {
    const source = reader.match(new RegExp(`function ${name}\\([^\\n]*\\)\\{[\\s\\S]*?\\n\\}`))?.[0];
    if (!source) throw new Error(`Missing reader function ${name}`);
    return source;
  }).join("\n");
  const catalog = await readCatalogue();
  const pages = [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((c: { landing_page: object; groups?: { landing_page: object; infographics: object[]; further?: object }[]; infographics?: object[]; other_tools?: object; further?: object }) => [
      c.landing_page,
      ...(c.groups ? c.groups.flatMap((g) => [g.landing_page, ...g.infographics, g.further].filter(Boolean)) : c.infographics ?? []),
      ...[c.other_tools ?? c.further].filter(Boolean),
    ]),
  ];
  const render = new Function("pages", `
    const esc = s => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const byId = new Map(pages.map(v => [v.id, v]));
    const link = (v, label) => '<a href="#' + v.id + '">' + esc(label ?? v.name) + '</a>';
    const targetLink = (id, label) => '<a href="#' + id + '">' + esc(label) + '</a>';
    ${functions}
    return { headline, recap };
  `)(pages);
  const headingTopic = structuredClone(pages.find((page: { id: string }) => page.id === "statistical_test_selection"));
  headingTopic.heading.subtitles = ["Related lesson"];
  headingTopic.heading.links = [{ target: pages[0].id, label: "Related lesson", line: 0 }];
  const heading = render.headline(headingTopic);
  const headingLink = headingTopic.heading.links[0];
  if (!heading.includes("<h1>") || !heading.includes(`href="#${headingLink.target}">${headingLink.label}</a>`)) {
    throw new Error("Heading title or linked subtitle is missing");
  }
  for (const chapter of catalog.chapters) {
    const summary = chapter.formula_summary;
    if (!summary) continue;
    if (summary.after_subject && !pages.some((page: { id: string }) => page.id === summary.after_subject)) {
      throw new Error(`Missing recap insertion target for ${chapter.id}`);
    }
    const html = render.recap(chapter);
    if (!html.startsWith('<details class="recap"><summary>') ||
        (html.match(/id="formula-/g) ?? []).length !== summary.rows.length ||
        (html.match(/scope="row"/g) ?? []).length !== summary.rows.length ||
        !summary.columns.every((column: string) => html.includes(`>${column}</th>`)) ||
        !summary.columns.every((column: string) =>
          (html.match(new RegExp(`data-label="${column}"`, "g")) ?? []).length === summary.rows.length) ||
        !summary.rows.every((row: { subject: string }) => html.includes(`href="#${row.subject}"`))) {
      throw new Error(`Incorrect recap rows or links for ${chapter.id}`);
    }
  }
});

Deno.test("Go Further sections start expanded and remain collapsible", async () => {
  const topic = {
    id: "data-analytics-further", name: "Go Further", heading: { title: "Further Reading", subtitles: [] },
    seo: { h1: "Search engine heading" },
    c: { name: "Data Analytics" }, gap: { topics: [] },
  };
  const render = createAtlasRenderParts({
    catalog: { demo_pages: [], tool_directory: { subject: "other-tools" } }, all: [topic], wanted: new Set(),
    link: () => "", formatted: () => "", toolTable: () => "", art: () => "", edition: (value: unknown) => value,
    experimentMarkup: () => "",
  });
  const { html } = render.renderTopic(topic, 0);
  if (!html.includes('<details class="more" data-tech="Go further" open>') ||
      !html.includes('<summary class="subject"><h1>Further Reading</h1></summary>')) {
    throw new Error("Go Further should use its catalogue heading in an open disclosure");
  }
});

Deno.test("Further Reading groups retain catalogue order without generated parent links", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-render-parts.js");
  const source = reader.match(/function furtherCards\(v\)\{[\s\S]*?\n\}/)?.[0];
  if (!source) throw new Error("Missing Go Further card renderer");
  const catalog = await readCatalogue();
  const pages = [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((chapter: {
      landing_page: object; infographics?: object[];
      groups?: { landing_page: object; infographics: object[]; further?: object }[];
      further?: object; other_tools?: object;
    }) => [
      chapter.landing_page,
      ...(chapter.groups
        ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics, group.further])
        : chapter.infographics ?? []),
      chapter.other_tools ?? chapter.further,
    ].filter(Boolean)),
  ];
  const byId = new Map(pages.map((page: { id: string }) => [page.id, page]));
  const render = new Function("byId", `
    const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const link = page => '<a href="#' + page.id + '">' + esc(page.name) + '</a>';
    const references = (topic, direct) => direct && topic.readings?.length ? '<div class="resources"></div>' : '';
    const toolSection = () => '', topicLinks = () => '', notesFor = () => '', exampleLinks = () => '', targetLink = () => '';
    ${source}
    return furtherCards;
  `)(byId) as (page: { gap: { group_order: string[]; topics: { id: string; title: string; body: string; lesson_id: string; group: string }[] } }) => string;
  for (const page of pages.filter((item: { gap?: { topics: unknown[] }; id: string }) =>
    item.gap?.topics.length && item.id !== catalog.tool_directory.subject)) {
    const html = render(page);
    let position = -1;
    for (const group of page.gap.group_order) {
      for (const task of page.gap.topics.filter((item: { group: string }) => item.group === group)) {
        const title = task.title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
        const next = html.indexOf(`<h3>${title}</h3>`, position + 1);
        if (next < 0 || !html.includes(`id="${task.id}"`) ||
            html.includes("Check your answer") || !html.includes('<div class="resources">')) {
          throw new Error(`Missing or misplaced Further Reading content in ${page.id}`);
        }
        position = next;
      }
    }
  }
});

Deno.test("Tools and external resources follow display preferences", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-render-parts.js");
  const source = reader.match(/function fold\(label,body,tech=''\)\{[\s\S]*?\n\}/)?.[0];
  if (!source) throw new Error("Missing disclosure renderer");
  const fold = new Function(`
    const esc = value => value;
    const wanted = new Set(["Tools", "External resources", "Python"]);
    const catalog = { sections: [{ id: "tools", open_by_default: true }] };
    ${source}
    return fold;
  `)() as (label: string, body: string, tech: string) => string;
  if (!fold("Tools", "content", "Tools").includes("open>") ||
      !fold("External resources", "content", "External resources").includes("open>") ||
      !fold("Python", "content", "Python").includes("open>") ||
      fold("SQL", "content", "SQL").includes("open>")) {
    throw new Error("Disclosure defaults must follow the selected display preferences");
  }
});

Deno.test("wide graphic panels retain clipping and hotspot coordinates", () => {
  const { art: render } = createAtlasArt({
    catalog: { url: `https://example.com/${CATALOGUE_PATH}` },
    byId: new Map([["target", { name: "Target" }]]),
  });
  const html = render({
    name: "Graphic", path: "graphic.svg", width: 400, height: 400,
    wide: [[100, 100, 800]],
    hotspots: [{ target: "target", left: 10, top: 30, width: 20, height: 10 }],
  });
  if ((html.match(/class="atlas-panel-scroll"/g) || []).length !== 3 ||
      !html.includes('class="atlas-panel" style="aspect-ratio:400 / 100;min-width:50rem"') ||
      !html.includes('class="atlas atlas-panel-image" style="top:-100%;aspect-ratio:400 / 400"') ||
      !html.includes('style="left:10%;top:20%;width:20%;height:40%"')) {
    throw new Error("Wide panel clipping or hotspot coordinates changed");
  }
});

Deno.test("hidden Atlas readers retain their layout and update graphics without recreating flat objects", async () => {
  const reader = await Deno.readTextFile("atlas/runtime/atlas-reader.html");
  const functions = ["wantPortrait", "syncLayout", "updateArt"].map((name) => {
    const body = reader.match(new RegExp(`function ${name}\\([^\\n]*\\)\\{[\\s\\S]*?\\n\\}`))?.[0];
    if (!body) throw new Error(`Missing ${name}`);
    return body;
  }).join("\n");
  const fixture = new Function(`
    const pane = { clientWidth: 1000, clientHeight: 500 };
    const portrait = { matches: false }, layout = { value: "auto" };
    const $ = () => layout, document = { documentElement: {} };
    const getComputedStyle = () => ({ fontSize: "16px" });
    const catalog = { url: "https://example.com/assets/data_atlas/atlas-content.json" };
    const art = () => "wide artwork", spots = v => "hotspots:" + v.hotspots.length;
    let usePortrait = false, rotations = 0;
    const rotateLayout = () => rotations++;
    ${functions}
    return { pane, portrait, layout, wantPortrait, syncLayout, updateArt,
      get state() { return { usePortrait, rotations }; } };
  `)() as {
    pane: { clientWidth: number; clientHeight: number }; portrait: { matches: boolean };
    layout: { value: string }; wantPortrait(): boolean; syncLayout(): void;
    updateArt(figure: object, variant: object): void;
    state: { usePortrait: boolean; rotations: number };
  };
  fixture.pane.clientWidth = 0;
  fixture.pane.clientHeight = 0;
  fixture.portrait.matches = true;
  fixture.syncLayout();
  if (fixture.wantPortrait() || fixture.state.rotations !== 0) {
    throw new Error("A hidden reader must not switch to portrait");
  }
  fixture.pane.clientWidth = 390;
  fixture.pane.clientHeight = 700;
  fixture.syncLayout();
  fixture.pane.clientWidth = 0;
  fixture.pane.clientHeight = 0;
  fixture.syncLayout();
  const portraitState = { ...fixture.state };
  if (!portraitState.usePortrait || portraitState.rotations !== 1) {
    throw new Error("A real portrait viewport must switch once and remain stable while hidden");
  }
  const image = {
    dataset: { file: "old.svg" }, style: { aspectRatio: "" }, removed: false,
    removeAttribute(name: string) { if (name === "data") this.removed = true; },
  };
  const overlay = { outerHTML: "" };
  const figure = {
    innerHTML: "unchanged",
    querySelector(selector: string) {
      return selector === ".atlas-panel" ? null : selector === "object.atlas" ? image : overlay;
    },
  };
  fixture.updateArt(figure, { path: "portrait/new.svg", width: 400, height: 900, hotspots: [{}] });
  if (figure.innerHTML !== "unchanged" || !image.removed ||
      image.dataset.file !== "https://example.com/assets/data_atlas/portrait/new.svg" ||
      image.style.aspectRatio !== "400 / 900" || overlay.outerHTML !== "hotspots:1") {
    throw new Error("Flat artwork should reuse its existing object and update its geometry and hotspots");
  }
  fixture.updateArt(figure, { wide: [[0, 100, 800]] });
  if (String(figure.innerHTML) !== "wide artwork") throw new Error("Wide artwork must retain panel rendering");
});
