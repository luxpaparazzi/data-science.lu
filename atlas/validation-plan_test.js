import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import {
  ALL_CHECKS, blockedBy, browserTestEngine, browserTestGroup, checksForChanges, isGenerated, needsRender, parseList,
} from "./validation-plan.js";

test("every browser regression test belongs to exactly one group and engine", () => {
  // Without NODE_TEST_CONTEXT the child prints the plain listing instead of the test-runner protocol.
  const { NODE_TEST_CONTEXT: _context, ...env } = process.env;
  const listing = spawnSync(process.execPath, ["atlas/browser-regression_test.js"], {
    env: { ...env, ATLAS_LIST_TESTS: "1" }, encoding: "utf8",
  });
  assert.equal(listing.status, 0, listing.stderr);
  // Node appends its own run summary; only tab-separated rows belong to the listing.
  const rows = listing.stdout.split(/\r?\n/).map((line) => line.split("\t")).filter((row) => row.length === 3);
  assert.ok(rows.length > 50, `expected the full suite, listed ${rows.length}`);
  for (const [group, engine, name] of rows) {
    assert.equal(group, browserTestGroup(name));
    assert.equal(engine, browserTestEngine(name));
  }
});

test("unclassified browser tests are rejected instead of silently skipped", () => {
  assert.throws(() => browserTestGroup("an unrelated behaviour"), /matches no group/);
  assert.equal(browserTestEngine("firefox: a case"), "firefox");
  assert.equal(browserTestEngine("a case"), "chromium");
});

test("changed files select the quickest affected checks", () => {
  assert.deepEqual(checksForChanges(["styles.css"]).checks, ["browser:home", "browser:navigation"]);
  assert.deepEqual(checksForChanges(["assets\\home-visualisations.js"]).checks, ["browser:home"]);
  assert.deepEqual(checksForChanges(["atlas/runtime/atlas-sql.js"]).checks, ["unit", "browser:execution"]);
  assert.deepEqual(checksForChanges(["atlas/indexnow/submit.js"]).checks, ["indexnow"]);
  assert.deepEqual(checksForChanges(["atlas/browser-regression_test.js"]).checks,
    ALL_CHECKS.filter((check) => check.startsWith("browser:")));
  assert.deepEqual(checksForChanges(["unknown/page.qmd"]), { checks: [], unmapped: ["unknown/page.qmd"] });
});

test("tooling edits need no render while site sources do", () => {
  for (const path of ["AGENTS.md", "atlas/dev-check.mjs", "atlas/browser-regression_test.js", "atlas/indexnow/submit.js"]) {
    assert.equal(needsRender(path), false, path);
  }
  for (const path of ["styles.css", "index.qmd", "atlas/publish-atlas.ts", "atlas/runtime/atlas-topic.js"]) {
    assert.equal(needsRender(path), true, path);
  }
});

test("build outputs are not mistaken for edits", () => {
  for (const path of ["fr/notebook.ipynb", "_translations/blog-de.yml", "atlas/runtime/sql-wasm.wasm", "a/__pycache__/b.pyc"]) {
    assert.equal(isGenerated(path), true, path);
  }
  assert.equal(isGenerated("styles.css"), false);
});

test("a failed or skipped prerequisite skips only its dependants", () => {
  const results = new Map([["render", { status: "failed" }], ["unit", { status: "reused" }]]);
  assert.equal(blockedBy({ needs: ["render"] }, results), "render");
  assert.equal(blockedBy({ needs: ["unit"] }, results), undefined);
  assert.equal(blockedBy({}, results), undefined);
  assert.equal(parseList(""), null);
  assert.deepEqual(parseList(" home, demos ,"), ["home", "demos"]);
});
