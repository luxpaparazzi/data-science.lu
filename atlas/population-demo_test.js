import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile("assets/population-demo.js", "utf8");

test("the embedded demo bounds the pane even when its method explanation is visible", async () => {
  const css = await readFile("assets/population-demo-frame.css", "utf8");
  const rules = [...css.matchAll(/([^{}]+)\{\s*--pane:\s*([^;]+);/g)];
  assert.equal(rules.length, 4);
  for (const [, selector, pane] of rules) {
    assert.match(selector, /#work\[data-view\]/);
    assert.match(selector, /#tip:not\(\[hidden\]\)\s*\+\s*#work/);
    assert.match(pane, /var\(--population-viewport-height\)/);
    assert.doesNotMatch(pane, /\bdvh\b/);
  }
});

test("embedded demo lesson links retain site navigation, including links inside shadow DOM", () => {
  const handlers = {};
  const initial = { tagName: "A", href: "https://example.test/assets/data_atlas/index.html#measure_additivity" };
  const shadow = { tagName: "DIV", shadowRoot: { querySelectorAll: () => [initial] } };
  const report = {
    readyState: "complete", getElementById: () => null,
    querySelectorAll: (selector) => selector === "a[href], #density-comparison" ? [shadow] : [],
    addEventListener: (type, handler) => { handlers[type] = handler; },
  };
  const result = {
    contentDocument: report, contentWindow: { location: { pathname: "/present.html" } },
    addEventListener() {},
  };
  const doc = {
    body: { getBoundingClientRect: () => ({ height: 900 }) },
    documentElement: { style: { setProperty() {} } },
    head: { append() {} }, createElement: () => ({ addEventListener() {} }),
    querySelectorAll: () => [], addEventListener() {},
    getElementById: (id) => id === "work" ? {} : id === "result" ? result : null,
  };
  const frame = {
    src: "https://example.test/demo/", contentDocument: doc, style: {},
    contentWindow: { addEventListener() {} }, addEventListener() {},
  };
  const window = { location: new URL("https://example.test/demo/"), innerHeight: 900, addEventListener() {} };
  const document = { querySelector: (selector) => selector === ".population-demo-frame" ? frame : null };
  class ResizeObserver { observe() {} disconnect() {} }
  new Function("window", "document", "ResizeObserver", source)(window, document, ResizeObserver);
  assert.equal(initial.href, "https://example.test/data-atlas/measure_additivity/");
  for (const [hash, expected] of [
    ["#measure_additivity", "/data-atlas/measure_additivity/"],
    ["#stat-further--elastic-net-regression", "/data-atlas/stat-further/#stat-further--elastic-net-regression"],
  ]) {
    const anchor = { tagName: "A", href: `https://example.test/assets/data_atlas/index.html${hash}` };
    handlers.click({ composedPath: () => [{}, anchor] });
    assert.equal(anchor.href, `https://example.test${expected}`);
  }
  const external = { tagName: "A", href: "https://other.example/assets/data_atlas/index.html#measure_additivity" };
  handlers.pointerdown({ composedPath: () => [external] });
  assert.equal(external.href, "https://other.example/assets/data_atlas/index.html#measure_additivity");
});

test("saved notebook stage links scroll only the notebook and preserve history", () => {
  const handlers = {};
  const notebookHandlers = {};
  const windowHandlers = {};
  const scrolls = [];
  const target = { getBoundingClientRect: () => ({ top: 750 }) };
  const stylesheets = [];
  const reportLink = { href: "https://example.test/assets/data_atlas/demos/luxembourg-population-ds-ml/index.html?topic=groups#compare-parquet", target: "" };
  const externalLink = { href: "https://elsewhere.test/demos/luxembourg-population-ds-ml/index.html", target: "" };
  const notebook = {
    readyState: "complete",
    head: { append: (link) => stylesheets.push(link) }, createElement: () => ({}),
    getElementById: (id) => id === "TOC" ? {} : id === "import-and-validate" ? target : null,
    querySelectorAll: () => [reportLink, externalLink],
    addEventListener: (name, handler) => { notebookHandlers[name] = handler; },
  };
  const notebookWindow = {
    location: { pathname: "/demo/analyse.html", hash: "" },
    scrollY: 100,
    scrollTo: (position) => scrolls.push(position),
    addEventListener: (name, handler) => { windowHandlers[name] = handler; },
  };
  notebookWindow.history = { pushState: (_state, _title, hash) => { notebookWindow.location.hash = hash; } };
  const result = {
    contentDocument: notebook, contentWindow: notebookWindow,
    addEventListener: (name, handler) => { handlers[name] = handler; },
  };
  const doc = {
    body: { getBoundingClientRect: () => ({ height: 900 }) },
    documentElement: { style: { setProperty() {} } },
    head: { append() {} },
    createElement: () => ({ addEventListener() {} }),
    querySelectorAll: () => [],
    addEventListener() {},
    getElementById: (id) => id === "work" ? {} : id === "result" ? result : null,
  };
  const frame = {
    src: "https://example.test/demo/", contentDocument: doc,
    contentWindow: { location: { origin: "https://example.test" }, addEventListener() {} }, style: {},
    addEventListener() {},
  };
  const window = { location: { search: "", hash: "" }, innerHeight: 900, addEventListener() {} };
  const document = { querySelector: (selector) => selector === ".population-demo-frame" ? frame : null };
  class ResizeObserver { observe() {} disconnect() {} }
  new Function("window", "document", "ResizeObserver", source)(window, document, ResizeObserver);
  assert.equal(stylesheets[0].href, "/assets/population-demo-frame.css");
  assert.equal(reportLink.href, "/demos/luxembourg-population-ds-ml/?topic=groups#compare-parquet");
  assert.equal(reportLink.target, "_top");
  assert.equal(externalLink.href, "https://elsewhere.test/demos/luxembourg-population-ds-ml/index.html");
  assert.equal(typeof handlers.load, "function");
  const anchor = { hash: "#import-and-validate", target: "", hasAttribute: () => false };
  const event = {
    button: 0, target: { closest: () => anchor },
    preventDefault() { this.prevented = true; },
    stopImmediatePropagation() { this.stopped = true; },
  };
  notebookHandlers.click(event);
  assert.equal(event.prevented, true);
  assert.equal(event.stopped, true);
  assert.equal(notebookWindow.location.hash, "#import-and-validate");
  assert.deepEqual(scrolls, [{ top: 850 }]);
  windowHandlers.popstate();
  assert.deepEqual(scrolls, [{ top: 850 }, { top: 850 }]);
  const modified = { ...event, ctrlKey: true, prevented: false, stopped: false };
  notebookHandlers.click(modified);
  assert.equal(modified.prevented, false);
  assert.equal(scrolls.length, 2);
});

test("demo sharing forwards platform-specific text with the current public URL", async () => {
  const result = { contentDocument: { readyState: "loading" }, addEventListener() {} };
  const doc = {
    body: { getBoundingClientRect: () => ({ height: 900 }) },
    documentElement: { style: { setProperty() {} } },
    head: { append() {} },
    createElement: () => ({ addEventListener() {} }),
    querySelectorAll: () => [],
    addEventListener() {},
    getElementById: (id) => id === "work" || id === "shareDemo" ? {} : id === "result" ? result : null,
  };
  const frame = {
    src: "https://example.test/demo/", contentDocument: doc, contentWindow: { addEventListener() {} }, style: {},
    addEventListener() {},
  };
  const canonical = "https://example.test/demo";
  const publicUrl = `${canonical}?year=2026#compare-js`;
  const calls = [];
  const window = {
    location: { search: "", hash: "" }, innerHeight: 900, addEventListener() {},
    openSiteSharing: (...args) => calls.push(args),
  };
  const document = { querySelector: (selector) => selector === ".population-demo-frame" ? frame :
    selector === 'link[rel="canonical"]' ? { href: canonical } : null };
  class ResizeObserver { observe() {} disconnect() {} }
  const adapted = source.replace('import("/assets/population-share-demo.js")', "loadShare()");
  new Function("window", "document", "ResizeObserver", "loadShare", adapted)(
    window, document, ResizeObserver,
    async () => ({ currentShareURL: (url, demo) => {
      assert.equal(url, canonical);
      assert.equal(demo, frame.contentWindow);
      return publicUrl;
    } }),
  );
  await new Promise((resolve) => setImmediate(resolve));
  const platforms = { x: { text: "Platform-specific text" } };
  const trigger = {};
  frame.contentWindow.openDemoShare({ platforms }, trigger);
  assert.deepEqual(calls, [[{ url: publicUrl, platforms }, trigger]]);
});

test("study share dialog follows the visible viewport and cleans up on reload", async () => {
  const studySource = await readFile("assets/population-study.js", "utf8");
  const handlers = {};
  const scrollHandlers = new Set();
  const documentHandlers = {};
  const sourceHandlers = {};
  const classes = new Set();
  const code = { dataset: {}, textContent: "const value = 1;" };
  const properties = {};
  let frameTop = 100;
  const doc = {
    querySelector: () => ({}), querySelectorAll: () => [],
    addEventListener: (name, callback) => { documentHandlers[name] = callback; },
    getElementById: (id) => id === "studyCode" ? code :
      id === "showSource" || id === "sourceDialog"
        ? { addEventListener: (event, callback) => { sourceHandlers[`${id}:${event}`] = callback; } } : null,
    createElement: () => ({}), head: { append() {} },
    documentElement: { style: { setProperty: (name, value) => { properties[name] = value; } } },
    body: { getBoundingClientRect: () => ({ height: 2000 }) },
  };
  const inner = { history: { replaceState() {} }, location: { search: "", hash: "" } };
  const frame = {
    src: "https://example.test/study/", contentDocument: doc, contentWindow: inner, style: {},
    getBoundingClientRect: () => ({ top: frameTop }),
    addEventListener: (name, callback) => { handlers[name] = callback; },
  };
  const window = {
    innerHeight: 720,
    addEventListener: (name, callback) => { if (name === "scroll") scrollHandlers.add(callback); },
    removeEventListener: (name, callback) => { if (name === "scroll") scrollHandlers.delete(callback); },
  };
  const document = {
    documentElement: { classList: { add: (value) => classes.add(value), remove: (value) => classes.delete(value) } },
    querySelector: (selector) => selector === ".population-study-frame" ? frame :
      selector === "#quarto-header" ? { getBoundingClientRect: () => ({ height: 60 }) } : null,
  };
  class ResizeObserver { observe() {} disconnect() {} }
  const location = new URL("https://example.test/study/");
  new Function("window", "document", "ResizeObserver", "location", "history", studySource)(
    window, document, ResizeObserver, location, { replaceState() {} },
  );
  handlers.load();
  assert.equal(properties["--study-dialog-top"], "12px");
  assert.equal(properties["--study-dialog-height"], "636px");
  let highlighted = 0;
  window.highlightStudySource = (element) => { assert.equal(element, code); highlighted++; };
  sourceHandlers["showSource:click"]();
  sourceHandlers["showSource:click"]();
  assert.equal(highlighted, 1);
  assert.equal(classes.has("population-study-modal-open"), true);
  sourceHandlers["sourceDialog:close"]();
  assert.equal(classes.has("population-study-modal-open"), false);
  frameTop = -500;
  for (const callback of scrollHandlers) callback();
  assert.equal(properties["--study-dialog-top"], "572px");
  handlers.load();
  assert.equal(scrollHandlers.size, 1);
  location.search = "?year=2026&measure=gain";
  doc.querySelector = (selector) => selector === "#place" ? { value: "0204" } :
    selector === '#metrics [aria-pressed="true"]' ? { dataset: { mode: "density" } } : {};
  document.querySelector = (selector) => selector === 'link[rel="canonical"]'
    ? { href: "https://example.test/study/" } : null;
  const calls = [];
  window.openSiteSharing = (...args) => calls.push(args);
  const button = { dataset: { share: "place" } };
  const event = { target: { closest: () => button }, preventDefault() {}, stopImmediatePropagation() {} };
  documentHandlers.click(event);
  assert.deepEqual(calls, [[{ url: "https://example.test/study/?year=2026&measure=density&place=0204#local" }, button]]);
});

for (const path of [
  "demos/luxembourg-population/index.qmd",
  "de/demos/luxembourg-population/index.qmd",
  "fr/demos/luxembourg-population/index.qmd",
  "demos/luxembourg-population-ds-ml/index.qmd",
]) {
  test(`${path} starts one navigation with the complete view`, async () => {
    const markup = await readFile(path, "utf8");
    const tag = markup.match(/<iframe[^>]+class="population-demo-frame"[^>]*>/)?.[0];
    assert.ok(tag);
    assert.doesNotMatch(tag, /\ssrc\s*=/);
    const base = tag.match(/\sdata-src="([^"]+)"/)?.[1];
    const expected = "/assets/data_atlas/Demo-Luxembourg-Population/" +
      (path.includes("-ds-ml") ? "ds/" : "") + "index.html";
    assert.equal(base, expected);
    for (const suffix of ["", "?focusPlace=0204#compare-js", "?view=result&focusYear=2026#compare-parquet"]) {
      const location = new URL("https://example.test/" + path + suffix);
      const writes = [];
      const events = {};
      const frame = {
        dataset: { src: base },
        get src() { return writes.at(-1) || ""; },
        set src(url) { assert.ok(events.load); writes.push(url); },
        addEventListener(type, fn) { events[type] = fn; },
      };
      const document = { baseURI: location.href, querySelector: () => frame };
      const init = new Function("window", "document", source);
      const window = { location, addEventListener() {} };
      init(window, document);
      init(window, document);
      assert.deepEqual(writes, [location.origin + expected + suffix]);
    }
  });
}
