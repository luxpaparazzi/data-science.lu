import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import twitterText from "twitter-text";

const source = await readFile("atlas/runtime/atlas-share.js", "utf8");
const siteSource = await readFile("atlas/runtime/site-share.js", "utf8");
const url = "https://www.data-science.lu/data-atlas/data_cleaning/";
const topic = {
  id: "data_cleaning",
  share: { url_path: "/data-atlas/data_cleaning/", url, text: "Shared question?",
    preferred_hashtags: ["Data", "BI"], platforms: {
      linkedin: { caption: "LinkedIn question?", hashtags: ["LinkedIn", "Data"] },
      reddit: { title: "Reddit title" }, email: { subject: "Email subject" },
      threads: { tag: "Data" }, native: { title: "Native title" },
    } },
  open_graph: { title: "Data Cleaning", image_path: "png/social.png", image_alt: "Social preview" },
  pinterest: { title: "Pin title", image_url: "https://www.data-science.lu/data-atlas/png/pin.png",
    image_alt: "Pin preview" },
};

function setup({ current = topic, navigator = {}, cookie = "", language = "en", metadata = {} } = {}) {
  const listeners = new Map();
  const makeElement = () => ({
    callbacks: new Map(), children: [], attributes: {}, dataset: {}, hidden: false, value: "",
    classList: { add() {} },
    append(...children) { this.children.push(...children); },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; if (name === "href" || name === "src") delete this[name]; },
    addEventListener(name, callback) { this.callbacks.set(name, callback); },
    remove() { this.removed = true; },
    contains(target) { return this === target || this.children.includes(target); },
    focus() { this.focused = true; },
    select() { this.selected = true; },
  });
  const parent = makeElement();
  const doc = { cookie, body: makeElement(), createElement: makeElement, title: "Fallback",
    querySelector: (selector) => metadata[selector],
    getElementById: () => ({ parentElement: parent }),
    addEventListener(name, callback) { listeners.set(name, callback); } };
  const child = { atlasPages: [current], location: { hash: `#${current.id}` } };
  const window = { navigator, parseShareTweet: twitterText.parseTweet,
    location: { origin: "https://preview.example", pathname: "/other", search: "", hash: "" } };
  new Function("window", source)(window);
  const images = { png: makeElement(), svg: makeElement() };
  const share = window.initAtlasSharing({ doc, child, imageLinks: images,
    reader: new URL("https://preview.example/assets/atlas-reader.html"), language, onOpen() {} });
  const [social, actions, status, details] = parent.children[0].children;
  const [, captionLabel, tagsLabel, linkLabel, preview, pinSourceLink, pin, pinMissing] = details.children;
  const [linkedin, facebook, reddit, x, bluesky, pinterest, mastodon, threads, whatsapp, telegram, email, copy] = social.children;
  return { share, child, doc, window, listeners, social, actions, status, details, preview, pin, pinMissing,
    caption: captionLabel.children[0], tags: tagsLabel.children[0], link: linkLabel.children[0], pinSourceLink,
    linkedin, facebook, reddit, x, bluesky, pinterest, mastodon, threads, whatsapp, telegram, email, copy,
    native: actions.children[0] };
}
const params = (anchor) => new URL(anchor.href).searchParams;
const open = (ui) => ui.share.button.callbacks.get("click")();
const edit = (field, value) => { field.value = value; field.callbacks.get("input")(); };

test("one shared draft updates every destination and can be cleared", async () => {
  const sent = [];
  const ui = setup({ navigator: { share: async (value) => sent.push(value) } });
  open(ui);
  assert.equal(ui.details.open, false);
  assert.equal(ui.social.children.length, 12);
  assert.equal(ui.actions.children.length, 3);
  assert.equal(ui.caption.value, "Shared question?");
  assert.equal(ui.tags.value, "#Data #BI");
  assert.equal(new URL(ui.linkedin.href).pathname, "/shareArticle");
  assert.equal(params(ui.linkedin).get("mini"), "true");
  assert.equal(params(ui.linkedin).get("source"), "Data-Science.lu");
  assert.equal(params(ui.linkedin).get("text"), "LinkedIn question?\n\n#LinkedIn #Data");
  assert.equal(params(ui.linkedin).get("url"), url);
  assert.equal(params(ui.facebook).get("u"), url);
  assert.equal(params(ui.facebook).get("hashtag"), "Shared question?\n\n#Data #BI");
  assert.equal(params(ui.reddit).get("url"), url);
  assert.equal(params(ui.reddit).get("title"), "Reddit title");
  assert.equal(params(ui.reddit).get("text"), null);
  edit(ui.caption, "A & B — Lëtzebuerg?");
  edit(ui.tags, "##BI #Data #bi");
  const message = "A & B — Lëtzebuerg?\n\n#BI #Data";
  assert.equal(params(ui.linkedin).get("text"), message);
  assert.equal(params(ui.facebook).get("hashtag"), message);
  assert.equal(params(ui.x).get("text"), message);
  assert.equal(params(ui.x).get("url"), url);
  assert.equal(params(ui.bluesky).get("text"), `${message}\n\n${url}`);
  assert.equal(decodeURIComponent(ui.mastodon.href.split("#text=")[1]), `${message}\n\n${url}`);
  assert.equal(params(ui.threads).get("text"), message);
  assert.equal(params(ui.threads).get("tag"), "Data");
  assert.equal(params(ui.whatsapp).get("text"), `${message}\n\n${url}`);
  assert.equal(params(ui.telegram).get("text"), message);
  assert.equal(params(ui.email).get("body"), `${message.replaceAll("\n", "\r\n")}\r\n\r\n${url}`);
  assert.equal(params(ui.pinterest).get("description"), "A & B — Lëtzebuerg?");
  await ui.native.callbacks.get("click")();
  assert.deepEqual(sent[0], { title: "Native title", text: message, url });
  edit(ui.caption, `Already linked: ${url}`);
  assert.equal(params(ui.bluesky).get("text").split(url).length - 1, 1);
  assert.equal(params(ui.x).get("text").includes(url), false);
  edit(ui.caption, "");
  edit(ui.tags, "");
  assert.equal(params(ui.linkedin).get("text"), null);
  assert.equal(params(ui.facebook).get("hashtag"), null);
  assert.equal(params(ui.x).get("text"), null);
  assert.equal(params(ui.bluesky).get("text"), url);
  assert.equal(params(ui.pinterest).get("description"), null);
  assert.equal(params(ui.whatsapp).get("text"), url);
  assert.equal(params(ui.threads).get("tag"), null);
});

test("LinkedIn uses each edited shared field instead of its platform default", () => {
  const ui = setup();
  open(ui);
  edit(ui.caption, "Edited caption");
  assert.equal(params(ui.linkedin).get("text"), "Edited caption\n\n#LinkedIn #Data");
  edit(ui.tags, "#New #new");
  assert.equal(params(ui.linkedin).get("text"), "Edited caption\n\n#New");
  ui.share.close();
  open(ui);
  assert.equal(params(ui.linkedin).get("text"), "LinkedIn question?\n\n#LinkedIn #Data");
});

test("Facebook feed sharing requires a configured valid App ID", () => {
  const fallback = setup();
  open(fallback);
  assert.equal(new URL(fallback.facebook.href).pathname, "/sharer/sharer.php");
  assert.equal(params(fallback.facebook).get("u"), url);

  const metadata = { 'meta[name="share:facebook-app-id"]': { content: " 123456789 " } };
  const ui = setup({ metadata });
  ui.window.location = { pathname: "/data-atlas/data_cleaning/", search: "?filter=example", hash: "#details" };
  open(ui);
  const facebook = new URL(ui.facebook.href);
  assert.equal(facebook.pathname, "/dialog/feed");
  assert.equal(facebook.searchParams.get("app_id"), "123456789");
  assert.equal(facebook.searchParams.get("display"), "page");
  assert.equal(facebook.searchParams.get("link"), `${url}?filter=example#details`);
  assert.equal(facebook.searchParams.get("hashtag"), "#DataScienceLU");
  assert.equal(facebook.searchParams.get("redirect_uri"), "https://www.data-science.lu/");
  const old = console.error;
  console.error = () => {};
  let invalid;
  try {
    invalid = setup({ metadata: { 'meta[name="share:facebook-app-id"]': { content: "not-an-app-id" } } });
  } finally { console.error = old; }
  open(invalid);
  assert.equal(invalid.facebook.href, undefined);
  assert.equal(invalid.facebook.attributes["aria-disabled"], "true");
  assert.match(invalid.status.textContent, /App ID is invalid/);
  assert.equal(params(invalid.linkedin).get("url"), url);
});

test("copy failure selects the URL and does not disable sharing", async () => {
  const ui = setup({ navigator: { clipboard: { writeText: async () => { throw new Error("denied"); } } } });
  open(ui);
  const old = console.error;
  console.error = () => {};
  try { await ui.copy.callbacks.get("click")(); } finally { console.error = old; }
  assert.equal(ui.details.open, true);
  assert.equal(ui.link.selected, true);
  assert.equal(params(ui.x).get("url"), url);
  assert.equal(params(ui.linkedin).get("url"), url);
});

test("topic changes reset the draft, images and URL", () => {
  const ui = setup();
  open(ui);
  edit(ui.caption, "Changed");
  ui.share.close();
  const next = structuredClone(topic);
  next.id = "next_topic";
  next.share.url_path = "/data-atlas/next_topic/";
  next.share.url = "https://www.data-science.lu/data-atlas/next_topic/";
  next.share.text = "Next question?";
  next.pinterest.image_url = "https://www.data-science.lu/data-atlas/png/next.png";
  ui.child.atlasPages.push(next);
  ui.child.location.hash = "#next_topic";
  open(ui);
  assert.equal(ui.caption.value, "Next question?");
  assert.equal(ui.link.value, next.share.url);
  assert.equal(params(ui.pinterest).get("media"), next.pinterest.image_url);
  assert.equal(ui.details.open, false);
  ui.share.close();
  ui.child.location.hash = "#missing";
  open(ui);
  assert.equal(ui.social.hidden, true);
  assert.match(ui.status.textContent, /Could not find/);
});

test("Pinterest previews load only when sharing details are opened", () => {
  const ui = setup();
  assert.equal(ui.pinSourceLink.href, "https://preview.example/data-atlas/png/pin.png");
  assert.equal(ui.pinSourceLink.hidden, false);
  assert.equal(ui.pinSourceLink.attributes["data-no-prefetch"], "");
  open(ui);
  const pinLink = ui.pin.children[0];
  const image = pinLink.children[0];
  assert.equal(image.src, undefined);
  assert.equal(pinLink.href, "https://preview.example/data-atlas/png/pin.png");
  ui.details.open = true;
  ui.details.callbacks.get("toggle")();
  assert.equal(image.src, pinLink.href);
  ui.share.close();
  open(ui);
  assert.equal(image.src, undefined);
});

test("the crawlable Pinterest link follows the current Atlas topic without loading its image", () => {
  const ui = setup();
  assert.equal(ui.pin.children[0].children[0].src, undefined);
  const next = {
    ...topic,
    id: "data_next",
    share: { ...topic.share, url_path: "/data-atlas/data_next/", url: "https://www.data-science.lu/data-atlas/data_next/" },
    pinterest: { ...topic.pinterest, image_url: "https://www.data-science.lu/data-atlas/png/next_pinterest.png" },
  };
  ui.child.atlasPages[0] = next;
  ui.child.location.hash = "#data_next";
  ui.share.refresh();
  assert.equal(ui.pinSourceLink.href, "https://preview.example/data-atlas/png/next_pinterest.png");
  assert.equal(ui.pin.children[0].children[0].src, undefined);
});

test("Pinterest uses the shared caption with consent and falls back without it", () => {
  const ui = setup({ cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}` });
  let received;
  ui.window.PinUtils = { pinOne: (value) => { received = value; } };
  open(ui);
  edit(ui.caption, "A & B: 100% café");
  const event = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  ui.pinterest.callbacks.get("click")(event);
  assert.deepEqual(received, { url, media: topic.pinterest.image_url, description: ui.caption.value, v: event });
  assert.equal(ui.pin.children[0].children[0].attributes["data-pin-description"], ui.caption.value);
  ui.doc.cookie = "";
  received = undefined;
  const declined = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  ui.pinterest.callbacks.get("click")(declined);
  assert.equal(received, undefined);
  assert.equal(declined.defaultPrevented, undefined);
  assert.equal(params(ui.pinterest).get("description"), ui.caption.value);
});

test("Pinterest loads only with consent and falls back if its API throws", () => {
  const ui = setup({ cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}` });
  open(ui);
  assert.equal(ui.doc.body.children[0].src, "https://assets.pinterest.com/js/pinit.js");
  ui.share.close();
  open(ui);
  assert.equal(ui.doc.body.children.length, 1);
  ui.window.PinUtils = { pinOne() { throw new Error("blocked"); } };
  const event = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  const old = console.error;
  console.error = () => {};
  try { ui.pinterest.callbacks.get("click")(event); } finally { console.error = old; }
  assert.equal(event.defaultPrevented, undefined);
  assert.equal(params(ui.pinterest).get("url"), url);
});

test("length checks preserve full links and never discard hashtags", () => {
  const current = structuredClone(topic);
  current.share.url += `?filters=${"a".repeat(180)}#view`;
  const ui = setup({ current });
  open(ui);
  edit(ui.caption, "A".repeat(200));
  assert.ok(params(ui.bluesky).get("text").endsWith(current.share.url));
  assert.match(params(ui.bluesky).get("text"), /#Data #BI/);
  assert.match(ui.status.textContent, /shortened/);
  edit(ui.caption, "A".repeat(500));
  assert.equal(ui.x.attributes["aria-disabled"], "true");
  assert.equal(ui.mastodon.attributes["aria-disabled"], "true");
  assert.equal(ui.link.value, current.share.url);
});

test("standalone Atlas URLs keep query and fragment", () => {
  const ui = setup();
  ui.window.location = { pathname: "/data-atlas/data_cleaning/", search: "?filter=example", hash: "#details" };
  open(ui);
  assert.equal(ui.link.value, `${url}?filter=example#details`);
  assert.equal(params(ui.x).get("url"), ui.link.value);
});

test("additional triggers close with Escape and restore focus", () => {
  const ui = setup();
  const trigger = { attributes: {}, callbacks: new Map(),
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) { this.callbacks.set(name, callback); },
    contains(target) { return target === this; }, focus() { this.focused = true; } };
  ui.share.addTrigger(trigger);
  trigger.callbacks.get("click")();
  ui.listeners.get("keydown")({ key: "Escape", preventDefault() {}, stopPropagation() {} });
  assert.equal(trigger.attributes["aria-expanded"], "false");
  assert.equal(trigger.focused, true);
});

test("site sharing uses common metadata and retains report state", () => {
  const metadata = {
    'link[rel="canonical"]': { href: "https://www.data-science.lu/demos/luxembourg-population/" },
    'meta[property="og:title"]': { content: "Demo" },
    'meta[name="share:caption"]': { content: "Demo question?" },
    'meta[name="share:hashtags"]': { content: "Data BI" },
    'meta[name="share:platforms"]': { content: JSON.stringify({ x: { text: "ignored" } }) },
  };
  const ui = setup({ metadata });
  ui.window.location = { origin: "https://preview.example", search: "?lens=density", hash: "#compare-js" };
  const container = ui.doc.createElement();
  const share = ui.window.initSiteSharing({ doc: ui.doc, container, language: "en" });
  share.button.callbacks.get("click")();
  const [social, , , details] = container.children[0].children;
  assert.equal(params(social.children[0]).get("text"), "Demo question?\n\n#Data #BI");
  assert.equal(params(social.children[1]).get("hashtag"), "Demo question?\n\n#Data #BI");
  assert.equal(params(social.children[0]).get("url"),
    "https://www.data-science.lu/demos/luxembourg-population/?lens=density#compare-js");
  assert.equal(params(social.children[3]).get("text"), "Demo question?\n\n#Data #BI");
  assert.equal(details.children[3].children[0].value,
    "https://www.data-science.lu/demos/luxembourg-population/?lens=density#compare-js");
});

test("site share control uses the document language when the navbar has none", () => {
  const controls = { append() {} };
  const navbar = { lang: "", querySelector: () => controls };
  const doc = { body: { classList: { contains: () => false } }, documentElement: { lang: "de-DE" },
    querySelector: (selector) => selector === "#quarto-header nav" ? navbar : null,
    createElement: () => ({ prepend() {} }) };
  let language;
  const window = { initSiteSharing: (options) => { language = options.language; return { button: {} }; } };
  new Function("document", "window", siteSource)(doc, window);
  assert.equal(language, "de-DE");
});

test("site share control remains independent of the language selector", () => {
  const controls = { children: [], append(item) { this.children.push(item); } };
  const navbar = { lang: "en", querySelector: (selector) => selector === "#navbarCollapse" ? controls : null };
  const doc = { body: { classList: { contains: () => false } }, documentElement: { lang: "fr" },
    querySelector: (selector) => selector === "#quarto-header nav" ? navbar : null,
    createElement: () => ({ children: [], prepend(item) { this.children.unshift(item); } }) };
  const button = {};
  const window = { initSiteSharing: () => ({ button }) };
  new Function("document", "window", siteSource)(doc, window);
  assert.equal(controls.children[0].className, "site-share-item");
  assert.equal(controls.children[0].children[0], button);
});

test("home share guide focuses the toolbar button for two seconds", () => {
  const timers = new Map(), classes = new Set();
  const button = { innerHTML: "<svg></svg>",
    classList: { add: (value) => classes.add(value), remove: (value) => classes.delete(value) },
    scrollIntoView() {}, focus() {} };
  const window = { initSiteSharing: () => ({ button }),
    setTimeout(callback, delay) { assert.equal(delay, 2000); timers.set(1, callback); return 1; },
    clearTimeout(id) { timers.delete(id); } };
  const navbar = { lang: "en", querySelector: () => ({ append() {} }) };
  const banner = { classList: { add() {} }, querySelector: () => ({ after: (element) => { banner.guide = element; } }) };
  const doc = { body: { classList: { contains: () => false } }, documentElement: { lang: "en" },
    querySelector: (selector) => selector === "#quarto-header nav" ? navbar : banner,
    createElement: () => ({ prepend() {}, setAttribute() {}, addEventListener(name, callback) { this[name] = callback; } }) };
  new Function("document", "window", siteSource)(doc, window);
  banner.guide.click();
  assert.equal(classes.has("site-share-highlight"), true);
  timers.get(1)();
  assert.equal(classes.has("site-share-highlight"), false);
});
