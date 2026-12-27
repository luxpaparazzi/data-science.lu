import assert from "node:assert/strict";
import { test } from "node:test";
import { updateSiteAtlasMenu } from "./site-atlas-menu.js";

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
