import assert from "node:assert/strict";
import { realpathSync } from "node:fs";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { after, before, test as nodeTest } from "node:test";
import initSqlJs from "sql.js";
import { atlasExampleResultKey, atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { composeInteractions, loadInteractionFragments } from "./atlas-interactions-compose.js";
import { executeSql } from "./runtime/atlas-sql-runtime.js";
import {
  isTransientPreviewFailure, retryPreviewConnection, TransientPreviewError, waitForPreview,
} from "./preview-validation.js";
import { ensurePreviewServer, PREVIEW_HEALTH_PATH } from "./preview-server.mjs";
import { BROWSER_ENGINES, BROWSER_GROUPS, browserTestEngine, browserTestGroup, parseList } from "./validation-plan.js";
import { CONTENT_TYPES, editedLiveSources, loadLiveSources } from "./live-sources.mjs";
import { CATALOGUE_PATH, CATALOGUE_URL_PATH, readCatalogue } from "./catalogue.js";

const origin = "http://127.0.0.1:18765";
const browsers = new Map();
let playwright;

// ATLAS_TEST_GROUPS and ATLAS_BROWSERS select independent subsets; ATLAS_LIST_TESTS=1 only lists them.
const listOnly = process.env.ATLAS_LIST_TESTS === "1";
const selectedGroups = parseList(process.env.ATLAS_TEST_GROUPS);
const selectedEngines = parseList(process.env.ATLAS_BROWSERS) ?? BROWSER_ENGINES;
for (const value of selectedGroups ?? []) {
  if (!BROWSER_GROUPS.some(({ name }) => name === value)) throw new Error(`Unknown ATLAS_TEST_GROUPS entry: ${value}`);
}
for (const value of selectedEngines) {
  if (!BROWSER_ENGINES.includes(value)) throw new Error(`Unknown ATLAS_BROWSERS entry: ${value}`);
}
const selection = { registered: 0, omitted: 0 };

function test(name, ...rest) {
  const group = browserTestGroup(name);
  const engine = browserTestEngine(name);
  if (listOnly) {
    console.log(`${group}\t${engine}\t${name}`);
    return;
  }
  if ((selectedGroups && !selectedGroups.includes(group)) || !selectedEngines.includes(engine)) {
    selection.omitted += 1;
    return;
  }
  selection.registered += 1;
  nodeTest(`[${group}] ${name}`, ...rest);
}

let liveSources = null;
let setupPromise;

// Memoised so name-filtered runs, which may skip root hooks, still prepare the preview and Playwright.
function setup() {
  setupPromise ??= prepare();
  return setupPromise;
}

before(async () => {
  if (listOnly || !selection.registered) return;
  await setup();
});

async function prepare() {
  console.log(`Browser tests: ${selection.registered} selected, ${selection.omitted} not selected ` +
    `(groups: ${selectedGroups?.join(",") ?? "all"}; engines: ${selectedEngines.join(",")})`);
  if (process.env.ATLAS_LIVE_SOURCES === "1") {
    liveSources = (await loadLiveSources()).map;
    const edited = await editedLiveSources();
    console.log(`Live sources: ${liveSources.size} published files served from the repository` +
      `${edited.length ? `; edited since the render: ${edited.join(", ")}` : ""}`);
  }
  await ensurePreviewServer({ log: (message) => console.log(message) });
  try {
    playwright = await import("playwright");
  } catch (error) {
    throw new Error("Browser tests require the project dependencies. Run npm install once.", { cause: error });
  }
  console.log(`Waiting for the static preview at ${origin}...`);
  await waitForPreview(origin);
  const health = await fetch(`${origin}${PREVIEW_HEALTH_PATH}`, { cache: "no-store" });
  assert.equal(health.status, 200, "The preview must expose its health endpoint");
  const preview = await health.json();
  assert.equal(preview.root, realpathSync(resolve("_site")), "The preview must serve the current _site directory");
  let response;
  try {
    response = await fetch(`${origin}/data-atlas/python-overview/`, { cache: "no-store" });
  } catch (error) {
    throw new Error(`The static preview at ${origin}/ did not serve the rendered site.`, { cause: error });
  }
  assert.equal(response.status, 200, "The preview must serve the Python topic");
  const published = await response.text();
  const built = await readFile("_site/data-atlas/python-overview/index.html", "utf8");
  assert.equal(published, built, "The preview is not serving the current _site build");
  const homeResponse = await fetch(`${origin}/`, { cache: "no-store" });
  assert.equal(homeResponse.status, 200, "The preview must serve the homepage");
  const home = await homeResponse.text();
  const moduleSources = [...home.matchAll(/<script\b[^>]*\btype=["']module["'][^>]*>/gi)]
    .map(([tag]) => tag.match(/\bsrc=["']([^"']+)["']/i)?.[1])
    .filter(Boolean);
  const localModule = moduleSources
    .map((source) => new URL(source, `${origin}/`))
    .find((url) => url.origin === origin);
  assert.ok(localModule, "The rendered homepage must reference a local JavaScript module");
  const moduleResponse = await fetch(localModule, { cache: "no-store" });
  assert.equal(moduleResponse.status, 200, `${localModule.pathname} must load`);
  assert.match(moduleResponse.headers.get("content-type") ?? "", /(?:java|ecma)script/i);
  assert.doesNotMatch((await moduleResponse.text()).trimStart(), /^(?:<!doctype html|<html\b)/i);
}

// Browsers launch on first use so a single-engine or single-group run starts only what it needs.
async function browserFor(name) {
  if (!selectedEngines.includes(name)) throw new Error(`${name} is not selected by ATLAS_BROWSERS`);
  await setup();
  if (!browsers.has(name)) {
    browsers.set(name, playwright[name].launch({ headless: true }).catch((error) => {
      throw new Error(`Browser tests require Playwright ${name}. Run npx playwright install --only-shell chromium firefox once.`, { cause: error });
    }));
  }
  return browsers.get(name);
}

after(async () => {
  for (const browser of browsers.values()) await (await browser.catch(() => null))?.close();
});

for (const name of ["chromium", "firefox"]) {
  test(`${name}: browser lab split controls use the shared stylesheet under CSP`, async () => {
    await withPage(name, { width: 1100, height: 900 }, async (page) => {
      await open(page, "/data-atlas/javascript_visualisation/");
      const panel = page.locator('details.atlasBenchmark[data-viewer$="/browser-labs/calculation.html"]');
      await panel.locator("summary").click();
      const gate = panel.getByRole("button", { name: /Load full demo/ });
      if (await gate.count()) await gate.click();
      const lab = panel.frameLocator("iframe");
      const grip = lab.locator(".atlasSplit .splitGrip");
      await grip.waitFor({ state: "visible" });
      assert.equal(await lab.locator('link[data-split-css]').getAttribute("href"), "/assets/split-view.css");
      const before = await grip.getAttribute("aria-valuenow");
      await grip.focus();
      await grip.press("ArrowRight");
      assert.notEqual(await grip.getAttribute("aria-valuenow"), before);
      assert.equal(await grip.evaluate((element) => getComputedStyle(element).touchAction), "none");
    });
  });
}

// Firefox logs a console error when navigation aborts a pending third-party web-font download.
// That abort is caused by the test leaving the page, not by the site, so only that exact case is ignored.
function isNavigationAbortedFont(message, failedRequests) {
  const source = message.match(/downloadable font: download failed .*source: (\S+?)"/)?.[1];
  if (!source || new URL(source).origin === origin) return false;
  return failedRequests.some((request) => request.url === source && request.error === "NS_BINDING_ABORTED");
}

async function withPage(name, viewport, run) {
  return await retryPreviewConnection(async () => {
    const context = await (await browserFor(name)).newContext({ viewport });
    if (liveSources) {
      await context.route((url) => url.origin === origin && liveSources.has(url.pathname), (route) => {
        const path = liveSources.get(new URL(route.request().url()).pathname);
        return route.fulfill({ path, contentType: CONTENT_TYPES[extname(path).toLowerCase()] });
      });
    }
    const page = await context.newPage();
    const pageErrors = [], consoleErrors = [], failedRequests = [];
    page.on("requestfailed", (request) => failedRequests.push({
      url: request.url(), error: request.failure()?.errorText,
    }));
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(`${page.url()}: ${message.text()}`);
    });
    let failure;
    try {
      try {
        await run(page);
      } catch (error) {
        failure = error;
      }
      const errors = [...pageErrors, ...consoleErrors.filter((message) => !isNavigationAbortedFont(message, failedRequests))];
      if (failure || errors.length) {
        const diagnostics = `${name} test failure:\n${failure?.stack || failure || "(console errors)"}\n` +
          `Page errors:\n${errors.join("\n")}\nFailed requests:\n${
          failedRequests.map((request) => `${request.url}: ${request.error}`).join("\n")}`;
        console.error(diagnostics);
        if (isTransientPreviewFailure({
          error: failure, requests: failedRequests, pageErrors, consoleErrors, origin,
        })) {
          throw new TransientPreviewError(diagnostics, { cause: failure });
        }
        if (failure) throw failure;
        assert.deepEqual(errors, [], `JavaScript errors in ${name}`);
      }
    } finally {
      await context.close();
    }
  });
}

// In-flight requests per page, reported when a navigation cannot reach network idle.
const pendingRequests = new WeakMap();
function trackRequests(page) {
  if (pendingRequests.has(page)) return pendingRequests.get(page);
  const pending = new Set();
  pendingRequests.set(page, pending);
  // Child-frame documents (for example the topic SVG in <object>) never emit "requestfinished" in
  // Chromium; their own subresources are still tracked.
  const tracked = (request) => {
    try {
      return request.resourceType() !== "document" || request.frame() === page.mainFrame();
    } catch {
      return true;
    }
  };
  page.on("request", (request) => { if (tracked(request)) pending.add(request); });
  page.on("requestfinished", (request) => pending.delete(request));
  page.on("requestfailed", (request) => pending.delete(request));
  return pending;
}

// Chromium's per-frame "networkidle" event can stay unfired after late iframes even when no
// request is in flight, so settle on the tracked requests: quiet for 500 ms within 30 s.
async function settleNetwork(page, next) {
  const pending = trackRequests(page);
  if (page.url() === "about:blank") return;
  const deadline = Date.now() + 30000;
  let quietSince = pending.size ? 0 : Date.now();
  while (!quietSince || Date.now() - quietSince < 500) {
    if (Date.now() > deadline) {
      throw new Error(`${page.url()} did not reach network idle before opening ${next}; pending: ` +
        JSON.stringify([...pending].map((request) => `${request.method()} ${request.url()}`)));
    }
    await new Promise((done) => setTimeout(done, 50));
    if (pending.size) quietSince = 0;
    else if (!quietSince) quietSince = Date.now();
  }
}

async function open(page, path) {
  await settleNetwork(page, path);
  const previous = new URL(page.url());
  const destination = new URL(path, origin);
  const response = await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
  if (response) assert.equal(response.status(), 200, `${path} must return HTTP 200`);
  else assert.equal(`${previous.origin}${previous.pathname}${previous.search}`,
    `${destination.origin}${destination.pathname}${destination.search}`, `${path} must be a same-document navigation`);
  await page.waitForFunction(() => document.querySelector("#position")?.textContent.includes("/"));
}

async function waitForSidebarL1AtTop(page, id) {
  try {
    await page.waitForFunction((id) => {
      const tree = document.querySelector("#tree");
      const active = tree.querySelector('[aria-current="page"]');
      if (!active) return false;
      let branch = active;
      while (branch.parentElement !== tree) branch = branch.parentElement;
      let heading = branch.previousElementSibling;
      while (heading && !heading.classList.contains("atlas-tree-group")) heading = heading.previousElementSibling;
      return active.dataset.navId === id && heading?.getAttribute("role") === "heading" &&
        heading.getAttribute("aria-level") === "1" &&
        Math.abs(heading.getBoundingClientRect().top - tree.getBoundingClientRect().top) <= 2 &&
        active.getBoundingClientRect().top > heading.getBoundingClientRect().top + 2;
    }, id);
  } catch (error) {
    const state = await page.locator("#tree").evaluate((tree) => {
      const active = tree.querySelector('[aria-current="page"]');
      let branch = active;
      while (branch && branch.parentElement !== tree) branch = branch.parentElement;
      let heading = branch?.previousElementSibling;
      while (heading && !heading.classList.contains("atlas-tree-group")) heading = heading.previousElementSibling;
      return { active: active?.dataset.navId, heading: heading?.innerText, scrollTop: tree.scrollTop,
        headingTop: heading?.getBoundingClientRect().top - tree.getBoundingClientRect().top,
        activeTop: active?.getBoundingClientRect().top - tree.getBoundingClientRect().top };
    });
    throw new Error(`Sidebar alignment failed for ${id}: ${JSON.stringify(state)}`, { cause: error });
  }
}

async function graphic(page, topic, layout, path) {
  await page.locator(`[data-atlas-topic="${topic}"] > figure object.atlas`).waitFor({ state: "visible" });
  await page.waitForFunction(({ topic, layout, path }) => {
    const pane = document.querySelector("#content");
    const object = document.querySelector(`[data-atlas-topic="${topic}"] > figure object.atlas`);
    const svg = object?.contentDocument?.documentElement;
    const box = object?.getBoundingClientRect();
    return pane?.dataset.layout === layout && object?.dataset.file.endsWith(path) &&
      svg?.localName === "svg" && svg.querySelector("path,rect,text,image,polygon,circle,ellipse,line,polyline") &&
      box?.width > 0 && box?.height > 0 && getComputedStyle(object).visibility === "visible";
  }, { topic, layout, path }, { timeout: 15000 });
}

test("the legacy Atlas reader opens the integrated Atlas with its bookmark", async () => {
  await withPage("chromium", { width: 1100, height: 900 }, async (page) => {
    await page.goto(`${origin}/assets/data_atlas/index.html?source=bookmark#data_fundamentals`);
    await page.waitForURL(`${origin}/data-atlas/data_fundamentals/?source=bookmark#data_fundamentals`);
    await page.locator('[data-atlas-topic="data_fundamentals"]').waitFor({ state: "visible" });
  });
});

test("catalogue anchor redirects move only their fragment on direct topic entry and client navigation", async () => {
  const catalog = await readCatalogue();
  const moves = Object.entries(catalog.anchor_redirects ?? {});
  assert.ok(moves.length, "The catalogue declares no anchor_redirects to verify");
  await withPage("chromium", { width: 1100, height: 900 }, async (page) => {
    for (const [source, destination] of moves) {
      const [sourceTopic, sourceHash] = source.split("/");
      const [targetTopic, targetHash] = destination.split("/");
      await page.goto(`${origin}/data-atlas/${sourceTopic}/?source=redirect${sourceHash}`);
      await page.waitForURL(`${origin}/data-atlas/${targetTopic}/?source=redirect${targetHash}`);
      await page.locator(`[data-atlas-topic="${targetTopic}"] ${targetHash}`).waitFor({ state: "attached" });

      await open(page, `/data-atlas/${sourceTopic}/`);
      assert.equal(new URL(page.url()).pathname, `/data-atlas/${sourceTopic}/`, `${sourceTopic} itself must not redirect`);
      await page.evaluate((hash) => { location.hash = hash; }, sourceHash);
      await page.waitForURL(`${origin}/data-atlas/${targetTopic}/${targetHash}`);
    }
  });
});

test("nested SQLite examples execute against their declared databases", async () => {
  const catalog = await readCatalogue();
  const examples = atlasPages(catalog).flatMap((topic) =>
    (topic.examples || []).filter((example) =>
      example.language === "SQL" && example.dialect === "SQLite" &&
      example.browser_runnable !== false && /^sample_data\/[^/]+\//.test(example.database))
      .map((example) => ({ topic, example })));
  assert.ok(examples.length, "The catalogue must contain nested SQLite examples");
  const SQL = await initSqlJs();
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    for (const { topic, example } of examples) {
      const database = await readFile(`assets/data_atlas/${example.database}`);
      const expected = executeSql(SQL, example.setup || "", example.code, database);
      assert.equal(expected.error, undefined, example.id);
      await open(page, `${topic.share.url_path}#${example.example_anchor}`);
      const snippet = page.locator(`#${example.example_anchor}`);
      await snippet.evaluate((element) => {
        for (let parent = element.parentElement; parent; parent = parent.parentElement) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
        }
      });
      const run = snippet.getByRole("button", { name: /^Run SQLite example:/ });
      await run.click();
      await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 30000 });
      assert.match(await snippet.locator(".atlas-run-notice").innerText(), /Execution complete/);
      const output = snippet.locator(".atlas-example-output");
      await output.locator("table").first().waitFor({ state: "visible", timeout: 30000 });
      const actual = await output.locator("table").evaluateAll((tables) =>
        tables.map((table) => [...table.querySelectorAll("tbody tr")].map((row) =>
          [...row.querySelectorAll("td")].map((cell) => cell.textContent))));
      const expectedRows = expected.tables.map((table) => table.values.map((row) =>
        row.map((value) => value === null ? "NULL"
          : typeof value === "number" ? String(Number(value.toPrecision(8))) : String(value))));
      assert.deepEqual(actual, expectedRows, example.id);
    }
  });
});

for (const name of ["chromium", "firefox"]) {
  test(`${name}: catalogue explorers initialize on their topic pages`, async () => {
    const catalog = await readCatalogue();
    const topics = atlasPages(catalog).map((topic) => ({
      topic,
      kinds: [topic.explorer, ...(topic.implementation_sections || []).map((section) => section.explorer)]
        .filter(Boolean).map((explorer) => explorer.kind),
    })).filter(({ kinds }) => kinds.length);
    assert.ok(topics.length, "The catalogue must contain explorers");
    await withPage(name, { width: 1100, height: 900 }, async (page) => {
      for (const { topic, kinds } of topics) {
        await open(page, topic.share.url_path);
        for (const kind of kinds) {
          const explorer = page.locator(`atlas-explorer[data-kind="${kind}"]`).first();
          await explorer.waitFor({ state: "attached" });
          await explorer.evaluate((element) => {
            if (!element.shadowRoot?.querySelector("article")) {
              throw new Error(`Explorer ${element.dataset.kind} did not initialize`);
            }
          });
        }
      }
    });
  });

  test(`${name}: wearable explorers preserve chart interaction and CSS colours`, async () => {
    await withPage(name, { width: 1100, height: 900 }, async (page) => {
      await open(page, "/data-atlas/wearables_fitness_data/");
      const storage = page.locator('atlas-explorer[data-kind="wearable_storage"]');
      const benchmark = page.locator('atlas-explorer[data-kind="wearable_benchmarks"]');
      for (const explorer of [storage, benchmark]) {
        await explorer.evaluate((element) => {
          for (let parent = element.parentElement; parent; parent = parent.parentElement) {
            if (parent instanceof HTMLDetailsElement) parent.open = true;
          }
        });
        await explorer.locator(".wearBar i").first().waitFor({ state: "visible" });
      }
      const bars = async (explorer) => explorer.locator(".wearBar").evaluateAll((rows) =>
        rows.map((row) => ({
          label: row.querySelector("span").textContent,
          color: getComputedStyle(row.querySelector("i")).backgroundColor,
          inline: row.querySelector("i").style.background,
        })));
      const storageBars = await bars(storage);
      assert.ok(storageBars.some((row) => row.label === "Hybrid" && row.color === "rgb(8, 117, 108)"));
      assert.ok(storageBars.filter((row) => row.label !== "Hybrid").every((row) => row.color === "rgb(18, 105, 153)"));
      assert.ok(storageBars.every((row) => !row.inline));
      const timingBars = await bars(benchmark);
      assert.ok(timingBars.slice(0, 3).every((row) => row.color === "rgb(18, 105, 153)"));
      assert.ok(timingBars.slice(3).every((row) => row.color === "rgb(8, 117, 108)"));
      await benchmark.locator("select").first().selectOption({ index: 0 });
      assert.ok((await bars(benchmark)).every((row) => row.color === "rgb(18, 105, 153)"));
      await benchmark.getByRole("button", { name: "Reset" }).click();
      assert.equal(await benchmark.locator("select").first().evaluate((select) => select.selectedIndex), 1);
    });
  });
}

test("Pinterest images load only when requested", async () => {
  const catalog = await readCatalogue();
  const nextTopic = catalog.reading_order[catalog.reading_order.indexOf("python-overview") + 1];
  assert.ok(nextTopic, "Python overview must have a following catalogue topic");
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    const requests = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.endsWith("_pinterest.png")) requests.push(request.url());
    });
    await open(page, "/data-atlas/python-overview/");
    await page.waitForLoadState("networkidle");
    await page.locator("#content").evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await page.setViewportSize({ width: 600, height: 900 });
    await page.locator("#next").click();
    await page.waitForURL(`**/data-atlas/${nextTopic}/**`);
    await page.waitForLoadState("networkidle");
    assert.deepEqual(requests, [], "Pinterest images must not load before an explicit action");
    await page.locator("#atlas-share-toggle").click();
    const details = page.locator("#atlas-share-panel details.atlas-share-details");
    const image = details.locator("[data-atlas-pinterest-source]");
    const path = await image.getAttribute("href");
    assert.ok(path?.endsWith("_pinterest.png"));
    const imagePath = new URL(path, page.url()).pathname;
    assert.equal(await image.getAttribute("data-no-prefetch"), "");
    assert.deepEqual(requests, [], "Opening the Share menu must not fetch the Pinterest image");
    const [previewResponse] = await Promise.all([
      page.waitForResponse((response) => new URL(response.url()).pathname === imagePath),
      details.locator(":scope > summary").click(),
    ]);
    assert.equal(previewResponse.status(), 200);
    const [response] = await Promise.all([
      page.waitForResponse((response) => new URL(response.url()).pathname === imagePath),
      image.click(),
    ]);
    assert.equal(response.status(), 200);
  });
});

test("the Atlas plot gallery opens without fetching the raw catalogue", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    const catalog = await readCatalogue();
    const topic = atlasPages(catalog).find((entry) => entry.plot_gallery?.role === "gallery");
    assert.ok(topic?.plot_gallery?.anchor, "The catalogue must identify its plot gallery");
    const requests = [];
    page.on("request", (request) => requests.push(new URL(request.url()).pathname));
    await open(page, `/data-atlas/${topic.id}/#${topic.plot_gallery.anchor}`);
    await page.locator("atlas-plot-gallery").locator("#results button.open").first()
      .waitFor({ state: "visible", timeout: 30000 });
    assert.ok(!requests.includes(CATALOGUE_URL_PATH),
      "The direct Atlas gallery must use the generated site data");
  });
});

test("Git lab opens on demand and is removed when closed", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await open(page, "/data-atlas/git_fundamentals/#code-lu-git-fundamentals-1");
    const snippet = page.locator("#code-lu-git-fundamentals-1");
    const lab = snippet.locator("details.atlasBrowserEmbed");
    await lab.waitFor({ state: "attached" });
    assert.match(await snippet.locator(".atlas-example-output").innerText(), /Population change/);
    assert.equal(await lab.locator("iframe").count(), 0);
    const link = lab.locator("a");
    assert.equal(await link.getAttribute("href"), "/sample_data/git-lab/index.html#lu-git-fundamentals-1");
    await lab.locator("summary").click();
    const frame = lab.locator("iframe");
    await frame.waitFor({ state: "visible" });
    assert.match(await frame.getAttribute("title"), /interactive example/);
    assert.equal(await frame.getAttribute("src"), `${origin}/sample_data/git-lab/index.html#lu-git-fundamentals-1`);
    await lab.locator("summary").click();
    await frame.waitFor({ state: "detached" });
  });
});

test("restricted Git examples execute their editable catalogue commands", { timeout: 180000 }, async () => {
  const catalog = await readCatalogue();
  const examples = atlasPages(catalog).flatMap((topic) =>
    (topic.examples || []).filter((example) => example.runner === "isomorphic-git")
      .map((example) => ({ topic, example })));
  assert.ok(examples.length, "The catalogue supplies no isomorphic-git examples");
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    for (const { topic, example } of examples) {
      await open(page, `/data-atlas/${topic.id}/#${example.example_anchor}`);
      const snippet = page.locator(`#${example.example_anchor}`);
      const editor = snippet.locator("textarea.atlas-code-editor");
      await editor.waitFor({ state: "visible" });
      assert.equal(await editor.inputValue(), example.git_lab.commands);
      const output = snippet.locator(".atlas-example-output > div[role=status]");
      assert.equal(await output.innerText(), example.saved_text);
      if (example.git_lab.transfer === "simulated") {
        assert.match(await snippet.innerText(), /Remote operations are simulated/);
      }
      const run = snippet.getByRole("button", { name: /^Run Git commands:/ });
      await run.click();
      await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 30000 });
      assert.equal(await output.innerText(), example.git_lab.output.filter(Boolean).join("\n"), example.id);
    }
    const example = examples[0].example;
    await open(page, `/data-atlas/${examples[0].topic.id}/#${example.example_anchor}`);
    const snippet = page.locator(`#${example.example_anchor}`);
    const editor = snippet.locator("textarea.atlas-code-editor");
    const output = snippet.locator(".atlas-example-output > div[role=status]");
    await editor.fill("git unsupported-command");
    const run = snippet.getByRole("button", { name: /^Run Git commands:/ });
    await run.click();
    await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 30000 });
    assert.match(await snippet.locator(".atlas-example-output").innerText(), /instruction rejected.*git unsupported-command/i);
    assert.equal(await output.innerText(), example.saved_text);
    await snippet.getByRole("button", { name: "Reset example" }).click();
    assert.equal(await editor.inputValue(), example.git_lab.commands);

    const remote = examples.find((entry) => entry.example.git_lab.number === 12);
    assert.ok(remote);
    await open(page, `/data-atlas/${remote.topic.id}/#${remote.example.example_anchor}`);
    const remoteSnippet = page.locator(`#${remote.example.example_anchor}`);
    await remoteSnippet.locator("textarea.atlas-code-editor").fill(
      'echo "Local change" > notes.txt\ngit add notes.txt\ngit commit -m "Local"\ngit fetch origin\ngit merge --ff-only origin/main',
    );
    const remoteRun = remoteSnippet.getByRole("button", { name: /^Run Git commands:/ });
    await remoteRun.click();
    await page.waitForFunction((button) => !button.disabled, await remoteRun.elementHandle(), { timeout: 30000 });
    assert.match(await remoteSnippet.locator(".atlas-example-output").innerText(), /Fast-forward refused/);
  });
});

test("SQLite download hints follow worker readiness and preserve the saved result", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    const requests = [];
    page.on("request", (request) => requests.push(new URL(request.url()).pathname));
    await open(page, "/data-atlas/sql_basics/#code-lu-sql-basics-1");
    const snippet = page.locator("#code-lu-sql-basics-1");
    const run = snippet.getByRole("button", { name: /^Run SQLite example:/ });
    const info = snippet.getByRole("button", { name: "Example information" });
    await info.click();
    assert.match(await snippet.getByRole("tooltip").innerText(), /SQLite.*MB/);
    assert.ok(!requests.some((path) => path.endsWith("/sql-wasm.wasm")));
    const saved = await snippet.locator(".atlas-example-output table").innerText();
    await snippet.locator("textarea.atlas-code-editor").fill("SELECT missing_column FROM no_such_table;");
    await run.click();
    await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 30000 });
    assert.match(await snippet.locator(".atlas-run-notice").innerText(), /no such table/i);
    assert.equal(await snippet.locator(".atlas-example-output table").innerText(), saved);
    assert.ok(await info.isVisible());
    assert.equal(await snippet.locator(".atlas-run-hint").getAttribute("data-pending"), null);
    await snippet.getByRole("button", { name: "Reset example" }).click();
  });
});

test("global footer retains preferences and sharing without the Atlas directory link", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    for (const path of ["/", "/fr/", "/de/"]) {
      const response = await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200, `${path} must return HTTP 200`);
      const footer = page.locator("footer.footer");
      assert.equal(await footer.locator('a[href*="atlas-topics.html"]').count(), 0, path);
      assert.equal(await footer.locator("#open_preferences_center").count(), 1, path);
      assert.equal(await footer.locator('a[href$="/sharable-pages.html"]').count(), 1, path);
      assert.equal(await footer.locator(".nav-footer-center > p:empty").count(), 0, path);
    }
    const response = await page.goto(`${origin}/atlas-topics.html`, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200, "The Atlas topic directory must remain available");
  });
});

test("Atlas sidebar shows the supplied release after client navigation and resizing", async () => {
  const { atlas_version: version } = await readCatalogue();
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await open(page, "/data-atlas/data_disciplines/");
    const row = page.locator(".atlas-directory-link");
    const indicator = row.locator(".atlas-version");
    const directoryLink = row.locator("a");
    assert.equal(await directoryLink.count(), 1);
    assert.equal(new URL(await directoryLink.getAttribute("href"), origin).pathname, "/atlas-topics.html");
    if (version === undefined) {
      assert.equal(await indicator.count(), 0);
      return;
    }
    assert.equal(await indicator.getAttribute("title"), `Data Atlas version ${version}`);
    assert.equal(await indicator.locator('[aria-hidden="true"]').innerText(), `v${version}`);
    assert.equal(await indicator.locator(".visually-hidden").textContent(), `Data Atlas version ${version}`);
    const consent = page.locator("#termsfeed-com---nb");
    if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
    await page.locator('#tree a[data-nav-id="bi_overview"]').click();
    await page.waitForURL(/\/data-atlas\/bi_overview\/?$/);
    await page.setViewportSize({ width: 390, height: 700 });
    await page.locator("#menu").click();
    const dimensions = await row.evaluate((element) => ({
      width: element.clientWidth,
      contentWidth: element.scrollWidth,
    }));
    assert.ok(dimensions.contentWidth <= dimensions.width, "Release row must fit on a narrow screen");
    assert.equal(await indicator.locator('[aria-hidden="true"]').innerText(), `v${version}`);
  });
});

test("the homepage stays in place when an advertisement fills or collapses", async () => {
  const desktop = { width: 1904, height: 818 };
  await withPage("chromium", desktop, async (page) => {
    await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
    const enablePlacement = async () => {
      await page.evaluate(() => {
        document.cookie = `cookie_consent_level=${encodeURIComponent(JSON.stringify({ targeting: true }))}; path=/`;
      });
      await page.addScriptTag({ url: "/assets/adsense-placement.js" });
    };
    const ad = page.locator("body > .adsense-placement");
    await enablePlacement();
    assert.equal(await ad.count(), 0, "Loopback must not request a homepage ad slot");
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
      "A wide, short preview must not scroll to reach an empty ad slot");

    const adTestOrigin = "http://homepage.test";
    await page.route(`${adTestOrigin}/**`, async (route) => {
      const { pathname, search } = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: `${origin}${pathname}${search}` }) });
    });
    await page.goto(adTestOrigin, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.fonts.ready);
    const header = page.locator("#quarto-header");
    const home = page.locator(".navy-home");
    assert.equal(await header.evaluate((element) => getComputedStyle(element).position), "sticky");
    assert.ok(Math.abs((await header.boundingBox()).height - (await home.boundingBox()).y) <= 1,
      "The header occupies space exactly once");
    const tools = page.locator(".navy-tools");
    const before = await tools.boundingBox();
    await enablePlacement();
    const footer = page.locator("body > footer.footer");
    await ad.locator("ins").evaluate((element) => {
      element.style.height = "280px";
      element.dataset.adStatus = "filled";
    });
    await page.waitForFunction(() => parseFloat(document.body.style.getPropertyValue("--home-ad-space")) >= 280);
    assert.ok(Math.abs((await tools.boundingBox()).y - before.y) <= 1,
      "A late ad must not pull the homepage sections upward");
    for (const viewport of [desktop, { width: 390, height: 900 }]) {
      await page.setViewportSize(viewport);
      const bounds = await ad.evaluate((element) => ({
        adBottom: element.getBoundingClientRect().bottom,
        footerTop: document.querySelector("body > footer.footer").getBoundingClientRect().top,
      }));
      assert.ok(bounds.adBottom <= bounds.footerTop, `The footer must follow the ad at ${viewport.width}px`);
      assert.equal(await footer.locator("#open_preferences_center").count(), 1);
      assert.equal(await footer.locator('a[href$="/sharable-pages.html"]').count(), 1);
    }
    await page.setViewportSize(desktop);
    await ad.locator("ins").evaluate((element) => { element.dataset.adStatus = "unfilled"; });
    await page.waitForFunction(() => document.body.style.getPropertyValue("--home-ad-space") === "0px");
    const after = await tools.boundingBox();
    assert.ok(Math.abs(after.y - before.y) <= 1, "An unfilled ad must not redistribute homepage spacing");
    assert.ok(Math.abs((await footer.boundingBox()).y - (after.y + after.height)) <= 1,
      "An unfilled ad must not leave space between Tools and the footer");
  });
});

for (const name of ["chromium", "firefox"]) {
  test(`${name}: About and Blog keep their responsive content and filters`, async () => {
    for (const width of [390, 1280]) {
      await withPage(name, { width, height: 900 }, async (page) => {
        await page.goto(`${origin}/about.html`, { waitUntil: "domcontentloaded" });
        const consent = page.locator("#termsfeed-com---nb");
        if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
        const sections = await page.locator(".about-page > .about-section").evaluateAll((items) =>
          items.slice(0, 2).map((item) => item.getBoundingClientRect().toJSON()));
        assert.equal(sections.length, 2);
        assert.equal(Math.abs(sections[0].top - sections[1].top) < 2, width > 720,
          `About sections should ${width > 720 ? "share a row" : "stack"}`);

        await page.evaluate(() => document.fonts.ready);
        await page.goto(`${origin}/blog.html`, { waitUntil: "domcontentloaded" });
        await page.locator(".blog-active-filters").waitFor({ state: "attached" });
        const category = page.locator("#listing-data-blog .blog-post .blog-meta [data-blog-filter]").first();
        const value = await category.getAttribute("data-value");
        await category.click();
        assert.equal(new URL(page.url()).hash, `#category=${encodeURIComponent(value)}`);
        assert.ok(await page.locator(".blog-active-filters button").isVisible());
      });
    }
  });

  test(`${name}: blog categories use the document scroll when they do not fit`, async () => {
    await withPage(name, { width: 1280, height: 600 }, async (page) => {
      await page.goto(`${origin}/blog.html`, { waitUntil: "domcontentloaded" });
      const sidebar = page.locator("#quarto-margin-sidebar");
      await page.waitForFunction(() => document.querySelector("#quarto-margin-sidebar")?.classList.contains("blog-categories-flow"));
      assert.deepEqual(await sidebar.evaluate((element) => ({
        position: getComputedStyle(element).position,
        overflow: getComputedStyle(element).overflowY,
      })), { position: "static", overflow: "visible" });
      await page.setViewportSize({ width: 1280, height: 1400 });
      await page.waitForFunction(() => !document.querySelector("#quarto-margin-sidebar")?.classList.contains("blog-categories-flow"));
      assert.equal(await sidebar.evaluate((element) => getComputedStyle(element).position), "sticky");
      await page.locator(".blog-category-search").fill("statistics");
      assert.ok(await page.locator(".quarto-listing-category .category:not([hidden])").count() > 0);
    });
  });

  test(`${name}: compact header keeps its controls beside the logo`, async () => {
    await withPage(name, { width: 740, height: 600 }, async (page) => {
      for (const path of ["/", "/fr/", "/de/", "/demos/", "/data-atlas/python-overview/"]) {
        const response = await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
        assert.equal(response.status(), 200);
        const consent = page.locator("#termsfeed-com---nb");
        if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
        for (const width of [320, 390, 740, 761, 992]) {
          await page.setViewportSize({ width, height: 600 });
          const layout = await page.evaluate(() => {
            const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
            const language = document.querySelector("#quarto-header .language-selector");
            const nav = [...document.querySelectorAll("#quarto-header .navbar-nav.me-auto > .nav-item")];
            return {
              logo: rect("#quarto-header .navbar-logo").toJSON(),
              language: language.getBoundingClientRect().toJSON(),
              languageVisible: getComputedStyle(language).display !== "none",
              share: rect("#quarto-header .site-share-item").toJSON(),
              search: rect("#quarto-header #quarto-search").toJSON(),
              navTops: nav.map((item) => Math.round(item.getBoundingClientRect().top)),
              splitTops: nav.map((item) => [...item.querySelectorAll(":scope > a.nav-link")]
                .map((link) => Math.round(link.getBoundingClientRect().top))),
            };
          });
          const firstControl = layout.languageVisible ? layout.language : layout.share;
          assert.ok(layout.logo.right <= firstControl.left + 1, `${path} at ${width}px: logo overlaps controls`);
          assert.ok(layout.share.right <= layout.search.left + 1, `${path} at ${width}px: share overlaps search`);
          if (layout.languageVisible) {
            assert.ok(layout.language.right <= layout.share.left + 1, `${path} at ${width}px: languages overlap share`);
            assert.ok(Math.abs(layout.language.top - layout.share.top) < 2, `${path} at ${width}px: controls wrap`);
          }
          if (width >= 740) {
            assert.equal(new Set(layout.navTops).size, 1, `${path} at ${width}px: navigation should fit one row`);
          }
          assert.ok(layout.splitTops.every((tops) => new Set(tops).size <= 1),
            `${path} at ${width}px: heading links and their dropdown controls stay together`);
          if (width === 320 || width === 390) {
            assert.ok(Math.abs(layout.logo.width - width * 0.51) < 3,
              `${path} at ${width}px: logo follows the reference size`);
          }
        }
      }
    });
  });

  test(`${name}: homepage remains readable with a larger default font`, async () => {
    await withPage(name, { width: 320, height: 700 }, async (page) => {
      await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
      const description = page.locator(".navy-discipline p").first();
      const initialSize = await description.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
      await page.addStyleTag({ content: "html { font-size: 24px !important; }" });
      const layout = await page.evaluate(() => {
        const logo = document.querySelector("#quarto-header .navbar-logo").getBoundingClientRect();
        const language = document.querySelector("#quarto-header .language-selector").getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          overlap: logo.right - language.left,
        };
      });
      const enlargedSize = await description.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
      assert.ok(enlargedSize > initialSize * 1.3, "Homepage text respects larger default fonts");
      assert.ok(layout.overflow <= 1, "The enlarged homepage must not overflow horizontally");
      assert.ok(layout.overlap <= 1, "The logo must not overlap language controls");
    });
  });

  test(`${name}: homepage chart labels grow with available card space`, async () => {
    await withPage(name, { width: 1280, height: 720 }, async (page) => {
      await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
      const card = page.locator(".navy-discipline").first();
      const measure = () => card.evaluate((element) => ({
        title: parseFloat(getComputedStyle(element.querySelector("a")).fontSize),
        description: parseFloat(getComputedStyle(element.querySelector("p")).fontSize),
        chart: element.querySelector(".navy-chart").getBoundingClientRect().width,
        width: element.getBoundingClientRect().width,
      }));
      const measureFoundation = () => page.locator(".navy-foundation").evaluate((element) => {
        const graphic = element.querySelector(".navy-foundation-before").getBoundingClientRect();
        return {
          title: parseFloat(getComputedStyle(element.querySelector("strong")).fontSize),
          description: parseFloat(getComputedStyle(element.querySelector("small")).fontSize),
          width: graphic.width,
          height: graphic.height,
        };
      });
      const compact = await measure();
      const compactFoundation = await measureFoundation();
      await page.setViewportSize({ width: 2048, height: 1040 });
      const wide = await measure();
      const wideFoundation = await measureFoundation();
      assert.ok(wide.title > compact.title && wide.description > compact.description,
        "Card text must grow as more card space becomes available");
      assert.ok(wideFoundation.title > compactFoundation.title &&
        wideFoundation.description > compactFoundation.description &&
        wideFoundation.width > compactFoundation.width,
      "Data Engineering text and graphics must grow as space becomes available");
      assert.ok(wide.chart <= wide.width * .82, "Charts must leave space around their card edges");
      for (const width of [390, 900]) {
        await page.setViewportSize({ width, height: 650 });
        const short = await measure();
        const shortFoundation = await measureFoundation();
        await page.setViewportSize({ width, height: 1200 });
        const tall = await measure();
        const tallFoundation = await measureFoundation();
        assert.ok(tall.title > short.title && tall.description > short.description,
          `Card text must grow with available height at ${width}px`);
        assert.ok(tall.chart <= tall.width * .82, `Portrait charts must fit their cards at ${width}px`);
        assert.ok(tallFoundation.title > shortFoundation.title &&
          tallFoundation.description > shortFoundation.description &&
          tallFoundation.height > shortFoundation.height,
        `Data Engineering text and graphics must grow with available height at ${width}px`);
        const rows = await page.locator(".navy-discipline").evaluateAll((cards) =>
          new Set(cards.map((element) => Math.round(element.getBoundingClientRect().top))).size);
        assert.equal(rows, 2, `Portrait cards should use two rows at ${width}px`);
        assert.equal(await page.locator(".navy-feeds:visible path").count(), 2,
          `Portrait feeds should match the card layout at ${width}px`);
        await page.waitForFunction(() => {
          const visibleFeed = [...document.querySelectorAll(".navy-feeds")]
            .find((element) => element.getBoundingClientRect().width);
          const strip = document.querySelector(".navy-foundation-before");
          return visibleFeed &&
            Math.abs(visibleFeed.viewBox.baseVal.width - visibleFeed.getBoundingClientRect().width) < 1 &&
            Math.abs(strip.viewBox.baseVal.height - strip.getBoundingClientRect().height) < 1;
        });
      }
    });
  });

  test(`${name}: homepage reflows during continuous desktop resizing`, async () => {
    await withPage(name, { width: 1280, height: 720 }, async (page) => {
      await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      for (let step = 0; step <= 8; step++) {
        const viewport = { width: 1280 + step * 96, height: 720 + step * 40 };
        await page.setViewportSize(viewport);
        const layout = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          cards: [...document.querySelectorAll(".navy-discipline")].map((card) => {
            const bounds = card.getBoundingClientRect();
            return [...card.children].every((child) => {
              const rect = child.getBoundingClientRect();
              return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 &&
                rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1;
            });
          }),
        }));
        assert.ok(layout.overflow <= 1, `Horizontal overflow at ${viewport.width}×${viewport.height}`);
        assert.ok(layout.cards.every(Boolean), `Card content exceeds its bounds at ${viewport.width}×${viewport.height}`);
      }
    });
  });

  test(`${name}: homepage charts and engineering strips share one scale`, async () => {
    await withPage(name, { width: 1280, height: 720 }, async (page) => {
      await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      const failures = [];
      for (const viewport of [
        { width: 1280, height: 720 }, { width: 1440, height: 760 }, { width: 1904, height: 818 }, { width: 2048, height: 1040 },
        { width: 768, height: 1024 }, { width: 768, height: 1080 }, { width: 900, height: 1100 }, { width: 1024, height: 1410 },
        { width: 390, height: 650 }, { width: 390, height: 844 }, { width: 390, height: 1200 },
      ]) {
        await page.setViewportSize(viewport);
        await page.waitForFunction(() => {
          const strip = document.querySelector(".navy-foundation-before");
          return Math.abs(strip.viewBox.baseVal.width - strip.getBoundingClientRect().width) < 1;
        });
        const layout = await page.evaluate(() => {
          const box = (element) => element.getBoundingClientRect();
          const charts = [...document.querySelectorAll(".navy-chart svg")];
          // Rendered dot radius relative to the graphic it scales with: one chart width.
          const chartDots = charts.map((svg) => Number(svg.querySelector(":scope > circle").getAttribute("r")) / 164);
          const strips = [...document.querySelectorAll(".navy-foundation > svg:not(.navy-feeds)")];
          const feed = [...document.querySelectorAll(".navy-feeds")].find((svg) => svg.getClientRects().length);
          const feedBox = box(feed);
          const scale = feedBox.width / feed.viewBox.baseVal.width;
          // Path data is "M x0 y0 C ... x1 y1"; start sits under a chart, end on Data Engineering.
          const arrows = [...feed.querySelectorAll("path")].map((path) => {
            const numbers = path.getAttribute("d").match(/-?[\d.]+/g).map(Number);
            return { start: feedBox.left + numbers[0] * scale, end: feedBox.left + numbers.at(-2) * scale };
          });
          const firstRow = Math.min(...charts.map((svg) => box(svg).top));
          return {
            plots: charts.map((svg) => box(svg).width),
            strips: strips.map((svg) => box(svg).width),
            stripDots: strips.map((svg) => Number(svg.querySelector(":scope > circle").getAttribute("r")) /
              (svg.viewBox.baseVal.width / 2)),
            chartDots,
            stacked: getComputedStyle(document.querySelector(".navy-foundation")).gridTemplateColumns.split(" ").length === 1,
            arrows,
            // Charts more than half a chart below the first row form the last row (titles may wrap differently).
            arrowTargets: charts.filter((svg, _, all) => all.length === arrows.length ||
              box(svg).top - firstRow > box(svg).height / 2)
              .map((svg) => [box(svg).left, box(svg).right]),
            arrowBottom: feedBox.bottom,
            upperStrip: [box(strips[0]).left, box(strips[0]).right, box(strips[0]).top],
            verticalOverflow: document.documentElement.scrollHeight - innerHeight,
            horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            footerGap: box(document.querySelector(".nav-footer")).top - box(document.querySelector(".navy-tools")).bottom,
            // Diagnostics: which ancestor fails to stretch when the page has spare height.
            chain: (() => {
              const out = [];
              for (let node = document.querySelector(".navy-foundation"); node && node !== document.body; node = node.parentElement) {
                out.push(`${node.tagName.toLowerCase()}${node.id ? "#" + node.id : ""}${node.classList[0] ? "." + node.classList[0] : ""}=${Math.round(box(node).height)}/${getComputedStyle(node).display}/${getComputedStyle(node).flexGrow}`);
              }
              return out.join(" ");
            })(),
          };
        });
        const message = `${viewport.width}×${viewport.height}: ${JSON.stringify(layout)}`;
        const plot = layout.plots[0];
        const check = (condition, problem) => condition || failures.push(`${problem} at ${message}`);
        check(layout.plots.every((width) => Math.abs(width - plot) <= 0.5), "Charts differ in size");
        check(layout.strips.every((width) => Math.abs(width - 2 * plot) <= 1), "Strips must span two chart widths");
        check(layout.stripDots.every((ratio) => ratio >= Math.min(...layout.chartDots) && ratio <= Math.max(...layout.chartDots)),
          "Strip dots must match the charts' dot scale");
        check(layout.horizontalOverflow <= 1, "Horizontal overflow");
        check(layout.arrows.length === layout.arrowTargets.length &&
          layout.arrows.every(({ start }, i) => start >= layout.arrowTargets[i][0] && start <= layout.arrowTargets[i][1]),
          "Arrows must start beneath each chart of the last row");
        if (layout.stacked) {
          const [left, right, top] = layout.upperStrip;
          check(layout.arrows.every(({ end }) => end >= left && end <= right), "Arrows must land on the upper strip");
          check(Math.abs(top - layout.arrowBottom) <= 2, "Upper strip must meet the arrow ends");
        }
        if (viewport.width > 650 && viewport.width <= viewport.height) {
          check(layout.verticalOverflow <= 1, "Vertical overflow");
          check(Math.abs(layout.footerGap) <= 2, "Tools/footer gap");
        }
      }
      // Reported together so one run shows every affected viewport.
      assert.deepEqual(failures, []);
    });
  });

  test(`${name}: homepage layout and dropdown caret render at desktop and mobile widths`, async () => {
    for (const viewport of [{ width: 2373, height: 1152 }, { width: 2048, height: 1040 }, { width: 1920, height: 1080 }, { width: 1755, height: 1024 }, { width: 1498, height: 768 }, { width: 1366, height: 768 }, { width: 1280, height: 720 }, { width: 1224, height: 714 }, { width: 1175, height: 606 }, { width: 390, height: 844 }]) {
      await withPage(name, viewport, async (page) => {
        for (const path of ["/", "/fr/", "/de/"]) {
          const response = await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
          assert.equal(response.status(), 200);
          const consent = page.locator("#termsfeed-com---nb");
          if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
          const layout = await page.evaluate(() => {
            const home = document.querySelector(".navy-home");
            const heading = home?.querySelector("h1");
            const caret = getComputedStyle(document.querySelector("#quarto-header .dropdown-toggle"), "::after");
            const prompt = document.querySelector(".navy-atlas-search input");
            return {
              homeWidth: home?.getBoundingClientRect().width || 0,
              headingWidth: heading?.getBoundingClientRect().width || 0,
              bandWidth: document.querySelector(".navy-explore")?.getBoundingClientRect().width || 0,
              chartRowWidth: document.querySelector(".navy-disciplines")?.getBoundingClientRect().width || 0,
              headingGap: home.querySelector(".navy-disciplines").getBoundingClientRect().top -
                home.querySelector(".navy-home-head").getBoundingClientRect().bottom,
              titleTopGap: heading.getBoundingClientRect().top -
                home.getBoundingClientRect().top,
              titleBottomGap: home.querySelector(".navy-disciplines").getBoundingClientRect().top -
                home.querySelector(".navy-home-motto").getBoundingClientRect().bottom,
              cardEmptySpace: (() => {
                const card = home.querySelector(".navy-discipline");
                const bounds = card.getBoundingClientRect();
                return (card.querySelector(".navy-chart").getBoundingClientRect().top - bounds.top +
                  bounds.bottom - card.querySelector("p").getBoundingClientRect().bottom) / bounds.height;
              })(),
              foundationGap: home.querySelector(".navy-explore").getBoundingClientRect().top -
                home.querySelector(".navy-foundation").getBoundingClientRect().bottom,
              remainingSpace: document.querySelector("#quarto-document-content").getBoundingClientRect().bottom -
                home.getBoundingClientRect().bottom,
              verticalOverflow: document.documentElement.scrollHeight - document.documentElement.clientHeight,
              footerGap: document.querySelector(".nav-footer").getBoundingClientRect().top -
                home.querySelector(".navy-tools").getBoundingClientRect().bottom,
              footerBottom: document.querySelector(".nav-footer").getBoundingClientRect().bottom,
              verticalSections: [...home.children].map((element) => ({
                className: element.className,
                height: element.getBoundingClientRect().height,
                marginTop: getComputedStyle(element).marginTop,
                marginBottom: getComputedStyle(element).marginBottom,
              })),
              chartWidth: home.querySelector(".navy-chart").getBoundingClientRect().width,
              cardWidth: home.querySelector(".navy-discipline").getBoundingClientRect().width,
              caret: { top: caret.borderTopWidth, right: caret.borderRightStyle, bottom: caret.borderBottomStyle,
                width: parseFloat(caret.width), height: parseFloat(caret.height), transform: caret.transform },
              prompt: prompt?.placeholder,
              promptDisplay: prompt && getComputedStyle(prompt).display,
            };
          });
          assert.ok(layout.homeWidth > viewport.width * 0.95, `Homepage width at ${viewport.width}px`);
          assert.ok(layout.headingWidth > viewport.width * 0.5, `Homepage heading width at ${viewport.width}px`);
          if (viewport.width > 650) {
            assert.ok(layout.bandWidth > viewport.width * 0.95, `Homepage band width at ${viewport.width}px`);
          } else {
            const destinations = await page.locator(".navy-atlas-band, .navy-demo, .navy-study").evaluateAll((links) =>
              links.map((link) => Math.round(link.getBoundingClientRect().top)));
            assert.ok(Math.max(...destinations) - Math.min(...destinations) < 2, "Phone destinations share a row");
            const header = await page.evaluate(() => ({
              brand: document.querySelector("#quarto-header .navbar-brand-container").getBoundingClientRect().top,
              languages: document.querySelector("#quarto-header .language-selector").getBoundingClientRect().top,
            }));
            assert.ok(Math.abs(header.brand - header.languages) < 2, "Phone languages remain alongside the logo");
          }
          if (viewport.width === 1175) {
            assert.ok(layout.chartRowWidth > 840, "The desktop chart row retains the example's width");
          }
          if (viewport.width === 1755) {
            assert.ok(layout.chartRowWidth > viewport.width * 0.8,
              "The chart row uses the available space at a zoomed-out desktop size");
          }
          if (viewport.width >= 1755) {
            assert.ok(layout.headingGap <= 33, `${path}: excess space above the chart row`);
            assert.ok(layout.foundationGap <= 29, `${path}: excess space below Data Engineering`);
            assert.ok(layout.remainingSpace <= 2, `${path}: unused space below the homepage`);
            assert.ok(layout.titleTopGap >= 12 && layout.titleBottomGap >= 12,
              `${path}: title needs breathing room above and below`);
            assert.ok(layout.cardEmptySpace <= .3,
              `${path}: cards should not absorb the available vertical space`);
          }
          if (viewport.width === 1224) {
            assert.ok(layout.verticalOverflow <= 1, `${path}: homepage overflows a short desktop viewport by ${layout.verticalOverflow}px`);
          }
          if ([1280, 1366, 2048].includes(viewport.width)) {
            assert.ok(Math.abs(layout.footerGap) <= 2, `${path}: Tools/footer gap is ${layout.footerGap}px`);
            assert.ok(layout.footerBottom <= viewport.height + 1,
              `${path} at ${viewport.width}×${viewport.height}: footer extends ${layout.footerBottom - viewport.height}px below the viewport; sections: ${JSON.stringify(layout.verticalSections)}`);
          }
          if (viewport.width === 2373) {
            assert.ok(layout.chartWidth > layout.cardWidth * 0.7,
              `${path}: charts should use the extra vertical space`);
          }
          assert.equal(layout.caret.top, "0px", "Dropdown chevron has no top stroke");
          assert.equal(layout.caret.right, "solid", "Dropdown chevron has a visible right stroke");
          assert.equal(layout.caret.bottom, "solid", "Dropdown chevron has a visible bottom stroke");
          assert.ok(layout.caret.width >= 5 && layout.caret.height >= 5 && layout.caret.transform !== "none",
            "Dropdown chevron has the reference size and angle");
          assert.notEqual(layout.promptDisplay, "none", `${path}: search prompt must be visible`);
          assert.match(layout.prompt, path === "/fr/" ? /Rechercher/ : path === "/de/" ? /suchen/ : /Search/);
          assert.equal(await page.locator("main main").count(), 0, `${path}: no nested main landmark`);
          if (viewport.width >= 1498) {
            const headerHeight = await page.locator("#quarto-header .navbar").evaluate((el) => el.getBoundingClientRect().height);
            assert.ok(Math.abs(headerHeight - 69) < 2, `Desktop header height: ${headerHeight}px`);
          }
          const iconReferences = await page.locator(".navy-tools svg use").evaluateAll((icons) =>
            icons.map((icon) => icon.getAttribute("href")));
          assert.equal(new Set(iconReferences).size, iconReferences.length, "Tool icons are distinct");
          if (viewport.width === 1920) {
            assert.ok(await page.locator(".navy-tools").evaluate((element) =>
              element.getBoundingClientRect().bottom <= window.innerHeight + 1),
            `${path}: homepage navigation fits a large viewport`);
          }

          const charts = page.locator(".navy-chart");
          assert.equal(await charts.count(), 4);
          await charts.first().waitFor({ state: "visible" });
          await page.waitForFunction(() => [...document.querySelectorAll(".navy-chart")].every((chart) => !chart.disabled));
          assert.deepEqual(await page.locator(".navy-chart svg").evaluateAll((svgs) =>
            svgs.map((svg) => svg.querySelectorAll(":scope > circle").length)), [96, 96, 96, 96]);
          const plots = await page.locator(".navy-chart svg").evaluateAll((svgs) => svgs.map((svg) => {
            const box = svg.getBoundingClientRect();
            return { ratio: box.width / box.height, fill: svg.querySelector(':scope > circle[fill="#216489"], :scope > circle[fill="#346a87"]')?.getAttribute("fill") };
          }));
          assert.ok(plots.every(({ ratio }) => Math.abs(ratio - 164 / 138) < 0.02), "Charts retain the example's aspect ratio");
          assert.equal(plots[1].fill, "#216489");
          assert.equal(plots[2].fill, "#346a87");
          assert.ok(await charts.nth(1).locator("svg").evaluate((svg) => {
            const children = [...svg.children];
            return children.indexOf(svg.querySelector('path[stroke="#104573"]')) >
              children.indexOf(svg.querySelector(":scope > circle:last-of-type"));
          }), "The fitted line is drawn over the observations as in the example");
          const feeds = page.locator(".navy-feeds:visible");
          assert.equal(await feeds.count(), 1);
          assert.equal(await feeds.locator("path").count(), viewport.width <= 650 ? 2 : 4);
          await page.waitForFunction(() => {
            const svg = [...document.querySelectorAll(".navy-feeds")].find((item) => item.getBoundingClientRect().width);
            return svg && Math.abs(svg.viewBox.baseVal.width - svg.getBoundingClientRect().width) < 1;
          });
          if (viewport.width === 1175 && path === "/") {
            const title = page.locator(".navy-discipline a").first();
            assert.ok(await title.evaluate((element) =>
              element.getBoundingClientRect().height <= parseFloat(getComputedStyle(element).lineHeight) + 1),
            "Business Intelligence fits on one line at the reference viewport");
          }
          await charts.first().focus();
          await page.keyboard.press("ArrowRight");
          assert.deepEqual(await page.locator(".navy-home .trace").evaluateAll((layers) =>
            layers.map((layer) => layer.dataset.observation)), Array(6).fill("0"));
          await page.keyboard.press("ArrowRight");
          assert.deepEqual(await page.locator(".navy-home .trace").evaluateAll((layers) =>
            layers.map((layer) => layer.dataset.observation)), Array(6).fill("1"));
          await page.keyboard.press("Escape");
          assert.equal(await page.locator(".navy-home .trace[data-observation]").count(), 0);
          await charts.first().locator("circle").first().click();
          assert.deepEqual(await page.locator(".navy-home .trace").evaluateAll((layers) =>
            layers.map((layer) => layer.dataset.observation)), Array(6).fill("0"));
          if (path === "/") {
            await page.keyboard.press("Escape");
            await charts.nth(1).locator("circle").nth(20).hover();
            assert.deepEqual(await page.locator(".navy-home .trace").evaluateAll((layers) =>
              layers.map((layer) => layer.dataset.observation)), Array(6).fill("20"));
            const strip = page.locator(".navy-foundation-before");
            assert.equal(await strip.locator(":scope > circle").nth(20).getAttribute("fill"), "#dda957");
            const highlight = await strip.locator(".trace circle").first().evaluate((circle) => {
              const box = circle.getBoundingClientRect();
              return { width: box.width, height: box.height };
            });
            assert.ok(Math.abs(highlight.width - highlight.height) < 1, "Engineering highlights remain round");
            if (viewport.width === 1498) {
              await charts.nth(1).locator("circle").nth(20).click();
              await page.setViewportSize({ width: 390, height: 844 });
              await page.waitForFunction(() => {
                const svg = document.querySelector(".navy-foundation-before");
                const point = svg.querySelectorAll(":scope > circle")[20];
                const ring = svg.querySelector(".trace circle");
                return Math.abs(svg.viewBox.baseVal.width - svg.getBoundingClientRect().width) < 1 &&
                  ring?.getAttribute("cx") === point.getAttribute("cx");
              });
              await page.setViewportSize(viewport);
            }
          }
          const inlineSearch = page.locator(".navy-atlas-search input");
          if (viewport.width === 390 || (viewport.width === 1498 && path === "/")) {
            await inlineSearch.fill("Data Science");
            const result = page.locator(".navy-search-results a").first();
            await result.waitFor({ state: "visible" });
            assert.equal(new URL(await result.getAttribute("href")).searchParams.get("q"), "Data Science");
            await page.keyboard.press("ArrowDown");
            assert.ok(await result.evaluate((link) => document.activeElement === link), "Arrow Down focuses a result");
            await page.keyboard.press("Escape");
            assert.ok(await page.locator(".navy-search-results").isHidden());
          }
          await page.locator("#quarto-header #quarto-search .aa-DetachedSearchButton").click();
          assert.ok(await page.locator(".aa-DetachedOverlay .aa-Input").isVisible(), `${path}: header search opens`);
          await page.keyboard.press("Escape");
          assert.equal(await page.locator("#quarto-header #quarto-search .aa-DetachedSearchButton").count(), 1,
            `${path}: site search remains in the header`);
        }
      });
    }
  });
}

test("homepage graphics and language flags are served as SVG", async () => {
  await withPage("chromium", { width: 390, height: 844 }, async (page) => {
    for (const name of ["home-icons.svg", "home-feeds.svg", "flag-en.svg", "flag-fr.svg", "flag-de.svg"]) {
      const response = await page.request.get(`${origin}/assets/${name}`);
      assert.equal(response.status(), 200, name);
      assert.match(response.headers()["content-type"], /image\/svg\+xml/, name);
    }
  });
});

test("schema-49 Demos and Studies cards follow the catalogue and link without nested heading anchors", async () => {
  const catalog = await readCatalogue();
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    for (const [directory, records] of [
      ["demos", catalog.demo_pages.filter((record) => record.publication_status !== "private_evaluation")],
      ["studies", catalog.study_pages.filter((record) => record.publication_status !== "private_evaluation")],
    ]) {
      const response = await page.goto(`${origin}/${directory}/`, { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200, `/${directory}/ must render`);
      const cards = await page.locator(`.atlas-cards[data-atlas-directory="${directory}"] > a`).evaluateAll((anchors) =>
        anchors.map((anchor) => ({
          id: anchor.dataset.id,
          path: new URL(anchor.getAttribute("href"), location.href).pathname,
          hasTitle: Boolean(anchor.querySelector("h2")?.textContent.trim()),
          hasDescription: Boolean(anchor.querySelector("p")?.textContent.trim()),
          hasImageAlt: Boolean(anchor.querySelector("img")?.alt),
          nestedHeadingLinks: anchor.querySelectorAll("h2 a").length,
        })));
      assert.deepEqual(cards.map(({ id, path }) => ({ id, path })),
        records.map((record) => ({ id: record.id, path: new URL(record.public_path, origin).pathname })));
      assert.ok(cards.every((card) => card.hasTitle && card.hasDescription && card.hasImageAlt));
      assert.ok(cards.every((card) => card.nestedHeadingLinks === 0), "Card titles must not create nested links");
      for (const { public_path } of records) {
        const route = await page.goto(new URL(public_path, origin).href, { waitUntil: "domcontentloaded" });
        assert.equal(route.status(), 200, `${public_path} must render`);
      }
    }
  });
});

for (const name of ["chromium", "firefox"]) {
  test(`${name}: integrated catalogue applications retain their controls and navigation`, async () => {
    await withPage(name, { width: 1100, height: 900 }, async (page) => {
      async function application(route) {
        const response = await page.goto(`${origin}${route}`, { waitUntil: "load" });
        assert.equal(response.status(), 200);
        const frame = page.frameLocator(".atlas-application-frame");
        await frame.locator("body").waitFor();
        return frame;
      }

      let frame = await application("/demos/compose-generator/");
      await frame.getByRole("spinbutton", { name: "Host port" }).fill("8091");
      await frame.getByRole("spinbutton", { name: "Host port" }).dispatchEvent("input");
      await frame.getByText("Local URL · http://127.0.0.1:8091/report.csv").waitFor();
      assert.match(await frame.locator("body").innerText(), /127\.0\.0\.1:8091:8000/);
      await frame.getByRole("button", { name: "Reset" }).click();
      assert.equal(await frame.getByRole("spinbutton", { name: "Host port" }).inputValue(), "8080");
      assert.equal(await frame.getByRole("link", { name: "Docker Compose in the Atlas" }).getAttribute("href"),
        `${origin}/data-atlas/docker_compose/`);

      frame = await application("/demos/directional-flows/");
      const arrivals = await frame.locator("table").innerText();
      await frame.getByLabel("Direction").selectOption({ label: "Departures" });
      assert.notEqual(await frame.locator("table").innerText(), arrivals);
      await frame.getByRole("button", { name: "Reset" }).click();
      assert.equal(await frame.locator("table").innerText(), arrivals);
      assert.equal(await frame.getByRole("link", { name: "Flow maps in the Atlas" }).getAttribute("href"),
        `${origin}/data-atlas/flow_maps/`);

      frame = await application("/demos/commuting-map/");
      await frame.locator("#country").selectOption({ label: "Belgium" });
      const filtered = await frame.getByRole("button", { name: "Arlon 18,010" }).count();
      assert.equal(filtered, 1);
      await frame.getByRole("button", { name: "Canvas 2D" }).click();
      assert.equal(await frame.locator("#country").inputValue(), "BE");
      await frame.getByRole("button", { name: "Reset" }).click();
      assert.equal(await frame.locator("#country").inputValue(), "");

      frame = await application("/demos/sqlrooms/");
      await frame.getByLabel("Canton").selectOption({ label: "Capellen" });
      await frame.getByRole("button", { name: "Bookmark view" }).click();
      await frame.getByRole("button", { name: "Reset" }).click();
      await frame.getByRole("button", { name: "Restore" }).click();
      assert.equal(await frame.getByLabel("Canton").inputValue(), "Capellen");
    });
  });
}

test("private evaluation demos are not publicly reachable or listed", async (t) => {
  const catalog = await readCatalogue();
  const privateDemos = catalog.demo_pages.filter((page) => page.publication_status === "private_evaluation");
  if (!privateDemos.length) return t.skip("No private-evaluation demos in this catalogue");
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await page.goto(`${origin}/demos/`, { waitUntil: "domcontentloaded" });
    const publishedCatalog = await (await page.request.get(`${origin}/${CATALOGUE_PATH}`)).text();
    for (const demo of privateDemos) {
      assert.equal(await page.locator(`.atlas-cards a[data-id="${demo.id}"]`).count(), 0);
      assert.equal((await page.request.get(new URL(demo.public_path, origin).href)).status(), 404, demo.public_path);
      assert.equal((await page.request.get(`${origin}/assets/data_atlas/${demo.source_path}`)).status(), 404, demo.source_path);
      for (const value of [demo.id, demo.public_path, demo.source_path]) assert.ok(!publishedCatalog.includes(value));
    }
  });
});

test("risk-group selection updates code, saved results, copy and reset", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    const catalog = await readCatalogue();
    const topic = atlasPages(catalog).find((entry) => entry.id === "ds_machine_learning");
    const example = topic.examples.find((entry) => entry.risk_groups);
    await open(page, `/data-atlas/${topic.id}/#${example.example_anchor}`);
    const snippet = page.locator(`#${example.example_anchor}`);
    const selector = snippet.locator("select.riskGroups");
    await selector.waitFor({ state: "visible" });
    await selector.selectOption("2");
    assert.equal(await snippet.locator("textarea.atlas-code-editor").inputValue(), example.risk_groups["2"].code);
    assert.ok(await snippet.locator(".savedOutput svg").isVisible());
    await snippet.locator(".copycode").click();
    await snippet.getByRole("button", { name: "Copied" }).waitFor();
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n");
    assert.ok(copied.endsWith(example.risk_groups["2"].code));
    await snippet.locator(".atlas-reset-example").click();
    assert.equal(await selector.inputValue(), "4");
    assert.equal(await snippet.locator("textarea.atlas-code-editor").inputValue(), example.code);
  });
});

test("example toolbar follows the split controls standard in normal, Setup and full screen modes", async () => {
  const catalog = await readCatalogue();
  const match = atlasPages(catalog).flatMap((topic) => (topic.examples || []).map((example) => ({ topic, example })))
    .find(({ example }) => example.language === "Python" && example.browser_runnable === true &&
      example.setup?.trim() && example.example_anchor);
  assert.ok(match, "No browser-runnable Python example with Setup in the catalogue");
  const { topic, example } = match;
  for (const [label, viewport] of [["desktop", { width: 1440, height: 900 }], ["tablet", { width: 820, height: 1180 }], ["phone", { width: 390, height: 844 }]]) {
    await withPage("chromium", viewport, async (page) => {
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin });
      await open(page, `/data-atlas/${topic.id}/#${example.example_anchor}`);
      const consent = page.locator("#termsfeed-com---nb");
      if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
      const snippet = page.locator(`#${example.example_anchor}`);
      await snippet.waitFor({ state: "attached" });
      const ancestors = snippet.locator("xpath=ancestor::details");
      for (let i = (await ancestors.count()) - 1; i >= 0; i--) {
        const disclosure = ancestors.nth(i);
        if (!await disclosure.evaluate((element) => element.open)) await disclosure.locator(":scope > summary").click();
      }
      const bar = snippet.locator(":scope > .atlas-bar");
      await bar.waitFor({ state: "visible" });
      assert.equal(await snippet.locator(".atlas-bar").count(), 1, "one toolbar per example");
      const names = await bar.locator("button:visible").evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label") || node.textContent.trim()));
      assert.deepEqual(names.slice(0, 3), ["Setup", "Reset example", "Copy setup and code"], label);
      assert.match(names[3], /^Run Python example:/);
      assert.deepEqual(names.slice(4), ["Example information", "Hide code", "Hide results", "Full screen"], label);
      assert.equal(await bar.locator(".atlas-run-button").innerText(), "Run");
      assert.equal(await snippet.locator("a[download], .atlas-download").count(), 0, "no code downloads");
      assert.equal(await bar.locator(".atlas-reset-example").isDisabled(), true);
      const layout = await bar.evaluate((element) => {
        // Centres within a few pixels share a row; a wrapped label stays centred beside the controls.
        const centres = [...element.querySelectorAll(":scope > b, button")].filter((node) => node.offsetParent)
          .map((node) => { const box = node.getBoundingClientRect(); return box.top + box.height / 2; });
        const rows = centres.sort((a, b) => a - b).reduce((found, centre) =>
          found.length && centre - found.at(-1) < 4 ? found : [...found, centre], []);
        return { overflow: element.scrollWidth - element.clientWidth, rows: rows.length, centres };
      });
      assert.ok(layout.overflow <= 1, `${label}: toolbar overflows by ${layout.overflow}px`);
      if (label === "desktop") assert.equal(layout.rows, 1, `desktop toolbar stays on one line: ${JSON.stringify(layout)}`);
      // Secondary controls are borderless, unfilled icons at full colour, as in assets/Atlas-Buttons.html.
      const secondary = await bar.locator(".views button, .atlas-reset-example, .copycode").evaluateAll((nodes) =>
        nodes.map((node) => { const style = getComputedStyle(node);
          return { name: node.getAttribute("aria-label"), border: style.borderTopWidth, background: style.backgroundColor,
            opacity: style.opacity }; }));
      for (const control of secondary) {
        assert.deepEqual([control.border, control.background, control.opacity], ["0px", "rgba(0, 0, 0, 0)", "1"],
          `${label}: ${JSON.stringify(control)}`);
      }
      await snippet.scrollIntoViewIfNeeded();
      await snippet.screenshot({ path: `.atlas-dev/toolbar-screenshots/${label}-normal.png` });

      const setup = bar.getByRole("button", { name: "Setup", exact: true });
      await setup.click();
      assert.equal(await setup.getAttribute("aria-expanded"), "true");
      const slot = snippet.locator(":scope > .atlas-setup-slot");
      const setupEditor = slot.frameLocator("iframe").locator("textarea");
      await setupEditor.waitFor({ state: "visible" });
      assert.equal(await setupEditor.inputValue(), example.setup);
      const [slotBox, bodyBox] = [await slot.boundingBox(), await snippet.locator(".splitBody").boundingBox()];
      assert.ok(slotBox.y + slotBox.height <= bodyBox.y + 1, "Setup opens above both panes");
      assert.ok(Math.abs(slotBox.width - bodyBox.width) <= 2, "Setup spans both panes");
      await snippet.screenshot({ path: `.atlas-dev/toolbar-screenshots/${label}-setup.png` });

      await bar.locator(".copycode").click();
      await snippet.getByRole("button", { name: "Copied" }).waitFor();
      const copied = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n");
      const editor = snippet.locator("textarea.atlas-code-editor");
      assert.equal(copied, `${example.setup}\n\n${await editor.inputValue()}`, "Copy includes Setup and code exactly once");

      await editor.fill("print('edited')");
      assert.equal(await bar.locator(".atlas-reset-example").isDisabled(), false);
      await bar.locator(".atlas-reset-example").click();
      assert.equal(await bar.locator(".atlas-reset-example").isDisabled(), true);
      assert.equal(await setup.getAttribute("aria-expanded"), "false");
      assert.ok(await slot.isHidden());

      const code = bar.locator('[data-action="code"]');
      await code.click();
      assert.equal(await code.getAttribute("aria-label"), "Show code");
      assert.equal(await code.getAttribute("aria-pressed"), "false");
      assert.ok(await snippet.locator(".paneCode").isHidden());
      await code.click();
      assert.equal(await code.getAttribute("aria-label"), "Hide code");

      const full = bar.locator('[data-action="fullscreen"]');
      const icon = await full.locator("path").getAttribute("d");
      await full.click();
      assert.equal(await full.getAttribute("aria-label"), "Exit full screen");
      assert.notEqual(await full.locator("path").getAttribute("d"), icon);
      await page.screenshot({ path: `.atlas-dev/toolbar-screenshots/${label}-fullscreen.png` });
      await page.keyboard.press("Escape");
      await page.waitForFunction((element) => !element.hasAttribute("data-full"), await snippet.elementHandle());
      assert.equal(await full.getAttribute("aria-label"), "Full screen");
    });
  }
});

test("editable examples distinguish syntax before and after editing", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await open(page, "/data-atlas/bi_stack/#code-lu-bi-stack-3");
    const snippet = page.locator("#code-lu-bi-stack-3");
    const editor = snippet.locator("textarea.atlas-code-editor");
    await editor.waitFor({ state: "visible" });
    assert.equal(await editor.getAttribute("readonly"), null);
    const wrapper = snippet.locator(".atlas-editor-wrapper");
    await editor.focus();
    assert.notEqual(await wrapper.evaluate((element) => getComputedStyle(element).outlineStyle), "none",
      "the editor must have a visible focus indicator");
    const surface = await snippet.locator(".atlas-editor-highlight").evaluate((element) => {
      const { backgroundColor, color } = getComputedStyle(element);
      return { backgroundColor, color };
    });
    assert.notEqual(surface.backgroundColor, surface.color, "code text must contrast with its background");
    const color = (selector) => snippet.locator(selector).first().evaluate((element) => getComputedStyle(element).color);
    assert.notEqual(await color(".atlas-editor-highlight .c1"), await color(".atlas-editor-highlight .s2"));
    await editor.fill('# A comment\nvalue = "text"\n');
    await snippet.locator(".atlas-editor-highlight .hljs-string").waitFor();
    assert.notEqual(await color(".atlas-editor-highlight .hljs-comment"), await color(".atlas-editor-highlight .hljs-string"));
    await page.emulateMedia({ forcedColors: "active" });
    assert.equal(await snippet.locator(".atlas-editor-highlight").evaluate((element) => getComputedStyle(element).visibility),
      "hidden", "forced colors must show the native editor rather than the highlighted overlay");
    assert.match(await editor.evaluate((element) => getComputedStyle(element).backgroundColor), /^rgb\(/,
      "the native editor needs an opaque forced-colors background");
  });
});

test("firefox: the DuckDB registration listing highlights JavaScript edits", async () => {
  await withPage("firefox", { width: 1440, height: 900 }, async (page) => {
    await open(page, "/data-atlas/duckdb/#code-duckdb-registration");
    const snippet = page.locator("#code-duckdb-registration");
    await snippet.locator("textarea.atlas-code-editor").fill("const label = 'example';");
    await page.waitForFunction(() => {
      const highlight = document.querySelector("#code-duckdb-registration .atlas-editor-highlight");
      return highlight?.querySelector(".hljs-keyword")?.textContent === "const" &&
        highlight.querySelector(".hljs-string")?.textContent === "'example'";
    });
  });
});

test("the DuckDB CSV registration check returns the published totals", { timeout: 180000 }, async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await open(page, "/data-atlas/duckdb/#code-duckdb-registration");
    const snippet = page.locator("#code-duckdb-registration");
    const catalog = await readCatalogue();
    const registration = atlasPages(catalog).find((topic) => topic.id === "duckdb")
      .examples.find((example) => example.id === "duckdb-registration");
    assert.equal(await snippet.locator(".atlas-registration-check code").innerText(), registration.registration_check);
    const run = snippet.getByRole("button", { name: "Register CSV and check rows" });
    await run.click();
    await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 150000 });
    assert.equal(await snippet.locator(".snippetStatus").innerText(), "Query complete.");
    const result = await snippet.locator(".liveDuck").innerText();
    assert.match(result, /\b1[,.]?600\b/);
    assert.match(result, /\b690[,.]?959\b/);
  });
});

test("split editor layers stay aligned in implementation examples", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await open(page, "/data-atlas/web_api_data_import/#code-api-response");
    const snippet = page.locator(".snippet#code-api-response");
    const editor = snippet.locator("textarea.atlas-code-editor");
    await editor.waitFor({ state: "visible" });
    const checkLayers = async () => {
      const layers = await snippet.evaluate((element) => {
        const highlight = element.querySelector("pre.atlas-editor-highlight");
        const code = highlight.querySelector("code");
        const input = element.querySelector("textarea.atlas-code-editor");
        const styles = [highlight, input].map((node) => {
          const style = getComputedStyle(node);
          return { font: style.font, padding: style.padding, whiteSpace: style.whiteSpace };
        });
        return { styles, codePadding: getComputedStyle(code).padding, codeWhiteSpace: getComputedStyle(code).whiteSpace };
      });
      assert.deepEqual(layers.styles[0], layers.styles[1], "the highlighted code must align with editable text");
      assert.equal(layers.codePadding, "0px", "nested code must not offset the highlighted text");
      assert.equal(layers.codeWhiteSpace, layers.styles[1].whiteSpace, "both layers must wrap identically");
    };
    await checkLayers();
    await page.setViewportSize({ width: 390, height: 844 });
    await checkLayers();
    await snippet.getByRole("button", { name: "Full screen" }).click();
    await checkLayers();
    await page.keyboard.press("Escape");
  });
});

test("browser Python examples execute with their declared packages and files", { timeout: 840000 }, async (t) => {
  const catalog = await readCatalogue();
  const built = JSON.parse(await readFile("atlas/runtime/atlas-example-results.json", "utf8"));
  const packages = new Set(["pyarrow", "polars", "seaborn", "statsmodels", "pytest", "xgboost"]);
  const changedExamples = new Set(["lu-web-api-data-import-1", "lu-pandas-advanced-1"]);
  const examples = atlasPages(catalog).flatMap((topic) => (topic.examples || []).map((example, index) =>
    ({ topic, example, index }))).filter(({ example }) =>
    example.language === "Python" && example.browser_runnable === true &&
    (changedExamples.has(example.id) || example.required_packages?.some((name) => packages.has(name))));
  assert.ok(examples.length, "No runnable package examples found in the catalogue");
  for (const { topic, example, index } of examples) {
    await t.test(`${topic.id}: ${example.id || example.title}`, async () => {
      await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
        const anchor = example.example_anchor || example.id;
        await open(page, `/data-atlas/${topic.id}/${anchor ? `#${encodeURIComponent(anchor)}` : ""}`);
        const snippet = page.locator(`[data-atlas-topic="${topic.id}"] .snippet`)
          .filter({ has: page.locator(`.copycode[data-code="${index}"]`) });
        await snippet.waitFor({ state: "attached" });
        const ancestors = snippet.locator("xpath=ancestor::details");
        for (let i = (await ancestors.count()) - 1; i >= 0; i--) {
          const disclosure = ancestors.nth(i);
          if (!await disclosure.evaluate((element) => element.open)) await disclosure.locator(":scope > summary").click();
        }
        const run = snippet.getByRole("button", { name: /^Run Python example:/ });
        await run.click();
        await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 140000 });
        assert.match(await snippet.locator(".atlas-run-notice").innerText(), /Execution complete/);
        const result = built[atlasExampleResultKey(topic, example, index)];
        assert.ok(result && !result.error, `${topic.id}: ${example.title}: no successful build result`);
        const output = snippet.locator(".atlas-example-output");
        const text = await output.innerText();
        if (result.stdout?.length) assert.ok(text.includes(result.stdout[0]), `${example.title}: expected ${result.stdout[0]}, got ${text}`);
        if (result.value) assert.ok(text.includes(result.value), `${example.title}: expected ${result.value}, got ${text}`);
        if (result.figures?.length) {
          assert.ok(await output.locator("img").first().evaluate((image) => image.complete && image.naturalWidth > 0),
            `${example.title}: generated plot did not load`);
        }
        if (result.interactiveFigures?.length) await output.locator(".atlas-interactive-plot .js-plotly-plot").waitFor();
        if (!result.stdout?.length && !result.figures?.length && !result.interactiveFigures?.length && !result.value) {
          assert.ok(text.includes("Completed without text or figure output."), `${example.title}: unexpected output: ${text}`);
        }
      });
    });
  }
});

for (const [label, viewport] of [
  ["wide", { width: 1280, height: 900 }],
  ["phone", { width: 390, height: 844 }],
]) {
  test(`example deep links align the box and retain focus on ${label}`, async () => {
    const calcOwner = atlasPages(await readCatalogue())
      .find((entry) => entry.examples?.some((example) => example.id === "calc-1")).id;
    await withPage("chromium", viewport, async (page) => {
      const verify = async () => {
        await page.waitForFunction((owner) => {
          const sample = document.querySelector(`[data-atlas-topic="${owner}"] #code-calc-1`);
          const box = sample?.closest(".projectExampleBox");
          const summary = sample?.closest("details.exampleCode")?.querySelector(":scope > summary");
          const content = document.querySelector("#content");
          const heading = sample?.closest("section")?.querySelector(".subject");
          if (!box || !summary || !content || !heading || document.activeElement !== summary) return false;
          const inset = getComputedStyle(heading).position === "sticky" ? heading.getBoundingClientRect().height : 0;
          return summary.parentElement.open &&
            Math.abs(box.getBoundingClientRect().top - content.getBoundingClientRect().top - inset - 10) < 3;
        }, calcOwner);
        assert.equal(new URL(page.url()).hash, "#code-calc-1");
        const box = page.locator(`[data-atlas-topic="${calcOwner}"] #code-calc-1`)
          .locator("xpath=ancestor::*[contains(@class,'projectExampleBox')]");
        assert.ok(await box.locator(":scope > .exampleLead").count());
        // Box questions and code titles must stay as legible as the topic's reading text.
        const sizes = await box.evaluate((element) => {
          const size = (node) => node && parseFloat(getComputedStyle(node).fontSize);
          return {
            root: size(document.documentElement),
            lead: size(element.querySelector(":scope > .exampleLead")),
            title: size(element.querySelector(".snippet .atlas-bar > b, .snippet .codehead b")),
          };
        });
        // Owner feedback: both read too small below body size, so neither may shrink under the root size.
        assert.ok(sizes.lead > sizes.root, `Example-box question is too small: ${JSON.stringify(sizes)}`);
        assert.ok(sizes.title >= sizes.root, `Example code title is too small: ${JSON.stringify(sizes)}`);
      };
      await open(page, `/data-atlas/${calcOwner}/#code-calc-1`);
      await verify();
      const jump = page.getByRole("link", { name: "Jump to selected sample" });
      if (await jump.count()) {
        await jump.focus();
        await jump.press("Enter");
        assert.equal(await page.locator("#code-calc-1").evaluate((element) => document.activeElement === element), true);
      }
      await page.locator("#next").click();
      await page.goBack();
      await verify();
    });
  });

  test(`Resources filter persists through reload and navigation on ${label}`, async () => {
    await withPage("chromium", viewport, async (page) => {
      await open(page, "/data-atlas/data_disciplines/");
      const filter = page.getByRole("checkbox", { name: "Resources", exact: true });
      if (!await filter.isVisible()) await page.locator("#menu").click();
      await filter.focus();
      await filter.press("Space");
      assert.equal(await filter.isChecked(), true);
      assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem("dataAtlas.openExamples")).includes("External resources")));
      await page.reload({ waitUntil: "domcontentloaded" });
      if (!await filter.isVisible()) await page.locator("#menu").click();
      assert.equal(await filter.isChecked(), true);
      if (viewport.width < 600) await page.locator(".atlas-close").click();
      await page.locator("#next").click();
      if (!await filter.isVisible()) await page.locator("#menu").click();
      assert.equal(await filter.isChecked(), true);
    });
  });

  test(`authored introductions and saved probability results survive deep links on ${label}`, async () => {
    await withPage("chromium", viewport, async (page) => {
      const catalog = await readCatalogue();
      const pages = atlasPages(catalog);
      for (const [topicId, sampleId] of [
        ["probability_distribution_functions", "normal-pdf-interval"],
        ["probability_distribution_functions", "calc-49"],
        ["browser_analytics", "lu-browser-analytics-2"],
      ]) {
        const topic = pages.find((item) => item.id === topicId);
        const boxIndex = topic.example_boxes.findIndex((box) =>
          box.groups.some((group) => group.example_ids?.includes(sampleId)));
        const box = topic.example_boxes[boxIndex];
        const example = topic.examples.find((item) => item.id === sampleId);
        const previous = new URL(page.url());
        const destination = new URL(`/data-atlas/${topicId}/#${example.example_anchor}`, origin);
        // Leaving while neighbouring topics still load would abort their fetches.
        await settleNetwork(page, destination.pathname);
        const response = await page.goto(destination.href, { waitUntil: "domcontentloaded" });
        if (response) assert.equal(response.status(), 200);
        else assert.equal(previous.origin + previous.pathname + previous.search,
          destination.origin + destination.pathname + destination.search);
        await page.waitForFunction(() => document.querySelector("#position")?.textContent.includes("/"));
        const snippet = page.locator(`[data-atlas-topic="${topicId}"] #${example.example_anchor}`);
        await snippet.locator(".atlas-example-output").waitFor();
        const rendered = page.locator(`[data-atlas-topic="${topicId}"] [data-example-box="${boxIndex}"]`);
        assert.deepEqual((await rendered.locator(":scope > .exampleLead").allTextContents())
          .map((text) => text.replace(/\s+/g, " ").trim()),
        box.introduction.map((text) => text.replace(/\s+/g, " ").trim()));
        assert.equal(await snippet.locator("xpath=ancestor::details[contains(@class,'exampleCode')]")
          .evaluate((element) => element.open), true);
        if (sampleId === "normal-pdf-interval") {
          assert.match(await snippet.locator(".atlas-example-output").innerText(), /68\.27%[\s\S]*95\.45%/);
          assert.equal(await rendered.locator("#code-normal-cdf-quantiles").count(), 1);
        } else if (sampleId === "calc-49") {
          assert.match(await snippet.locator(".atlas-example-output").innerText(), /24\.61%[\s\S]*62\.30%/);
        } else {
          assert.equal(await snippet.getByRole("button", { name: /^Run JavaScript/ }).count(), 0);
          assert.equal((await rendered.locator(":scope > .exampleLead").allTextContents())
            .filter((text) => text.trim() === example.guide?.trim()).length, 0);
        }
      }
    });
  });

  test(`example checks render chart data tables and model checks on ${label}`, async () => {
    await withPage("chromium", viewport, async (page) => {
      const topics = atlasPages(await readCatalogue()).filter((topic) => topic.chart_data || topic.model_check);
      assert.ok(topics.length > 0, "The catalogue must supply chart_data or model_check records");
      for (const topic of topics) {
        await open(page, `/data-atlas/${topic.id}/`);
        const checks = page.locator(`[data-atlas-topic="${topic.id}"] details.workedExample .exampleChecks`).first();
        await checks.locator("xpath=ancestor::details[contains(@class,'workedExample')]").evaluate((element) => { element.open = true; });
        if (topic.chart_data) {
          const table = checks.locator("table.clinicData");
          assert.equal((await table.locator("caption").innerText()).trim(), topic.chart_data.title, topic.id);
          assert.deepEqual((await table.locator("thead th").allInnerTexts()).map((text) => text.trim()),
            topic.chart_data.columns.map(String), topic.id);
          assert.deepEqual(await table.locator("tbody tr").evaluateAll((rows) =>
            rows.map((row) => [...row.cells].map((cell) => cell.textContent.trim()))),
          topic.chart_data.rows.map((row) => row.map(String)), topic.id);
          const overflow = await table.evaluate((element) => element.scrollWidth - element.parentElement.clientWidth);
          assert.ok(overflow <= 1, `${topic.id} data table overflows by ${overflow}px`);
        }
        if (topic.model_check) {
          const disclosure = checks.locator("details.exerciseOption");
          assert.equal(await disclosure.evaluate((element) => element.open), false, topic.id);
          assert.equal((await disclosure.locator("summary").innerText()).trim(), topic.model_check.title, topic.id);
          await disclosure.locator("summary").click();
          assert.match(await disclosure.locator("p").innerText(), new RegExp(topic.model_check.body.slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
          const href = await disclosure.locator("p a").getAttribute("href");
          assert.match(href ?? "", new RegExp(`/data-atlas/${topic.model_check.target}/`), topic.id);
        }
      }
    });
  });
}

for (const [label, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
]) {
  test(`schema 52 acceptance examples on ${label}`, async () => {
    await withPage("chromium", viewport, async (page) => {
      const catalog = await readCatalogue();
      const pages = atlasPages(catalog);
      let testedGroups = 0;
      for (const id of ["data_disciplines", "data_analytics_lifecycle", "probability_distribution_functions"]) {
        const topic = pages.find((item) => item.id === id);
        assert.ok(topic, `Missing catalogue topic ${id}`);
        await open(page, `/data-atlas/${id}/`);
        const section = page.locator(`[data-atlas-topic="${id}"]`);
        for (const [index, box] of topic.example_boxes.entries()) {
          const rendered = section.locator(`[data-example-box="${index}"]`);
          assert.equal(await rendered.count(), 1, `${id}: box ${index}`);
          const introductions = await rendered.locator(":scope > .exampleLead").allTextContents();
          assert.deepEqual(introductions.map((text) => text.replace(/\s+/g, " ").trim()),
            box.introduction.map((text) => text.replace(/\s+/g, " ").trim()), `${id}: box ${index} introduction`);
          const rows = rendered.locator(":scope > details");
          const captions = await rows.locator(":scope > summary").allTextContents();
          assert.deepEqual(captions.map((text) => text.replace(/\s+/g, " ").trim()),
            box.groups.map((group) => `${group.label} · ${group.description}`), `${id}: box ${index} rows`);
          for (let row = 0; row < await rows.count(); row++) {
            assert.equal(await rows.nth(row).evaluate((element) => element.open), false,
              `${id}: box ${index} row ${row} should start closed`);
          }

        }
        const groupCount = (topic.example_boxes || []).reduce((sum, box) => sum + (box.groups?.length || 0), 0);
        testedGroups += groupCount;
        if (groupCount) {
          const row = section.locator("[data-example-group] > summary").first();
          await row.focus();
          await row.press("Enter");
          assert.equal(await row.locator("..").evaluate((element) => element.open), true, `${id}: keyboard disclosure`);
          await row.press("Enter");
          assert.equal(await row.locator("..").evaluate((element) => element.open), false, `${id}: keyboard collapse`);
        } else {
          assert.equal(await section.locator("[data-example-group]").count(), 0, `${id}: catalogue declares no example groups`);
        }
        const overflow = await page.locator("#content").evaluate((content) => content.scrollWidth - content.clientWidth);
        assert.ok(overflow <= 2, `${id}: content overflows by ${overflow}px`);
      }
      assert.ok(testedGroups > 0, "Acceptance topics must include catalogue example groups");

      const calcOwner = pages.find((entry) => entry.examples?.some((example) => example.id === "calc-1")).id;
      await open(page, `/data-atlas/${calcOwner}/#code-calc-1`);
      const snippet = page.locator(`[data-atlas-topic="${calcOwner}"] #code-calc-1`);
      await snippet.waitFor({ state: "visible" });
      assert.match(await snippet.innerText(), /10\.0%[\s\S]*12\.0%/);
      assert.equal(await snippet.locator("xpath=ancestor::details[contains(@class,'exampleCode')]").evaluate((element) => element.open), true);
      const run = snippet.getByRole("button", { name: /^Run Python example:/ });
      assert.equal(await run.evaluate((element) => getComputedStyle(element).backgroundColor), "rgb(0, 110, 100)");

      const target = "probability_distribution_functions";
      const previous = catalog.reading_order[catalog.reading_order.indexOf(target) - 1];
      await open(page, `/data-atlas/${previous}/`);
      await page.locator("#next").click();
      await page.waitForURL(`**/data-atlas/${target}/`);
      const topic = pages.find((item) => item.id === target);
      const lastBox = topic.example_boxes.length - 1;
      const labels = await page.locator(`[data-atlas-topic="${target}"] [data-example-box="${lastBox}"] > details > summary`).allTextContents();
      assert.deepEqual(labels.map((text) => text.replace(/\s+/g, " ").trim()),
        topic.example_boxes[lastBox].groups.map((group) => `${group.label} · ${group.description}`));
    });
  });

  test(`chapter endings and examples render on ${label} and client navigation`, async () => {
    await withPage("chromium", viewport, async (page) => {
      const catalog = await readCatalogue();
      const pages = atlasPages(catalog);
      const ending = pages.find((entry) => entry.id === "data-science-further");
      await open(page, `/data-atlas/${ending.id}/`);
      const recap = page.locator(`[data-atlas-topic="${ending.id}"] .atlasEnding`);
      assert.equal(await recap.count(), 1);
      assert.equal(await recap.locator(".recapTopic").count(), ending.gap.topics.length);
      assert.equal(await recap.locator(".recap tbody tr").count(), ending.chapter_end.formula_numbers.length);
      assert.equal(await recap.locator(".recap").evaluate((element) => element.open), false);

      const hospital = pages.find((entry) => entry.worked_example?.comparison?.rows?.length);
      assert.ok(hospital, "The catalogue supplies no worked-example comparison");
      await open(page, `/data-atlas/${hospital.id}/`);
      const worked = page.locator(`[data-atlas-topic="${hospital.id}"] details.workedExample`);
      await worked.locator(":scope > summary").click();
      assert.equal(await worked.locator(".atlasCase .caseRates > div").count(),
        hospital.worked_example.comparison.rows.length);
      assert.ok(await worked.locator(".atlasCase .caseRates").isVisible());

      const id = "time_series_anomalies";
      const previous = catalog.reading_order[catalog.reading_order.indexOf(id) - 1];
      await open(page, `/data-atlas/${previous}/`);
      await page.locator("#next").click();
      await page.waitForURL(`**/data-atlas/${id}/`);
      assert.equal(await page.locator(`[data-atlas-topic="${id}"] .atlasEnding`).count(), 1);
    });
  });

  test(`all catalogue chapter endings and resources render on ${label}`, async () => {
    await withPage("chromium", viewport, async (page) => {
      const catalog = await readCatalogue();
      const endings = atlasPages(catalog).filter((entry) => entry.chapter_end);
      let subjects = 0;
      for (const ending of endings) {
        await open(page, `/data-atlas/${ending.id}/`);
        const recap = page.locator(`[data-atlas-topic="${ending.id}"] .atlasEnding`);
        const expected = ending.study_topics || ending.gap.topics;
        assert.equal(await recap.count(), 1);
        const headingWeights = await recap.locator(":scope > h2").evaluateAll((headings) =>
          headings.map((heading) => getComputedStyle(heading).fontWeight));
        assert.ok(headingWeights.length > 0 && headingWeights.every((weight) => Number(weight) === 400),
          `${ending.id}: recap section headings must use normal weight`);
        assert.equal(await recap.locator(".recapTopic").count(), expected.length);
        const resources = recap.locator(".recapTopic > details[data-tech='External resources']");
        assert.equal(await resources.count(), expected.length);
        assert.equal(await resources.evaluateAll((items) => items.filter((item) => item.open).length), 0);
        subjects += expected.length;
      }
      assert.ok(endings.length, "The catalogue supplies no chapter endings");
      assert.equal(subjects, endings.reduce((sum, ending) => sum + (ending.study_topics || ending.gap.topics).length, 0));
    });
  });
}

test("project stages restore direct examples and browser history", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    const catalog = await readCatalogue();
    const pages = atlasPages(catalog);
    const steps = catalog.applied_project.stages.flatMap((stage, index) =>
      stage.examples.map((step) => ({
        index, step,
        example: pages.find((item) => item.id === step.subject)?.examples?.find((example) => example.id === step.example),
      })));
    const match = steps.find(({ example }) => example?.visibility === "project-or-direct") ||
      steps.find(({ example }) => example);
    assert.ok(match, "A project example is needed for this check");
    await open(page, `/data-atlas/${catalog.applied_project.overview}/`);
    const project = page.locator(".stageProject");
    await project.locator(":scope > summary").click();
    await project.locator("select[data-project-stage]").selectOption(String(match.index));
    const panel = project.locator(`#stagePanel${match.index}`);
    assert.ok(await panel.isVisible());
    await panel.locator("details > summary").click();
    await panel.locator(`a[href$="#${match.step.example}"]`).click();
    await page.waitForURL(`**/data-atlas/${match.step.subject}/#${match.step.example}`);
    const target = page.locator(`#${match.step.example}`);
    await target.waitFor({ state: "visible" });
    if (match.example.visibility === "project-or-direct") {
      assert.equal(await target.locator("xpath=ancestor::div[contains(@class,'directSample')]").count(), 1);
    }
    await page.goBack();
    await page.waitForURL(`**/data-atlas/${catalog.applied_project.overview}/#stagePanel${match.index}`);
    await page.locator(`#stagePanel${match.index}`).waitFor({ state: "visible" });
    assert.equal(await project.locator("select[data-project-stage]").inputValue(), String(match.index));
  });
});

for (const name of ["chromium", "firefox"]) {
  test(`${name}: catalogue demo labels survive language preferences`, async () => {
    const catalog = await readCatalogue();
    const labels = [catalog.directory_pages.demos.overview_label,
      ...catalog.demo_pages.filter((item) => item.publication_status !== "private_evaluation")
        .map((item) => item.menu_title || item.name)];
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      for (const language of ["en", "fr", "de"]) {
        await withPage(name, viewport, async (page) => {
          await page.addInitScript((value) => localStorage.setItem("site-language", value), language);
          const response = await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
          assert.equal(response.status(), 200);
          const toggle = page.locator(".navbar-toggler");
          if (await toggle.isVisible()) await toggle.click();
          const menu = page.locator("#nav-menu-demos");
          await menu.click();
          const links = menu.locator("..").locator(".dropdown-menu a.dropdown-item");
          assert.deepEqual((await links.allTextContents()).map((text) => text.trim()), labels);
          assert.ok(await links.first().isVisible());
          assert.equal(new URL(await page.locator(".demo-home-link").getAttribute("href"), origin).pathname, "/demos/");
        });
      }
    }
  });

  test(`${name}: direct topic, automatic orientation and rapid navigation`, async () => {
    const catalog = await readCatalogue();
    const nextId = catalog.reading_order[catalog.reading_order.indexOf("python-overview") + 1];
    const nextTopic = atlasPages(catalog).find((topic) => topic.id === nextId);
    assert.ok(nextTopic?.path, "Python overview must have a following catalogue graphic");
    await withPage(name, { width: 1600, height: 900 }, async (page) => {
      await open(page, "/data-atlas/python-overview/");
      for (const [width, height, layout, path] of [
        [550, 900, "portrait", "/portrait/python-overview.svg"],
        [2680, 1550, "original", "/tools-graphs/python-overview.svg"],
        [550, 900, "portrait", "/portrait/python-overview.svg"],
        [1600, 900, "original", "/tools-graphs/python-overview.svg"],
        [550, 900, "portrait", "/portrait/python-overview.svg"],
      ]) {
        await page.setViewportSize({ width, height });
        await graphic(page, "python-overview", layout, path);
        await page.waitForFunction(() => {
          const section = document.querySelector('[data-atlas-topic="python-overview"]');
          const content = document.querySelector("#content");
          return location.pathname === "/data-atlas/python-overview/" && section && content &&
            Math.abs(section.getBoundingClientRect().top - content.getBoundingClientRect().top) < 3;
        });
      }
      await page.locator("#next").click();
      await page.waitForURL(`**/data-atlas/${nextId}/**`);
      await page.setViewportSize({ width: 1600, height: 900 });
      await graphic(page, nextId, "original", `/${nextTopic.path}`);
      await page.locator("#prev").click();
      await page.waitForURL("**/data-atlas/python-overview/**");
      await graphic(page, "python-overview", "original", "/tools-graphs/python-overview.svg");
    });
  });

  test(`${name}: continuous scrolling across Atlas topics stays fluent`, async (t) => {
    for (const [start, viewport, cpuSlowdown] of [
      ["bi_overview", { width: 1600, height: 900 }, 1],
      ["mqtt", { width: 1224, height: 872 }, 1],
      ["mqtt", { width: 390, height: 844 }, 4],
    ]) {
      await withPage(name, viewport, async (page) => {
        // Programmatic scrollTop writes on #content cancel smooth wheel animations and touch momentum on devices.
        await page.addInitScript(() => {
          const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
          window.__atlasScrollWrites = [];
          Object.defineProperty(Element.prototype, "scrollTop", {
            configurable: true,
            get() { return descriptor.get.call(this); },
            set(value) {
              if (this.id === "content") window.__atlasScrollWrites.push(new Error().stack.split("\n")[2]?.trim());
              descriptor.set.call(this, value);
            },
          });
        });
        // A mid-range phone runs scripts several times slower than the test machine.
        if (cpuSlowdown > 1 && name === "chromium") {
          await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpuSlowdown });
        }
        await open(page, `/data-atlas/${start}/`);
        const consent = page.locator("#termsfeed-com---nb");
        if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => {
          const pane = document.querySelector("#content");
          const samples = [];
          window.__atlasScrollProbe = { samples, stop: false };
          let anchor = null;
          let anchorOffset = 0;
          // Visible movement of the section under the toolbar, immune to compensated scrollTop corrections.
          const frame = (time) => {
            const paneTop = pane.getBoundingClientRect().top;
            const moved = anchor?.isConnected ? anchorOffset - (anchor.getBoundingClientRect().top - paneTop) : 0;
            anchor = [...pane.querySelectorAll(":scope > section[data-atlas-topic]")]
              .find((section) => section.getBoundingClientRect().bottom > paneTop + 1) || null;
            anchorOffset = anchor ? anchor.getBoundingClientRect().top - paneTop : 0;
            samples.push({ time, moved, topic: location.pathname });
            if (!window.__atlasScrollProbe.stop) requestAnimationFrame(frame);
          };
          requestAnimationFrame(frame);
        });
        const box = await page.locator("#content").boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        const phases = [];
        // Upwards first so unloaded previous topics are prepended mid-scroll, then a fast downward pass.
        for (const [direction, delta, pause] of [[-1, 240, 40], [1, 600, 20]]) {
          const phaseStart = await page.evaluate(() => {
            window.__atlasScrollWrites.length = 0;
            return window.__atlasScrollProbe.samples.length;
          });
          for (let step = 0; step < 60; step++) {
            await page.mouse.wheel(0, direction * delta);
            await page.waitForTimeout(pause);
          }
          await page.waitForTimeout(600);
          phases.push({ direction, start: phaseStart, ...await page.evaluate(() => ({
            end: window.__atlasScrollProbe.samples.length, writes: [...window.__atlasScrollWrites],
          })) });
        }
        const samples = await page.evaluate(() => {
          window.__atlasScrollProbe.stop = true;
          return window.__atlasScrollProbe.samples;
        });
        for (const { direction, start: first, end, writes } of phases) {
          const slice = samples.slice(first, end);
          const gaps = slice.slice(1).map((sample, i) => sample.time - slice[i].time);
          const reversals = slice.filter(({ moved }) => moved * direction < -2)
            .map(({ moved, topic }) => ({ moved: Math.round(moved), topic }));
          const topics = new Set(slice.map((sample) => sample.topic));
          const long = gaps.filter((gap) => gap > 100);
          const report = `${name} ${start} ${viewport.width}x${viewport.height} cpu/${cpuSlowdown} ${direction > 0 ? "down" : "up"}: ${topics.size} topics, ` +
            `${slice.length} frames, max frame ${Math.round(Math.max(...gaps))}ms, ${long.length} frames >100ms ` +
            `(${long.map(Math.round).join(", ")}), reversals ${JSON.stringify(reversals.slice(0, 5))}, ` +
            `${writes.length} programmatic scrollTop writes ${JSON.stringify([...new Set(writes)])}`;
          t.diagnostic(report);
          await mkdir(".atlas-dev", { recursive: true });
          await appendFile(".atlas-dev/scroll-fluency.log", `${new Date().toISOString()} ${report}\n`);
          assert.ok(topics.size >= 2, `Scrolling must cross a topic boundary: ${report}`);
          assert.equal(reversals.length, 0, `Content moved against the scroll direction: ${report}`);
          assert.ok(Math.max(...gaps) < 250, `Scrolling froze: ${report}`);
        }
      });
    }
  });

  test(`${name}: topic starts stay aligned while neighbouring topics load`, async () => {
    for (const viewport of [{ width: 2373, height: 1152 }, { width: 390, height: 844 }]) {
      await withPage(name, viewport, async (page) => {
        await page.addInitScript(() => {
          localStorage.setItem("dataAtlas.openExamples", JSON.stringify(["Python"]));
          const NativeResizeObserver = window.ResizeObserver;
          window.ResizeObserver = class extends NativeResizeObserver {
            constructor(callback) {
              super((entries, observer) => {
                if (entries.some((entry) => entry.target.matches("section[data-atlas-topic]"))) {
                  setTimeout(() => callback(entries, observer), 100);
                } else callback(entries, observer);
              });
            }
          };
          const animationFrame = window.requestAnimationFrame;
          window.requestAnimationFrame = (callback) => animationFrame((time) => {
            const previous = document.querySelector('#content > section[data-atlas-topic="data_analytics_introduction"]');
            const current = document.querySelector('#content > section[data-atlas-topic="bi_overview"]');
            if (previous && current && !previous.dataset.testResized) {
              const figure = previous.querySelector("figure");
              figure.style.minHeight = `${figure.getBoundingClientRect().height + 240}px`;
              previous.dataset.testResized = "true";
            }
            callback(time);
          });
        });
        const aligned = async () => {
          await page.locator('[data-atlas-topic="data_analytics_introduction"] > figure object.atlas')
            .waitFor({ state: "attached" });
          await page.waitForLoadState("networkidle");
          const offset = await page.evaluate(() => {
            const pane = document.querySelector("#content");
            const section = pane.querySelector('[data-atlas-topic="bi_overview"]');
            return section.getBoundingClientRect().top - pane.getBoundingClientRect().top;
          });
          assert.ok(Math.abs(offset) <= 2, `BI topic start moved ${offset}px beneath the toolbar`);
        };
        await open(page, "/data-atlas/bi_overview/");
        await aligned();
        await page.reload({ waitUntil: "domcontentloaded" });
        await aligned();
        await open(page, "/data-atlas/data_disciplines/");
        const consent = page.locator("#termsfeed-com---nb");
        if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
        if (viewport.width < 1200) await page.locator("#menu").click();
        await page.locator('#tree a[data-nav-id="bi_overview"]').click();
        await page.waitForURL("**/data-atlas/bi_overview/");
        await aligned();
        await page.locator("#content").evaluate((pane) => { pane.scrollTop += 200; });
        await page.waitForFunction(() => history.state?.offset >= 190);
        await page.locator("#next").click();
        await page.waitForURL("**/data-atlas/business_intelligence_introduction/");
        await page.goBack();
        await page.waitForURL("**/data-atlas/bi_overview/");
        await page.waitForFunction(() => {
          const pane = document.querySelector("#content");
          const section = pane.querySelector('[data-atlas-topic="bi_overview"]');
          return section && Math.abs(pane.scrollTop - section.offsetTop - 200) <= 2;
        });
      });
    }
  });

  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    test(`${name}: ${label} sidebar and main menu`, async () => {
      await withPage(name, viewport, async (page) => {
        await open(page, "/data-atlas/python-overview/");
        await page.waitForLoadState("networkidle");
        const consent = page.locator("#termsfeed-com---nb");
        if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
          `${label} layout must not overflow the viewport`);
        if (label === "mobile") await page.locator("#menu").click();
        assert.ok(await page.locator("#panel").isVisible());
        assert.ok(await page.locator(".tools-home-link").evaluate((link) => link.classList.contains("active")));
        assert.ok(await page.locator("#nav-menu-tools").evaluate((link) => link.classList.contains("active")));
        assert.equal(await page.locator(".atlas-home-link").evaluate((link) => link.classList.contains("active")), false);
        const sidebar = await page.locator("#tree").evaluate((tree) => {
          const active = tree.querySelector('[aria-current="page"]').getBoundingClientRect();
          const bounds = tree.getBoundingClientRect();
          let branch = tree.querySelector('[aria-current="page"]');
          while (branch.parentElement !== tree) branch = branch.parentElement;
          let heading = branch.previousElementSibling;
          while (heading && !heading.classList.contains("atlas-tree-group")) heading = heading.previousElementSibling;
          const headingTop = heading.getBoundingClientRect().top - bounds.top;
          tree.scrollTop = tree.scrollHeight;
          return {
            headingTop, activeTop: active.top - bounds.top, height: tree.clientHeight,
            bottomSpace: bounds.bottom - tree.lastElementChild.getBoundingClientRect().bottom,
            panelBottom: tree.parentElement.getBoundingClientRect().bottom,
            treeBottom: bounds.bottom,
          };
        });
        assert.ok(Math.abs(sidebar.headingTop) <= 2, "the level-one sidebar heading should be at the top");
        assert.ok(sidebar.activeTop > sidebar.headingTop + 2, "the selected topic must remain below its level-one heading");
        assert.ok(sidebar.bottomSpace >= viewport.height * 0.3, "the sidebar should have space below the Tools section");
        assert.ok(sidebar.treeBottom <= sidebar.panelBottom + 2, "sidebar scrolling must remain within its panel");
        assert.equal(new URL(await page.locator(".atlas-sidebar-header h1 a").getAttribute("href"), origin).pathname,
          "/data-atlas/data_fundamentals/");
        await page.mouse.move(0, 0);
        const sidebarColors = await page.locator(".atlas-sidebar-header").evaluate((header) => ({
          background: getComputedStyle(header).backgroundColor,
          accent: getComputedStyle(header).borderBottomColor,
          title: getComputedStyle(header.querySelector("h1 a")).color,
          arrows: getComputedStyle(header.querySelector("#toggle")).color,
        }));
        assert.deepEqual(sidebarColors, {
          background: "rgb(25, 60, 82)", accent: "rgb(101, 205, 187)",
          title: "rgb(255, 255, 255)", arrows: "rgb(128, 231, 213)",
        });
        if (label === "desktop") {
          await page.locator(".atlas-sidebar-header h1 a").hover();
          assert.equal(await page.locator(".atlas-sidebar-header h1 a").evaluate((link) => getComputedStyle(link).color),
            "rgb(128, 231, 213)");
        }
        const ids = await page.locator("#tree a[data-nav-id]").evaluateAll((links) => links.map((link) => link.dataset.navId));
        assert.equal(new Set(ids).size, ids.length, "each topic must have one sidebar entry");
        const chapterWeight = await page.locator('#tree a[data-nav-id="data_science_introduction"]')
          .evaluate((link) => Number(getComputedStyle(link).fontWeight));
        assert.ok(chapterWeight <= 600, "sidebar chapter links should not be excessively bold");
        const catalog = await readCatalogue();
        assert.deepEqual(ids, catalog.reading_order, "sidebar order must match the complete catalogue reading order");
        const expected = ["data_fundamentals", "history_of_data", "data_disciplines", "computing_disciplines",
          "data_science_introduction", "data_analytics_introduction", "bi_overview", "analysis_overview", "data_engineering_introduction"];
        assert.ok(expected.every((id, i) => ids.includes(id) && (!i || ids.indexOf(expected[i - 1]) < ids.indexOf(id))),
          "sidebar chapters must follow the required order");
        const indent = await page.locator('#tree a[data-nav-id="data_disciplines"], #tree a[data-nav-id="computing_disciplines"]')
          .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().left + parseFloat(getComputedStyle(link).paddingLeft)));
        assert.ok(Math.abs(indent[0] - indent[1]) < 1, "Overview must align with the other chapter links");
        const sidebarLink = page.locator('#tree a[data-nav-id="python_basics"]');
        await sidebarLink.scrollIntoViewIfNeeded();
        const sidebarScroll = await page.locator("#tree").evaluate((tree) => tree.scrollTop);
        await page.locator("#tree").evaluate((tree) => {
          tree.addEventListener("click", () => { tree.dataset.clickScroll = String(tree.scrollTop); }, { capture: true, once: true });
        });
        await sidebarLink.click();
        await page.waitForURL("**/data-atlas/python_basics/**");
        await graphic(page, "python_basics", label === "mobile" ? "portrait" : "original",
          label === "mobile" ? "/portrait/python_basics.svg" : "/tools-graphs/python_basics.svg");
        if (label === "mobile") await page.locator("#menu").click();
        await page.waitForFunction(() => document.querySelector('#tree [aria-current="page"]')?.dataset.navId === "python_basics");
        const { sidebarScrollAfter, clickScroll } = await page.locator("#tree").evaluate((tree) =>
          ({ sidebarScrollAfter: tree.scrollTop, clickScroll: Number(tree.dataset.clickScroll) }));
        assert.ok(Math.abs(sidebarScrollAfter - clickScroll) <= 2,
          `sidebar navigation must preserve the sidebar scroll position: before=${sidebarScroll}, click=${clickScroll}, after=${sidebarScrollAfter}`);
        if (label === "mobile") await page.locator(".atlas-close").click();
        const toggle = page.locator(".navbar-toggler");
        if (await toggle.isVisible()) await toggle.click();
        await page.locator("#nav-menu-the-data-atlas").click();
        const atlasLinks = page.locator("#nav-menu-the-data-atlas").locator("..").locator(".dropdown-menu a.dropdown-item");
        assert.deepEqual(await atlasLinks.evaluateAll((links) => links.map((link) =>
          [link.textContent.trim(), new URL(link.href).pathname])),
        catalog.site_atlas_menu.map((item) => [item.label, `/data-atlas/${item.targets[0]}/`]));
        assert.ok(await atlasLinks.first().isVisible(), "Atlas dropdown must be visible");
        await page.locator("#nav-menu-demos").click();
        const demos = await page.locator("#nav-menu-demos").locator("..").locator(".dropdown-menu a.dropdown-item")
          .evaluateAll((links) => links.map((link) => [link.textContent.trim(), new URL(link.href).pathname]));
        assert.deepEqual(demos, [
          [catalog.directory_pages.demos.overview_label, catalog.directory_pages.demos.public_path],
          ...catalog.demo_pages.filter((item) => item.publication_status !== "private_evaluation")
            .map((item) => [item.menu_title || item.name, item.public_path]),
        ]);
        assert.ok(await page.locator("#nav-menu-demos").locator("..").locator(".dropdown-menu a.dropdown-item").first().isVisible());
        await page.locator('nav[aria-label="Site"] a[href*="/demos/business_intelligence/"]').first().click();
        await page.waitForURL("**/demos/business_intelligence/**");
        assert.ok(await page.locator('iframe[title="Luxembourg Population demo"]').isVisible());
        await page.frameLocator('iframe[title="Luxembourg Population demo"]').locator("body").waitFor();
        if (await toggle.isVisible()) await toggle.click();
        await page.locator("#nav-menu-tools").click();
        const tools = await page.locator("#nav-menu-tools").locator("..").locator(".dropdown-menu a.dropdown-item")
          .evaluateAll((links) => links.map((link) => [link.textContent.trim(), new URL(link.href).pathname]));
        assert.deepEqual(tools, catalog.site_tools_menu.map((item) => [item.label, `/data-atlas/${item.target}/`]));
        assert.ok(await page.locator("#nav-menu-tools").locator("..").locator(".dropdown-menu a.dropdown-item").first().isVisible());
        await page.locator('nav[aria-label="Site"] a[href*="/data-atlas/python-overview/"]').first().click();
        await page.waitForURL("**/data-atlas/python-overview/**");
        if (label === "mobile") await page.locator("#menu").click();
        await page.waitForFunction(() => {
          const tree = document.querySelector("#tree");
          const active = tree.querySelector('[aria-current="page"]');
          let branch = active;
          while (branch && branch.parentElement !== tree) branch = branch.parentElement;
          let heading = branch?.previousElementSibling;
          while (heading && !heading.classList.contains("atlas-tree-group")) heading = heading.previousElementSibling;
          return active?.dataset.navId === "python-overview" &&
            Math.abs(heading.getBoundingClientRect().top - tree.getBoundingClientRect().top) <= 2 &&
            active.getBoundingClientRect().top > heading.getBoundingClientRect().top + 2;
        });
      });
    });
  }

  test(`${name}: opening Atlas topics aligns their sidebar entry`, async () => {
    const catalog = await readCatalogue();
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      // Diagnostic: record programmatic writes to the reader's scroll position with their callers.
      await page.addInitScript(() => {
        const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
        const log = globalThis.__atlasScrollLog = [];
        Object.defineProperty(Element.prototype, "scrollTop", {
          configurable: true,
          get() { return descriptor.get.call(this); },
          set(value) {
            if (this.id === "content") {
              const before = descriptor.get.call(this);
              descriptor.set.call(this, value);
              const caller = (new Error().stack || "").split("\n").slice(1, 4)
                .map((line) => line.trim().replace(/https?:\/\/[^/]+/, "")).join(" < ");
              log.push(`${Math.round(performance.now())}ms ${Math.round(before)}->${Math.round(value)}=${Math.round(descriptor.get.call(this))} ${caller}`);
              if (log.length > 30) log.shift();
            } else descriptor.set.call(this, value);
          },
        });
      });
      for (const id of ["data_analytics_lifecycle", "data_visualization_principles",
        catalog.reading_order.at(-1), catalog.tools_navigation[0].landing]) {
        await open(page, `/data-atlas/${id}/`);
        await waitForSidebarL1AtTop(page, id);
      }
      for (const { landing } of catalog.tools_navigation) {
        await open(page, `/data-atlas/${landing}/`);
        await waitForSidebarL1AtTop(page, landing);
        const toolsLandingState = (id) => {
          const tree = document.querySelector("#tree");
          const active = tree.querySelector('[aria-current="page"]');
          const heading = tree.querySelector(`[data-tree-group="tools-${id}"] > summary`);
          let branch = active;
          while (branch && branch.parentElement !== tree) branch = branch.parentElement;
          let groupHeading = branch?.previousElementSibling;
          while (groupHeading && !groupHeading.classList.contains("atlas-tree-group")) {
            groupHeading = groupHeading.previousElementSibling;
          }
          const content = document.querySelector("#content");
          const section = content.querySelector(`:scope > section[data-atlas-topic="${id}"]`);
          const state = {
            active: active?.dataset.navId ?? null,
            heading: Boolean(heading),
            groupHeading: groupHeading?.textContent.trim().slice(0, 60) ?? null,
            groupOffset: groupHeading ? groupHeading.getBoundingClientRect().top - tree.getBoundingClientRect().top : null,
            sectionOffset: section ? section.getBoundingClientRect().top - content.getBoundingClientRect().top : null,
            scrollTop: content.scrollTop,
            scrollHeight: content.scrollHeight,
            sections: [...content.querySelectorAll(":scope > section[data-atlas-topic]")]
              .map((node) => `${node.dataset.atlasTopic}@${node.offsetTop}+${Math.round(node.offsetHeight)}`),
            scrollWrites: globalThis.__atlasScrollLog?.slice(-12),
          };
          state.ok = state.active === id && state.heading && state.groupHeading !== null &&
            Math.abs(state.groupOffset) <= 2 && state.sectionOffset !== null && Math.abs(state.sectionOffset) <= 2;
          return state;
        };
        let state;
        for (const deadline = Date.now() + 30000; Date.now() < deadline;) {
          state = await page.evaluate(toolsLandingState, landing);
          if (state.ok) break;
          await page.waitForTimeout(100);
        }
        assert.ok(state.ok, `Tools landing ${landing} did not align its sidebar group and section: ${JSON.stringify(state)}`);
        const indents = await page.locator(`#tree [data-tree-group="tools-${landing}"]`).evaluate((cluster) => {
          const children = [...cluster.children].filter((child) => child.matches("a, details"));
          children.filter((child) => child.matches("details")).forEach((child) => { child.open = true; });
          const textLeft = (link) => link.getBoundingClientRect().left + parseFloat(getComputedStyle(link).paddingLeft);
          return {
            siblings: children.map((child) => textLeft(child.matches("a") ? child : child.querySelector(":scope > summary > a"))),
            descendants: [...cluster.querySelectorAll('a[data-nav-level="4"]')].map(textLeft),
            step: parseFloat(getComputedStyle(cluster.querySelector(":scope > summary"), "::before").width),
          };
        });
        assert.ok(indents.siblings.every((left) => Math.abs(left - indents.siblings[0]) < 1),
          "sibling tool links must have matching indentation");
        assert.ok(indents.step > 0 && indents.descendants.every((left) =>
          Math.abs(left - indents.siblings[0] - indents.step) < 1),
          "nested tool links must be indented one level");
      }
    });
  });

  test(`${name}: parent links show their heading and first topic`, async () => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await withPage(name, viewport, async (page) => {
        for (const path of ["/", "/fr/", "/de/"]) {
          await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
          const consent = page.locator("#termsfeed-com---nb");
          if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
          await page.locator(".navy-atlas-band").click();
          await page.waitForURL("**/data-atlas/");
          await page.waitForFunction(() => document.querySelector("#position")?.textContent.includes("/"));
          if (viewport.width < 1200) await page.locator("#menu").click();
          const state = await page.locator("#tree").evaluate((tree) => {
            const heading = tree.querySelector(".atlas-tree-group");
            const active = tree.querySelector('[aria-current="page"]');
            return {
              headingTop: heading.getBoundingClientRect().top - tree.getBoundingClientRect().top,
              headingTarget: heading.querySelector("a").pathname,
              activeTarget: active.pathname,
              activeId: active.dataset.navId,
              contentId: document.querySelector("#content > section")?.dataset.atlasTopic,
            };
          });
          assert.ok(Math.abs(state.headingTop) <= 2, `${path}: level-one parent heading must be at the top`);
          assert.equal(state.headingTarget, state.activeTarget);
          assert.equal(state.activeId, state.contentId);
        }
      });
    }

    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      await open(page, "/data-atlas/");
      const links = await page.locator("#tree > .atlas-tree-group > a").evaluateAll((anchors) =>
        anchors.map((anchor) => anchor.pathname));
      for (const path of links) {
        await open(page, path);
        await page.waitForFunction((target) => {
          const tree = document.querySelector("#tree");
          const heading = [...tree.querySelectorAll(":scope > .atlas-tree-group")]
            .find((group) => group.querySelector(":scope > a")?.pathname === target);
          const active = tree.querySelector('[aria-current="page"]');
          const section = [...document.querySelectorAll("#content > section")]
            .find((element) => element.dataset.atlasTopic === active?.dataset.navId);
          const content = document.querySelector("#content");
          return heading && active?.pathname === target && section?.dataset.atlasTopic === active.dataset.navId &&
            Math.abs(heading.getBoundingClientRect().top - tree.getBoundingClientRect().top) <= 2 &&
            active.getBoundingClientRect().top >= tree.getBoundingClientRect().top &&
            Math.abs(section.getBoundingClientRect().top - content.getBoundingClientRect().top) <= 2;
        }, path);
      }
    });
  });

  test(`${name}: Tools heading, menu highlight and split-button styling`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      const catalog = await readCatalogue();
      const landing = catalog.chapters.find((chapter) => chapter.id === "tools").landing;
      await open(page, "/data-atlas/data_fundamentals/");
      for (const width of [1285, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const logoWidth = await page.locator("#quarto-header .navbar-logo:visible").evaluate((element) => element.getBoundingClientRect().width);
        assert.ok(Math.abs(logoWidth - Math.min(width * 0.215, 280)) < 2,
          `Desktop logo follows the prototype at ${width}px`);
      }
      const toolsHome = page.locator(".tools-home-link");
      assert.equal(new URL(await toolsHome.getAttribute("href"), origin).pathname, `/data-atlas/${landing}/`);
      assert.equal(await toolsHome.evaluate((link) => link.classList.contains("active")), false);
      assert.ok(await page.locator(".atlas-home-link").evaluate((link) => link.classList.contains("active")));
      await page.locator("#nav-menu-tools").hover();
      await page.waitForFunction(() => [...document.querySelectorAll(".tools-nav > .nav-link")]
        .every((link) => getComputedStyle(link).backgroundColor === "rgb(0, 107, 102)"));
      const hoverColors = await page.locator(".tools-nav > .nav-link").evaluateAll((links) =>
        links.map((link) => getComputedStyle(link).backgroundColor));
      assert.equal(hoverColors[0], hoverColors[1], "the heading and dropdown form one highlighted control");
      assert.notEqual(hoverColors[0], "rgba(0, 0, 0, 0)");
      const dropdownItem = page.locator(".tools-nav .dropdown-item").first();
      const dropdownState = await page.locator(".tools-nav").evaluate((menu) => ({
        expanded: menu.querySelector(".dropdown-toggle").getAttribute("aria-expanded"),
        shown: menu.querySelector(".dropdown-menu").classList.contains("show"),
        hovered: menu.matches(":hover"),
        focused: menu.contains(document.activeElement),
      }));
      assert.equal(dropdownState.expanded, "true", `Tools menu should open on hover: ${JSON.stringify(dropdownState)}`);
      await dropdownItem.hover();
      const [foreground, background] = await dropdownItem.evaluate((item) => {
        const style = getComputedStyle(item);
        return [style.color, style.backgroundColor].map((color) => {
          const channels = color.match(/\d+/g).slice(0, 3).map((value) => {
            const channel = Number(value) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
        });
      });
      assert.ok(foreground > background && (foreground + 0.05) / (background + 0.05) >= 4.5,
        "hovered dropdown text must be light and have sufficient contrast");
      await page.mouse.move(0, 0);
      for (const [heading, toggle] of [
        [".atlas-home-link", "#nav-menu-the-data-atlas"],
        [".tools-home-link", "#nav-menu-tools"],
      ]) {
        const corners = await page.evaluate(([a, b]) => {
          const left = getComputedStyle(document.querySelector(a));
          const right = getComputedStyle(document.querySelector(b));
          return [left.borderTopRightRadius, left.borderBottomRightRadius, right.borderTopLeftRadius, right.borderBottomLeftRadius];
        }, [heading, toggle]);
        assert.deepEqual(corners, ["0px", "0px", "0px", "0px"]);
      }
      await toolsHome.click();
      await page.waitForURL(`**/data-atlas/${landing}/**`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelector(".tools-home-link")?.classList.contains("active"));
      assert.ok(await toolsHome.evaluate((link) => link.classList.contains("active")));
      assert.equal(await page.locator(".atlas-home-link").evaluate((link) => link.classList.contains("active")), false);
      const previous = catalog.reading_order[catalog.reading_order.indexOf(landing) - 1];
      await page.locator("#prev").click();
      await page.waitForURL(`**/data-atlas/${previous}/**`, { waitUntil: "domcontentloaded" });
      assert.ok(await page.locator(".atlas-home-link").evaluate((link) => link.classList.contains("active")));
      assert.equal(await toolsHome.evaluate((link) => link.classList.contains("active")), false);
      await page.locator("#next").click();
      await page.waitForURL(`**/data-atlas/${landing}/**`, { waitUntil: "domcontentloaded" });
      assert.ok(await toolsHome.evaluate((link) => link.classList.contains("active")));
      await page.locator(".atlas-home-link").click();
      await page.waitForURL("**/data-atlas/data_fundamentals/**", { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelector(".atlas-home-link")?.classList.contains("active"));
      assert.ok(await page.locator(".atlas-home-link").evaluate((link) => link.classList.contains("active")));
      assert.equal(await toolsHome.evaluate((link) => link.classList.contains("active")), false);
    });
  });

  test(`${name}: catalogue Tools groups and legacy links`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      const catalog = await readCatalogue();
      await open(page, "/data-atlas/python-overview/");
      for (const group of catalog.tools_navigation) {
        const cluster = page.locator(`details[data-tree-group="tools-${group.landing}"]`);
        const summary = cluster.locator(":scope > summary");
        assert.equal(await summary.locator("a").innerText(), group.label);
        assert.equal(new URL(await summary.locator("a").getAttribute("href"), origin).pathname,
          `/data-atlas/${group.landing}/`);
        if (await cluster.evaluate((element) => element.open)) await summary.click({ position: { x: 5, y: 8 } });
        assert.equal(await cluster.evaluate((element) => element.open), false);
        await summary.click({ position: { x: 5, y: 8 } });
        assert.equal(await cluster.evaluate((element) => element.open), true);
        for (const child of group.children) {
          assert.equal(await cluster.locator(`a[data-nav-id="${child.id}"]`).count(), 1);
        }
      }
      await page.waitForLoadState("networkidle");
      await page.goto(`${origin}/data-atlas/integrating_sensor_data/?source=bookmark#ha-interfaces`);
      await page.waitForURL("**/data-atlas/home_assistant/?source=bookmark#ha-interfaces");
      await page.locator("#ha-interfaces").waitFor({ state: "attached" });

      const pages = atlasPages(catalog);
      for (const source of pages.filter((entry) => entry.section_topic_aliases?.length)) {
        for (const fragment of source.section_topic_aliases) {
          const route = catalog.supplementary_routes?.[fragment];
          if (route?.source === source.id) {
            await page.waitForLoadState("networkidle");
            await page.goto(`${origin}/data-atlas/${source.id}/?source=bookmark#${fragment}`);
            await page.waitForURL(`**/data-atlas/${route.destination}/?source=bookmark${route.fragment ? `#${route.fragment}` : ""}`);
            continue;
          }
          const alias = catalog.further_aliases?.[fragment];
          if (alias) {
            await page.waitForLoadState("networkidle");
            await page.goto(`${origin}/data-atlas/${source.id}/?source=bookmark#${fragment}`);
            await page.waitForURL(`**/data-atlas/${alias}/?source=bookmark`);
            continue;
          }
          const owner = pages.find((entry) => entry.study_topics?.some((topic) => topic.id === fragment));
          assert.ok(owner, `Missing owner for ${fragment}`);
          await page.waitForLoadState("networkidle");
          await page.goto(`${origin}/data-atlas/${source.id}/?source=bookmark#${fragment}`);
          await page.waitForURL(`**/data-atlas/${owner.id}/?source=bookmark#${fragment}`);
          const article = page.locator(`article#${fragment}`);
          await article.waitFor({ state: "visible" });
          assert.equal(await article.locator(':scope > details > summary:text-is("External resources")').count(), 1);
          assert.equal(await article.locator(":scope > details").evaluate((element) => element.open), false);
        }
      }
    });
  });

  test(`${name}: formula recap opens for a direct row link`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      const catalog = await readCatalogue();
      const chapter = catalog.chapters.find((entry) => entry.formula_summary);
      const target = chapter.formula_summary.after_subject;
      const fragment = `formula-${chapter.id}-1`;
      await open(page, `/data-atlas/${target}/`);
      assert.equal(await page.locator(".recap").first().evaluate((element) => element.open), false);
      await page.goto(`${origin}/data-atlas/${target}/#${fragment}`);
      await page.waitForLoadState("networkidle");
      const response = await page.reload({ waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200);
      await page.waitForFunction((id) => document.getElementById(id)?.closest("details")?.open, fragment);
      assert.ok(await page.locator(`#${fragment} th a`).isVisible());
    });
  });

  test(`${name}: topic context remains visible while scrolling`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      await open(page, "/data-atlas/data_science_introduction/");
      const heading = page.locator('[data-atlas-topic="data_science_introduction"] > .subject');
      await page.locator("#content").evaluate((pane) => { pane.scrollTop += 500; });
      const pinned = await heading.evaluate((element) => {
        const pane = document.querySelector("#content");
        return { position: getComputedStyle(element).position, top: element.getBoundingClientRect().top,
          paneTop: pane.getBoundingClientRect().top + parseFloat(getComputedStyle(pane).paddingTop) };
      });

      assert.equal(pinned.position, "sticky");
      assert.ok(Math.abs(pinned.top - pinned.paneTop) < 2, "title must stay at the top of the reading pane");
      assert.ok(await heading.locator(".atlas-heading-share").isVisible(), "the pinned title keeps its sharing control");

      await open(page, "/data-atlas/sql_basics/#lu-sql-basics-1");
      await page.waitForFunction(() => {
        const title = document.querySelector('[data-atlas-topic="sql_basics"] > .subject');
        const target = document.querySelector("#lu-sql-basics-1");
        return title && target && target.getBoundingClientRect().top >= title.getBoundingClientRect().bottom - 1;
      }, null, { timeout: 10000 });

      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, "/data-atlas/data_science_introduction/");
      assert.notEqual(await heading.evaluate((element) => getComputedStyle(element).position), "sticky");
      const crumb = await page.locator("#crumb").evaluate((element) => {
        const last = element.lastElementChild.getBoundingClientRect();
        const box = element.getBoundingClientRect();
        return { font: parseFloat(getComputedStyle(element).fontSize), right: last.right, boxRight: box.right };
      });
      assert.ok(crumb.font >= 14 && crumb.right <= crumb.boxRight + 1, "the current breadcrumb must be readable and visible");
    });
  });

  test(`${name}: a pinned heading stays while content remains and gives way near the next heading`, async () => {
    await withPage(name, { width: 1600, height: 900 }, async (page) => {
      await open(page, "/data-atlas/bi_overview/");
      await page.waitForLoadState("load");
      const consent = page.locator("#termsfeed-com---nb");
      if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
      const current = page.locator('[data-atlas-topic="bi_overview"]');
      const next = page.locator('[data-atlas-topic="business_intelligence_introduction"]');
      if (!await next.count()) await page.locator("#load-after").click();
      await next.waitFor({ state: "attached" });
      await page.locator("#content").evaluate((pane) => {
        const section = pane.querySelector('[data-atlas-topic="bi_overview"]');
        pane.scrollTop = section.offsetTop + 200;
      });
      await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-atlas-topic="bi_overview"] .subject')).position === "sticky");
      await page.locator("#content").evaluate((pane) => {
        const next = pane.querySelector('[data-atlas-topic="business_intelligence_introduction"]');
        pane.scrollTop = next.offsetTop - pane.clientHeight * 0.65;
      });
      await page.waitForFunction(() => {
        const pane = document.querySelector("#content").getBoundingClientRect();
        const first = document.querySelector('[data-atlas-topic="bi_overview"] .subject');
        const next = document.querySelector('[data-atlas-topic="business_intelligence_introduction"] .subject');
        const box = next.getBoundingClientRect();
        return box.top < pane.bottom && box.bottom > pane.top &&
          getComputedStyle(first).position === "sticky" && box.top > pane.top + first.getBoundingClientRect().height;
      });
      await page.locator("#content").evaluate((pane) => {
        const first = pane.querySelector('[data-atlas-topic="bi_overview"] .subject');
        const next = pane.querySelector('[data-atlas-topic="business_intelligence_introduction"] .subject');
        const top = pane.getBoundingClientRect().top + parseFloat(getComputedStyle(pane).paddingTop);
        pane.scrollTop += next.getBoundingClientRect().top - top - first.getBoundingClientRect().height -
          parseFloat(getComputedStyle(pane).fontSize);
      });
      await page.waitForFunction(() =>
        getComputedStyle(document.querySelector('[data-atlas-topic="bi_overview"] .subject')).position === "relative");
      assert.equal(await current.locator(".subject").evaluate((heading) => getComputedStyle(heading).position), "relative");
    });
  });

  test(`${name}: edited SQL executes and Reset restores the example`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      await open(page, "/data-atlas/sql_basics/");
      const snippet = page.locator("#code-lu-sql-basics-1");
      await snippet.locator("xpath=ancestor::details[1]/summary").click();
      const editor = snippet.locator("textarea.atlas-code-editor");
      const original = await editor.inputValue();
      const separator = snippet.getByRole("separator", { name: "Resize code and results" });
      await separator.focus();
      const before = await separator.getAttribute("aria-valuenow");
      await separator.press("ArrowRight");
      assert.notEqual(await separator.getAttribute("aria-valuenow"), before);
      await snippet.getByRole("button", { name: "Hide results" }).click();
      assert.ok(await snippet.locator(".atlas-example-output").isHidden());
      await snippet.getByRole("button", { name: "Show both" }).click();
      assert.ok(await snippet.locator(".atlas-example-output").isVisible());
      await editor.fill("SELECT 7 AS browser_regression;");
      const run = snippet.getByRole("button", { name: /^Run SQLite example:/ });
      await run.click();
      await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 30000 });
      assert.match(await snippet.locator(".atlas-run-notice").innerText(), /Execution complete/);
      await snippet.locator(".atlas-example-output td").first().waitFor({ state: "visible", timeout: 30000 });
      await page.waitForFunction(() => document.querySelector("#code-lu-sql-basics-1 .atlas-example-output")?.textContent.includes("browser_regression"));
      assert.match(await snippet.locator(".atlas-example-output").innerText(), /\b7\b/);
      await snippet.getByRole("button", { name: "Reset example" }).click();
      assert.equal(await editor.inputValue(), original);
    });

  });

  test(`${name}: direct panel links require confirmation before loading`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      const requests = [];
      page.on("request", (request) => requests.push(request.url()));
      await open(page, "/data-atlas/python-overview/#python-pyodide");
      const panel = page.locator('details.atlasBenchmark[data-viewer$="/pyodide.html"]');
      const gate = panel.getByRole("button", { name: "Load full demo (18.53 MB)", includeHidden: true });
      await gate.waitFor({ state: "attached" });
      if (!await panel.evaluate((element) => element.open)) await panel.locator("summary").click();
      await gate.waitFor({ state: "visible" });
      assert.equal(await panel.locator("iframe").count(), 0);
      assert.ok(!requests.some((url) => new URL(url).pathname.endsWith("/pyodide.html")));
      await gate.click();
      await panel.locator("iframe").waitFor({ state: "visible" });
      assert.ok(requests.some((url) => new URL(url).pathname.endsWith("/pyodide.html")));
    });
  });

  test(`${name}: Atlas navigation button stays available and the logo also restores navigation`, async () => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await withPage(name, viewport, async (page) => {
        await open(page, "/data-atlas/python-overview/");
        const consent = page.locator("#termsfeed-com---nb");
        if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
        const toggle = page.locator("#atlas-bars-toggle");
        await toggle.click();
        assert.ok(await page.locator("#quarto-header").isHidden());
        assert.ok(await toggle.isVisible());
        assert.equal(await toggle.getAttribute("aria-label"), "Show navigation");
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        await toggle.click();
        assert.ok(await page.locator("#quarto-header").isVisible());
        await toggle.click();
        await page.locator(".prototype-restore").click();
        assert.ok(await page.locator("#quarto-header").isVisible());
        await toggle.click();
        await page.keyboard.press("Escape");
        assert.ok(await page.locator("#quarto-header").isVisible());
        assert.ok(await toggle.evaluate((button) => document.activeElement === button));
      });
    }
  });

  test(`${name}: saved notebook code is dark and readable`, async () => {
    await withPage(name, { width: 390, height: 844 }, async (page) => {
      await open(page, "/data-atlas/python-overview/");
      const notebook = page.locator(".atlasNotebook");
      const colors = await notebook.locator(".nbLine pre:not(.stdout)").evaluateAll((cells) => {
        const luminance = (color) => {
          const channels = color.match(/\d+/g).slice(0, 3).map((value) => {
            const channel = Number(value) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
        };
        return cells.map((cell) => {
          const background = luminance(getComputedStyle(cell).backgroundColor);
          const contrast = [cell, ...cell.querySelectorAll("span")]
            .filter((element) => element.textContent.trim())
            .map((element) => {
              const text = luminance(getComputedStyle(element).color);
              return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
            });
          return { background, contrast };
        });
      });
      assert.ok(colors.length > 0 && colors.every((cell) =>
        cell.background < 0.1 && cell.contrast.every((ratio) => ratio >= 4.5)));
      assert.match(await notebook.locator(".stdout").first().innerText(), /1600 annual records/);
    });
  });

  test(`${name}: demos and studies can hide and restore site navigation`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      for (const route of ["/demos/", "/studies/", "/demos/business_intelligence/", "/studies/luxembourg-population/"]) {
        const response = await page.goto(`${origin}${route}`, { waitUntil: "domcontentloaded" });
        assert.equal(response.status(), 200);
        const toggle = page.locator(".atlas-bars-toggle");
        await toggle.waitFor({ state: "visible" });
        const consent = page.locator("#termsfeed-com---nb");
        if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
        assert.equal(await toggle.getAttribute("aria-expanded"), "true");
        await toggle.click();
        assert.ok(await page.locator("#quarto-header").isHidden());
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        assert.equal(await page.locator("body").evaluate((body) => getComputedStyle(body).paddingTop), "0px");
        await page.keyboard.press("Escape");
        assert.ok(await page.locator("#quarto-header").isVisible());
        assert.equal(await toggle.getAttribute("aria-expanded"), "true");
        assert.ok(await toggle.evaluate((button) => document.activeElement === button));
      }
    });
  });

  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    test(`${name}: ${label} population demo divider resizes and stays aligned between methods`, async () => {
      await withPage(name, viewport, async (page) => {
        for (const route of ["/demos/business_intelligence/", "/demos/machine_learning/"]) {
          await page.goto(`${origin}${route}#present`, { waitUntil: "domcontentloaded" });
          const consent = page.locator("#termsfeed-com---nb");
          if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
          const frame = page.frameLocator(".population-demo-frame");
          const rail = frame.locator("#demoRail");
          await rail.waitFor({ state: "visible", timeout: 30000 });
          const toggle = rail.locator("#railToggle");
          if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
          await frame.locator("#liveView").click();
          const grip = frame.getByRole("separator", { name: "Resize source and report" });
          await grip.waitFor({ state: "visible" });
          const panel = frame.locator("#documentPanel");
          const dimension = label === "desktop" ? "width" : "height";
          const before = await panel.evaluate((element, key) => element.getBoundingClientRect()[key], dimension);
          const box = await grip.boundingBox();
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2;
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x + (label === "desktop" ? 120 : 0), y + (label === "mobile" ? 120 : 0), { steps: 10 });
          await page.mouse.up();
          const value = Number(await grip.getAttribute("aria-valuenow"));
          const resized = await panel.evaluate((element, key) => element.getBoundingClientRect()[key], dimension);
          assert.ok(Math.abs(resized - before) > 20, `${route}: dragging must resize the ${label} pane`);
          assert.notEqual(value, 50, `${route}: dragging must update the separator value`);
          if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
          await rail.locator('nav a[href$="#compare-js"]').click();
          await page.waitForURL(`**/${route.slice(1)}#compare-js`);
          await frame.locator('nav a[href$="#compare-js"][aria-current]').waitFor();
          assert.equal(Number(await grip.getAttribute("aria-valuenow")), value, `${route}: divider value after method switch`);
          if (label === "desktop") {
            const nextWidth = await frame.locator("#codePanel").evaluate((element) => element.getBoundingClientRect().width);
            assert.ok(Math.abs(nextWidth - resized) < 3, `${route}: divider moved between methods`);
          }
        }
      });
    });

    test(`${name}: ${label} population demo sidebars and methods`, async () => {
      await withPage(name, viewport, async (page) => {
        const engineRequests = [];
        page.on("request", (request) => {
          const path = new URL(request.url()).pathname;
          if (path.includes("/jupyterlite/") || /\/vendor\/(?:engine\.json|[^/]*duckdb[^/]*\.(?:bin|wasm))$/.test(path)) {
            engineRequests.push(path);
          }
        });
        for (const route of ["/demos/business_intelligence/", "/demos/machine_learning/"]) {
          engineRequests.length = 0;
          const response = await page.goto(`${origin}${route}`, { waitUntil: "domcontentloaded" });
          assert.equal(response.status(), 200);
          const consent = page.locator("#termsfeed-com---nb");
          if (await consent.isVisible()) await consent.locator(".cc-nb-reject").click();
          const frame = page.frameLocator(".population-demo-frame");
          const rail = frame.locator("#demoRail");
          await rail.waitFor({ state: "visible", timeout: 30000 });
          assert.equal(await frame.locator("#demoRail").count(), 1);
          assert.ok(await frame.locator("body > header").isHidden());
          assert.ok(await page.locator("#quarto-header").isVisible());
          await page.waitForFunction(() => {
            const demo = document.querySelector(".population-demo-frame");
            const header = document.querySelector("#quarto-header");
            return demo && header &&
              Math.abs(demo.getBoundingClientRect().height - (innerHeight - header.getBoundingClientRect().height)) <= 2;
          });
          const bounds = await page.locator(".population-demo-frame").boundingBox();
          const header = await page.locator("#quarto-header").boundingBox();
          assert.ok(Math.abs(bounds.height - (viewport.height - header.height)) <= 2,
            "the demo frame must fill the viewport below the site header");

          const toggle = rail.locator("#railToggle");
          const initiallyExpanded = await toggle.getAttribute("aria-expanded");
          await toggle.click();
          assert.notEqual(await toggle.getAttribute("aria-expanded"), initiallyExpanded);
          if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();

          for (const method of ["analyse", "present", "compare-js", "compare-parquet", "explore"]) {
            if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
            await rail.locator(`nav a[href$="#${method}"]`).click();
            await page.waitForURL(`**/${route.slice(1)}#${method}`);
            await frame.locator(`nav a[href$="#${method}"][aria-current]`).waitFor();
            if (method === "present") {
              if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
              await frame.locator("#sourceView").click();
              for (const [file, selector] of [
                ["present.qmd", "#documentSource"],
                ["density-view.js", "#otherSource"],
              ]) {
                if (file !== "present.qmd") {
                  await frame.locator(`#sourceFiles button[data-file="${file}"]`).click();
                  await page.waitForFunction((name) => {
                    const demo = document.querySelector(".population-demo-frame")?.contentDocument;
                    const source = demo?.querySelector("#otherSource")?.contentDocument;
                    return source?.readyState === "complete" && source.location.pathname.endsWith(`/${name}.html`);
                  }, file);
                }
                const source = frame.frameLocator(selector).locator("pre").first();
                await source.waitFor({ state: "attached" });
                await source.evaluate((pre) => new Promise((resolve) => {
                  if (pre.ownerDocument.readyState === "complete") resolve();
                  else pre.ownerDocument.defaultView.addEventListener("load", resolve, { once: true });
                }));
                const colors = await source.evaluate((pre) => {
                  const luminance = (color) => {
                    const match = color.match(/\d+/g);
                    if (!match) throw new Error(`Cannot calculate contrast for color: ${color}`);
                    const channels = match.slice(0, 3).map((value) => {
                      const channel = Number(value) / 255;
                      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
                    });
                    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
                  };
                  const background = luminance(getComputedStyle(pre).backgroundColor);
                  const text = [pre, ...pre.querySelectorAll("span")].map((element) => luminance(getComputedStyle(element).color));
                  return { background, contrast: text.map((value) => (value + 0.05) / (background + 0.05)) };
                });
                assert.ok(colors.background < 0.1 && colors.contrast.every((ratio) => ratio >= 4.5),
                  `${file} must have a dark background with readable syntax`);
              }
              if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
              await frame.locator("#reportView").click();
            }
            if (method === "explore") {
              const report = frame.frameLocator("#result");
              const saved = report.locator("#saved-output");
              await saved.waitFor({ state: "visible", timeout: 30000 });
              assert.match(await saved.innerText(), /Saved report/);
              assert.ok(await saved.locator("svg").count() > 0, "The saved SQL report must include its graphics");
              const summary = await report.locator("#firstView").innerText();
              assert.match(summary, route.includes("business_intelligence") ? /690,959 residents/ : /300 forecasts per model/);
              assert.deepEqual(engineRequests, [], "Saved views must not start DuckDB or JupyterLite");
            }
            if (method === "compare-js") {
              const gate = frame.locator(".reportGate:not([hidden])");
              assert.equal(await gate.count(), 0, "Saved JavaScript reports have no load gate");
              await frame.locator("#result").waitFor({ state: "visible" });
              assert.equal(await frame.locator("#examplesView").count(), 0, "The obsolete Examples workspace must not be present");
              await frame.locator("#liveView").click();
              const exampleCode = frame.locator("#paint");
              await exampleCode.waitFor({ state: "visible" });
              const codeColors = await exampleCode.evaluate((pre) => {
                const luminance = (color) => {
                  const channels = color.match(/\d+/g).slice(0, 3).map((value) => {
                    const channel = Number(value) / 255;
                    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
                  });
                  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
                };
                const background = luminance(getComputedStyle(pre).backgroundColor);
                const text = [pre.querySelector("code"), ...pre.querySelectorAll("code span")]
                  .map((element) => luminance(getComputedStyle(element).color));
                return text.map((value) =>
                  (Math.max(value, background) + 0.05) / (Math.min(value, background) + 0.05));
              });
              assert.ok(codeColors.every((ratio) => ratio >= 4.5),
                `demo editor syntax must have readable contrast: ${codeColors.join(", ")}`);
              const separator = frame.getByRole("separator", { name: "Resize source and report" });
              await separator.focus();
              const before = await separator.getAttribute("aria-valuenow");
              await separator.press(label === "mobile" ? "ArrowDown" : "ArrowRight");
              assert.notEqual(await separator.getAttribute("aria-valuenow"), before);
              if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
              await rail.locator("#railFull").click();
              await frame.locator("#work[data-max]").waitFor({ state: "visible" });
              await page.keyboard.press("Escape");
              await frame.locator("#work[data-max]").waitFor({ state: "hidden" });
            }
          }
          await page.setViewportSize({ width: viewport.width, height: viewport.height - 100 });
          await page.waitForFunction(() => {
            const frame = document.querySelector(".population-demo-frame");
            const header = document.querySelector("#quarto-header");
            return Math.abs(frame.getBoundingClientRect().height -
              (window.innerHeight - header.getBoundingClientRect().height)) <= 2;
          });
          await page.setViewportSize(viewport);
        }
      });
    });
  }

  test(`${name}: chart tools and Self-Service BI use the integrated site`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      await open(page, "/data-atlas/javascript_chart_libraries/");
      const requests = [];
      page.on("request", (request) => requests.push(request.url()));
      const d3 = page.locator('atlas-tool-block[data-mode="d3"]');
      await d3.scrollIntoViewIfNeeded();
      const editor = d3.locator("textarea.editorMain");
      await editor.waitFor({ state: "visible", timeout: 30000 });
      await page.waitForFunction(() => document.querySelector('atlas-tool-block[data-mode="d3"]')?.shadowRoot
        ?.querySelector("textarea.editorMain")?.value.length > 0, null, { timeout: 30000 });
      assert.ok((await editor.inputValue()).length > 0);
      const original = await editor.inputValue();
      await editor.focus();
      await editor.press("Control+End");
      await page.keyboard.type("/sf");
      assert.equal(await editor.inputValue(), `${original}/sf`, "search shortcuts must remain editable code");
      assert.equal(await page.locator(".aa-DetachedContainer").isVisible(), false,
        "typing in a shadow editor must not open site search");
      await d3.getByRole("button", { name: "Reset example" }).click();
      await page.locator("#content").focus();
      await page.keyboard.press("/");
      await page.locator(".aa-DetachedContainer").waitFor({ state: "visible" });
      await page.keyboard.press("Escape");
      await d3.getByRole("button", { name: /^Run(?: ·|$)/ }).click();
      await d3.locator(".status").getByText("Chart updated.").waitFor({ timeout: 30000 });
      await d3.getByRole("button", { name: "Reset example" }).click();
      await d3.locator(".status").getByText("Original code, controls and chart restored.").waitFor({ timeout: 30000 });
      const plot = page.locator('atlas-tool-block[data-mode="plot"]');
      await plot.scrollIntoViewIfNeeded();
      const load = plot.getByRole("button", { name: /Start Plotly \(.*MB\)/ });
      await load.waitFor();
      assert.ok(!requests.some((url) => url.includes("/chart-data/plot.js")), "Plotly data must remain opt-in");
      await load.click();
      await plot.locator("textarea.editorMain").waitFor({ state: "visible", timeout: 30000 });

      const response = await page.goto(`${origin}/demos/self-service-bi/?tool=huey&dataset=11`, { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200);
      assert.ok(await page.locator("#quarto-header").isVisible());
      assert.equal(await page.locator("h1.title").count(), 1);
      const gate = page.getByRole("button", { name: /Start Huey \(.*MB\)/ });
      await gate.waitFor({ state: "visible", timeout: 30000 });
      assert.match(await gate.innerText(), /MB/);
      assert.equal(await page.locator("#topic").getAttribute("href"), "/data-atlas/self_service_bi/#bi-huey");
      assert.ok(page.url().includes("tool=huey") && page.url().includes("dataset=11"));
    });
  });
}

test("standalone application runtime files are served with their declared paths and module types", async () => {
  // interactions/standalone/units.json: owner documents and paths starting with
  // Demo-Luxembourg-Population/ are relative to the Atlas root; the others to standalone/.
  const units = JSON.parse(await readFile("assets/data_atlas/interactions/standalone/units.json", "utf8"));
  const atlasRoot = "/assets/data_atlas/";
  const standalone = `${atlasRoot}interactions/standalone/`;
  const paths = new Set([`${standalone}index.mjs`, `${standalone}units.json`]);
  for (const unit of Object.values(units)) {
    if (unit.owner) paths.add(atlasRoot + unit.owner);
    const files = [unit.decoder, unit.controller, unit.markup, unit.style, unit.map,
      ...Object.values(unit.inputs ?? {}), ...(unit.dependencies ?? []), ...(unit.onActivation ?? [])];
    for (const file of files) {
      if (!file || file.endsWith("/")) continue;
      paths.add(file.startsWith("Demo-Luxembourg-Population/") ? atlasRoot + file : standalone + file);
    }
  }
  const failures = [];
  for (const path of paths) {
    const response = await fetch(origin + path, { cache: "no-store" });
    await response.arrayBuffer();
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok) failures.push(`${response.status} ${path}`);
    else if (/\.m?js$/.test(path) && !/javascript/.test(type)) failures.push(`${type} ${path}`);
  }
  assert.deepEqual(failures, [], "every standalone runtime file must be published");
});

for (const name of ["chromium", "firefox"]) {
  // Schema 57 connected content: every record with connected passages must fit phone, tablet and desktop in both
  // orientations, with its references resolved. Pages come from the catalogue, never from a fixed list.
  test(`${name}: connected Atlas topics fit every viewport and resolve their references`, { timeout: 1800000 }, async () => {
    const connected = atlasPages(await readCatalogue()).filter((topic) => topic.connected);
    assert.ok(connected.length, "the catalogue must supply connected topics");
    for (const viewport of [
      { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 820, height: 1180 },
      { width: 1180, height: 820 }, { width: 1440, height: 900 },
    ]) {
      await withPage(name, viewport, async (page) => {
        const problems = [];
        for (const topic of connected) {
          await open(page, topic.share.url_path);
          const state = await page.evaluate((id) => {
            const section = document.querySelector(`[data-atlas-topic="${id}"]`);
            const content = document.querySelector("#content");
            if (!section) return { missing: true };
            const overflowing = [...section.querySelectorAll(".atlas-connected, .atlas-connected *")].filter((node) => {
              const box = node.getBoundingClientRect();
              if (!box.width) return false;
              for (let parent = node.parentElement; parent && parent !== section; parent = parent.parentElement) {
                if (/auto|scroll/.test(getComputedStyle(parent).overflowX)) return false;
              }
              return box.left < -1 || box.right > innerWidth + 1;
            }).map((node) => `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}`);
            const pane = content.getBoundingClientRect();
            // Outermost elements extending past the reading pane, for diagnosing overflow outside connected passages.
            const widest = content.scrollWidth - content.clientWidth > 1 ? [...content.querySelectorAll("*")].filter((node) => {
              const box = node.getBoundingClientRect();
              const positioned = /absolute|fixed/.test(getComputedStyle(node).position);
              for (let ancestor = node.parentElement; !positioned && ancestor && ancestor !== content; ancestor = ancestor.parentElement) {
                if (/auto|scroll|hidden|clip/.test(getComputedStyle(ancestor).overflowX)) return false;
              }
              if (positioned) return box.right > pane.right + 1;
              // Text or children running out of a box that itself fits (long words, URLs, commands).
              if (box.width && box.right <= pane.right + 1 && getComputedStyle(node).overflowX === "visible" &&
                  box.left + node.scrollWidth > pane.right + 1 && ![...node.children].some((child) =>
                    child.getBoundingClientRect().right > pane.right + 1)) return true;
              if (!box.width || box.right <= pane.right + 1) return false;
              const parent = node.parentElement.getBoundingClientRect();
              return parent.right <= pane.right + 1 || node.parentElement === content;
            }).slice(0, 5).map((node) => `${node.closest("section[data-atlas-topic]")?.dataset.atlasTopic ?? ""} ` +
              `${node.tagName.toLowerCase()}.${[...node.classList].join(".")} ${getComputedStyle(node).position} ` +
              `right=${Math.round(Math.max(node.getBoundingClientRect().right, node.getBoundingClientRect().left + node.scrollWidth) - pane.right)} ` +
              `"${node.textContent.trim().slice(0, 60)}"`) : [];
            return {
              pageOverflow: document.documentElement.scrollWidth - innerWidth,
              contentOverflow: content.scrollWidth - content.clientWidth,
              unresolved: [...section.querySelectorAll(".atlas-unresolved-link")].map((node) => node.textContent.trim()),
              overflowing: overflowing.slice(0, 5),
              widest,
            };
          }, topic.id);
          if (state.missing) problems.push(`${topic.id}: section missing`);
          else if (state.pageOverflow > 1 || state.contentOverflow > 1 || state.unresolved.length || state.overflowing.length) {
            problems.push(`${topic.id}: ${JSON.stringify(state)}`);
          }
        }
        assert.deepEqual(problems, [], `${viewport.width}×${viewport.height}: connected topics must fit and resolve`);
      });
    }
  });
}

// Supplied v321 interactions (assets/data_atlas/interactions/). Inventory and topics come from
// placements.json and the catalogue, never from fixed counts.
const ENGINE_REQUEST = /cdn\.plot\.ly|pyodide|@huggingface|duckdb|atlas-sqlrooms\.js|atlas-roc-worker\.js/i;

async function interactionInventory() {
  const placements = JSON.parse(await readFile("assets/data_atlas/interactions/placements.json", "utf8"));
  const catalogue = await readCatalogue();
  const paths = new Map(atlasPages(catalogue).map((topic) => [topic.id, topic.share.url_path]));
  // Same composition as the build: a placement whose fragment is fully represented by the
  // catalogue text inserts no markup, so only placements with composed parts can be observed.
  const deltas = JSON.parse(await readFile("atlas/runtime/atlas-git-output.json", "utf8"));
  const { catalog: merged } = mergeAtlasDeltas(catalogue, deltas);
  const fragments = await loadInteractionFragments(merged,
    (path) => readFile(resolve("assets/data_atlas", path), "utf8"));
  const { report } = composeInteractions(merged, fragments);
  const integrated = new Set(report.placements.filter((item) => item.integratedFromCatalogue &&
    !report.sharedLinks.some((link) => link.startsWith(`${item.id} →`))).map((item) => item.id));
  const topics = new Map();
  for (const placement of placements) {
    if (integrated.has(placement.id)) continue;
    if (!topics.has(placement.topic)) topics.set(placement.topic, []);
    topics.get(placement.topic).push(placement.id);
  }
  return { placements, paths, topics, integrated };
}

async function openInteractionTopic(page, paths, topic) {
  assert.ok(paths.has(topic), `${topic} must be a catalogue page`);
  const pageErrors = [];
  const onError = (error) => pageErrors.push(error.message);
  page.on("pageerror", onError);
  try {
    await open(page, paths.get(topic));
    await page.waitForFunction((topic) =>
      document.querySelector(`[data-atlas-topic="${topic}"]`)?.dataset.atlasInteractions === "ready",
    topic, { timeout: 30000 });
  } catch (error) {
    const state = await page.evaluate((topic) => {
      const section = document.querySelector(`[data-atlas-topic="${topic}"]`);
      return { url: location.href, found: Boolean(section), interactions: section?.dataset.atlasInteractions,
        errors: [...(section?.querySelectorAll(".atlas-interaction-error") ?? [])].map((node) => node.textContent) };
    }, topic).catch((reason) => ({ unavailable: String(reason) }));
    throw new Error(`${topic} interactions did not become ready: ${JSON.stringify({ ...state, pageErrors })}`, { cause: error });
  } finally {
    page.off("pageerror", onError);
  }
  return page.locator(`[data-atlas-topic="${topic}"]`);
}

async function reveal(locator) {
  await locator.evaluate((element) => {
    for (let details = element.closest("details"); details; details = details.parentElement?.closest("details")) {
      details.open = true;
    }
  });
  await locator.scrollIntoViewIfNeeded();
}

for (const name of ["chromium", "firefox"]) {
  test(`${name}: every supplied interaction placement renders populated containers without loading engines`, async () => {
    const { placements, paths, topics } = await interactionInventory();
    assert.equal(new Set(placements.map((item) => item.id)).size, placements.length, "placement ids must be unique");
    await withPage(name, { width: 1280, height: 900 }, async (page) => {
      const engines = [];
      const failedAssets = [];
      page.on("request", (request) => { if (ENGINE_REQUEST.test(request.url())) engines.push(request.url()); });
      // viewBox-only SVGs report naturalWidth 0 even when loaded, so judge assets by HTTP status.
      page.on("response", (response) => {
        if (response.url().includes("/interactions/") && response.status() >= 400) {
          failedAssets.push(`${response.status()} ${response.url()}`);
        }
      });
      page.on("requestfailed", (request) => {
        if (request.url().includes("/interactions/")) failedAssets.push(`failed ${request.url()}`);
      });
      for (const [topic, ids] of topics) {
        await openInteractionTopic(page, paths, topic);
        const state = await page.evaluate(({ topic, ids }) => {
          const section = document.querySelector(`[data-atlas-topic="${topic}"]`);
          const parts = (id) => section.querySelectorAll(
            `[data-atlas-interaction-part="${CSS.escape(id)}"], [data-atlas-interaction-example="${CSS.escape(id)}"]`);
          return {
            missing: ids.filter((id) => !parts(id).length),
            notReady: ids.filter((id) => [...parts(id)].some((part) => !("atlasInteractionReady" in part.dataset))),
            empty: [...section.querySelectorAll("div[data-local-id]")]
              .filter((node) => !node.closest("[hidden]") && !node.children.length && !node.textContent.trim())
              .map((node) => node.id),
            errors: [...section.querySelectorAll(".atlas-interaction-error")].map((node) => node.textContent),
            images: [...section.querySelectorAll('img[src*="/interactions/"]')]
              .filter((image) => !/^\/assets\/data_atlas\/interactions\//.test(new URL(image.src).pathname))
              .map((image) => image.src),
          };
        }, { topic, ids });
        assert.deepEqual(state, { missing: [], notReady: [], empty: [], errors: [], images: [] }, topic);
      }
      assert.deepEqual(failedAssets, [], "every interaction asset must load");
      assert.deepEqual(engines, [], "interaction engines must load only after an explicit request");
    });
  });

  test(`${name}: supplied interaction calculations update and reset`, async () => {
    const { paths } = await interactionInventory();
    await withPage(name, { width: 1280, height: 900 }, async (page) => {
      // ROC threshold: supplier reference values at 10% and 12%.
      let section = await openInteractionTopic(page, paths, "classification_thresholds_roc");
      const roc = section.locator('[data-atlas-interaction-example="classification_thresholds_roc--roc"]');
      await reveal(roc);
      const slider = roc.locator('input[type="range"]');
      const numbers = roc.locator(".numbers");
      assert.match(await numbers.innerText(), /Detected 9 of 12\b.*False alarms 40 of 88\b/);
      assert.equal(await roc.locator(".sliderReset").isDisabled(), true);
      await slider.fill("12");
      assert.match(await numbers.innerText(), /Detected 5 of 12 \(41\.67%\) · False alarms 19 of 88 \(21\.59%\)/);
      assert.match(await roc.locator(".take").innerText(), /Raising the threshold from 10% to 12% avoids 21 false alarms but misses 4 additional declines/);
      assert.equal(await roc.locator("output").first().innerText(), "12%");
      await roc.locator(".sliderReset").click();
      assert.equal(await slider.inputValue(), "10");
      assert.match(await numbers.innerText(), /Detected 9 of 12\b.*False alarms 40 of 88\b/);
      assert.equal(await roc.locator(".sliderReset").isDisabled(), true);

      // Smart Home & IoT route explorer and outage table.
      section = await openInteractionTopic(page, paths, "smart_home_platforms");
      const routes = section.locator("#smart_home_platforms--s5-iot-routes");
      await reveal(routes);
      const count = routes.locator("#smart_home_platforms--s5-iot-route-count");
      const total = await routes.locator("button[data-route]").count();
      await routes.locator("#smart_home_platforms--s5-iot-route-device").selectOption({ index: 1 });
      const visible = await routes.locator("button[data-route]:visible").count();
      assert.ok(visible > 0 && visible < total, "a device filter must narrow the routes");
      assert.match(await count.innerText(), new RegExp(`\\b${visible}\\b`));
      await routes.locator("#smart_home_platforms--s5-iot-route-reset").click();
      assert.equal(await routes.locator("button[data-route]:visible").count(), total);
      assert.match(await count.innerText(), new RegExp(`\\b${total}\\b`));
      const outage = section.locator("#smart_home_platforms--s6-outage");
      await reveal(outage);
      const states = section.locator("#smart_home_platforms--s6-routeOutcome tbody tr td:nth-child(3)");
      const before = await states.allInnerTexts();
      await outage.locator("select").selectOption({ index: 1 });
      const during = await states.allInnerTexts();
      assert.notDeepEqual(during, before, "an outage must change some route states");
      assert.ok(during.every((text) => ["Interrupted", "Available"].includes(text.trim())));
      await outage.getByRole("button", { name: "Reset" }).click();
      await page.waitForFunction((expected) => JSON.stringify([...document.querySelectorAll(
        "#smart_home_platforms--s6-routeOutcome tbody tr td:nth-child(3)")].map((cell) => cell.innerText)) === expected,
      JSON.stringify(before));
      assert.equal(await section.locator("#smart_home_platforms--s6-condition").evaluate((select) => select.selectedIndex), 0);

      // Storage planner defaults (supplier reference: 10 s, 180 B, 90 days).
      section = await openInteractionTopic(page, paths, "iot_data_pipelines");
      const planner = section.locator("#iot_data_pipelines--s19-planner");
      await reveal(planner);
      const plan = section.locator("#iot_data_pipelines--s19-planresult b");
      assert.deepEqual(await plan.allInnerTexts(), ["86,600", "5.69 GB", "1.40 GB"]);
      await planner.locator("#iot_data_pipelines--s19-plan0").selectOption({ index: 0 });
      assert.notDeepEqual(await plan.allInnerTexts(), ["86,600", "5.69 GB", "1.40 GB"]);
      await planner.getByRole("button", { name: "Reset" }).click();
      await page.waitForFunction(() => document.querySelector("#iot_data_pipelines--s19-planresult b")?.textContent === "86,600");

      // Hugging Face memory meters and hosting bill.
      section = await openInteractionTopic(page, paths, "hf_local");
      const meters = section.locator("#hf_local--local-weights .meter span");
      assert.deepEqual(await meters.evaluateAll((spans) => spans.map((span) => span.style.width)), ["100%", "50%", "25%"]);
      section = await openInteractionTopic(page, paths, "hf_hosting");
      const bill = section.locator("#hf_hosting--hosting-bill");
      await reveal(bill);
      assert.match(await bill.innerText(), /\$\d+\.\d\d/);
      await section.locator("#hf_hosting--hosting-minutes").fill("99999999");
      assert.doesNotMatch(await bill.innerText(), /\$/);
      await section.locator("#hf_hosting--hosting-minutes").locator("xpath=ancestor::*[contains(@class,'controls')][1]")
        .locator(".reset").click();
      assert.equal(await section.locator("#hf_hosting--hosting-minutes").inputValue(), "1800");
      assert.match(await bill.innerText(), /\$\d+\.\d\d/);

      // Frameworks: generated tables replace static copies; the lab switches views and resets.
      section = await openInteractionTopic(page, paths, "ui_chart_tools");
      const grid = section.locator("#ui_chart_tools--compare-grid");
      assert.ok(await grid.locator("tbody tr").count() > 0);
      assert.equal(await section.locator('[data-atlas-static-replaced="ui_chart_tools--compare-grid"]').isHidden(), true);
      await reveal(grid);
      await grid.locator("button.pick").nth(2).click();
      await page.waitForURL(/\/data-atlas\/report_components\//);
      await page.waitForFunction(() => document.querySelector("#report_components--examples-pairs")?.dataset.rendered === "column",
        null, { timeout: 30000 });
      const pairs = page.locator("#report_components--examples-pairs");
      const frames = pairs.locator("section.atlas-framework iframe");
      assert.ok(await frames.count() > 0);
      assert.ok((await frames.evaluateAll((items) => items.map((item) => item.srcdoc.length))).every((size) => size > 0));
      const effects = page.locator("#report_components--examples-effects");
      const effectsState = await page.evaluate(() => {
        const table = document.querySelector("#report_components--examples-effects");
        return table && { count: document.querySelectorAll("#report_components--examples-effects").length,
          closedDetails: table.closest("details:not([open])")?.querySelector(":scope > summary")?.textContent.trim() ?? null,
          rows: table.querySelectorAll("tbody tr").length };
      });
      await reveal(effects);
      assert.ok(await page.locator("#report_components--examples-effects:visible tbody tr").count() > 0,
        `the framework effects table fills when the examples render: ${JSON.stringify(effectsState)}`);
      // The supplied fragment keeps the install commands in the closed "Dependencies and licences" fold.
      const installs = page.locator("#report_components--examples-installs");
      await reveal(installs);
      assert.equal(await installs.isVisible(), true, "the framework install commands appear when the examples render");
      assert.ok(await installs.locator("pre").count() > 0, "the install commands are filled");
      await page.locator("#report_components--examples-visual").selectOption("kpi");
      await page.waitForFunction(() => document.querySelector("#report_components--examples-pairs").dataset.rendered === "kpi");
      await page.locator("#report_components--examples-gallery").click();
      assert.match(await pairs.getAttribute("class"), /\bgrid\b/);
      await page.locator("#report_components--examples-reset").click();
      await page.waitForFunction(() => {
        const pairs = document.querySelector("#report_components--examples-pairs");
        return pairs.dataset.rendered === "layout" && !pairs.classList.contains("grid");
      });
    });
  });

  test(`${name}: supplied legacy clinic control highlights, filters and resets`, async () => {
    const { paths } = await interactionInventory();
    await withPage(name, { width: 1280, height: 900 }, async (page) => {
      await open(page, paths.get("interactive_visualization"));
      const check = page.locator('[data-atlas-topic="interactive_visualization"] [data-atlas-legacy="clinic.mjs"] .clinicCheck');
      await check.waitFor({ state: "attached", timeout: 30000 });
      await reveal(check);
      const answer = check.locator("output");
      assert.equal(await answer.innerText(), "All clinics · 200 visits · 26.5 min mean wait");
      await check.getByRole("button", { name: "Highlight B" }).click();
      assert.equal(await answer.innerText(), "B highlighted · all visits · 200 visits · 26.5 min mean wait");
      await check.getByRole("button", { name: "Filter to B" }).click();
      assert.equal(await answer.innerText(), "Only B · 80 visits · 30.0 min mean wait");
      assert.equal(await check.locator("tr:not([hidden]) td").count(), 2, "filtering keeps only clinic B");
      await check.getByRole("button", { name: "Reset" }).click();
      assert.equal(await answer.innerText(), "All clinics · 200 visits · 26.5 min mean wait");
      assert.equal(await check.locator("tr[hidden]").count(), 0);
    });
  });

  test(`${name}: responsive design simulator matches the supplied reference and resets`, async () => {
    const { paths } = await interactionInventory();
    const expected = JSON.parse(await readFile("assets/data_atlas/interactions/responsive/expected.json", "utf8"));
    await withPage(name, { width: 1280, height: 900 }, async (page) => {
      const previews = [];
      page.on("request", (request) => { if (/\/review\//.test(request.url())) previews.push(request.url()); });
      const section = await openInteractionTopic(page, paths, "html_css_frameworks");
      const host = section.locator(".atlas-responsive");
      assert.equal(await host.count(), 1, "the simulator mounts once");
      // The catalogue collapses this implementation section; open the fold before measuring.
      await reveal(host);
      await page.waitForFunction(() => document.querySelector(".atlas-responsive")?.shadowRoot
        ?.querySelector("#stats6")?.textContent.includes("Card"));
      const counts = await host.evaluate((element) => {
        const root = element.shadowRoot;
        return {
          views: root.querySelectorAll("#screens .view").length,
          measurements: root.querySelectorAll("#families [data-idx]").length,
          lengths: root.querySelectorAll("#body tr").length,
          patterns: root.querySelectorAll("#demos .example").length,
          opening: root.querySelectorAll("section.opening").length,
        };
      });
      assert.deepEqual(counts, { views: expected.views, measurements: expected.measurements,
        lengths: expected.lengths, patterns: expected.patterns, opening: 0 });
      const initial = () => host.evaluate((element) => [0, 1, 2, 3, 4, 5, 6].map((i) =>
        element.shadowRoot.getElementById(`stats${i}`)?.textContent.replace(/\s+/g, " ").trim()));
      const before = await initial();
      expected.initial.forEach((reading, i) =>
        assert.ok(before[i]?.startsWith(reading), `view ${i}: ${JSON.stringify(before)}`));
      const zoomState = await host.evaluate((element) => {
        const zoom = element.shadowRoot.getElementById("zoom");
        const chain = [];
        for (let node = zoom; node; node = node.parentElement ?? node.getRootNode()?.host) {
          const style = getComputedStyle(node);
          if (node.hidden || style.display === "none" || style.visibility !== "visible" ||
            (node.tagName === "DETAILS" && !node.open && node !== zoom)) {
            chain.push(`${node.tagName.toLowerCase()}#${node.id}.${[...node.classList].join(".")} ` +
              `hidden=${node.hidden} display=${style.display} visibility=${style.visibility}`);
          }
        }
        const rect = zoom.getBoundingClientRect();
        return { chain, rect: [rect.width, rect.height], hostRect: [element.offsetWidth, element.offsetHeight] };
      });
      assert.ok(zoomState.rect[0] > 0 && zoomState.rect[1] > 0 && !zoomState.chain.length,
        `the page zoom control must be visible: ${JSON.stringify(zoomState)}`);
      await host.locator("#zoom").fill("200");
      await page.waitForFunction((first) => document.querySelector(".atlas-responsive").shadowRoot
        .querySelector("#stats0").textContent.replace(/\s+/g, " ").trim() !== first, before[0]);
      await host.locator("#reset").click();
      assert.deepEqual(await initial(), before, "Reset simulator restores the initial readings");
      assert.equal(await section.locator('[data-interaction-unit="responsive"]:visible').count(), 1,
        "only the supplementary note of the composed fragment stays visible");
      assert.deepEqual(previews, [], "the review document is never requested");
    });
  });

  test(`${name}: supplied interaction engines load on explicit request`, { timeout: 600000 }, async () => {
    const { paths } = await interactionInventory();
    await withPage(name, { width: 1280, height: 900 }, async (page) => {
      // Plotly: both the Python-precomputed and the JavaScript-recalculated charts.
      let section = await openInteractionTopic(page, paths, "javascript_chart_libraries");
      for (const index of [0, 1]) {
        const result = section.locator(`#javascript_chart_libraries--plotly-chart${index}`).locator("xpath=..");
        await reveal(result);
        await result.getByRole("button", { name: /Load interactive .* chart/ }).click();
        await result.locator(".main-svg").first().waitFor({ timeout: 120000 });
        assert.match(await result.locator(".num").innerText(), /3-day average/);
        assert.equal(await page.locator(`#javascript_chart_libraries--plotly-chart${index}`)
          .evaluate((chart) => chart.data[1].y[0]), 15);
      }

      // ROC: Python redraw runs in a Pyodide module worker.
      section = await openInteractionTopic(page, paths, "classification_thresholds_roc");
      const roc = section.locator('[data-atlas-interaction-example="classification_thresholds_roc--roc"]');
      await reveal(roc);
      await roc.getByRole("button", { name: /Redraw the curve with Python/ }).click();
      await roc.locator(".atlas-interaction-status").getByText("Ran in Python (Pyodide).").waitFor({ timeout: 300000 });
      await roc.locator(".atlas-roc-chart .main-svg").first().waitFor();

      // SQLRooms: the React workspace over DuckDB-Wasm, then Close restores the saved result.
      section = await openInteractionTopic(page, paths, "sqlrooms");
      // The workspace sits in a closed catalogue fold; role queries skip closed folds, so open it first.
      const pane = section.locator('.unit19[data-runtime="sql"] .right16');
      await reveal(pane);
      assert.equal(await section.locator('.unit19[data-runtime="sql"] .file16 .toolbar')
        .getByRole("button", { name: "Copy" }).count(), 1, "the read-only SQLRooms source needs one Copy button");
      const start = pane.getByRole("button", { name: /Start live workspace/ });
      await start.click();
      const room = section.locator(".atlas-sqlrooms-mount");
      await page.waitForFunction(() => /318/.test(document.querySelector(".atlas-sqlrooms-mount")?.textContent || ""),
        null, { timeout: 300000 });
      assert.match(await room.innerText(), /17/);
      await section.getByRole("button", { name: "Close workspace" }).click();
      assert.equal(await room.count(), 0);
      assert.equal(await section.locator(".right16 .media19").isVisible(), true);
    });
  });

  test(`${name}: supplied interaction layouts fit a phone screen`, async () => {
    const { paths } = await interactionInventory();
    await withPage(name, { width: 390, height: 844 }, async (page) => {
      for (const topic of ["smart_home_platforms", "report_components", "hf_hosting", "classification_thresholds_roc", "sqlrooms"]) {
        await openInteractionTopic(page, paths, topic);
        const overflow = await page.evaluate((topic) => {
          const section = document.querySelector(`[data-atlas-topic="${topic}"]`);
          for (const details of section.querySelectorAll("details")) details.open = true;
          return [...section.querySelectorAll("[data-atlas-interaction-part], .atlas-interaction-example")]
            .filter((part) => {
              const box = part.getBoundingClientRect();
              return box.width && (box.left < -1 || box.right > innerWidth + 1);
            }).map((part) => `${part.id || part.dataset.atlasInteractionExample}: ${Math.round(part.getBoundingClientRect().right)}`);
        }, topic);
        assert.deepEqual(overflow, [], `${topic} interactions must fit ${390}px`);
      }
    });
  });
}
