import assert from "node:assert/strict";
import { test } from "node:test";
import { updateSiteAtlasMenu, validateSiteToolsMenu } from "./site-atlas-menu.js";
import { buildDirectories } from "./build-directories.mjs";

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

test("directory generation uses the catalogue for all site menus", () => {
  const tools = '      # BEGIN ATLAS TOOLS\n      - text: Tools\n        menu:\n          - href: /data-atlas/one/\n            text: First\n          - href: /data-atlas/two/\n            text: Second\n      # END ATLAS TOOLS\n';
  const config = `      - text: "The data atlas"\n        menu:\n          - href: /old/\n            text: Old\n${tools}      # BEGIN ATLAS DIRECTORIES\nold\n      # END ATLAS DIRECTORIES\n`;
  const item = (id, group) => ({
    id, public_path: `/${group}/${id}/`, demo_path: `${group}/${id}/index.html`,
    name: id, seo: { description: "Description" }, open_graph: { image_path: `${id}.png` },
  });
  const atlas = {
    reading_order: ["one", "two"], site_atlas_menu: [{ label: "Atlas Two", targets: ["two"] }],
    site_tools_menu: [{ label: "One", target: "one" }],
    applied_project: { demo_page: { ...item("demo", "demos"), study_id: "study" } },
    demo_pages: [item("demo", "demos"), { ...item("other", "demos"), menu_title: "Other demo" }],
    study_pages: [item("study", "studies")],
  };
  const result = buildDirectories(atlas, config, () => true);
  assert.match(result.config, /href: \/data-atlas\/two\/\n\s+text: "Atlas Two"/);
  assert.match(result.config, /href: "\/data-atlas\/one\/"\n\s+text: "One"/);
  assert.doesNotMatch(result.config, /\/old\/|text: Second/);
  assert.match(result.pages.demos, /href="\/demos\/demo\/"/);
  assert.match(result.pages.demos, /href="\/demos\/other\/"/);
  assert.equal((result.pages.demos.match(/href="\/demos\/demo\/"/g) || []).length, 1);
  assert.equal((result.config.match(/href: "\/demos\/demo\/"/g) || []).length, 1);
  assert.match(result.config, /href: "\/demos\/other\/"\n\s+text: "Other demo"/);
  assert.doesNotMatch(result.config, /All demos|experiments\.qmd/);
  assert.ok(result.config.indexOf('href: "/demos/demo/"') < result.config.indexOf('href: "/demos/other/"'));
  assert.match(result.config, /href: "\/studies\/study\/"/);
  assert.throws(() => buildDirectories({ ...atlas, site_tools_menu: [
    { label: "One", target: "one" }, { label: "Again", target: "one" },
  ] }, config, () => true), /Duplicate catalogue Tools/);
  assert.throws(() => buildDirectories({ ...atlas, site_tools_menu: [
    { label: "Invalid", target: "missing" },
  ] }, config, () => true), /Invalid catalogue Tools/);
});
