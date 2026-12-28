import { atlasPages, contextualAtlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { isCurrentSampleFile, retiredPlots } from "./retired-plots.js";

const join = (...parts: string[]) => parts.map((part) =>
  part.replaceAll("/", Deno.build.os === "windows" ? "\\" : "/")).join(Deno.build.os === "windows" ? "\\" : "/");

Deno.test("retired charts are excluded from the runtime sample manifest", () => {
  if (retiredPlots.some(isCurrentSampleFile)) throw new Error("Retired plot remains in runtime manifest");
  if (!isCurrentSampleFile("population_plots/population-distribution-shape.svg")) throw new Error("New plot is excluded");
});

Deno.test("new Python and SQLite examples are pre-executed without review lists", async () => {
  const root = Deno.cwd();
  const temp = await Deno.makeTempDir({ prefix: "atlas-example-build-" });
  try {
    for (const dir of ["assets/data_atlas/sample_data", "assets/data_atlas/Demo-Luxembourg-Population/data", "atlas/runtime", "node_modules/sql.js/dist"]) {
      await Deno.mkdir(join(temp, dir), { recursive: true });
    }
    await Deno.copyFile(
      join(root, "assets/data_atlas/sample_data/studio_passes.sqlite"),
      join(temp, "assets/data_atlas/sample_data/studio_passes.sqlite"),
    );
    for (const file of ["sql-wasm.js", "sql-wasm.wasm"]) {
      await Deno.copyFile(join(root, "node_modules/sql.js/dist", file), join(temp, "node_modules/sql.js/dist", file));
    }
    const catalog = {
      root_pages: [{
        id: "fixture",
        name: "Example topic",
        examples: [
          { id: "python-one", title: "Python example", language: "Python", code: 'print("Python result")', browser_runnable: true, required_files: [], required_packages: [] },
          { id: "python-two", title: "Python example", language: "Python", code: 'print("Second result")', browser_runnable: true, required_files: [], required_packages: [] },
          { id: "sql", title: "SQL example", language: "SQL", dialect: "SQLite", code: "SELECT 42 AS answer;", database: "sample_data/studio_passes.sqlite" },
          { id: "duckdb", title: "DuckDB example", language: "SQL", dialect: "DuckDB SQL", code: "SELECT * FROM read_parquet('sample_data/example.parquet');" },
          { id: "external", title: "External runtime", language: "Python", code: "import torch", required_files: [],
            required_packages: ["torch"], browser_blockers: ["pytorch_runtime"], browser_reason: "Run locally with torch" },
          { id: "blocked", title: "Blocked browser runtime", language: "Python", code: "import urllib.request", required_files: [],
            required_packages: [], browser_runnable: false, browser_blockers: ["url_reader"],
            browser_reason: "Run this request in network-enabled Python" },
        ],
      }],
      chapters: [],
    };
    await Deno.writeTextFile(join(temp, "assets/data_atlas/infographics.json"), JSON.stringify(catalog));
    await Deno.writeTextFile(join(temp, "atlas/runtime/atlas-git-output.json"), "{}");
    for (const script of ["build-atlas-examples.js", "build-atlas-sql.js"]) {
      const result = await new Deno.Command("node", {
        args: [join(root, "atlas", script)], cwd: temp, stdout: "piped", stderr: "piped",
      }).output();
      if (!result.success) throw new Error(`${script} failed: ${new TextDecoder().decode(result.stderr)}`);
    }
    const python = JSON.parse(await Deno.readTextFile(join(temp, "atlas/runtime/atlas-example-results.json")));
    const sql = JSON.parse(await Deno.readTextFile(join(temp, "atlas/runtime/atlas-sql-results.json")));
    if (python["fixture\0id:python-one"]?.stdout?.join("\n") !== "Python result" ||
        python["fixture\0id:python-two"]?.stdout?.join("\n") !== "Second result" ||
        sql.examples["fixture\0id:sql"]?.tables?.[0]?.values?.[0]?.[0] !== 42) {
      throw new Error("Missing pre-executed results for new catalogue examples");
    }
    if (!python["fixture\0id:external"]?.error?.includes("Run locally with torch")) {
      throw new Error("Unavailable runtimes must be reported in the example output");
    }
    if (!python["fixture\0id:blocked"]?.error?.includes("network-enabled Python")) {
      throw new Error("Catalogue-blocked browser runtimes must not be executed");
    }
    if (sql.examples["fixture\0id:duckdb"]) {
      throw new Error("DuckDB examples must not be sent to SQLite");
    }
  } finally {
    await Deno.remove(temp, { recursive: true });
  }
});

Deno.test("contextual catalogue pages retain the same order and shared chapter identities", async () => {
  const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const plain = atlasPages(catalog);
  const contextual = contextualAtlasPages(catalog);
  if (plain.length !== contextual.length ||
      plain.some((topic: { id: string }) => !contextual.some((entry: { id: string }) => entry.id === topic.id))) {
    throw new Error("Contextual Atlas pages must contain every catalogue topic");
  }
  for (const chapter of catalog.chapters) {
    for (const group of chapter.groups ?? []) {
      const members = contextual.filter((topic: { g?: object }) => topic.g === group);
      if (!members.length || members.some((topic: { c?: object }) => topic.c !== chapter)) {
        throw new Error(`Missing shared chapter or group context for ${chapter.id}`);
      }
    }
  }
});

Deno.test("chapters without a further page do not create an empty topic", () => {
  const chapter = { landing_page: { id: "intro" }, infographics: [{ id: "topic" }] };
  const catalog = { root_pages: [], chapters: [chapter] };
  const contextual = contextualAtlasPages(catalog);
  if (contextual.length !== 2 || contextual.some((topic: { id?: string }) => !topic.id)) {
    throw new Error("A missing chapter footer must not create a topic");
  }
});

Deno.test("plain catalogue traversal retains original topic references", () => {
  const root = { id: "root" };
  const landing = { id: "landing" };
  const lesson = { id: "lesson" };
  const group = { landing_page: lesson, infographics: [] };
  const chapter = { landing_page: landing, groups: [group] };
  const catalog = { root_pages: [root], chapters: [chapter] };
  const plain = atlasPages(catalog);
  const contextual = contextualAtlasPages(catalog);
  if (plain[0] !== root || plain[1] !== landing || plain[2] !== lesson ||
      contextual[0] !== root || contextual[1].c !== chapter ||
      contextual[2].c !== chapter || contextual[2].g !== group) {
    throw new Error("Catalogue traversal lost original references or chapter context");
  }
});

Deno.test("catalogue setup and pedagogical code remain authoritative", async () => {
  const source = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const outputs = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const original = atlasPages(source);
  const merged = atlasPages(mergeAtlasDeltas(source, outputs).catalog);
  for (let i = 0; i < original.length; i++) {
    for (let j = 0; j < (original[i].examples || []).length; j++) {
      const before = original[i].examples[j];
      const after = merged[i].examples[j];
      if (before.language !== "Python") continue;
      if (after.setup !== before.setup || after.code !== before.code ||
          after.site.displayed !== before.code || after.site.sampleSetup || after.site.sharedSetup) {
        throw new Error(`Catalogue code was changed for ${original[i].name}: ${before.title}`);
      }
    }
  }
});

Deno.test("browser eligibility follows the catalogue flag", async () => {
  const source = await Deno.readTextFile("atlas/runtime/atlas-examples.js");
  if (!source.includes('snippet.dataset.browserRunnable === "true" && !externalRuntime') ||
      source.includes("supportsSampleHttp")) throw new Error("Unsupported examples must not be enabled");
  if (!source.includes('example.language === "SQL" && example.dialect === "SQLite"')) {
    throw new Error("Only SQLite examples may enter the SQLite runner");
  }
});

Deno.test("setup popup stays within the viewer and closes when its anchor scrolls away", async () => {
  const source = await Deno.readTextFile("atlas/runtime/atlas-examples.js");
  const body = source.match(/const positionPopup = \(\) => \{([\s\S]*?)\n    \};/)?.[1];
  if (!body) throw new Error("Missing setup popup positioning");
  const position = new Function("activePopup", "popupFrame", "popupEntry", "doc", body);
  const bounds = { top: 680, bottom: 700, right: 375 };
  const active = { summary: { getBoundingClientRect: () => bounds }, details: { open: true } };
  const frame = {
    hidden: false,
    style: { top: "", left: "", width: "", height: "" },
    contentDocument: { querySelector: () => ({ offsetHeight: 24 }) },
  };
  const editor = { editor: { scrollHeight: 200 } };
  const document = { defaultView: { innerWidth: 390, innerHeight: 712 } };
  position(active, frame, editor, document);
  const { top, left, width, height } = Object.fromEntries(
    Object.entries(frame.style).map(([key, value]) => [key, Number.parseFloat(value)]),
  );
  if (top < 10 || top + height > 702 || left < 10 || left + width > 380 || top + height >= bounds.top) {
    throw new Error("Popup should fit above an anchor near the bottom of the viewer");
  }
  bounds.top = -1000;
  bounds.bottom = -980;
  position(active, frame, editor, document);
  if (active.details.open) throw new Error("Popup should close when its anchor is scrolled out of view");
});

Deno.test("fullscreen editor line numbers follow edits and scrolling", async () => {
  const source = await Deno.readTextFile("atlas/runtime/atlas-examples.js");
  const fn = source.match(/const installLineNumbers = ([\s\S]*?\n    \});/)?.[1];
  if (!fn) throw new Error("Missing fullscreen line numbers");
  const callbacks = new Map<string, () => void>();
  const makeNode = () => ({
    className: "", dataset: {} as Record<string, string>, textContent: "", children: [] as unknown[],
    scrollTop: 0,
    style: { width: "", removeProperty() { this.width = ""; } },
    setAttribute() {},
    append(child: unknown) { this.children.push(child); },
    replaceChildren(fragment: { children: unknown[] }) { this.children = fragment.children; },
  });
  const document = {
    fullscreenElement: null as unknown,
    createElement: makeNode,
    createDocumentFragment: makeNode,
    addEventListener(type: string, handler: () => void) { callbacks.set(`document:${type}`, handler); },
  };
  const snippet = {};
  const wrapper = {
    children: [] as ReturnType<typeof makeNode>[],
    style: { value: "", setProperty(_name: string, value: string) { this.value = value; } },
    append(child: ReturnType<typeof makeNode>) { this.children.push(child); },
  };
  const editor = {
    value: "first\n\nlast\n", scrollTop: 20, scrollLeft: 5, clientWidth: 400,
    addEventListener(type: string, handler: () => void) { callbacks.set(`editor:${type}`, handler); },
  };
  const pre = { style: { width: "", removeProperty() { this.width = ""; } }, scrollTop: 0, scrollLeft: 0 };
  const install = new Function("doc", "editorResizers", `return (${fn});`)(document, new WeakMap());
  install(snippet, wrapper, editor, pre);
  const gutter = wrapper.children[0];
  const content = gutter.children[0] as ReturnType<typeof makeNode>;
  if (content.children.length) throw new Error("Line numbers should only be populated in fullscreen");
  document.fullscreenElement = snippet;
  callbacks.get("document:fullscreenchange")?.();
  const lines = content.children as ReturnType<typeof makeNode>[];
  if (lines.map((line) => line.dataset.line).join() !== "1,2,3,4" ||
      lines[1].textContent !== "\u200b" || pre.style.width !== "400px" || gutter.scrollTop !== 20) {
    throw new Error("Fullscreen line numbers did not match the edited code or scroll position");
  }
  editor.value = "new\ncode";
  editor.scrollTop = 42;
  callbacks.get("editor:input")?.();
  callbacks.get("editor:scroll")?.();
  if (content.children.length !== 2 || pre.scrollTop !== 42 || Number(gutter.scrollTop) !== 42) {
    throw new Error("Line numbers and highlighting should follow edits and scrolling");
  }
  document.fullscreenElement = null;
  callbacks.get("document:fullscreenchange")?.();
  if (pre.style.width || gutter.style.width) throw new Error("Leaving fullscreen should restore editor widths");
});
