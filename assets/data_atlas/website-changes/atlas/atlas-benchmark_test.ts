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

function checkInlineViewer(html: string, path: string) {
  has(html, `data-viewer="/${path}"`);
  has(html, "<summary>Interactive benchmark — Three million simulated visits</summary>");
  if (html.includes(`href="/${path}"`)) throw new Error("Duplicate benchmark launch link");
}

Deno.test("publishing demo and related topics embed the clinic viewer and preserve other links", async () => {
  const demo = topic("publishing-overview").publishing_demo;
  const html = renderDemo(demo);
  for (const group of demo.groups) {
    has(html, esc(group.title));
    has(html, esc(group.text));
  }
  has(html, '<details class="projectFiles extraExamples">');
  for (const file of demo.files) {
    const page = [catalog.applied_project.demo_page, ...catalog.demo_pages, ...catalog.study_pages]
      .find((item) => item.demo_path === file.path);
    const published = page ? page.public_path.replace(/\/?$/, "/") :
      file.path.startsWith("sample_data/") ? `/${file.path}` : `/assets/data_atlas/${file.path}`;
    if (file.path === "sample_data/clinic_benchmark.html") checkInlineViewer(html, file.path);
    else has(html, `href="${published}">${esc(file.name)}</a>`);
    if (!(await Deno.stat(`assets/data_atlas/${file.path}`)).isFile) throw new Error(`Missing ${file.path}`);
  }
  has(html, `/data-atlas/${demo.benchmark}/`);
  const related = found.filter((item) => item.benchmark_link);
  for (const item of related) {
    const output = benchmarkMarkup(item, link);
    const related = item.benchmark_link;
    has(output, `data-viewer="/${related.viewer}"`);
    has(output, esc(related.summary));
    if (output.includes("<a ") || output.includes(" · <details")) throw new Error("Redundant related benchmark prompt");
    if (!item.inline_links.some((r: any) => r.target === related.target && r.text === related.label)) throw new Error("Missing contextual methodology link");
    if (!(await Deno.stat(`assets/data_atlas/${item.benchmark_link.viewer}`)).isFile) throw new Error("Missing benchmark viewer");
  }
  if (benchmarkMarkup({}, link) !== "") throw new Error("Unexpected empty topic output");
});

Deno.test("benchmark preserves the separate measurements, notes, methodology and downloads", async () => {
  const b = topic("parquet_dashboard_performance").benchmark;
  const html = benchmarkMarkup({ benchmark: b }, link);
  for (const text of [b.title, b.intro, b.browser_note, b.query_note, b.takeaway, b.method, b.cache, b.version, b.limits]) {
    has(html, esc(text));
  }
  has(html, `<p>${b.rows} rows · ${b.runs} rounds</p>`);
  checkInlineViewer(html, b.viewer);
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
