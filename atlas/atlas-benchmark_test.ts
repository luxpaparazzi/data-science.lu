import { benchmarkMarkup } from "./runtime/atlas-benchmark.js";
import { createStaticAtlasRenderer } from "./atlas-static-render.js";

const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
const found: Record<string, any>[] = [];
function collect(value: unknown): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach(collect);
  } else {
    const item = value as Record<string, any>;
    if (item.publishing_demo || item.benchmark_link || item.benchmark) found.push(item);
    Object.values(item).forEach(collect);
  }
}
collect(catalog);
const esc = (s: unknown) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const link = (id: string, label: string) => `<a href="#${esc(id)}">${esc(label)}</a>`;
const topic = (id: string) => {
  const result = found.find((item) => item.id === id);
  if (!result) throw new Error(`Missing catalogue topic ${id}`);
  return result;
};
const has = (html: string, text: string) => {
  if (!html.includes(text)) throw new Error(`Missing: ${text}`);
};
const renderDemo = (demo: unknown) => {
  const copy = structuredClone(catalog);
  copy.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(copy);
  renderer.pages.find((page: { id: string }) => page.id === "publishing-overview").publishing_demo = demo;
  return renderer.render("publishing-overview");
};

Deno.test("publishing demo and every related topic link to the lesson and standalone applications", async () => {
  const demo = topic("publishing-overview").publishing_demo;
  const html = renderDemo(demo);
  for (const group of demo.groups) {
    has(html, esc(group.title));
    has(html, esc(group.text));
  }
  has(html, '<details class="projectFiles extraExamples">');
  for (const file of demo.files) {
    const page = [...catalog.demo_pages, ...catalog.study_pages]
      .find((item) => item.source_path === file.path);
    const published = page ? page.public_path.replace(/\/?$/, "/") :
      file.path.startsWith("sample_data/") ? `/${file.path}` : `/assets/data_atlas/${file.path}`;
    has(html, `href="${published}">${esc(file.name)}</a>`);
    if (!(await Deno.stat(`assets/data_atlas/${file.path}`)).isFile) throw new Error(`Missing ${file.path}`);
  }
  has(html, `/data-atlas/${demo.benchmark}/`);
  const related = found.filter((item) => item.benchmark_link);
  const copy = structuredClone(catalog);
  copy.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(copy);
  for (const item of related) {
    const output = benchmarkMarkup(item, link);
    has(output, `data-viewer="/${item.benchmark_link.viewer}"`);
    has(output, esc(item.benchmark_link.summary));
    if (output.includes("<a ") || output.includes(" · <details")) throw new Error("Redundant related benchmark prompt");
    if (!item.inline_links.some((entry: { target: string; text: string }) =>
      entry.target === item.benchmark_link.target && entry.text === item.benchmark_link.label)) {
      throw new Error("Missing contextual methodology link");
    }
    const assembled = renderer.render(item.id);
    const methodLink = `href="/data-atlas/${item.benchmark_link.target}/">${esc(item.benchmark_link.label)}</a>`;
    if (assembled.split(methodLink).length !== 2) throw new Error(`Benchmark method must be linked once: ${item.id}`);
    if (!(await Deno.stat(`assets/data_atlas/${item.benchmark_link.viewer}`)).isFile) throw new Error("Missing benchmark viewer");
  }
  if (benchmarkMarkup({}, link) !== "") throw new Error("Unexpected empty topic output");
});

Deno.test("catalogue benchmark and lab panels use the normal closed disclosure", () => {
  const copy = structuredClone(catalog);
  copy.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(copy);
  const panels = renderer.pages.flatMap((page: { id: string }) =>
    [...renderer.render(page.id).matchAll(/<details class="fold atlasBenchmark"[^>]*>/g)].map((match) => match[0]));
  const expected = renderer.pages.reduce((count: number, page: {
    benchmark?: unknown; benchmark_link?: unknown; duckdb_benchmark?: unknown;
    implementation_sections?: { panel?: string; additional_panels?: unknown[] }[];
  }) => count + Number(Boolean(page.benchmark)) + Number(Boolean(page.benchmark_link)) +
    Number(Boolean(page.duckdb_benchmark)) + (page.implementation_sections ?? [])
      .reduce((sum, section) => sum + Number(Boolean(section.panel)) + (section.additional_panels?.length ?? 0), 0), 0);
  if (panels.length !== expected || panels.some((panel: string) => /\sopen(?:[ =>])/.test(panel))) {
    throw new Error(`Expected ${expected} closed benchmark and lab panels, got ${panels.length}`);
  }
});

Deno.test("benchmark preserves the separate measurements, notes, methodology and downloads", async () => {
  const b = topic("parquet_dashboard_performance").benchmark;
  const html = benchmarkMarkup({ benchmark: b }, link);
  for (const text of [b.intro, b.browser_note, b.query_note, b.takeaway, b.method, b.cache, b.version, b.limits]) {
    has(html, esc(text));
  }
  has(html, `<p>${b.rows} rows · ${b.runs} rounds</p>`);
  has(html, 'id="clinic-performance"');
  has(html, 'data-viewer="/sample_data/clinic_benchmark.html"');
  has(html, 'href="/sample_data/clinic_browser_results.csv" download');
  has(html, 'href="/sample_data/clinic_benchmark_results.csv" download');
  for (const path of [b.viewer, b.browser_file, b.server_file]) {
    if (!(await Deno.stat(`assets/data_atlas/${path}`)).isFile) throw new Error(`Missing ${path}`);
  }
  has(html, "Without result cache / <b>with result cache</b>");
  has(html, "<details><summary>Test method, cache and limitations</summary>");
  const tables = [...html.matchAll(/<table\b[\s\S]*?<\/table>/g)].map((match) => match[0]);
  if (tables.length !== 2) throw new Error("Expected separate browser and query tables");
  for (const [index, rows] of [b.browser_rows, b.query_rows].entries()) {
    for (const row of rows) {
      has(tables[index], `<th scope="row">${esc(row[0])}</th>`);
      for (const [i, cell] of row.slice(1).entries()) {
        const parts = String(cell).split(" / ");
        const value = index === 0 && parts.length === 2 ? `${esc(parts[0])} / <b>${esc(parts[1])}</b>` : esc(cell);
        has(tables[index], `<td data-label="${esc(b.columns[i + 1])}"><span>${value}</span></td>`);
      }
    }
  }
});

Deno.test("DuckDB topic renders its sections, examples, benchmark and no duplicate generic list", () => {
  const copy = structuredClone(catalog);
  copy.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const html = createStaticAtlasRenderer(copy).render("duckdb");
  const findTopic = (value: unknown): any => {
    if (!value || typeof value !== "object") return undefined;
    if ((value as any).id === "duckdb") return value;
    for (const child of Array.isArray(value) ? value : Object.values(value as Record<string, unknown>)) {
      const match = findTopic(child);
      if (match) return match;
    }
  };
  const duckdb = findTopic(copy);
  if (!duckdb) throw new Error("Missing DuckDB catalogue topic");
  for (const text of [
    ...duckdb.duckdb_sections.map((section: any) => section.title),
    duckdb.duckdb_benchmark.summary || duckdb.duckdb_benchmark.title,
  ]) has(html, text);
  for (const id of ["duckdb-python", "duckdb-registration", "lu-duckdb-2", "lu-duckdb-1", "lu-duckdb-3"]) {
    has(html, `data-code=`);
    has(html, id === "duckdb-python" ? "DuckDB SQL and Pandas groupby" :
      id === "duckdb-registration" ? "Register the annual CSV in DuckDB-Wasm" :
      id === "lu-duckdb-2" ? "CSV queries · Filtering and grouped aggregation" :
      id === "lu-duckdb-1" ? "Parquet queries · Column selection and ranking" :
      "CSV and Parquet validation with a full outer join");
  }
  const registration = duckdb.examples.find((example: { id: string }) => example.id === "duckdb-registration");
  const checkText = esc(registration.registration_check).replaceAll("&#39;", "'");
  has(html, `<div class="atlas-registration-check"><b>Read-only SQL check</b><pre><code>${checkText}</code></pre></div>`);
  has(html, 'id="benchmark"');
  has(html, 'data-viewer="/assets/data_atlas/Demo-Luxembourg-Population/benchmark.html"');
  if ((html.match(/<details class="fold"[^>]*data-section="sql"/g) ?? []).length !== 0) {
    throw new Error("The DuckDB page must not append a duplicate generic SQL example list");
  }
});

Deno.test("catalogue text and attributes are escaped", () => {
  const demo = topic("publishing-overview").publishing_demo;
  const html = renderDemo({
    ...demo, groups: [{ title: '<img src=x onerror="x">', text: "A & B", path_prefix: "sample_data/" }],
    files: [{ name: "<good>", path: "sample_data/good.html" }],
  });
  has(html, "&lt;img src=x onerror=&quot;x&quot;&gt;");
  has(html, "A &amp; B");
  has(html, "&lt;good&gt;");
  if (html.includes('<img src=x onerror="x">')) throw new Error("Unsafe content rendered");
  const b = topic("parquet_dashboard_performance").benchmark;
  const output = benchmarkMarkup({ benchmark: { ...b, columns: ["Source", '"<Open>', ...b.columns.slice(2)],
    browser_rows: [["<source>", "<value> / <cached>", ...b.browser_rows[0].slice(2)]] } }, link);
  has(output, 'data-label="&quot;&lt;Open&gt;"');
  has(output, "&lt;source&gt;");
  has(output, "&lt;value&gt; / <b>&lt;cached&gt;</b>");
});

Deno.test("invalid catalogue sample paths raise an explicit error", () => {
  const demo = topic("publishing-overview").publishing_demo;
  for (const path of ["sample_data/../other.html", "https://example.com/file", "sample_data/", "sample_data/a\\b",
    "Demo-Luxembourg-Population/../other.html", "other/file.html"]) {
    let message = "";
    try {
      renderDemo({ ...demo, files: [{ name: "Bad", path }] });
    } catch (error) {
      message = String(error);
    }
    if (!message.includes(`Invalid catalogue sample path: ${path}`)) {
      throw new Error(`Expected an explicit error for ${path}; got ${message}`);
    }
  }
});
