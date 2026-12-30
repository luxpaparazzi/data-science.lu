const source = await Deno.readTextFile("atlas/runtime/adsense-placement.js");

class Element {
  className = "";
  classList = { contains: (name: string) => this.className.split(" ").includes(name) };
  style = {
    display: "",
    setProperty: (_name: string, _value: string) => {},
  };
  attributes: Record<string, string> = {};
  children: Element[] = [];
  afterNodes: Element[] = [];
  listeners: Record<string, () => void> = {};
  constructor(public tagName: string) {}
  setAttribute(name: string, value: string) { this.attributes[name] = value; }
  getBoundingClientRect() { return { height: 0 }; }
  append(node: Element) { this.children.push(node); }
  after(node: Element) { this.afterNodes.push(node); }
  addEventListener(name: string, listener: () => void) { this.listeners[name] = listener; }
}

Deno.test("a consent-activated page requests one responsive footer ad and reloads on withdrawal", async () => {
  const body = new Element("BODY");
  const listeners: Record<string, () => void> = {};
  const doc = {
    body, documentElement: { lang: "en" },
    cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}`,
    createElement: (tag: string) => new Element(tag.toUpperCase()),
    getElementById: () => null,
    querySelector: () => null,
    addEventListener: (name: string, listener: () => void) => { listeners[name] = listener; },
  };
  const win: { adsbygoogle?: object[] } = {};
  let reloads = 0;
  new Function("document", "window", "location", "queueMicrotask", source)(
    doc, win, { reload: () => reloads++ }, queueMicrotask,
  );
  const ad = body.children[0]?.children[0];
  if (body.children.length !== 1 || win.adsbygoogle?.length !== 1 ||
      ad?.attributes["data-ad-slot"] !== "9884477180" ||
      ad.attributes["data-full-width-responsive"] !== "true") {
    throw new Error("Expected one responsive footer advertisement");
  }
  doc.cookie = `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: false }))}`;
  listeners.cc_userChangedConsent();
  await Promise.resolve();
  if (reloads !== 1) throw new Error("Withdrawing targeting consent must stop the loaded ad code");
});

Deno.test("an advertising script that finishes after consent withdrawal does not request an ad", () => {
  const body = new Element("BODY");
  const doc = {
    body, documentElement: { lang: "en" },
    cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: false }))}`,
  };
  const win: { adsbygoogle?: object[] } = {};
  let reloads = 0;
  new Function("document", "window", "location", "queueMicrotask", source)(
    doc, win, { reload: () => reloads++ }, queueMicrotask,
  );
  if (body.children.length || win.adsbygoogle || reloads !== 1) {
    throw new Error("An ad must not be requested after consent has been withdrawn");
  }
});

for (const pageClass of ["home-landing", "population-study-page"]) Deno.test(`${pageClass} places its ad before the footer after the document is ready`, () => {
  const body = new Element("BODY");
  body.className = pageClass;
  const placements: Element[] = [];
  const listeners: Record<string, () => void> = {};
  const doc = {
    body,
    documentElement: { lang: "en" }, readyState: "loading",
    cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}`,
    createElement: (tag: string) => new Element(tag.toUpperCase()),
    getElementById: () => null,
    querySelector: (selector: string) => selector === "body > footer.footer"
      ? { before: (node: Element) => placements.push(node) } : null,
    addEventListener: (name: string, listener: () => void) => { listeners[name] = listener; },
  };
  const win: { adsbygoogle?: object[] } = {};
  const adCount = () => win.adsbygoogle?.length ?? 0;
  const getComputedStyle = () => ({ display: "block", marginBlockStart: "0px", marginBlockEnd: "0px" });
  class ResizeObserver {
    observe() {}
  }
  new Function("document", "window", "location", "queueMicrotask", "getComputedStyle", "ResizeObserver", source)(
    doc, win, { hostname: "www.data-science.lu", reload() {} }, queueMicrotask, getComputedStyle, ResizeObserver,
  );
  if (placements.length || adCount()) throw new Error("The ad must wait for the footer");
  doc.cookie = `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: false }))}`;
  listeners.DOMContentLoaded();
  if (placements.length || adCount()) throw new Error("A delayed ad must respect withdrawn consent");
  doc.cookie = `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}`;
  listeners.DOMContentLoaded();
  if (placements.length !== 1 || body.children.length || adCount() !== 1) {
    throw new Error("The page ad must precede the footer and be requested once");
  }
});

Deno.test("the continuous Atlas requests one ad at each chapter boundary, only when approached", async () => {
  const sections = Array.from({ length: 5 }, () => new Element("SECTION"));
  const content = { children: sections };
  const head = new Element("HEAD");
  const doc = {
    head, getElementById: () => content,
    createElement: (tag: string) => new Element(tag.toUpperCase()),
    querySelectorAll: () => [],
  };
  type Entry = { target: Element; isIntersecting: boolean };
  let observer: Observer;
  class Observer {
    targets: Element[] = [];
    constructor(public callback: (entries: Entry[]) => void) { observer = this; }
    observe(target: Element) { this.targets.push(target); }
    unobserve(_target: Element) {}
    disconnect() {}
  }
  const child = {
    document: doc, atlasReady: Promise.resolve(),
    atlasPages: [{}, { c: { id: "a" } }, { c: { id: "a" } }, { c: { id: "b" } }, { c: { id: "c" } }],
    IntersectionObserver: Observer, adsbygoogle: [] as object[],
  };
  const frame = { contentWindow: child };
  const requests = () => child.adsbygoogle.length;
  const parent = {
    documentElement: { lang: "en" },
    cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}`,
    getElementById: () => frame,
    querySelector: () => null,
    addEventListener: () => {},
  };
  new Function("document", "window", "location", "queueMicrotask", source)(
    parent, {}, { reload: () => {} }, queueMicrotask,
  );
  await Promise.resolve();
  if (sections[2].afterNodes.length !== 1 || sections[3].afterNodes.length !== 1 ||
      sections[0].afterNodes.length || sections[1].afterNodes.length || sections[4].afterNodes.length ||
      observer!.targets.length !== 2 || requests() !== 0) {
    throw new Error("Advertisements must be limited to chapter boundaries and loaded lazily");
  }
  const first = observer!.targets[0];
  observer!.callback([{ target: first, isIntersecting: true }, { target: first, isIntersecting: true }]);
  observer!.callback([{ target: observer!.targets[1], isIntersecting: true }]);
  if (requests() !== 2 || head.children.filter((node) => node.tagName === "SCRIPT").length !== 1 ||
      first.children[0]?.children[0]?.attributes["data-ad-slot"] !== "9884477180") {
    throw new Error("Each boundary must request one ad using a single reader loader");
  }
});

Deno.test("direct Atlas chapter boundaries request ads lazily and only once", () => {
  const sections: Element[] = [new Element("SECTION")];
  const content = { querySelectorAll: () => sections };
  type Entry = { target: Element; isIntersecting: boolean };
  let intersection: Observer;
  let changed: () => void;
  class Observer {
    targets: Element[] = [];
    constructor(public callback: (entries: Entry[]) => void) { intersection = this; }
    observe(target: Element) { this.targets.push(target); }
    unobserve(_target: Element) {}
  }
  class Mutation {
    constructor(callback: () => void) { changed = callback; }
    observe() {}
  }
  const doc = {
    documentElement: { lang: "en" },
    cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}`,
    getElementById: () => null,
    querySelector: () => content,
    createElement: (tag: string) => new Element(tag.toUpperCase()),
    addEventListener: () => {},
  };
  const win: { adsbygoogle?: object[] } = {};
  const adCount = () => win.adsbygoogle?.length ?? 0;
  new Function("document", "window", "location", "queueMicrotask", "IntersectionObserver", "MutationObserver", source)(
    doc, win, { reload: () => {} }, queueMicrotask, Observer, Mutation,
  );
  const first = intersection!.targets[0];
  if (!first || adCount()) throw new Error("A boundary must wait until it approaches the viewport");
  sections.push(new Element("SECTION"));
  changed!();
  if (intersection!.targets.length !== 2) throw new Error("New chapter boundaries must be observed");
  intersection!.callback([{ target: first, isIntersecting: true }, { target: first, isIntersecting: true }]);
  if (adCount() !== 1 || first.children.length !== 1) {
    throw new Error("A chapter boundary must request only one advertisement");
  }
});
