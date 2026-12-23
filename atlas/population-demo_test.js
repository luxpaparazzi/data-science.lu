import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile("assets/population-demo.js", "utf8");

test("saved notebook stage links scroll only the notebook and preserve history", () => {
  const handlers = {};
  const notebookHandlers = {};
  const windowHandlers = {};
  const scrolls = [];
  const target = { getBoundingClientRect: () => ({ top: 750 }) };
  const notebook = {
    readyState: "complete",
    getElementById: (id) => id === "TOC" ? {} : id === "import-and-validate" ? target : null,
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
    addEventListener() {},
    getElementById: (id) => id === "work" ? {} : id === "result" ? result : null,
  };
  const frame = {
    src: "https://example.test/demo/", contentDocument: doc, contentWindow: { addEventListener() {} }, style: {},
    addEventListener() {},
  };
  const window = { location: { search: "", hash: "" }, innerHeight: 900, addEventListener() {} };
  const document = { querySelector: (selector) => selector === ".population-demo-frame" ? frame : null };
  class ResizeObserver { observe() {} disconnect() {} }
  new Function("window", "document", "ResizeObserver", source)(window, document, ResizeObserver);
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
