import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import twitterText from "twitter-text";

const { parseTweet } = twitterText;

const source = await readFile("atlas/runtime/atlas-share.js", "utf8");
const siteSource = await readFile("atlas/runtime/site-share.js", "utf8");

const platforms = {
  linkedin: { caption: "LinkedIn caption", hashtags: ["LinkedInTag"] },
  facebook: { caption: "Facebook caption", hashtags: ["FacebookTag"] },
  reddit: { title: "Reddit title", body: "Reddit body", hashtags: ["RedditTag"] },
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
  pinterest: { title: "Catalogue Pin title", description: "Catalogue Pin description",
    image_url: platforms.pinterest.media, image_alt: "Pinterest preview" },
  seo: { title: "Data Cleaning | The Data Atlas" },
};

function setup({ current = topic, navigator = {}, cookie = "", openWindow } = {}) {
  const listeners = new Map();
  const makeElement = () => ({
    callbacks: new Map(), children: [], attributes: {}, dataset: {}, hidden: false, value: "",
    classList: { add() {} },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; if (name === "href" || name === "src") delete this[name]; },
    addEventListener(name, callback) { this.callbacks.set(name, callback); },
    remove() { this.removed = true; },
    contains(target) { return this === target || this.children.includes(target); },
    focus() { this.focused = true; },
    select() { this.selected = true; },
  });
  const parent = makeElement();
  const doc = {
    cookie, body: makeElement(),
    createElement: makeElement,
    getElementById() { return { parentElement: parent }; },
    addEventListener(name, callback) { listeners.set(name, callback); },
  };
  const child = { atlasPages: [current], location: { hash: `#${current.id}` } };
  const window = { navigator, parseShareTweet: parseTweet, open: openWindow };
  new Function("window", source)(window);
  const imageLinks = { png: makeElement(), svg: makeElement() };
  const share = window.initAtlasSharing({
    doc, child, imageLinks, reader: new URL("https://preview.example/assets/atlas-reader.html"),
    language: "en", onOpen() {},
  });
  const [social, actions, fallback, status, details] = parent.children[0].children;
  const [, linkLabel, atlasLink, preview, pin, pinMissing, platformLabel, publicationLabel, counts, suggestedTopic, , editor] = details.children;
  const link = linkLabel.children[0];
  const [linkedin, facebook, reddit, x, bluesky,
    pinterest, mastodon, threads, whatsapp, telegram, email, copy] = social.children;
  const [native, copyPost, png, svg] = actions.children;
  const field = (platform, label) => editor.children.find((group) => group.children[0].textContent === platform)
    .children.find((item) => item.textContent === label).children[0];
  return { share, child, doc, window, listeners, social, actions, link, atlasLink, platformSelect: platformLabel.children[0],
    publication: publicationLabel.children[0], counts, suggestedTopic, editor, fallback, status, preview, pin, pinMissing, details, field,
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
  assert.equal(new URL(ui.linkedin.href).pathname, "/sharing/share-offsite/");
  assert.deepEqual([...params(ui.linkedin).keys()], ["url"]);
  assert.equal(params(ui.facebook).get("u"), url);
  assert.equal(params(ui.reddit).get("title"), "Reddit title");
  assert.equal(params(ui.reddit).get("url"), url);
  assert.equal(params(ui.reddit).get("text"), null);
  assert.equal(new URL(ui.x.href).origin, "https://x.com");
  assert.equal(params(ui.x).get("text"), "X text\n\n#XTag");
  assert.equal(params(ui.x).get("url"), url);
  assert.equal(params(ui.bluesky).get("text"), `Bluesky text\n\n#SkyTag\n\n${url}`);
  assert.equal(params(ui.threads).get("text"), "Threads text");
  assert.equal(params(ui.threads).get("tag"), "ThreadTag");
  assert.equal(params(ui.threads).get("url"), url);
  assert.equal(params(ui.pinterest).get("media"), platforms.pinterest.media);
  assert.equal(params(ui.pinterest).get("url"), url);
  assert.equal(params(ui.pinterest).get("title"), "Catalogue Pin title");
  assert.equal(params(ui.pinterest).get("description"), "Catalogue Pin description");
  assert.equal(ui.pinterest.attributes["data-pin-do"], "none");
  assert.equal(params(ui.whatsapp).get("text"), `WhatsApp text\n\n${url}`);
  assert.equal(params(ui.telegram).get("text"), "Telegram text");
  assert.equal(params(ui.telegram).get("url"), url);
  assert.equal(decodeURIComponent(ui.mastodon.href.split("#text=")[1]), `Mastodon text\n\n#MastodonTag\n\n${url}`);
  assert.equal(params(ui.email).get("subject"), "Email subject");
  assert.equal(params(ui.email).get("body"), `Email body\r\n\r\n${url}`);
  assert.match(ui.email.href, /%0D%0A%0D%0A/);
  await ui.native.callbacks.get("click")();
  assert.deepEqual(sent, [{ title: "Native title", text: "Native text", url }]);
  assert.equal(ui.social.children.length, 12);
  assert.equal(ui.social.children.at(-1), ui.copy);
  const image = ui.actions.children.find((item) => item.textContent === "Open share image to attach");
  assert.equal(image.href, "https://preview.example/data-atlas/png/data_cleaning_social.png");
  assert.equal(image.hidden, false);
  assert.match(ui.actions.children.at(-1).textContent, /LinkedIn and Facebook share the link only/);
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
  assert.equal(params(ui.x).get("text"), "Edited X\n\n#Custom #Custom");
  assert.equal(hashtags.value, "#Custom #Custom");
  assert.equal(ui.copyPost.textContent, "Copy full post (X)");
  assert.equal(params(ui.bluesky).get("text"), `Bluesky text\n\n#SkyTag\n\n${url}`);
  await ui.copyPost.callbacks.get("click")();
  assert.deepEqual(copied, [`Edited X\n\n#Custom #Custom\n\n${url}`]);
  caption.value = "a".repeat(280);
  caption.callbacks.get("input")();
  assert.equal(ui.x.attributes["aria-disabled"], "true");
  caption.value = "short";
  caption.callbacks.get("input")();
  assert.equal(ui.x.attributes["aria-disabled"], undefined);
  const bluesky = ui.field("Bluesky", "Text");
  bluesky.value = "a".repeat(300);
  bluesky.callbacks.get("input")();
  assert.equal(ui.bluesky.attributes["aria-disabled"], undefined);
  assert.ok(params(ui.bluesky).get("text").endsWith(url));
  const mastodon = ui.field("Mastodon", "Text");
  mastodon.value = "a".repeat(500);
  mastodon.callbacks.get("input")();
  assert.equal(ui.mastodon.attributes["aria-disabled"], "true");
});

test("selector shows the platform post, suggested topic, and separate Atlas link", async () => {
  const copied = [];
  const ui = setup({ navigator: { clipboard: { writeText: async (value) => copied.push(value) } } });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.publication.value, "LinkedIn caption\n\n#LinkedInTag");
  await ui.copyPost.callbacks.get("click")();
  ui.platformSelect.value = "threads";
  ui.platformSelect.callbacks.get("change")();
  assert.equal(ui.publication.value, `Threads text\n\n${url}`);
  assert.equal(ui.suggestedTopic.textContent, "Suggested Threads topic: ThreadTag");
  assert.equal(ui.copyPost.textContent, "Copy full post (Threads)");
  await ui.copyPost.callbacks.get("click")();
  await ui.atlasLink.callbacks.get("click")();
  assert.deepEqual(copied, ["LinkedIn caption\n\n#LinkedInTag", `Threads text\n\n${url}`, "https://www.data-science.lu/data-atlas/"]);
  assert.equal(ui.link.value, url);
});

test("copy and open uses each platform caption and reports clipboard or popup failures", async () => {
  const copied = [];
  const opened = [];
  const ui = setup({
    navigator: { clipboard: { writeText: async (value) => copied.push(value) } },
    openWindow: () => { const target = { location: {} }; opened.push(target); return target; },
  });
  ui.share.button.callbacks.get("click")();
  for (const name of ["LinkedIn", "Facebook"]) {
    await ui.actions.children.find((item) => item.textContent === `Copy text and open ${name}`)
      .callbacks.get("click")();
    assert.equal(opened.at(-1).location.href, ui[name.toLowerCase()].href);
    assert.equal(opened.at(-1).opener, null);
    assert.match(ui.status.textContent, /Paste/);
  }
  assert.deepEqual(copied, ["LinkedIn caption\n\n#LinkedInTag", "Facebook caption\n\n#FacebookTag"]);
  ui.window.open = () => null;
  await ui.actions.children.find((item) => item.textContent === "Copy text and open Facebook")
    .callbacks.get("click")();
  assert.match(ui.status.textContent, /blocked/);
  const blank = { location: {}, close() { this.closed = true; } };
  ui.window.open = () => blank;
  ui.window.navigator.clipboard.writeText = async () => { throw new Error("clipboard denied"); };
  const originalError = console.error;
  console.error = () => {};
  try {
    await ui.actions.children.find((item) => item.textContent === "Copy text and open LinkedIn")
      .callbacks.get("click")();
  } finally {
    console.error = originalError;
  }
  assert.equal(blank.closed, true);
  assert.equal(ui.fallback.value, "LinkedIn caption\n\n#LinkedInTag");
  assert.match(ui.status.textContent, /Could not copy/);
});

test("Reddit offers link and text posts and separate complete body and title copies", async () => {
  const copied = [];
  const ui = setup({ navigator: { clipboard: { writeText: async (value) => copied.push(value) } } });
  ui.share.button.callbacks.get("click")();
  assert.equal(params(ui.reddit).get("type"), "LINK");
  const textPost = ui.actions.children.find((item) => item.textContent === "Reddit text post");
  assert.equal(params(textPost).get("type"), "TEXT");
  assert.equal(params(textPost).get("title"), "Reddit title");
  assert.equal(params(textPost).get("text"), `Reddit body\n\n#RedditTag\n\n${url}`);
  for (const label of ["Copy title (Reddit)", "Copy Reddit body"]) {
    await ui.actions.children.find((item) => item.textContent === label).callbacks.get("click")();
  }
  assert.deepEqual(copied, ["Reddit title", `Reddit body\n\n#RedditTag\n\n${url}`]);
});

test("X uses the official weighted count for URLs, accented text and emoji", () => {
  const ui = setup();
  ui.share.button.callbacks.get("click")();
  const caption = ui.field("X", "Text");
  caption.value = `${"a".repeat(252)} é 👨‍👩‍👧‍👦`;
  caption.callbacks.get("input")();
  const expected = parseTweet(`${caption.value}\n\n#XTag\n\n${url}`).weightedLength;
  assert.equal(ui.counts.textContent, `${expected} / 280`);
  assert.equal(ui.x.attributes["aria-disabled"], expected > 280 ? "true" : undefined);
  caption.value = "a".repeat(249);
  caption.callbacks.get("input")();
  assert.equal(ui.counts.textContent, "281 / 280");
  assert.equal(ui.x.attributes["aria-disabled"], "true");
});

test("Bluesky shortens only the generated caption and preserves the full interactive URL", async () => {
  const custom = structuredClone(topic);
  custom.share.url += `?filters=${"a".repeat(190)}#view`;
  const copied = [];
  const ui = setup({ current: custom, navigator: { clipboard: { writeText: async (value) => copied.push(value) } } });
  ui.share.button.callbacks.get("click")();
  const caption = ui.field("Bluesky", "Text");
  caption.value = "A".repeat(160);
  caption.callbacks.get("input")();
  const message = params(ui.bluesky).get("text");
  assert.ok(message.endsWith(custom.share.url));
  assert.ok([...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(message)].length <= 300);
  assert.equal(caption.value, "A".repeat(160));
  assert.match(ui.status.textContent, /shortened/);
  assert.equal(ui.publication.value, message);
  await ui.copyPost.callbacks.get("click")();
  assert.deepEqual(copied, [message]);
  caption.value = `${"A".repeat(160)} #KeepThis`;
  caption.callbacks.get("input")();
  assert.equal(ui.bluesky.attributes["aria-disabled"], undefined);
  assert.match(params(ui.bluesky).get("text"), /#KeepThis #SkyTag …\n\n/);
  assert.equal(caption.value, `${"A".repeat(160)} #KeepThis`);
  caption.value = `#${"B".repeat(160)}`;
  caption.callbacks.get("input")();
  assert.equal(ui.bluesky.attributes["aria-disabled"], "true");
  assert.equal(caption.value, `#${"B".repeat(160)}`);
});

test("Bluesky never truncates an oversized URL", () => {
  const custom = structuredClone(topic);
  custom.share.url += `?filters=${"a".repeat(310)}`;
  const ui = setup({ current: custom });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.bluesky.attributes["aria-disabled"], "true");
  assert.equal(ui.link.value, custom.share.url);
  assert.match(ui.status.textContent, /complete link/);
});

test("sharing details start closed and show Pinterest and all destination fields", () => {
  const ui = setup();
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.details.open, false);
  assert.equal(ui.pin.children[0].href, "https://preview.example/data-atlas/png/data_cleaning_pinterest.png");
  assert.equal(ui.pin.children[0].children[0].alt, "Pinterest preview");
  assert.equal(ui.preview.children[0].children[0].alt, "Social preview");
  assert.equal(ui.editor.children.length, 12);
  assert.equal(ui.field("Pinterest", "Title").value, "Catalogue Pin title");
  assert.equal(ui.field("Pinterest", "Image URL").value, platforms.pinterest.media);
  const description = ui.field("Pinterest", "Description");
  description.value = "Updated description";
  description.callbacks.get("input")();
  assert.equal(params(ui.pinterest).get("description"), "Updated description");
  assert.equal(ui.pin.children[0].children[0].attributes["data-pin-description"], "Updated description");
  assert.equal(ui.pin.children[0].children[0].attributes["data-pin-url"], url);
  const subject = ui.field("Email", "Subject");
  subject.value = "Updated subject";
  subject.callbacks.get("input")();
  assert.equal(params(ui.email).get("subject"), "Updated subject");
  const media = ui.field("Pinterest", "Image URL");
  media.value = "https://example.com/pin.png";
  media.callbacks.get("input")();
  assert.equal(params(ui.pinterest).get("media"), media.value);
  assert.equal(ui.pin.children[0].children[0].src, media.value);
  assert.equal(ui.pin.children[0].children[0].attributes["data-pin-media"], media.value);
  ui.details.open = true;
  ui.share.close();
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.details.open, false);
});

test("Pinterest copy buttons use the edited fields and catalogue alt text", async () => {
  const copied = [];
  const ui = setup({ navigator: { clipboard: { writeText: async (value) => copied.push(value) } } });
  ui.share.button.callbacks.get("click")();
  const title = ui.field("Pinterest", "Title");
  title.value = "Edited title";
  title.callbacks.get("input")();
  const description = ui.field("Pinterest", "Description");
  description.value = "Edited description";
  description.callbacks.get("input")();
  const fieldset = ui.editor.children.find((group) => group.children[0].textContent === "Pinterest");
  const controls = fieldset.children.at(-1).children;
  assert.deepEqual(controls.map((button) => button.textContent), ["Copy title", "Copy description", "Copy alt text"]);
  for (const control of controls) await control.callbacks.get("click")();
  assert.deepEqual(copied, ["Edited title", "Edited description", "Pinterest preview"]);
});

test("Pinterest loads once with targeting consent and uses the edited values in pinOne", () => {
  const ui = setup({ cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}` });
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.doc.body.children.length, 1);
  assert.equal(ui.doc.body.children[0].src, "https://assets.pinterest.com/js/pinit.js");
  ui.share.button.callbacks.get("click")();
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.doc.body.children.length, 1);
  const description = ui.field("Pinterest", "Description");
  description.value = "Edited description";
  description.callbacks.get("input")();
  const media = ui.field("Pinterest", "Image URL");
  media.value = "https://example.com/edited.png";
  media.callbacks.get("input")();
  let received;
  ui.window.PinUtils = { pinOne: (options) => { received = options; } };
  const event = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  ui.pinterest.callbacks.get("click")(event);
  assert.deepEqual(received, { url, media: media.value, description: description.value, v: event });
  assert.equal(event.defaultPrevented, true);
  assert.equal(params(ui.pinterest).get("title"), "Catalogue Pin title");
  received = undefined;
  ui.pinterest.callbacks.get("click")({ button: 0, ctrlKey: true });
  assert.equal(received, undefined);
  ui.doc.cookie = `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: false }))}`;
  const declined = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  ui.pinterest.callbacks.get("click")(declined);
  assert.equal(received, undefined);
  assert.equal(declined.defaultPrevented, undefined);
});

test("Pinterest passes the catalogue description to pinOne as plain text", () => {
  const current = structuredClone(topic);
  current.pinterest.description = "A & B: 100% café\nSecond line";
  const ui = setup({ current, cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}` });
  let received;
  ui.window.PinUtils = { pinOne: (options) => { received = options; } };
  ui.share.button.callbacks.get("click")();
  ui.pinterest.callbacks.get("click")({ button: 0, preventDefault() {} });
  assert.equal(received.description, current.pinterest.description);
  assert.equal(received.media, current.pinterest.image_url);
  assert.equal(received.url, current.share.url);
});

test("Pinterest falls back to its existing link without consent or when the script is unavailable", () => {
  const ui = setup();
  let calls = 0;
  ui.window.PinUtils = { pinOne: () => { calls++; } };
  ui.share.button.callbacks.get("click")();
  const event = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  ui.pinterest.callbacks.get("click")(event);
  assert.equal(calls, 0);
  assert.equal(event.defaultPrevented, undefined);
  assert.equal(ui.doc.body.children.length, 0);
  assert.equal(params(ui.pinterest).get("url"), url);
  ui.doc.cookie = `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}`;
  delete ui.window.PinUtils;
  ui.pinterest.callbacks.get("click")(event);
  assert.equal(event.defaultPrevented, undefined);
  assert.equal(params(ui.pinterest).get("media"), platforms.pinterest.media);
});

test("Pinterest retains the link when the official API throws", () => {
  const ui = setup({ cookie: `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}` });
  ui.window.PinUtils = { pinOne: () => { throw new Error("blocked"); } };
  ui.share.button.callbacks.get("click")();
  const event = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  const logged = [];
  const originalError = console.error;
  console.error = (...args) => logged.push(args);
  try {
    ui.pinterest.callbacks.get("click")(event);
  } finally {
    console.error = originalError;
  }
  assert.equal(event.defaultPrevented, undefined);
  assert.equal(params(ui.pinterest).get("url"), url);
  assert.match(logged[0][0], /using the sharing link/);
});

test("current topic changes, missing metadata and manual copy are handled", async () => {
  const ui = setup();
  ui.share.button.callbacks.get("click")();
  const logged = [];
  const originalError = console.error;
  console.error = (...args) => logged.push(args);
  try {
    await ui.copy.callbacks.get("click")();
  } finally {
    console.error = originalError;
  }
  assert.match(logged[0][0], /Could not copy the Atlas topic link/);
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

test("standalone Atlas sharing preserves the current query and fragment", () => {
  const ui = setup();
  ui.window.location = { pathname: "/data-atlas/data_cleaning/", search: "?filter=example", hash: "#details" };
  ui.share.button.callbacks.get("click")();
  assert.equal(ui.link.value, `${url}?filter=example#details`);
  assert.equal(params(ui.x).get("url"), ui.link.value);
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
    children: [], dataset: {}, hidden: false, value: "", classList: { add() {} },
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
  const window = { location: { origin: "https://preview.example", pathname: "/fr/about.html", hash: "#biography" },
    navigator: {}, parseShareTweet: parseTweet };
  new Function("window", source)(window);
  const share = window.initSiteSharing({ doc, container, language: "fr" });
  share.button.click();
  const [social, , , , details] = container.children[0].children;
  const [, linkLabel, , preview, pin, , , , , , , editor] = details.children;
  const link = linkLabel.children[0];
  assert.equal(link.value, "https://www.data-science.lu/fr/about.html#biography");
  assert.equal(editor.children[0].children[2].children[0].value, "");
  assert.equal(new URL(social.children[0].href).searchParams.get("url"), link.value);
  assert.equal(new URL(social.children[0].href).searchParams.get("text"), null);
  assert.equal(preview.children[0].children[0].src, "https://preview.example/assets/profile_pic.png");
  assert.equal(pin.children[0].children[0].src, "https://preview.example/assets/profile_pic.png");
  assert.match(pin.children[1].textContent, /défaut/);
  assert.equal(new URL(social.children[5].href).searchParams.get("media"), "https://www.data-science.lu/assets/profile_pic.png");
  assert.equal(new URL(social.children[5].href).searchParams.get("description"), "À propos du site");
  assert.equal(details.open, false);
});

test("site sharing uses platform metadata and preserves query and fragment", () => {
  const container = { children: [], append(...children) { this.children.push(...children); } };
  const element = () => ({
    children: [], dataset: {}, hidden: false, value: "", classList: { add() {} },
    append(...children) { this.children.push(...children); }, replaceChildren(...children) { this.children = children; },
    setAttribute() {}, removeAttribute(name) { delete this[name]; },
    addEventListener(name, callback) { this[name] = callback; }, contains() { return false; },
  });
  const metadata = {
    'link[rel="canonical"]': { href: "https://www.data-science.lu/studies/luxembourg-population/" },
    'meta[property="og:title"]': { content: "Study" },
    'meta[name="share:caption"]': { content: "Fallback caption" },
    'meta[name="share:hashtags"]': { content: "Fallback One" },
    'meta[name="share:platforms"]': { content: JSON.stringify({ x: { text: "Study X", hashtags: ["Study"] } }) },
  };
  const doc = { createElement: element, addEventListener() {}, querySelector: (selector) => metadata[selector] };
  const window = { location: { origin: "https://preview.example", search: "?measure=density&place=0204", hash: "#local" },
    navigator: {}, parseShareTweet: parseTweet };
  new Function("window", source)(window);
  const share = window.initSiteSharing({ doc, container, language: "en" });
  share.button.click();
  const [social, , , , details] = container.children[0].children;
  assert.equal(new URL(social.children[3].href).searchParams.get("text"), "Study X\n\n#Study");
  assert.equal(new URL(social.children[3].href).searchParams.get("url"),
    "https://www.data-science.lu/studies/luxembourg-population/?measure=density&place=0204#local");
  assert.equal(details.children[7].children[0].value, "Fallback caption\n\n#Fallback #One");
});

test("site Pinterest metadata and copy controls work in all languages", async () => {
  for (const [language, labels] of Object.entries({
    en: ["Copy title", "Copy description", "Copy alt text"],
    fr: ["Copier le titre", "Copier la description", "Copier le texte alternatif"],
    de: ["Titel kopieren", "Beschreibung kopieren", "Alternativtext kopieren"],
  })) {
    const copied = [];
    const container = { children: [], append(...children) { this.children.push(...children); } };
    const element = () => ({
      children: [], attributes: {}, dataset: {}, hidden: false, value: "", classList: { add() {} },
      append(...children) { this.children.push(...children); }, replaceChildren(...children) { this.children = children; },
      setAttribute(name, value) { this.attributes[name] = value; }, removeAttribute(name) { delete this.attributes[name]; },
      addEventListener(name, callback) { this[name] = callback; }, contains() { return false; },
    });
    const metadata = {
      'link[rel="canonical"]': { href: "https://www.data-science.lu/demos/luxembourg-population.html" },
      'meta[property="og:title"]': { content: "Open Graph title" },
      'meta[property="og:description"]': { content: "Social caption" },
      'meta[name="share:hashtags"]': { content: "One Two" },
      'meta[name="share:pinterest-title"]': { content: "Pin title" },
      'meta[name="share:pinterest-description"]': { content: "Pin description" },
      'meta[name="share:pinterest-image"]': { content: "https://www.data-science.lu/data-atlas/png/pin.png" },
      'meta[name="share:pinterest-alt"]': { content: "Pin alt" },
    };
    const doc = { createElement: element, addEventListener() {}, querySelector: (selector) => metadata[selector] };
    const window = { location: { origin: "https://preview.example", hash: "" }, parseShareTweet: parseTweet,
      navigator: { clipboard: { writeText: async (value) => copied.push(value) } } };
    new Function("window", source)(window);
    const share = window.initSiteSharing({ doc, container, language });
    share.button.click();
    const [social, , , , details] = container.children[0].children;
    const pin = new URL(social.children[5].href).searchParams;
    assert.equal(pin.get("title"), "Pin title");
    assert.equal(pin.get("description"), "Pin description");
    assert.equal(pin.get("media"), metadata['meta[name="share:pinterest-image"]'].content);
    assert.equal(pin.get("url"), metadata['link[rel="canonical"]'].href);
    const fieldset = details.children[11].children.find((group) => group.children[0].textContent === "Pinterest");
    const controls = fieldset.children.at(-1).children;
    assert.deepEqual(controls.map((control) => control.textContent), labels);
    for (const control of controls) await control.click();
    assert.deepEqual(copied, ["Pin title", "Pin description", "Pin alt"]);
  }
});

test("site share control is independent of the language selector", () => {
  const controls = { children: [], append(item) { this.children.push(item); } };
  const navbar = { lang: "en", querySelector: (selector) => selector === "#navbarCollapse" ? controls : null };
  const doc = {
    body: { classList: { contains: () => false } },
    documentElement: { lang: "fr" },
    querySelector: (selector) => selector === "#quarto-header nav" ? navbar : null,
    createElement: () => ({ children: [], prepend(item) { this.children.unshift(item); } }),
  };
  const button = {};
  const window = { initSiteSharing: ({ container }) => { container.appended = true; return { button }; } };
  new Function("document", "window", siteSource)(doc, window);
  assert.equal(controls.children[0].className, "site-share-item");
  assert.equal(controls.children[0].children[0], button);
});

test("site share control uses the document language when the navbar has none", () => {
  const controls = { append() {} };
  const navbar = { lang: "", querySelector: () => controls };
  const doc = {
    body: { classList: { contains: () => false } }, documentElement: { lang: "de-DE" },
    querySelector: (selector) => selector === "#quarto-header nav" ? navbar : null,
    createElement: () => ({ prepend() {} }),
  };
  let language;
  const window = { initSiteSharing: (options) => { language = options.language; return { button: {} }; } };
  new Function("document", "window", siteSource)(doc, window);
  assert.equal(language, "de-DE");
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
