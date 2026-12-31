import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadUnit } from "../interactions/index.mjs";
const read = (file) =>
  readFile(new URL("../interactions/" + file, import.meta.url), "utf8");
const json = async (file) => JSON.parse(await read(file));
const population = await json("inputs/population.json");
const placements = await json("placements.json");
assert.equal(placements.length, 61);
assert.equal(new Set(placements.map((p) => p.id)).size, 61);
assert.equal(new Set(placements.map((p) => p.topic)).size, 34);
for (const { fragment } of placements)
  assert.ok((await read(fragment.slice("interactions/".length))).length);
for (const unit of new Set(placements.map((p) => p.unit))) {
  const m = await loadUnit(unit),
    c = await json(unit + "/config.json"),
    e = await json(unit + "/expected.json");
  switch (unit) {
    case "responsive": {const result=m.dimensions(e.example); assert.equal(result.w,640); assert.equal(result.h,360); assert.equal(c.demos.length,3); assert.equal(c.measures.length,18); assert.equal(c.units.length,20);break}
    case "roc": {
      for (const [cut, values] of Object.entries(e)) {
        const result = m.summarize(c, population, cut);
        for (const [k, v] of Object.entries(values)) assert.equal(result[k], v);
      }
      break;
    }
    case "plotly": {
      for (const days of c.windows) {
        const a = m.figure(c, "python", days),
          b = m.figure(c, "javascript", days);
        assert.deepEqual(a.data[1].x, b.data[1].x);
        assert.equal(a.data[1].y.length, b.data[1].y.length);
        a.data[1].y.forEach((v, i) =>
          assert.ok(Math.abs(v - b.data[1].y[i]) < 1e-10),
        );
      }
      assert.equal(m.average(c).y[0], e.first);
      break;
    }
    case "sqlrooms": {
      for (const [key, expected] of Object.entries(e)) {
        const result = m.compare(c, population, key);
        assert.deepEqual([result.count, result.total], expected);
        assert.equal(result.shown.length, 5);
      }
      assert.ok(
        m
          .initializationQuery(c, population)
          .includes("CREATE OR REPLACE TABLE population"),
      );
      break;
    }
    case "iot": {
      assert.equal(m.routes(c).length, e.routes);
      assert.ok(m.routes(c, { device: 0, receiver: 0 }).length === 1);
      assert.equal(m.routes(c, { search: "zzzz" }).length, 0);
      assert.deepEqual(
        m.outage(c, 1).map((r) => r.available),
        e.outage,
      );
      const p = m.planner(c, ...e.plan);
      assert.equal(p.daily, e.daily);
      assert.equal(p.annualGB.toFixed(2), e.yearlyGB);
      assert.equal(p.retainedGB.toFixed(2), e.retainedGB);
      for (const opt of c.options.plan0)
        for (const bytes of c.options.plan1)
          for (const days of c.options.plan2)
            assert.ok(m.planner(c, opt.value, bytes.value, days.value).saved);
      assert.equal(m.history(c, e.until).rows.length, e.rows);
      assert.equal(m.history(c, e.until, false).rows.length, 0);
      assert.ok(m.tariff(c).summary.includes(e.tariff));
      for (const key of Object.keys(c.tariffs))
        assert.ok(m.tariff(c, key).code);
      break;
    }
    case "hugging-face": {
      assert.deepEqual(
        m.memory(e.billions).map((v) => v.gb),
        e.gb,
      );
      assert.equal(m.bill(c, e.rate, e.minutes, e.days).total, e.total);
      assert.throws(() => m.bill(c, 1, -1, 30));
      const row = await m.dataset(c, async () => ({
        ok: true,
        json: async () => ({ rows: [{ row: { text: "Test", label: 0 } }] }),
      }));
      assert.ok(row.includes("Test"));
      let calls = 0;
      const runner = m.inference(c, async () => ({
        env: { backends: { onnx: { wasm: {} } } },
        pipeline: async (task) => {
          calls++;
          return async () =>
            task === "text-generation"
              ? [{ generated_text: [{ content: c.qwen.expected }] }]
              : [{ label: "POSITIVE", score: 0.98 }];
        },
      }));
      assert.equal(calls, 0);
      for (let i = 0; i < 2; i++)
        assert.equal((await runner.run("sentiment", "Test")).label, "POSITIVE");
      assert.equal(
        (await runner.run("generation", c.qwen.message)).containsExpected,
        true,
      );
      assert.equal(calls, 2);
      await runner.dispose();
      break;
    }
    case "frameworks": {
      let count = 0;
      for (const [index] of c.kits.entries())
        for (const view of c.views) {
          const info = m.select(c, index, view.value),
            example = await json(unit + "/" + info.example),
            css = await read(unit + "/" + info.stylesheet);
          for (const framework of [false, true])
            for (const report of [false, true]) {
              const output = m.result(example, css, { framework, report });
              if (!report) assert.equal(output.authored, "");
              if (!framework) assert.equal(output.toolkit, "");
              assert.ok(output.markup.trim());
              assert.ok(
                m.outputDocument(output, info.theme).includes(output.markup),
              );
            }
          count++;
        }
      assert.equal(count, e.combinations);
      assert.deepEqual(
        e.years.map((y) => c.data.Differdange[y]),
        e.values,
      );
      break;
    }
    default:
      throw Error("Missing test: " + unit);
  }
  console.log("PASS", unit);
}
const { createReader } = await import("../interactions/index.mjs");
const loads = [];
const reader = createReader(
  (path) => path,
  async (path) => {
    loads.push(path);
    return { ok: true, json: () => json(path) };
  },
);
assert.equal(loads.length, 0);
for (const row of placements) {
  const unit = await reader.placement(row.id);
  assert.equal(unit.record.topic, row.topic);
  assert.ok(unit.fragment);
  if (row.action === "reading") assert.equal(unit.controller, undefined);
  if (row.action === "python") assert.ok(unit.output && unit.code);
}
assert.equal(loads.length, 9);
assert.equal(
  loads.filter((path) => path === "inputs/population.json").length,
  1,
);
await assert.rejects(reader.placement("unknown"));
reader.clear();
console.log("PASS all 61 placements with shared input caching");
