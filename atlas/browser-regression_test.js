import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";

const origin = "http://127.0.0.1:18765";
const browsers = new Map();
let playwright;

before(async () => {
  try {
    playwright = await import("playwright");
  } catch (error) {
    throw new Error("Browser tests require the project dependencies. Run npm install once.", { cause: error });
  }
  let response;
  try {
    response = await fetch(`${origin}/data-atlas/python-overview/`, { cache: "no-store" });
  } catch (error) {
    throw new Error(`Browser tests require the existing preview at ${origin}/. Start it before validation.`, { cause: error });
  }
  assert.equal(response.status, 200, "The preview must serve the Python topic");
  const published = await response.text();
  const built = await readFile("_site/data-atlas/python-overview/index.html", "utf8");
  assert.equal(published, built, "The preview is not serving the current _site build");
  assert.equal((await fetch(`${origin}/`, { cache: "no-store" })).status, 200, "The preview must serve the homepage");
  for (const name of ["chromium", "firefox"]) {
    try {
      browsers.set(name, await playwright[name].launch({ headless: true }));
    } catch (error) {
      throw new Error(`Browser tests require Playwright ${name}. Run npx playwright install --only-shell chromium firefox once.`, { cause: error });
    }
  }
});

after(async () => {
  for (const browser of browsers.values()) await browser.close();
});

async function withPage(name, viewport, run) {
  const context = await browsers.get(name).newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  try {
    await run(page);
    assert.deepEqual(errors, [], `JavaScript errors in ${name}`);
  } finally {
    if (errors.length) console.error(`${name} page errors:\n${errors.join("\n")}`);
    await context.close();
  }
}

async function open(page, path) {
  const response = await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
  assert.equal(response.status(), 200, `${path} must return HTTP 200`);
  await page.waitForFunction(() => document.querySelector("#position")?.textContent.includes("/"));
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

for (const name of ["chromium", "firefox"]) {
  test(`${name}: direct topic, automatic orientation and rapid navigation`, async () => {
    await withPage(name, { width: 1600, height: 900 }, async (page) => {
      await open(page, "/data-atlas/python-overview/");
      for (const [width, height, layout, path] of [
        [550, 900, "portrait", "/portrait/python-overview.svg"],
        [2680, 1550, "original", "/tools-graphs/python-overview.svg"],
        [550, 900, "portrait", "/portrait/python-overview.svg"],
        [1600, 900, "original", "/tools-graphs/python-overview.svg"],
      ]) {
        await page.setViewportSize({ width, height });
        await graphic(page, "python-overview", layout, path);
      }
      await page.setViewportSize({ width: 550, height: 900 });
      await page.locator("#next").click();
      await page.waitForURL("**/data-atlas/python_basics/**");
      await page.setViewportSize({ width: 1600, height: 900 });
      await graphic(page, "python_basics", "original", "/tools-graphs/python_basics.svg");
      await page.locator("#prev").click();
      await page.waitForURL("**/data-atlas/python-overview/**");
      await graphic(page, "python-overview", "original", "/tools-graphs/python-overview.svg");
    });
  });

  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    test(`${name}: ${label} sidebar and main menu`, async () => {
      await withPage(name, viewport, async (page) => {
        await open(page, "/data-atlas/python-overview/");
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
          `${label} layout must not overflow the viewport`);
        if (label === "mobile") await page.locator("#menu").click();
        assert.ok(await page.locator("#panel").isVisible());
        assert.equal(new URL(await page.locator(".atlas-sidebar-header h1 a").getAttribute("href"), origin).pathname,
          "/data-atlas/data_fundamentals/");
        const ids = await page.locator("#tree a[data-nav-id]").evaluateAll((links) => links.map((link) => link.dataset.navId));
        assert.equal(new Set(ids).size, ids.length, "each topic must have one sidebar entry");
        const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
        assert.deepEqual(ids, catalog.reading_order, "sidebar order must match the complete catalogue reading order");
        const expected = ["data_fundamentals", "history_of_data", "data_disciplines", "computing_disciplines",
          "data_science_introduction", "data_analytics_introduction", "bi_overview", "analysis_overview", "data_engineering_introduction"];
        assert.ok(expected.every((id, i) => ids.includes(id) && (!i || ids.indexOf(expected[i - 1]) < ids.indexOf(id))),
          "sidebar chapters must follow the required order");
        const indent = await page.locator('#tree a[data-nav-id="data_disciplines"], #tree a[data-nav-id="computing_disciplines"]')
          .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().left + parseFloat(getComputedStyle(link).paddingLeft)));
        assert.ok(Math.abs(indent[0] - indent[1]) < 1, "Overview must align with the other chapter links");
        await page.locator('#tree a[data-nav-id="python_basics"]').click();
        await page.waitForURL("**/data-atlas/python_basics/**");
        await graphic(page, "python_basics", label === "mobile" ? "portrait" : "original",
          label === "mobile" ? "/portrait/python_basics.svg" : "/tools-graphs/python_basics.svg");
        const toggle = page.locator(".navbar-toggler");
        if (await toggle.isVisible()) await toggle.click();
        await page.locator("#nav-menu-demos").click();
        await page.locator('nav[aria-label="Site"] a[href*="/demos/luxembourg-population/"]').first().click();
        await page.waitForURL("**/demos/luxembourg-population/**");
        assert.ok(await page.locator('iframe[title="Luxembourg Population demo"]').isVisible());
        await page.frameLocator('iframe[title="Luxembourg Population demo"]').locator("body").waitFor();
        if (await toggle.isVisible()) await toggle.click();
        await page.locator("#nav-menu-tools").click();
        await page.locator('nav[aria-label="Site"] a[href*="/data-atlas/python-overview/"]').first().click();
        await page.waitForURL("**/data-atlas/python-overview/**");
      });
    });
  }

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

  test(`${name}: a pinned heading gives way when the next heading appears`, async () => {
    await withPage(name, { width: 1600, height: 900 }, async (page) => {
      await open(page, "/data-atlas/data_disciplines/");
      const current = page.locator('[data-atlas-topic="data_disciplines"]');
      const next = page.locator('[data-atlas-topic="computing_disciplines"]');
      if (!await next.count()) await page.locator("#load-after").click();
      await next.waitFor({ state: "attached" });
      await page.locator("#content").evaluate((pane) => {
        const section = pane.querySelector('[data-atlas-topic="data_disciplines"]');
        pane.scrollTop = section.offsetTop + 200;
      });
      await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-atlas-topic="data_disciplines"] .subject')).position === "sticky");
      await page.locator("#content").evaluate((pane) => {
        const next = pane.querySelector('[data-atlas-topic="computing_disciplines"]');
        pane.scrollTop = next.offsetTop - pane.clientHeight * 0.65;
      });
      await page.waitForFunction(() => {
        const pane = document.querySelector("#content").getBoundingClientRect();
        const first = document.querySelector('[data-atlas-topic="data_disciplines"] .subject');
        const next = document.querySelector('[data-atlas-topic="computing_disciplines"] .subject');
        const box = next.getBoundingClientRect();
        return box.top < pane.bottom && box.bottom > pane.top &&
          getComputedStyle(first).position !== "sticky" && box.top > pane.top;
      });
      assert.equal(await current.locator(".subject").evaluate((heading) => getComputedStyle(heading).position), "relative");
    });
  });

  test(`${name}: edited SQL executes and Reset restores the example`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      await open(page, "/data-atlas/sql_basics/");
      const snippet = page.locator("#lu-sql-basics-1");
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
      await snippet.getByRole("button", { name: "Run", exact: true }).click();
      await snippet.locator(".atlas-example-output td").first().waitFor({ state: "visible", timeout: 30000 });
      await page.waitForFunction(() => document.querySelector("#lu-sql-basics-1 .atlas-example-output")?.textContent.includes("browser_regression"));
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
      await panel.locator("summary").click();
      const gate = panel.getByRole("button", { name: "Load full demo (18.53 MB)" });
      await gate.waitFor({ state: "visible" });
      assert.equal(await panel.locator("iframe").count(), 0);
      assert.ok(!requests.some((url) => new URL(url).pathname.endsWith("/pyodide.html")));
      await gate.click();
      await panel.locator("iframe").waitFor({ state: "visible" });
      assert.ok(requests.some((url) => new URL(url).pathname.endsWith("/pyodide.html")));
    });
  });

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
      await d3.getByRole("button", { name: "Run", exact: true }).click();
      await d3.locator(".status").getByText("Chart updated.").waitFor({ timeout: 30000 });
      await d3.getByRole("button", { name: "Reset example" }).click();
      await d3.locator(".status").getByText("Original code, controls and chart restored.").waitFor({ timeout: 30000 });
      const plot = page.locator('atlas-tool-block[data-mode="plot"]');
      await plot.scrollIntoViewIfNeeded();
      const load = plot.getByRole("button", { name: /Load full demo/ });
      await load.waitFor();
      assert.ok(!requests.some((url) => url.includes("/chart-data/plot.js")), "Plotly data must remain opt-in");
      await load.click();
      await plot.locator("textarea.editorMain").waitFor({ state: "visible", timeout: 30000 });

      const response = await page.goto(`${origin}/demos/self-service-bi/?tool=huey&dataset=11`, { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200);
      assert.ok(await page.locator("#quarto-header").isVisible());
      assert.equal(await page.locator("h1.title").count(), 1);
      const gate = page.getByRole("button", { name: /Load full demo/ });
      await gate.waitFor({ state: "visible", timeout: 30000 });
      assert.match(await gate.innerText(), /MB/);
      assert.equal(await page.locator("#topic").getAttribute("href"), "/data-atlas/self_service_bi/#bi-huey");
      assert.ok(page.url().includes("tool=huey") && page.url().includes("dataset=11"));
    });
  });
}
