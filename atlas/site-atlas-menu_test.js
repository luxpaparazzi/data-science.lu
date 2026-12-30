import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { updateSiteAtlasMenu, validateSiteToolsMenu } from "./site-atlas-menu.js";
import { buildDirectories, renderApplicationMount } from "./build-directories.mjs";
import { publicAtlasCatalog } from "./public-atlas-catalog.js";
import { CATALOGUE_PATH } from "./catalogue.js";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const readCatalogueSync = (base) => JSON.parse(readFileSync(resolve(base, CATALOGUE_PATH), "utf8"));

test("application mounts retain catalogue routes and escaped metadata", () => {
  const page = {
    id: "sample", source_path: "demos/sample/index.html",
    seo: { display_title: 'Demo "one"', title: "Demo SEO", description: "Test & compare",
      canonical_url: "https://www.data-science.lu/demos/sample/" },
  };
  const mount = renderApplicationMount(page, [{ source_path: page.source_path, public_path: "/demos/sample/" }]);
  assert.ok(mount.includes('title: "Demo \\"one\\""'));
  assert.ok(mount.includes('title="Demo &quot;one&quot;"'));
  assert.ok(mount.includes('data-source="/assets/data_atlas/demos/sample/index.html"'));
  assert.ok(mount.includes("&quot;public_path&quot;:&quot;/demos/sample/&quot;"));
  assert.throws(() => renderApplicationMount({ ...page, seo: { ...page.seo, display_title: "" } }, []),
    /sample: seo\.display_title/);
});

test("the public catalogue removes private demo destinations without changing the source", () => {
  const catalog = readCatalogueSync(root);
  const privateDemo = catalog.demo_pages.find((page) => page.publication_status === "private_evaluation");
  assert.ok(privateDemo);
  const result = publicAtlasCatalog(catalog);
  assert.ok(catalog.demo_pages.includes(privateDemo));
  assert.ok(!result.demo_pages.some((page) => page.id === privateDemo.id));
  assert.deepEqual(result.demo_pages.map((page) => page.id),
    catalog.demo_pages.filter((page) => page !== privateDemo).map((page) => page.id));
  const serialized = JSON.stringify(result);
  for (const value of [privateDemo.id, privateDemo.source_path, privateDemo.public_path]) {
    assert.ok(!serialized.includes(value), `private reference remains: ${value}`);
  }
  assert.match(serialized, /container image demo/);
  assert.throws(() => publicAtlasCatalog({
    demo_pages: [{ ...privateDemo, source_path: "../outside/index.html" }],
  }), /Invalid private demo record/);
});

test("deployment generates directories with the site-owned generator before rendering", () => {
  const workflow = readFileSync(resolve(root, ".github/workflows/static.yml"), "utf8");
  const generator = workflow.indexOf("run: node atlas/build-directories.mjs");
  const render = workflow.indexOf("run: quarto render");
  assert.ok(generator >= 0 && render > generator);
  assert.doesNotMatch(workflow, /node\s+assets\/data_atlas\/website-changes\/\S*build-directories\.mjs/);
});

test("the Atlas menu follows catalogue order and first targets without changing other menus", () => {
  const config = '      - text: "The data atlas"\n        menu:\n          - href: /old/\n            text: Old\n      # BEGIN ATLAS TOOLS\n      - text: Tools\n        menu:\n';
  const updated = updateSiteAtlasMenu(config, [
    { label: "Introduction & History", targets: ["intro", "history"] },
    { label: "Shared methods", targets: ["methods"] },
  ]);
  assert.match(updated, /href: \/data-atlas\/intro\/\n\s+text: "Introduction & History"/);
  assert.match(updated, /href: \/data-atlas\/methods\/\n\s+text: "Shared methods"/);
  assert.ok(updated.indexOf("/intro/") < updated.indexOf("/methods/"));
  assert.ok(updated.endsWith("      # BEGIN ATLAS TOOLS\n      - text: Tools\n        menu:\n"));
  assert.equal(updateSiteAtlasMenu(updated, [
    { label: "Introduction & History", targets: ["intro", "history"] },
    { label: "Shared methods", targets: ["methods"] },
  ]), updated);
  assert.throws(() => updateSiteAtlasMenu(config, [{ label: "Broken", targets: ["../bad"] }]));
});

test("Tools destinations are unique, valid and independent of sidebar groups", () => {
  const config = '      # BEGIN ATLAS TOOLS\n      - text: Tools\n        menu:\n          - href: /data-atlas/visualisation/\n            text: Original label\n          - href: "/data-atlas/extra/"\n            text: Extra\n      # END ATLAS TOOLS\n';
  assert.doesNotThrow(() => validateSiteToolsMenu(config, ["visualisation", "extra"]));
  assert.throws(() => validateSiteToolsMenu(config, ["visualisation"]), /Invalid Tools menu destination/);
  assert.throws(() => validateSiteToolsMenu(config.replace("/extra/", "/visualisation/"), ["visualisation"]), /Duplicate/);
  assert.throws(() => validateSiteToolsMenu(config.replace("/extra/", "/missing/"), ["visualisation", "extra"]), /Invalid/);
  assert.throws(() => validateSiteToolsMenu(config.replace("# END ATLAS TOOLS", "# END OTHER"), ["visualisation", "extra"]), /marked Tools menu/);
});

test("directory menus and overview cards share validated catalogue records", () => {
  const tools = '      # BEGIN ATLAS TOOLS\n      - text: Tools\n        menu:\n          - href: /data-atlas/one/\n            text: First\n          - href: /data-atlas/two/\n            text: Second\n      # END ATLAS TOOLS\n';
  const config = `      - text: "The data atlas"\n        menu:\n          - href: /old/\n            text: Old\n${tools}      # BEGIN ATLAS DIRECTORIES\nold\n      # END ATLAS DIRECTORIES\n`;
  const item = (id, group, overrides = {}) => ({
    id,
    public_path: `/${group}/${id}/`,
    source_path: `${group}/${id}/index.html`,
    name: id,
    menu_title: id,
    directory_description: `Card description ${id}`,
    seo: { title: `SEO ${id}`, description: `SEO description ${id}`, canonical_url: `https://www.data-science.lu/${group}/${id}/` },
    open_graph: { image_path: `png/${id}.png`, image_alt: `Image alt ${id}`, width: 1200, height: 630 },
    ...overrides,
  });

  test("the catalogue supplies every demo and study to its menus and cards", () => {
    const catalog = readCatalogueSync(root);
    const config = readFileSync(resolve(root, "_quarto.yml"), "utf8");
    const result = buildDirectories(catalog, config,
      (path) => existsSync(resolve(root, "assets/data_atlas", path)), {
        demos: readFileSync(resolve(root, "demos/index.qmd"), "utf8"),
        studies: readFileSync(resolve(root, "studies/index.qmd"), "utf8"),
      });

    for (const [section, overview, records] of [
      ["demos", catalog.directory_pages.demos, catalog.demo_pages],
      ["studies", catalog.directory_pages.studies, catalog.study_pages],
    ]) {
      const publicRecords = records.filter((record) => record.publication_status !== "private_evaluation");
      const cards = [...result.pages[section].matchAll(/<a href="([^"]+)" data-id="([^"]+)"/g)];
      assert.deepEqual(cards.map(([, href, id]) => [href, id]),
        publicRecords.map((record) => [record.public_path, record.id]));
      assert.ok(result.pages[section].includes(
        `title: "${overview.title}" # ATLAS_DIRECTORY_TITLE`));
      const menuStart = result.config.indexOf(`text: "${overview.menu_title}"\n        menu:`);
      const menuEnd = result.config.indexOf("# END ATLAS DIRECTORIES", menuStart);
      const menu = result.config.slice(menuStart, menuEnd);
      assert.ok(menu.includes(`href: "${overview.public_path}"`));
      for (const record of publicRecords) {
        assert.ok(menu.includes(`href: "${record.public_path}"`));
        assert.ok(result.pages[section].includes(`data-id="${record.id}"`));
      }
      for (const record of records.filter((item) => item.publication_status === "private_evaluation")) {
        assert.ok(!menu.includes(`href: "${record.public_path}"`));
        assert.ok(!result.pages[section].includes(`data-id="${record.id}"`));
      }
    }
  });
  const overview = (group, collection) => ({
    id: `${group}_directory`,
    title: group === "demos" ? "Demos" : "Studies",
    menu_title: group === "demos" ? "Demos" : "Studies",
    overview_label: `All ${group}`,
    public_path: `/${group}/`,
    source_path: `${group}/index.html`,
    collection,
    seo: {
      title: `${group} | Data-Science.lu`,
      description: `${group} overview`,
      canonical_url: `https://www.data-science.lu/${group}/`,
    },
  });
  const directoryTemplate = (title, group) =>
    `---\ntitle: "${title}" # ATLAS_DIRECTORY_TITLE\n# BEGIN ATLAS DIRECTORY SEO\npagetitle: "Old title"\ndescription: "Old description"\ncanonical-url: "https://www.data-science.lu/${group}/"\n# END ATLAS DIRECTORY SEO\n---\n\n<!-- Keep this intro -->\n\`\`\`{=html}\n<!-- BEGIN ATLAS DIRECTORY CARDS -->\n<!-- END ATLAS DIRECTORY CARDS -->\n\`\`\`\n`;
  const templates = {
    demos: directoryTemplate("Demos", "demos"),
    studies: directoryTemplate("Studies", "studies"),
  };
  const demo = item("demo", "demos", { study_id: "study" });
  const otherDemo = item("other", "demos", {
    menu_title: "Other demo",
    open_graph: { image_path: "png/other.png", image_alt: "Image alt other", image_width: 1200, image_height: 630 },
  });
  const privateDemo = item("private", "demos", { publication_status: "private_evaluation" });
  const atlas = {
    reading_order: ["overview", "one", "two"], chapters: [{ id: "tools", name: "Tools", landing: "overview" }],
    site_atlas_menu: [{ label: "Atlas Two", targets: ["two"] }],
    site_tools_menu: [{ label: "One", target: "one" }],
    applied_project: { related_demos: ["demo", "other"] },
    directory_pages: {
      demos: overview("demos", "demo_pages"),
      studies: overview("studies", "study_pages"),
    },
    demo_pages: [demo, otherDemo, privateDemo],
    study_pages: [item("study", "studies", { related_demos: ["demo", "other"] })],
  };
  const result = buildDirectories(atlas, config, () => true, templates);
  assert.match(result.config, /href: \/data-atlas\/two\/\n\s+text: "Atlas Two"/);
  assert.match(result.config, /href: "\/data-atlas\/one\/"\n\s+text: "One"/);
  assert.match(result.config, /href: "\/data-atlas\/overview\/"\n\s+text: "Tools"/);
  assert.doesNotMatch(result.config, /\/old\/|text: Second/);
  assert.match(result.pages.demos, /Keep this intro/);
  assert.match(result.pages.demos, /pagetitle: "demos \| Data-Science\.lu"/);
  assert.match(result.pages.demos, /description: "demos overview"/);
  assert.match(result.pages.demos, /<!-- BEGIN ATLAS DIRECTORY CARDS -->[\s\S]*<!-- END ATLAS DIRECTORY CARDS -->/);
  const demoCards = [...result.pages.demos.matchAll(/<a href="([^"]+)" data-id="([^"]+)"/g)];
  assert.deepEqual(demoCards.map(([, href, id]) => [href, id]), [
    ["/demos/demo/", "demo"],
    ["/demos/other/", "other"],
  ]);
  assert.match(result.pages.demos, /alt="Image alt demo" width="1200" height="630"/);
  assert.match(result.pages.demos, /alt="Image alt other" width="1200" height="630"/);
  assert.match(result.pages.demos, /Card description demo/);
  assert.equal((result.pages.demos.match(/data-id="demo"/g) || []).length, 1);
  assert.equal((result.config.match(/href: "\/demos\/demo\/"/g) || []).length, 1);
  assert.match(result.config, /href: "\/demos\/other\/"\n\s+text: "Other demo"/);
  assert.doesNotMatch(result.config, /\/demos\/private\//);
  assert.doesNotMatch(result.pages.demos, /data-id="private"/);
  const local = buildDirectories(atlas, config, () => true, templates, { includePrivate: true });
  assert.match(local.config, /\/demos\/private\//);
  assert.match(local.pages.demos, /data-id="private"/);
  assert.match(result.config, /href: "\/demos\/"\n\s+text: "All demos"/);
  assert.doesNotMatch(result.config, /experiments\.qmd/);
  assert.ok(result.config.indexOf('href: "/demos/demo/"') < result.config.indexOf('href: "/demos/other/"'));
  const studiesMenu = result.config.match(/- text: "Studies"([\s\S]*?)# END ATLAS DIRECTORIES/)?.[1] ?? "";
  assert.match(studiesMenu, /href: "\/studies\/"\n\s+text: "All studies"/);
  assert.match(result.config, /href: "\/studies\/study\/"/);

  const changedAtlas = {
    ...atlas,
    demo_pages: [
      otherDemo,
      item("new-demo", "demos", { menu_title: "New label", dataset_note: "New dataset" }),
    ],
  };
  changedAtlas.applied_project = { related_demos: ["other", "new-demo"] };
  changedAtlas.study_pages = [item("new-study", "studies", { related_demos: ["new-demo"] })];
  const changed = buildDirectories(changedAtlas, config, () => true, templates);
  const changedCardIds = [...changed.pages.demos.matchAll(/data-id="([^"]+)"/g)].map(([, id]) => id);
  const changedDemoMenu = changed.config.match(/- text: "Demos"([\s\S]*?)(?=      - text: "Studies")/)?.[1] ?? "";
  const changedMenuPaths = [...changedDemoMenu.matchAll(/href: "([^"]+)"/g)].map(([, href]) => href);
  assert.deepEqual(changedCardIds, ["other", "new-demo"]);
  assert.deepEqual(changedMenuPaths, ["/demos/", "/demos/other/", "/demos/new-demo/"]);
  assert.match(changed.pages.demos, /New label/);
  assert.match(changed.pages.demos, /New dataset/);
  assert.doesNotMatch(changed.pages.demos, /data-id="demo"/);

  assert.throws(() => buildDirectories({ ...atlas, site_tools_menu: [
    { label: "One", target: "one" }, { label: "Again", target: "one" },
  ] }, config, () => true, templates), /Duplicate catalogue Tools/);
  assert.throws(() => buildDirectories({ ...atlas, site_tools_menu: [
    { label: "Invalid", target: "missing" },
  ] }, config, () => true, templates), /Invalid catalogue Tools/);
  assert.throws(() => buildDirectories({ ...atlas, chapters: [] }, config, () => true, templates),
    /Invalid catalogue Tools chapter landing/);
  assert.throws(() => buildDirectories({ ...atlas, site_tools_menu: [
    { label: "Overview", target: "overview" },
  ] }, config, () => true, templates), /Duplicate catalogue Tools/);
  assert.throws(() => buildDirectories({
    ...atlas,
    demo_pages: [{ ...demo, source_path: "demos/missing.html" }, otherDemo],
  }, config, (path) => path !== "demos/missing.html", templates), /demo: source_path/);
  assert.throws(() => buildDirectories({
    ...atlas,
    applied_project: { related_demos: ["missing-demo"] },
  }, config, () => true, templates), /applied_project\.related_demos: missing-demo/);
  assert.throws(() => buildDirectories({
    ...atlas,
    directory_pages: {
      ...atlas.directory_pages,
      demos: { ...atlas.directory_pages.demos, collection: "study_pages" },
    },
  }, config, () => true, templates), /Invalid directory collection/);
});
