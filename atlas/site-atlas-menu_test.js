import assert from "node:assert/strict";
import { test } from "node:test";
import { updateSiteAtlasMenu, updateSiteToolsMenu } from "./site-atlas-menu.js";

test("the Atlas menu follows catalogue order and first targets without changing other menus", () => {
  const config = '      - text: "The data atlas"\n        menu:\n          - href: /old/\n            text: Old\n      - text: Tools\n        menu:\n';
  const updated = updateSiteAtlasMenu(config, [
    { label: "Introduction & History", targets: ["intro", "history"] },
    { label: "Shared methods", targets: ["methods"] },
  ]);
  assert.match(updated, /href: \/data-atlas\/intro\/\n\s+text: "Introduction & History"/);
  assert.match(updated, /href: \/data-atlas\/methods\/\n\s+text: "Shared methods"/);
  assert.ok(updated.indexOf("/intro/") < updated.indexOf("/methods/"));
  assert.ok(updated.endsWith("      - text: Tools\n        menu:\n"));
  assert.equal(updateSiteAtlasMenu(updated, [
    { label: "Introduction & History", targets: ["intro", "history"] },
    { label: "Shared methods", targets: ["methods"] },
  ]), updated);
  assert.throws(() => updateSiteAtlasMenu(config, [{ label: "Broken", targets: ["../bad"] }]));
});

test("Tools menu labels follow catalogue group names without changing destinations", () => {
  const config = '      - text: Tools\n        menu:\n          - href: /data-atlas/visualisation/\n            text: Old\n      # BEGIN ATLAS DIRECTORIES\n';
  const chapters = [{ id: "tools", groups: [{ landing: "visualisation", name: "JS for Visualisation" }] }];
  const updated = updateSiteToolsMenu(config, chapters);
  assert.match(updated, /href: \/data-atlas\/visualisation\/\n\s+text: "JS for Visualisation"/);
  assert.equal(updateSiteToolsMenu(updated, chapters), updated);
  assert.throws(() => updateSiteToolsMenu(config, [{ id: "tools", groups: [] }]));
});
