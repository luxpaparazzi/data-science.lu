import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile("atlas/runtime/atlas-share.js", "utf8");
const siteSource = await readFile("atlas/runtime/site-share.js", "utf8");

function setup({ topic, navigator = {}, fetch = async () => ({ ok: true, blob: async () => new Blob(["png"]) }) }) {
  const elements = [];
  const listeners = new Map();
  const makeElement = () => {
    const callbacks = new Map();
    return {
      callbacks, children: [], attributes: {}, hidden: false, value: "",
      classList: { add() {} },
      append(...children) { this.children.push(...children); },
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(name, callback) { callbacks.set(name, callback); },
      contains(target) { return this === target || this.children.includes(target); },
      focus() { this.focused = true; },
      select() { this.selected = true; },
    };
  };
  const parent = makeElement();
  const doc = {
    createElement() { const element = makeElement(); elements.push(element); return element; },
    getElementById() { return { parentElement: parent }; },
    addEventListener(name, callback) { listeners.set(name, callback); },
  };
  const child = { atlasPages: [topic], location: { hash: `#${topic.id}` } };
  const window = { navigator, fetch, File };
  const imageLinks = { png: makeElement(), svg: makeElement() };
  const updateImages = (page) => {
    for (const [anchor, path] of [[imageLinks.png, page.png_path], [imageLinks.svg, page.share_path]]) {
      anchor.hidden = !path;
      if (path) {
        anchor.href = new URL(`data_atlas/${path}`, "https://preview.example/assets/atlas-reader.html").href;
        anchor.download = path.split("/").pop();
      }
    }
  };
  updateImages(topic);
  new Function("window", source)(window);
  const share = window.initAtlasSharing({
    doc, child, imageLinks, reader: new URL("https://preview.example/assets/atlas-reader.html"),
    language: "en", onOpen() {},
  });
  const popup = parent.children[0];
  const [social, actions, link, status] = popup.children;
  const [native, copy, download, svg] = actions.children;
  const [linkedin, facebook] = social.children;
  const services = Object.fromEntries(["Reddit", "X", "Bluesky", "Pinterest", "Mastodon", "Threads", "WhatsApp", "Telegram", "Email"]
    .map((name, index) => [name, social.children[index + 2]]));
  return { share, popup, native, download, svg, copy, link, social, linkedin, facebook, services, status, child, listeners, updateImages };
}

const topic = { id: "data_cleaning", name: "Data Cleaning", png_path: "png/data_cleaning.png", share_path: "sharable-infographs/data_cleaning.svg" };
const nextTick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("shares the current topic URL and its existing landscape PNG", async () => {
  const sent = [];
  const copied = [];
  const navigator = {
    canShare: ({ files, url }) => files[0].type === "image/png" && url.endsWith("/share/data_cleaning.html"),
    share: async (data) => sent.push(data),
    clipboard: { writeText: async (value) => copied.push(value) },
  };
  const ui = setup({ topic, navigator });
  ui.share.button.callbacks.get("click")();
  await nextTick();
  assert.equal(ui.link.value, "https://www.data-science.lu/share/data_cleaning.html");
  assert.equal(ui.download.href, "https://preview.example/assets/data_atlas/png/data_cleaning.png");
  assert.equal(ui.svg.href, "https://preview.example/assets/data_atlas/sharable-infographs/data_cleaning.svg");
  assert.equal(ui.svg.download, "data_cleaning.svg");
  assert.equal(ui.native.hidden, false);
  await ui.native.callbacks.get("click")();
  assert.equal(sent[0].url, ui.link.value);
  assert.equal(sent[0].files[0].name, "data_cleaning.png");
  await ui.copy.callbacks.get("click")();
  assert.deepEqual(copied, [ui.link.value]);
  assert.equal(ui.social.children.length, 11);
});

test("social buttons share the current topic URL and update when the topic changes", () => {
  const ui = setup({ topic, navigator: {} });
  ui.share.button.callbacks.get("click")();
  for (const [anchor, host, parameter] of [
    [ui.linkedin, "www.linkedin.com", "url"], [ui.facebook, "www.facebook.com", "u"],
  ]) {
    const url = new URL(anchor.href);
    assert.equal(url.host, host);
    assert.equal(url.searchParams.get(parameter), ui.link.value);
    assert.equal(anchor.target, "_blank");
    assert.equal(anchor.rel, "noopener noreferrer");
  }
  ui.share.close();
  ui.child.atlasPages.push({ id: "tools-overview", name: "Tools" });
  ui.child.location.hash = "#tools-overview";
  ui.updateImages(ui.child.atlasPages[1]);
  ui.share.button.callbacks.get("click")();
  assert.equal(new URL(ui.linkedin.href).searchParams.get("url"), ui.link.value);
  assert.equal(new URL(ui.facebook.href).searchParams.get("u"), ui.link.value);
  assert.equal(ui.link.value, "https://www.data-science.lu/share/tools-overview.html");
  assert.equal(ui.download.hidden, true);
  assert.equal(ui.svg.hidden, true);
});

test("additional services receive the topic URL, title and Pinterest image", () => {
  const named = { ...topic, name: "Data & science: 50% + more" };
  const ui = setup({ topic: named });
  ui.share.button.callbacks.get("click")();
  const url = ui.link.value;
  const message = `${named.name}\n${url}`;
  for (const [name, parameter, expected] of [
    ["Reddit", "url", url], ["X", "url", url], ["Bluesky", "text", message],
    ["Pinterest", "url", url], ["Threads", "text", message], ["WhatsApp", "text", message],
    ["Telegram", "url", url],
  ]) {
    const anchor = ui.services[name];
    assert.equal(new URL(anchor.href).searchParams.get(parameter), expected, name);
    assert.equal(anchor.target, "_blank");
    assert.equal(anchor.rel, "noopener noreferrer");
  }
  const pinterest = new URL(ui.services.Pinterest.href);
  assert.equal(pinterest.searchParams.get("media"), "https://www.data-science.lu/assets/data_atlas/png/data_cleaning.png");
  assert.equal(pinterest.searchParams.get("description"), named.name);
  assert.equal(decodeURIComponent(ui.services.Mastodon.href.split("#text=")[1]), message);
  const email = new URL(ui.services.Email.href);
  assert.equal(email.searchParams.get("subject"), named.name);
  assert.equal(email.searchParams.get("body"), message);
});

test("falls back to manual image download and link copying", async () => {
  const ui = setup({ topic, navigator: {} });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.native.hidden, true);
  assert.equal(ui.download.hidden, false);
  assert.equal(ui.status.textContent, "");
  await ui.copy.callbacks.get("click")();
  assert.equal(ui.link.selected, true);
  assert.match(ui.status.textContent, /Could not copy/);
});

test("offers native link sharing when the device rejects image files", async () => {
  const sent = [];
  const ui = setup({ topic, navigator: { share: async (data) => sent.push(data), canShare: () => false } });
  ui.share.button.callbacks.get("click")();
  await nextTick();
  assert.equal(ui.native.hidden, false);
  assert.equal(ui.download.hidden, false);
  assert.equal(ui.status.textContent, "");
  await ui.native.callbacks.get("click")();
  assert.equal(sent[0].url, ui.link.value);
  assert.equal(sent[0].files, undefined);
});

test("shares only a topic link when the page has no graphic", async () => {
  const sent = [];
  const ui = setup({ topic: { id: "tools-overview", name: "Tools" }, navigator: { share: async (data) => sent.push(data) } });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.download.hidden, true);
  assert.equal(ui.native.hidden, false);
  await ui.native.callbacks.get("click")();
  assert.equal(sent[0].url, "https://www.data-science.lu/share/tools-overview.html");
  assert.equal(sent[0].files, undefined);
});

test("a closed share panel ignores a late image response", async () => {
  let resolveFetch;
  const ui = setup({
    topic, navigator: { share() {}, canShare: () => true },
    fetch: () => new Promise((resolve) => { resolveFetch = resolve; }),
  });

  ui.share.button.callbacks.get("click")();
  ui.share.close();
  resolveFetch({ ok: true, blob: async () => new Blob(["png"]) });
  await nextTick();
  assert.equal(ui.popup.hidden, true);
  assert.equal(ui.native.hidden, false);
  assert.match(ui.native.innerHTML, /Share link/);
});

test("site pages share their canonical URL, current fragment and own preview image", () => {
  const callbacks = new Map();
  const element = () => ({
    children: [], hidden: false, value: "", classList: { add() {} },
    append(...children) { this.children.push(...children); },
    setAttribute() {},
    addEventListener(name, callback) { this[name] = callback; },
    contains() { return false; },
  });
  const container = element();
  const metadata = {
    'link[rel="canonical"]': { href: "https://www.data-science.lu/fr/about.html" },
    'meta[property="og:title"]': { content: "À propos" },
    'meta[property="og:image"]': { content: "https://www.data-science.lu/assets/profile_pic.png" },
  };
  const doc = {
    createElement: element,
    addEventListener(name, callback) { callbacks.set(name, callback); },
    querySelector(selector) { return metadata[selector]; },
    title: "Fallback title",
  };
  const window = { location: { pathname: "/fr/about.html", hash: "#biography" }, navigator: {} };
  new Function("window", source)(window);
  const share = window.initSiteSharing({ doc, container, language: "fr" });
  share.button.click();
  const [social, actions, link] = container.children[0].children;
  assert.equal(link.value, "https://www.data-science.lu/fr/about.html#biography");
  assert.equal(new URL(social.children[0].href).searchParams.get("url"), link.value);
  const pinterest = new URL(social.children[5].href);
  assert.equal(pinterest.searchParams.get("media"), metadata['meta[property="og:image"]'].content);
  assert.equal(pinterest.searchParams.get("description"), "À propos");
  assert.equal(actions.children.length, 2);

  share.close();
  metadata['meta[property="og:image"]'].content = "https://www.data-science.lu/assets/home.svg";
  window.location.hash = "#other";
  share.button.click();
  assert.equal(new URL(social.children[5].href).searchParams.has("media"), false);
  assert.equal(link.value, "https://www.data-science.lu/fr/about.html#other");
});

test("site share control is independent of the language selector", () => {
  const controls = { children: [], append(item) { this.children.push(item); } };
  const navbar = { lang: "en", querySelector: (selector) => selector === "#navbarCollapse" ? controls : null };
  const doc = {
    body: { classList: { contains: () => false } },
    querySelector: () => navbar,
    createElement: () => ({ children: [], prepend(item) { this.children.unshift(item); } }),
  };
  const button = {};
  const window = { initSiteSharing: ({ container }) => { container.appended = true; return { button }; } };
  new Function("document", "window", siteSource)(doc, window);
  assert.equal(controls.children.length, 1);
  assert.equal(controls.children[0].className, "site-share-item");
  assert.equal(controls.children[0].children[0], button);
});
