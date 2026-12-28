import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { atlasPages } from "./runtime/atlas-catalog-deltas.js";
import {
  isTransientPreviewFailure, retryPreviewConnection, TransientPreviewError, waitForPreview,
} from "./preview-validation.js";

const origin = "http://127.0.0.1:18765";
const browsers = new Map();
let playwright;

before(async () => {
  try {
    playwright = await import("playwright");
  } catch (error) {
    throw new Error("Browser tests require the project dependencies. Run npm install once.", { cause: error });
  }
  console.log(`Waiting for the existing preview at ${origin}...`);
  await waitForPreview(origin);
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
  return await retryPreviewConnection(async () => {
    const context = await browsers.get(name).newContext({ viewport });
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
      const errors = [...pageErrors, ...consoleErrors];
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

async function open(page, path) {
  if (page.url() !== "about:blank") await page.waitForLoadState("networkidle");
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

test("risk-group selection updates code, saved results, copy and reset", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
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

test("editable examples distinguish syntax before and after editing", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    await open(page, "/data-atlas/bi_stack/#code-lu-bi-stack-3");
    const snippet = page.locator("#code-lu-bi-stack-3");
    const editor = snippet.locator("textarea.atlas-code-editor");
    await editor.waitFor({ state: "visible" });
    assert.equal(await editor.getAttribute("readonly"), null);
    const wrapper = snippet.locator(".atlas-editor-wrapper");
    assert.notEqual(await wrapper.evaluate((element) => getComputedStyle(element).borderTopWidth), "0px");
    const color = (selector) => snippet.locator(selector).first().evaluate((element) => getComputedStyle(element).color);
    assert.notEqual(await color(".atlas-editor-highlight .c1"), await color(".atlas-editor-highlight .s2"));
    await editor.fill('# A comment\nvalue = "text"\n');
    await snippet.locator(".atlas-editor-highlight .hljs-string").waitFor();
    assert.notEqual(await color(".atlas-editor-highlight .hljs-comment"), await color(".atlas-editor-highlight .hljs-string"));
  });
});

test("browser Python examples execute with their declared packages and files", { timeout: 840000 }, async (t) => {
  const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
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
        const run = snippet.getByRole("button", { name: "Run", exact: true });
        await run.click();
        await page.waitForFunction((button) => !button.disabled, await run.elementHandle(), { timeout: 140000 });
        const result = built[`${topic.name}\0${example.title}`];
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
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
]) {
  test(`chapter endings and examples render on ${label} and client navigation`, async () => {
    await withPage("chromium", viewport, async (page) => {
      const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
      const pages = atlasPages(catalog);
      const ending = pages.find((entry) => entry.id === "data-science-further");
      await open(page, `/data-atlas/${ending.id}/`);
      const recap = page.locator(`[data-atlas-topic="${ending.id}"] .atlasEnding`);
      assert.equal(await recap.count(), 1);
      assert.equal(await recap.locator(".recapTopic").count(), ending.gap.topics.length);
      assert.equal(await recap.locator(".recap tbody tr").count(), ending.chapter_end.formula_numbers.length);
      assert.equal(await recap.locator(".recap").evaluate((element) => element.open), false);

      const hospital = pages.find((entry) => entry.id === "data_disciplines");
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
      const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
      const endings = atlasPages(catalog).filter((entry) => entry.chapter_end);
      let subjects = 0;
      for (const ending of endings) {
        await open(page, `/data-atlas/${ending.id}/`);
        const recap = page.locator(`[data-atlas-topic="${ending.id}"] .atlasEnding`);
        const expected = ending.study_topics || ending.gap.topics;
        assert.equal(await recap.count(), 1);
        assert.equal(await recap.locator(".recapTopic").count(), expected.length);
        const resources = recap.locator(".recapTopic > details[data-tech='External resources']");
        assert.equal(await resources.count(), expected.length);
        assert.equal(await resources.evaluateAll((items) => items.filter((item) => item.open).length), 0);
        subjects += expected.length;
      }
      assert.equal(endings.length, 14);
      assert.equal(subjects, 69);
    });
  });
}

test("project stages restore direct examples and browser history", async () => {
  await withPage("chromium", { width: 1440, height: 900 }, async (page) => {
    const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
    const pages = atlasPages(catalog);
    const match = catalog.applied_project.stages.flatMap((stage, index) =>
      stage.examples.map((step) => ({ index, step }))).find(({ step }) =>
      pages.find((item) => item.id === step.subject)?.examples?.some((example) =>
        example.id === step.example && example.visibility === "project-or-direct"));
    assert.ok(match, "A project-only example is needed for this check");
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
    assert.equal(await target.locator("xpath=ancestor::div[contains(@class,'directSample')]").count(), 1);
    await page.goBack();
    await page.waitForURL(`**/data-atlas/${catalog.applied_project.overview}/#stagePanel${match.index}`);
    await page.locator(`#stagePanel${match.index}`).waitFor({ state: "visible" });
    assert.equal(await project.locator("select[data-project-stage]").inputValue(), String(match.index));
  });
});

for (const name of ["chromium", "firefox"]) {
  test(`${name}: catalogue demo labels survive language preferences`, async () => {
    const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
    const labels = [catalog.applied_project.demo_page, ...catalog.demo_pages]
      .filter((item, index, items) => items.findIndex((other) => other.id === item.id) === index)
      .map((item) => item.menu_title || item.name);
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
        await page.locator("#nav-menu-the-data-atlas").click();
        const atlasLinks = page.locator("#nav-menu-the-data-atlas").locator("..").locator(".dropdown-menu a.dropdown-item");
        assert.deepEqual(await atlasLinks.evaluateAll((links) => links.map((link) =>
          [link.textContent.trim(), new URL(link.href).pathname])),
        catalog.site_atlas_menu.map((item) => [item.label, `/data-atlas/${item.targets[0]}/`]));
        assert.ok(await atlasLinks.first().isVisible(), "Atlas dropdown must be visible");
        await page.locator("#nav-menu-demos").click();
        const demos = await page.locator("#nav-menu-demos").locator("..").locator(".dropdown-menu a.dropdown-item")
          .evaluateAll((links) => links.map((link) => [link.textContent.trim(), new URL(link.href).pathname]));
        assert.deepEqual(demos, [catalog.applied_project.demo_page, ...catalog.demo_pages]
          .filter((item, index, items) => items.findIndex((other) => other.id === item.id) === index)
          .map((item) => [item.menu_title || item.name, item.public_path]));
        assert.ok(await page.locator("#nav-menu-demos").locator("..").locator(".dropdown-menu a.dropdown-item").first().isVisible());
        await page.locator('nav[aria-label="Site"] a[href*="/demos/luxembourg-population/"]').first().click();
        await page.waitForURL("**/demos/luxembourg-population/**");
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
      });
    });
  }

  test(`${name}: catalogue Tools groups and legacy links`, async () => {
    await withPage(name, { width: 1440, height: 900 }, async (page) => {
      const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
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
      const catalog = JSON.parse(await readFile("assets/data_atlas/infographics.json", "utf8"));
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

  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    test(`${name}: ${label} population demo sidebars and methods`, async () => {
      await withPage(name, viewport, async (page) => {
        for (const route of ["/demos/luxembourg-population/", "/demos/luxembourg-population-ds-ml/"]) {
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
            if (method === "compare-js") {
              const gate = frame.locator(".reportGate:not([hidden])");
              if (route.includes("-ds-ml")) {
                await gate.waitFor({ state: "visible", timeout: 30000 });
                await gate.click();
              } else {
                assert.equal(await gate.count(), 0, "The BI JavaScript report has no load gate");
              }
              await frame.locator("#result").waitFor({ state: "visible" });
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
