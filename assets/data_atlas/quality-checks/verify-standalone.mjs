import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { measure } from "../interactions/standalone/bi-math.mjs";
import { classify, score } from "../interactions/standalone/ml-math.mjs";
import { calc } from "../interactions/standalone/density-math.mjs";
import { generate } from "../interactions/standalone/compose-generator.mjs";
import { selectFlows } from "../interactions/standalone/directional-flows.mjs";
const load = async (file) =>
  JSON.parse(
    await readFile(
      new URL(
        "../interactions/standalone/units/" + file + ".json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
const rows = await load("bi-compare-js/snapshot");
assert.equal(measure(rows, 2026).pop, 690959);
assert.equal(measure(rows, 2026).change, 8986);
assert.equal(calc({ area: 4, y2026: 320 }, 2026), 80);
const cases = await load("ml-compare-js/backtest");
assert.ok(Math.abs(score(cases, "ridge", "test") - 1.2502510176155726) < 1e-10);
assert.equal(
  Object.values(classify(cases, 0.5)).reduce((a, b) => a + b),
  300,
);
assert.equal(generate(80, "no").valid, false);
assert.match(generate(8080, "no").yaml, /127\.0\.0\.1:8080:8000/);
assert.equal(
  selectFlows(await load("directional-flows/routes"), "LU", "in", 0).total,
  270,
);
console.log("PASS independent BI, ML, density, Compose and flow calculations");
