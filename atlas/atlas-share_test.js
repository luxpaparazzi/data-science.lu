import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile("atlas/runtime/atlas-share.js", "utf8");
const siteSource = await readFile("atlas/runtime/site-share.js", "utf8");

const platforms = {
  linkedin: { caption: "LinkedIn caption", hashtags: ["LinkedInTag"] },
  facebook: { caption: "Facebook caption", hashtags: [] },
  reddit: { title: "Reddit title" },
  x: { text: "X text", hashtags: ["XTag"] },
  bluesky: { text: "Bluesky text", hashtags: ["SkyTag"] },
  threads: { text: "Threads text", tag: "ThreadTag" },
  mastodon: { text: "Mastodon text", hashtags: ["MastodonTag"] },
  pinterest: { title: "Pinterest title", description: "Pinterest description",
    media: "https://www.data-science.lu/data-atlas/png/data_cleaning_pinterest.png" },
  whatsapp: { text: "WhatsApp text" },
  telegram: { text: "Telegram text" },
  email: { subject: "Email subject", body: "Email body" },
  native: { title: "Native title", text: "Native text" },
};
const topic = {
  id: "data_cleaning", name: "Data Cleaning", png_path: "png/data_cleaning.png",
  share_path: "sharable-infographs/data_cleaning.svg",
  share: { url_path: "/data-atlas/data_cleaning/", url: "https://www.data-science.lu/data-atlas/data_cleaning/",
    text: "Generic caption", hashtags: ["DataScienceLU", "TheDataAtlas", "Everything"], platforms },
  open_graph: { title: "Data Cleaning", image_path: "png/data_cleaning_social.png", image_alt: "Social preview" },
  pinterest: { image_alt: "Pinterest preview" }, seo: { title: "Data Cleaning | The Data Atlas" },
};

function setup({ current = topic, navigator = {} } = {}) {
  const listeners = new Map();
  const makeElement = () => ({
    callbacks: new Map(), children: [], attributes: {}, hidden: false, value: "",
    classList: { add() {} },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; if (name === "href" || name === "src") delete this[name]; },
    addEventListener(name, callback) { this.callbacks.set(name, callback); },
    contains(target) { return this === target || this.children.includes(target); },
    focus() { this.focused = true; },
    select() { this.selected = true; },
  });
  const parent = makeElement();
  const doc = {
    createElement: makeElement,
    getElementById() { return { parentElement: parent }; },
    addEventListener(name, callback) { listeners.set(name, callback); },
  };
  const child = { atlasPages: [current], location: { hash: `#${current.id}` } };
  const window = { navigator };
  new Function("window", source)(window);
  const imageLinks = { png: makeElement(), svg: makeElement() };
  const share = window.initAtlasSharing({
    doc, child, imageLinks, reader: new URL("https://preview.example/assets/atlas-reader.html"),
    language: "en", onOpen() {},
  });
  const [social, actions, fallback, status, details] = parent.children[0].children;
  const [, linkLabel, preview, pin, pinMissing, , editor] = details.children;
  const link = linkLabel.children[0];
  const [linkedin, facebook, reddit, x, bluesky,
    pinterest, mastodon, threads, whatsapp, telegram, email, copy] = social.children;
  const [native, copyPost, png, svg] = actions.children;
  const field = (platform, label) => editor.children.find((group) => group.children[0].textContent === platform)
    .children.find((item) => item.textContent === label).children[0];
  return { share, child, listeners, social, link, editor, fallback, status, preview, pin, pinMissing, details, field,
    linkedin, facebook, reddit, x, bluesky, pinterest, mastodon,
    threads, whatsapp, telegram, email, native, copy, copyPost, png, svg };
}
const url = topic.share.url;
const params = (anchor) => new URL(anchor.href).searchParams;

test("each destination uses its own catalogue fields and canonical URL", async () => {
  const sent = [];
  const ui = setup({ navigator: { share: async (data) => sent.push(data),
    clipboard: { writeText: async () => {} } } });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.link.value, url);
  assert.equal(params(ui.linkedin).get("url"), url);
  assert.deepEqual([...params(ui.linkedin).keys()], ["url"]);
  assert.equal(params(ui.facebook).get("u"), url);
  assert.equal(params(ui.reddit).get("title"), "Reddit title");
  assert.equal(params(ui.reddit).get("url"), url);
  assert.equal(params(ui.x).get("text"), "X text\n\n#XTag");
  assert.equal(params(ui.x).get("url"), url);
  assert.equal(params(ui.bluesky).get("text"), `Bluesky text\n\n#SkyTag\n\n${url}`);
  assert.equal(params(ui.threads).get("text"), "Threads text");
  assert.equal(params(ui.threads).get("tag"), "ThreadTag");
  assert.equal(params(ui.threads).get("url"), url);
  assert.equal(params(ui.pinterest).get("media"), platforms.pinterest.media);
  assert.equal(params(ui.pinterest).get("title"), "Pinterest title");
  assert.equal(params(ui.pinterest).get("description"), "Pinterest description");
  assert.equal(params(ui.whatsapp).get("text"), `WhatsApp text\n\n${url}`);
  assert.equal(params(ui.telegram).get("text"), "Telegram text");
  assert.equal(params(ui.telegram).get("url"), url);
  assert.equal(decodeURIComponent(ui.mastodon.href.split("#text=")[1]), `Mastodon text\n\n#MastodonTag\n\n${url}`);
  assert.equal(params(ui.email).get("subject"), "Email subject");
  assert.equal(params(ui.email).get("body"), `Email body\n\n${url}`);
  await ui.native.callbacks.get("click")();
  assert.deepEqual(sent, [{ title: "Native title", text: "Native text", url }]);
  assert.equal(ui.social.children.length, 12);
  assert.equal(ui.social.children.at(-1), ui.copy);
  assert.doesNotMatch(ui.x.href, /DataScienceLU|TheDataAtlas|Everything/);
  for (const link of [ui.linkedin, ui.facebook, ui.reddit, ui.x, ui.bluesky, ui.pinterest, ui.mastodon]) {
    assert.equal(link.target, "_blank");
    assert.equal(link.rel, "noopener noreferrer");
  }
});

test("edits remain specific to the selected platform and enforce limits", async () => {
  const copied = [];
  const ui = setup({ navigator: { clipboard: { writeText: async (value) => copied.push(value) } } });
  ui.share.button.callbacks.get("click")();
  const caption = ui.field("X", "Text");
  const hashtags = ui.field("X", "Hashtags");
  caption.value = "Edited X";
  hashtags.value = "#Custom #Custom";
  hashtags.callbacks.get("input")();
  caption.callbacks.get("input")();
  assert.equal(params(ui.x).get("text"), "Edited X\n\n#Custom");
  assert.equal(ui.copyPost.textContent, "Copy full post (X)");
  assert.equal(params(ui.bluesky).get("text"), `Bluesky text\n\n#SkyTag\n\n${url}`);
  await ui.copyPost.callbacks.get("click")();
  assert.deepEqual(copied, [`Edited X\n\n#Custom\n\n${url}`]);
  caption.value = "a".repeat(280);
  caption.callbacks.get("input")();
  assert.equal(ui.x.attributes["aria-disabled"], "true");
  caption.value = "short";
  caption.callbacks.get("input")();
  assert.equal(ui.x.attributes["aria-disabled"], undefined);
  const bluesky = ui.field("Bluesky", "Text");
  bluesky.value = "a".repeat(300);
  bluesky.callbacks.get("input")();
  assert.equal(ui.bluesky.attributes["aria-disabled"], "true");
  const mastodon = ui.field("Mastodon", "Text");
  mastodon.value = "a".repeat(500);
  mastodon.callbacks.get("input")();
  assert.equal(ui.mastodon.attributes["aria-disabled"], "true");
});

test("sharing details start closed and show Pinterest and all destination fields", () => {
  const ui = setup();
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.details.open, false);
  assert.equal(ui.pin.children[0].href, "https://preview.example/data-atlas/png/data_cleaning_pinterest.png");
  assert.equal(ui.pin.children[0].children[0].alt, "Pinterest preview");
  assert.equal(ui.preview.children[0].children[0].alt, "Social preview");
  assert.equal(ui.editor.children.length, 12);
  assert.equal(ui.field("Pinterest", "Title").value, "Pinterest title");
  assert.equal(ui.field("Pinterest", "Image URL").value, platforms.pinterest.media);
  const description = ui.field("Pinterest", "Description");
  description.value = "Updated description";
  description.callbacks.get("input")();
  assert.equal(params(ui.pinterest).get("description"), "Updated description");
  const subject = ui.field("Email", "Subject");
  subject.value = "Updated subject";
  subject.callbacks.get("input")();
  assert.equal(params(ui.email).get("subject"), "Updated subject");
  const media = ui.field("Pinterest", "Image URL");
  media.value = "https://example.com/pin.png";
  media.callbacks.get("input")();
  assert.equal(params(ui.pinterest).get("media"), media.value);
  assert.equal(ui.pin.children[0].children[0].src, media.value);
  ui.details.open = true;
  ui.share.close();
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.details.open, false);
});

test("current topic changes, missing metadata and manual copy are handled", async () => {
  const ui = setup();
  ui.share.button.callbacks.get("click")();
  await ui.copy.callbacks.get("click")();
  assert.equal(ui.details.open, true);
  assert.equal(ui.link.selected, true);
  ui.share.close();
  const next = structuredClone(topic);
  next.id = "next_topic";
  next.share.url_path = "/data-atlas/next_topic/";
  next.share.url = "https://www.data-science.lu/data-atlas/next_topic/";
  next.share.platforms.x.text = "Next topic";
  ui.child.atlasPages.push(next);
  ui.child.location.hash = "#next_topic";
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.link.value, next.share.url);
  assert.equal(params(ui.x).get("text"), "Next topic\n\n#XTag");
  ui.share.close();
  ui.child.location.hash = "#missing";
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.social.hidden, true);
  assert.match(ui.status.textContent, /Could not find/);
});

test("additional triggers close with Escape and restore focus", () => {
  const ui = setup();
  const trigger = {
    attributes: {}, callbacks: new Map(),
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) { this.callbacks.set(name, callback); },
    contains(target) { return target === this; },
    focus() { this.focused = true; },
  };
  ui.share.addTrigger(trigger);
  trigger.callbacks.get("click")();
  assert.equal(trigger.attributes["aria-expanded"], "true");
  ui.listeners.get("keydown")({ key: "Escape", preventDefault() {}, stopPropagation() {} });
  assert.equal(trigger.attributes["aria-expanded"], "false");
  assert.equal(trigger.focused, true);
});

test("site pages use canonical URLs and previews without implicit branding hashtags", () => {
  const container = { children: [], append(...children) { this.children.push(...children); } };
  const element = () => ({
    children: [], hidden: false, value: "", classList: { add() {} },
    append(...children) { this.children.push(...children); }, setAttribute() {},
    replaceChildren(...children) { this.children = children; },
    removeAttribute(name) { delete this[name]; }, addEventListener(name, callback) { this[name] = callback; },
    contains() { return false; },
  });
  const metadata = {
    'link[rel="canonical"]': { href: "https://www.data-science.lu/fr/about.html" },
    'meta[property="og:title"]': { content: "À propos" },
    'meta[property="og:image"]': { content: "https://www.data-science.lu/assets/profile_pic.png" },
    'meta[property="og:image:alt"]': { content: "Portrait" },
    'meta[property="og:description"]': { content: "À propos du site" },
  };
  const doc = { createElement: element, addEventListener() {}, querySelector: (selector) => metadata[selector], title: "Fallback" };
  const window = { location: { origin: "https://preview.example", pathname: "/fr/about.html", hash: "#biography" }, navigator: {} };
  new Function("window", source)(window);
  const share = window.initSiteSharing({ doc, container, language: "fr" });
  share.button.click();
  const [social, , , , details] = container.children[0].children;
  const [, linkLabel, preview, pin, , , editor] = details.children;
  const link = linkLabel.children[0];
  assert.equal(link.value, "https://www.data-science.lu/fr/about.html#biography");
  assert.equal(editor.children[0].children[2].children[0].value, "");
  assert.equal(new URL(social.children[0].href).searchParams.get("text"), `À propos du site\n\n${link.value}`);
  assert.equal(preview.children[0].children[0].src, "https://preview.example/assets/profile_pic.png");
  assert.equal(pin.children[0].children[0].src, "https://preview.example/assets/profile_pic.png");
  assert.match(pin.children[1].textContent, /défaut/);
  assert.equal(new URL(social.children[5].href).searchParams.get("media"), "https://www.data-science.lu/assets/profile_pic.png");
  assert.equal(details.open, false);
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
  assert.equal(controls.children[0].className, "site-share-item");
  assert.equal(controls.children[0].children[0], button);
});

test("home share guide focuses the toolbar button for two seconds", () => {
  const timers = new Map();
  const classes = new Set();
  const shareButton = {
    innerHTML: "<svg></svg>", classList: { add: (value) => classes.add(value), remove: (value) => classes.delete(value) },
    scrollIntoView() {}, focus() {},
  };
  const window = {
    initSiteSharing: () => ({ button: shareButton }),
    setTimeout(callback, delay) { assert.equal(delay, 2000); timers.set(1, callback); return 1; },
    clearTimeout(id) { timers.delete(id); },
  };
  const navbar = { lang: "en", querySelector: () => ({ append() {} }) };
  const banner = { classList: { add() {} }, querySelector: () => ({ after: (element) => { banner.guide = element; } }) };
  const doc = {
    body: { classList: { contains: () => false } }, documentElement: { lang: "en" },
    querySelector: (selector) => selector === "#quarto-header nav" ? navbar : banner,
    createElement: () => ({ prepend() {}, setAttribute() {}, addEventListener(name, callback) { this[name] = callback; } }),
  };
  new Function("document", "window", siteSource)(doc, window);
  banner.guide.click();
  assert.equal(classes.has("site-share-highlight"), true);
  timers.get(1)();
  assert.equal(classes.has("site-share-highlight"), false);
});
