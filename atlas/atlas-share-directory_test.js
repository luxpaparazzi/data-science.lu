import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile("atlas/runtime/atlas-share-directory.js", "utf8");

test("directory filters combine, restore history and handle hashtag buttons", () => {
  const control = (options = []) => ({
    value: "", options: [{ value: "" }, ...options.map((value) => ({ value }))], callbacks: {},
    append(option) { this.options.push(option); },
    addEventListener(name, callback) { this.callbacks[name] = callback; },
    focus() { this.focused = true; },
  });
  const filters = {
    "share-filter-kind": control(["Data Atlas", "Other"]),
    "share-filter-language": control(["en", "fr", "de"]),
    "share-filter-category": control(), "share-filter-hashtag": control(),
    "share-filter-count": {}, "share-filter-clear": control(),
    "share-image-social": { ...control(), checked: true },
    "share-image-download": { ...control(), checked: false },
    "share-image-pinterest": { ...control(), checked: true },
  };
  const images = {
    social: [{ hidden: false }, { hidden: false }],
    download: [{ hidden: false }],
    pinterest: [{ hidden: false }],
  };
  const makeCard = (kind, language, category, tags) => {
    const buttons = tags.map((tag) => ({
      dataset: { shareHashtag: tag }, callbacks: {},
      addEventListener(name, callback) { this.callbacks[name] = callback; },
    }));
    return { dataset: { kind, language, category }, hidden: false,
      querySelectorAll: () => buttons, buttons };
  };
  const atlas = makeCard("Data Atlas", "en", "Statistics", ["Data", "Statistics"]);
  const other = makeCard("Other", "fr", "Site pages", ["Data"]);
  const cards = [atlas, other];
  const lists = cards.map((card) => ({ children: [card], previousElementSibling: {} }));
  const doc = {
    createElement: () => ({}), getElementById: (id) => filters[id],
    querySelectorAll: (selector) => ({
      ".share-directory-control": [], ".share-directory-card": cards,
      ".share-directory-list": lists, "[data-share-hashtag]": cards.flatMap((card) => card.buttons),
      '[data-share-image="social"]': images.social,
      '[data-share-image="download"]': images.download,
      '[data-share-image="pinterest"]': images.pinterest,
    })[selector],
  };
  const events = {};
  const win = { addEventListener(name, callback) { events[name] = callback; } };
  const location = { pathname: "/sharable-pages.html", search: "", hash: "" };
  const history = { pushState(_state, _title, url) { location.hash = url.includes("#") ? url.slice(url.indexOf("#")) : ""; } };
  new Function("document", "window", "location", "history", source)(doc, win, location, history);
  assert.equal(images.social[0].hidden, false);
  assert.equal(images.download[0].hidden, true);
  assert.equal(images.pinterest[0].hidden, false);
  filters["share-image-download"].checked = true;
  filters["share-image-download"].callbacks.change();
  filters["share-image-social"].checked = false;
  filters["share-image-social"].callbacks.change();
  assert.equal(images.download[0].hidden, false);
  assert.equal(images.social.every((image) => image.hidden), true);
  assert.equal(images.pinterest[0].hidden, false);
  assert.equal(filters["share-filter-count"].textContent, "2 of 2 pages");
  filters["share-filter-kind"].value = "Data Atlas";
  filters["share-filter-kind"].callbacks.change();
  atlas.buttons[1].callbacks.click();
  assert.equal(filters["share-filter-count"].textContent, "1 of 2 pages");
  assert.equal(other.hidden, true);
  assert.match(location.hash, /hashtag=Statistics/);
  filters["share-filter-language"].value = "fr";
  filters["share-filter-language"].callbacks.change();
  assert.equal(filters["share-filter-count"].textContent, "0 of 2 pages");
  location.hash = "#type=Other&language=fr&hashtag=Data";
  events.popstate();
  assert.equal(other.hidden, false);
  assert.equal(atlas.hidden, true);
  filters["share-filter-clear"].callbacks.click();
  assert.equal(filters["share-filter-count"].textContent, "2 of 2 pages");
  assert.equal(location.hash, "");
  assert.equal(images.download[0].hidden, false);
  assert.equal(images.social[0].hidden, true);
});
