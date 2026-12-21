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
      removeAttribute(name) { delete this.attributes[name]; if (name === "href") delete this.href; },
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
  imageLinks.png.setAttribute("download", "");
  imageLinks.svg.setAttribute("download", "");
  const updateImages = (page) => {
    for (const [anchor, path] of [[imageLinks.png, page.png_path], [imageLinks.svg, page.share_path]]) {
      anchor.hidden = !path;
      if (path) {
        anchor.href = new URL(`data_atlas/${path}`, "https://preview.example/assets/atlas-reader.html").href;
      }
    }
  };
  updateImages(topic);
  const runtime = source.replace("/*ATLAS_PINTEREST_TOPICS*/ []", '["data_cleaning","data_visualization_principles"]');
  new Function("window", runtime)(window);
  const share = window.initAtlasSharing({
    doc, child, imageLinks, reader: new URL("https://preview.example/assets/atlas-reader.html"),
    language: "en", onOpen() {},
  });
  const popup = parent.children[0];
  const [social, actions, link, editor, fallback, status, preview] = popup.children;
  const [native, copy, copyPost, download, svg] = actions.children;
  const [caption, hashtags] = editor.children.map((label) => label.children[0]);
  const [linkedin, facebook, copyCaption, reddit, copyTitle] = social.children;
  const services = Object.fromEntries(["Reddit", "X", "Bluesky", "Pinterest", "Mastodon", "Threads", "WhatsApp", "Telegram", "Email"]
    .map((name, index) => [name, index === 0 ? reddit : social.children[index + 4]]));
  return { share, popup, native, download, svg, copy, copyCaption, copyTitle, copyPost, caption, hashtags, fallback, link, social, linkedin, facebook, services, status, preview, child, listeners, updateImages };
}

const topic = {
  id: "data_cleaning", name: "Data Cleaning", png_path: "png/data_cleaning.png",
  share_path: "sharable-infographs/data_cleaning.svg",
  share: { url_path: "/data-atlas/data_cleaning/", text: "Clean data", hashtags: ["Data", "Quality"] },
  open_graph: { title: "Data Cleaning", image_path: "png/data_cleaning_social.png", image_alt: "Data cleaning illustration" },
};
const nextTick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("shares the current topic URL and opens its landscape images", async () => {
  const sent = [];
  const copied = [];
  const navigator = {
    share: async (data) => sent.push(data),
    clipboard: { writeText: async (value) => copied.push(value) },
  };
  const ui = setup({ topic, navigator });
  ui.share.button.callbacks.get("click")();
  await nextTick();
  assert.equal(ui.link.value, "https://www.data-science.lu/data-atlas/data_cleaning/");
  assert.equal(ui.download.href, "https://preview.example/assets/data_atlas/png/data_cleaning.png");
  assert.equal(ui.svg.href, "https://preview.example/assets/data_atlas/sharable-infographs/data_cleaning.svg");
  for (const anchor of [ui.download, ui.svg]) {
    assert.equal(anchor.attributes.download, undefined);
    assert.equal(anchor.target, "_blank");
    assert.equal(anchor.rel, "noopener noreferrer");
  }
  assert.equal(ui.download.attributes["aria-label"], "Open PNG");
  assert.equal(ui.svg.attributes["aria-label"], "Open SVG");
  assert.equal(ui.preview.hidden, false);
  assert.equal(ui.preview.children[0].href, "https://preview.example/data-atlas/png/data_cleaning_social.png");
  assert.equal(ui.preview.children[0].children[0].src, ui.preview.children[0].href);
  assert.equal(ui.preview.children[0].children[0].alt, "Data cleaning illustration");
  assert.equal(ui.native.hidden, false);
  await ui.native.callbacks.get("click")();
  assert.equal(sent[0].url, ui.link.value);
  assert.equal(sent[0].text, "Clean data\n\n#Data #Quality");
  assert.equal(sent[0].files, undefined);
  await ui.copy.callbacks.get("click")();
  assert.deepEqual(copied, [ui.link.value]);
  assert.equal(ui.social.children.length, 13);
});

test("additional share triggers use the same panel and restore focus to the active trigger", () => {
  const ui = setup({ topic });
  const trigger = {
    attributes: {}, callbacks: new Map(),
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) { this.callbacks.set(name, callback); },
    contains(target) { return target === this; },
    focus() { this.focused = true; },
  };
  ui.share.addTrigger(trigger);
  trigger.callbacks.get("click")();
  assert.equal(trigger.attributes["aria-controls"], "atlas-share-panel");
  assert.equal(trigger.attributes["aria-expanded"], "true");
  assert.equal(ui.link.value, "https://www.data-science.lu/data-atlas/data_cleaning/");
  let prevented = false;
  ui.listeners.get("keydown")({
    key: "Escape", preventDefault() { prevented = true; }, stopPropagation() {},
  });
  assert.equal(trigger.attributes["aria-expanded"], "false");
  assert.equal(trigger.focused, true);
  assert.equal(prevented, true);
});

test("uses fallback hashtags for topics without defined tags", () => {
  const ui = setup({ topic: { ...topic, share: { ...topic.share, hashtags: [] } } });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.hashtags.value, "#DataScienceLU #TheDataAtlas #DataAnalytics");
  assert.equal(new URL(ui.linkedin.href).searchParams.get("text"),
    `Clean data\n\n#DataScienceLU #TheDataAtlas #DataAnalytics\n\n${ui.link.value}`);
  ui.preview.children[0].children[0].callbacks.get("error")();
  assert.match(ui.status.textContent, /Could not load the share image preview/);
});

test("social buttons share the current topic URL and update when the topic changes", () => {
  const ui = setup({ topic, navigator: {} });
  ui.share.button.callbacks.get("click")();
  for (const anchor of [ui.linkedin, ui.facebook]) {
    assert.equal(anchor.target, "_blank");
    assert.equal(anchor.rel, "noopener noreferrer");
  }
  assert.equal(new URL(ui.linkedin.href).searchParams.get("text"), `Clean data\n\n#Data #Quality\n\n${ui.link.value}`);
  assert.equal(new URL(ui.facebook.href).searchParams.get("u"), ui.link.value);
  ui.share.close();
  ui.child.atlasPages.push({
    id: "tools-overview", name: "Tools",
    share: { url_path: "/data-atlas/tools-overview/", text: "Explore tools", hashtags: ["Tools"] },
    open_graph: { title: "Tools", image_path: "png/data_disciplines.png" },
  });
  ui.child.location.hash = "#tools-overview";
  ui.updateImages(ui.child.atlasPages[1]);
  ui.share.button.callbacks.get("click")();
  assert.equal(new URL(ui.linkedin.href).searchParams.get("text"), `Explore tools\n\n#Tools\n\n${ui.link.value}`);
  assert.equal(new URL(ui.facebook.href).searchParams.get("u"), ui.link.value);
  assert.equal(ui.link.value, "https://www.data-science.lu/data-atlas/tools-overview/");
  assert.equal(ui.download.hidden, true);
  assert.equal(ui.svg.hidden, true);
  assert.equal(ui.preview.children[0].children[0].src, "https://preview.example/data-atlas/png/data_disciplines.png");
  assert.equal(ui.services.Pinterest.hidden, true);
});

test("LinkedIn uses the editable full post with form-encoded spaces", async () => {
  const copied = [];
  const ui = setup({
    topic: {
      ...topic,
      id: "data_visualization_principles",
      share: {
        url_path: "/data-atlas/data_visualization_principles/",
        text: "Are you comparing categories, tracking change or looking for a relationship? Let the question guide your choice of chart.",
        hashtags: ["DataVisualization", "ChartDesign"],
      },
    },
    navigator: { clipboard: { writeText: async (value) => copied.push(value) } },
  });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.linkedin.href, "https://www.linkedin.com/feed/?shareActive=true&text=Are+you+comparing+categories%2C+tracking+change+or+looking+for+a+relationship%3F+Let+the+question+guide+your+choice+of+chart.%0A%0A%23DataVisualization+%23ChartDesign%0A%0Ahttps%3A%2F%2Fwww.data-science.lu%2Fdata-atlas%2Fdata_visualization_principles%2F");
  ui.caption.value = "Edited caption & more";
  ui.caption.callbacks.get("input")();
  ui.hashtags.value = "#First #First #Second";
  ui.hashtags.callbacks.get("input")();
  const linkedin = new URL(ui.linkedin.href);
  const caption = "Edited caption & more\n\n#First #Second";
  const message = `${caption}\n\n${ui.link.value}`;
  assert.equal(linkedin.origin + linkedin.pathname, "https://www.linkedin.com/feed/");
  assert.equal(linkedin.searchParams.get("shareActive"), "true");
  assert.equal(linkedin.searchParams.get("text"), message);
  assert.deepEqual([...linkedin.searchParams.keys()], ["shareActive", "text"]);
  assert.match(linkedin.search, /Edited\+caption\+%26\+more/);
  assert.doesNotMatch(linkedin.search, /%20/);
  await ui.copyCaption.callbacks.get("click")();
  await ui.copyPost.callbacks.get("click")();
  assert.deepEqual(copied, [caption, message]);
});

test("missing topic metadata does not offer a fallback share", () => {
  const ui = setup({ topic: { ...topic, share: undefined } });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.social.hidden, true);
  assert.match(ui.status.textContent, /Could not find/);
});

test("additional services receive the topic URL, title and Pinterest image", () => {
  const named = { ...topic, share: { ...topic.share, text: "L’analyse & données" } };
  const ui = setup({ topic: named });
  ui.share.button.callbacks.get("click")();
  const url = ui.link.value;
  const caption = "L’analyse & données\n\n#Data #Quality";
  const message = `${caption}\n\n${url}`;
  for (const [name, parameter, expected] of [
    ["Reddit", "url", url], ["X", "url", url], ["Bluesky", "text", message],
    ["Pinterest", "url", url], ["Threads", "url", url], ["WhatsApp", "text", message],
    ["Telegram", "url", url],
  ]) {
    const anchor = ui.services[name];
    assert.equal(new URL(anchor.href).searchParams.get(parameter), expected, name);
    assert.equal(anchor.target, "_blank");
    assert.equal(anchor.rel, "noopener noreferrer");
  }
  const pinterest = new URL(ui.services.Pinterest.href);
  assert.equal(pinterest.searchParams.get("media"), "https://www.data-science.lu/data-atlas/pinterest/data_cleaning_pinterest.png");
  assert.equal(pinterest.searchParams.get("description"), named.share.text);
  assert.deepEqual([...pinterest.searchParams.keys()], ["url", "media", "description"]);
  assert.equal(new URL(ui.services.Threads.href).searchParams.get("text"), caption);
  assert.equal(new URL(ui.services.WhatsApp.href).origin, "https://api.whatsapp.com");
  assert.equal(new URL(ui.services.WhatsApp.href).pathname, "/send");
  assert.equal(decodeURIComponent(ui.services.Mastodon.href.split("#text=")[1]), message);
  const email = new URL(ui.services.Email.href);
  assert.equal(email.searchParams.get("subject"), named.open_graph.title);
  assert.equal(email.searchParams.get("body"), message);
  ui.caption.value = "Edited & translated";
  ui.caption.callbacks.get("input")();
  assert.equal(new URL(ui.services.Pinterest.href).searchParams.get("description"), "Edited & translated");
});

test("Reddit receives the title and edited caption with hashtags", async () => {
  const copied = [];
  const ui = setup({ topic, navigator: { clipboard: { writeText: async (value) => copied.push(value) } } });
  ui.share.button.callbacks.get("click")();
  ui.caption.value = "  Edited caption & context  ";
  ui.caption.callbacks.get("input")();
  ui.hashtags.value = "#First #First #Second";
  ui.hashtags.callbacks.get("input")();
  const reddit = new URL(ui.services.Reddit.href);
  assert.equal(reddit.origin + reddit.pathname, "https://www.reddit.com/submit");
  assert.equal(reddit.searchParams.get("url"), ui.link.value);
  assert.equal(reddit.searchParams.get("title"), "Data Cleaning");
  assert.equal(reddit.searchParams.get("text"), "Edited caption & context\n\n#First #Second");
  await ui.copyTitle.callbacks.get("click")();
  assert.deepEqual(copied, ["Data Cleaning"]);
  assert.match(ui.status.textContent, /Title copied/);
});

test("Mastodon sharing asks for a shorter post above 500 characters", () => {
  const ui = setup({ topic });
  ui.share.button.callbacks.get("click")();
  ui.caption.value = "x".repeat(500);
  ui.caption.callbacks.get("input")();
  assert.equal(ui.services.Mastodon.href, undefined);
  assert.equal(ui.services.Mastodon.attributes["aria-disabled"], "true");
  assert.match(ui.status.textContent, /500 characters/);
  ui.caption.value = "Shorter";
  ui.caption.callbacks.get("input")();
  assert.equal(ui.services.Mastodon.attributes["aria-disabled"], undefined);
  assert.match(ui.services.Mastodon.href, /^https:\/\/share\.joinmastodon\.org\//);
  assert.equal(ui.status.textContent, "");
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

test("native sharing includes the editable caption and URL", async () => {
  const sent = [];
  const ui = setup({ topic, navigator: { share: async (data) => sent.push(data) } });
  ui.share.button.callbacks.get("click")();
  ui.caption.value = "Edited & useful";
  ui.hashtags.value = "#Data #Data #Useful";
  ui.caption.callbacks.get("input")();
  await nextTick();
  assert.equal(ui.native.hidden, false);
  assert.equal(ui.download.hidden, false);
  assert.equal(ui.status.textContent, "");
  await ui.native.callbacks.get("click")();
  assert.equal(sent[0].url, ui.link.value);
  assert.equal(sent[0].text, "Edited & useful\n\n#Data #Useful");
  assert.equal(sent[0].files, undefined);
});

test("shares only a topic link when the page has no graphic", async () => {
  const sent = [];
  const ui = setup({ topic: {
    id: "tools-overview", name: "Tools",
    share: { url_path: "/data-atlas/tools-overview/", text: "Tools", hashtags: ["Tools"] },
    open_graph: { title: "Tools", image_path: "png/data_disciplines.png" },
  }, navigator: { share: async (data) => sent.push(data) } });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.download.hidden, true);
  assert.equal(ui.native.hidden, false);
  await ui.native.callbacks.get("click")();
  assert.equal(sent[0].url, "https://www.data-science.lu/data-atlas/tools-overview/");
  assert.equal(sent[0].files, undefined);
});

test("copy fallback selects the complete post and native cancellation is quiet", async () => {
  const ui = setup({ topic, navigator: {
    share: async () => { const error = new Error("cancelled"); error.name = "AbortError"; throw error; },
    clipboard: { writeText: async () => { throw new Error("denied"); } },
  } });
  ui.share.button.callbacks.get("click")();
  await ui.native.callbacks.get("click")();
  assert.equal(ui.status.textContent, "");
  await ui.copyPost.callbacks.get("click")();
  assert.equal(ui.fallback.hidden, false);
  assert.equal(ui.fallback.selected, true);
  assert.equal(ui.fallback.value, `Clean data\n\n#Data #Quality\n\n${ui.link.value}`);
});

test("site pages share their canonical URL, current fragment and own preview image", () => {
  const callbacks = new Map();
  const element = () => ({
    children: [], hidden: false, value: "", classList: { add() {} },
    append(...children) { this.children.push(...children); },
    setAttribute() {},
    removeAttribute(name) { delete this[name]; },
    addEventListener(name, callback) { this[name] = callback; },
    contains() { return false; },
  });
  const container = element();
  const metadata = {
    'link[rel="canonical"]': { href: "https://www.data-science.lu/fr/about.html" },
    'meta[property="og:title"]': { content: "À propos" },
    'meta[property="og:image"]': { content: "https://www.data-science.lu/assets/profile_pic.png" },
    'meta[property="og:image:alt"]': { content: "Portrait" },
    'meta[property="og:description"]': { content: "À propos du site" },
  };
  const doc = {
    createElement: element,
    addEventListener(name, callback) { callbacks.set(name, callback); },
    querySelector(selector) { return metadata[selector]; },
    title: "Fallback title",
  };
  const window = { location: { origin: "https://preview.example", pathname: "/fr/about.html", hash: "#biography" }, navigator: {} };
  new Function("window", source)(window);
  const share = window.initSiteSharing({ doc, container, language: "fr" });
  share.button.click();
  const [social, actions, link, editor, , , preview] = container.children[0].children;
  const [caption, hashtags] = editor.children.map((label) => label.children[0]);
  assert.equal(link.value, "https://www.data-science.lu/fr/about.html#biography");
  assert.equal(caption.value, "À propos du site");
  assert.equal(hashtags.value, "#DataScienceLU #TheDataAtlas #DataAnalytics");
  assert.equal(new URL(social.children[0].href).searchParams.get("text"),
    `À propos du site\n\n#DataScienceLU #TheDataAtlas #DataAnalytics\n\n${link.value}`);
  assert.equal(new URL(social.children[3].href).searchParams.get("text"),
    "À propos du site\n\n#DataScienceLU #TheDataAtlas #DataAnalytics");
  const pinterest = new URL(social.children[7].href);
  assert.equal(pinterest.searchParams.get("media"), metadata['meta[property="og:image"]'].content);
  assert.equal(pinterest.searchParams.get("description"), "À propos du site\n\n#DataScienceLU #TheDataAtlas #DataAnalytics");
  assert.equal(actions.children.length, 3);
  assert.equal(preview.hidden, false);
  assert.equal(preview.children[0].children[0].alt, "Portrait");
  assert.equal(preview.children[0].children[0].src, "https://preview.example/assets/profile_pic.png");
  hashtags.value = "#Custom";
  hashtags.input();
  assert.match(new URL(social.children[0].href).searchParams.get("text"), /#Custom/);

  share.close();
  metadata['meta[property="og:image"]'].content = "https://www.data-science.lu/assets/home.svg";
  window.location.hash = "#other";
  share.button.click();
  assert.equal(new URL(social.children[7].href).searchParams.has("media"), false);
  assert.equal(preview.hidden, true);
  assert.equal(link.value, "https://www.data-science.lu/fr/about.html#other");

  share.close();
  metadata['link[rel="canonical"]'].href = "https://www.data-science.lu/";
  metadata['meta[property="og:image"]'].content = "https://www.data-science.lu/assets/social/home-share.png";
  metadata['meta[name="share:hashtags"]'] = {
    content: "DataScienceLU TheDataAtlas DataAnalytics DataDisciplines DataScience DataEngineering Python",
  };
  window.location.pathname = "/index.html";
  window.location.hash = "";
  share.button.click();
  assert.equal(link.value, "https://www.data-science.lu/");
  assert.equal(hashtags.value, "#DataScienceLU #TheDataAtlas #DataAnalytics #DataDisciplines #DataScience #DataEngineering #Python");
  assert.equal(preview.children[0].children[0].src, "https://preview.example/assets/social/home-share.png");
  assert.equal(new URL(social.children[7].href).searchParams.get("media"),
    "https://www.data-science.lu/assets/social/home-share.png");
  share.close();
  window.location.hash = "#share-what-you-discover";
  share.button.click();
  assert.equal(link.value, "https://www.data-science.lu/#share-what-you-discover");

  share.close();
  metadata['link[rel="canonical"]'].href = "https://www.data-science.lu/fr/blog.html";
  metadata['meta[name="share:url"]'] = { content: "https://www.data-science.lu/fr/" };
  window.location.pathname = "/fr/blog.html";
  window.location.hash = "#category";
  share.button.click();
  assert.equal(link.value, "https://www.data-science.lu/fr/");
  assert.equal(hashtags.value, "#DataScienceLU #TheDataAtlas #DataAnalytics #DataDisciplines #DataScience #DataEngineering #Python");
  assert.equal(preview.children[0].children[0].src, "https://preview.example/assets/social/home-share.png");
  assert.equal(new URL(social.children[0].href).searchParams.get("text"),
    `À propos du site\n\n${hashtags.value}\n\n${link.value}`);
});

test("site share control is independent of the language selector", () => {
  const controls = { children: [], append(item) { this.children.push(item); } };
  const navbar = { lang: "en", querySelector: (selector) => selector === "#navbarCollapse" ? controls : null };
  const doc = {
    body: { classList: { contains: () => false } },
    querySelector: (selector) => selector === "#quarto-header nav" ? navbar : null,
    createElement: () => ({ children: [], prepend(item) { this.children.unshift(item); } }),
  };
  const button = {};
  const window = { initSiteSharing: ({ container }) => { container.appended = true; return { button }; } };
  new Function("document", "window", siteSource)(doc, window);
  assert.equal(controls.children.length, 1);
  assert.equal(controls.children[0].className, "site-share-item");
  assert.equal(controls.children[0].children[0], button);
});

test("home share guide highlights and focuses the toolbar button for two seconds", () => {
  for (const [language, label] of [
    ["en", "Show the Share button in the top bar"],
    ["fr", "Afficher le bouton de partage dans la barre supérieure"],
    ["de", "Teilen-Schaltfläche in der oberen Leiste zeigen"],
  ]) {
    const timers = new Map();
    let timerId = 0;
    const window = {
      initSiteSharing: () => ({ button: shareButton }),
      setTimeout(callback, delay) {
        assert.equal(delay, 2000);
        timers.set(++timerId, callback);
        return timerId;
      },
      clearTimeout(id) { timers.delete(id); },
    };
    const classes = new Set();
    const shareButton = {
      innerHTML: "<svg></svg>",
      classList: { add: (value) => classes.add(value), remove: (value) => classes.delete(value) },
      scrollIntoView(options) { this.scrollOptions = options; },
      focus(options) { this.focusOptions = options; },
    };
    const controls = { append() {} };
    const navbar = { lang: language, querySelector: () => controls };
    const banner = {
      classList: { add(value) { assert.equal(value, "has-share-guide"); } },
      querySelector(selector) {
        assert.equal(selector, "h3");
        return { after: (element) => { this.guide = element; } };
      },
    };
    const doc = {
      body: { classList: { contains: () => false } },
      documentElement: { lang: language },
      querySelector: (selector) => selector === "#quarto-header nav" ? navbar : banner,
      createElement: () => ({
        attributes: {},
        prepend() {},
        setAttribute(name, value) { this.attributes[name] = value; },
        addEventListener(name, callback) { this[name] = callback; },
      }),
    };
    new Function("document", "window", siteSource)(doc, window);
    assert.equal(banner.guide.attributes["aria-label"], label);
    assert.equal(banner.guide.type, "button");
    banner.guide.click();
    assert.equal(classes.has("site-share-highlight"), true);
    assert.deepEqual(shareButton.focusOptions, { preventScroll: true });
    assert.equal(shareButton.scrollOptions.block, "nearest");
    banner.guide.click();
    assert.equal(timers.size, 1);
    [...timers.values()][0]();
    assert.equal(classes.has("site-share-highlight"), false);
  }
});
