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

  test(`${name}: edited SQL executes and Reset restores the example`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      await open(page, "/data-atlas/sql_basics/");
      const snippet = page.locator("#lu-sql-basics-1");
      await snippet.locator("xpath=ancestor::details[1]/summary").click();
      const editor = snippet.locator("textarea.atlas-code-editor");
      const original = await editor.inputValue();
      await editor.fill("SELECT 7 AS browser_regression;");
      await snippet.getByRole("button", { name: "Run", exact: true }).click();
      await snippet.locator(".atlas-example-output td").first().waitFor({ state: "visible", timeout: 30000 });
      await page.waitForFunction(() => document.querySelector("#lu-sql-basics-1 .atlas-example-output")?.textContent.includes("browser_regression"));
      assert.match(await snippet.locator(".atlas-example-output").innerText(), /\b7\b/);
      await snippet.getByRole("button", { name: "Reset example" }).click();
      assert.equal(await editor.inputValue(), original);
    });
  });
}
