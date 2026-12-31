import { CATALOGUE_PATH } from "../atlas/catalogue.js";
const script = decodeURIComponent(new URL("./build-notebooks.ts", import.meta.url).pathname)
  .replace(/^\/([A-Za-z]:)/, "$1");
const decoder = new TextDecoder();

Deno.test("site navigation follows atlas chapter introductions and catalogue order", async () => {
  const config = await Deno.readTextFile(new URL("../_quarto.yml", import.meta.url));
  if (!/navbar:\s+title: false\s+pinned: true/.test(config)) {
    throw new Error("Site navigation must remain pinned while scrolling");
  }
  const catalog: {
    site_atlas_menu: { targets: string[] }[];
    site_tools_menu: { target: string }[];
    directory_pages: {
      demos: { overview_label: string; public_path: string };
      studies: { overview_label: string; public_path: string };
    };
    demo_pages: { id: string; public_path: string; publication_status?: string }[];
    study_pages: { id: string; public_path: string; publication_status?: string }[];
    chapters: {
      id: string;
      landing: string;
      landing_page: { id: string };
      groups?: { landing_page: { id: string } }[];
      other_tools?: { id: string };
    }[];
  } = JSON.parse(await Deno.readTextFile(new URL(`../${CATALOGUE_PATH}`, import.meta.url)));
  const atlasMenu = config.match(/- text: "The data atlas"\s+menu:([\s\S]*?)\n\s+- text: Tools/)?.[1];
  const toolsMenu = config.match(/- text: Tools\s+menu:([\s\S]*?)\n\s+- text: "?Demos"?/)?.[1];
  if (!atlasMenu || !toolsMenu) throw new Error("Missing atlas or tools navigation menu");
  const targets = (menu: string) => [...menu.matchAll(/href:\s*"?\/data-atlas\/([^/\s]+)\//g)]
    .map((match) => match[1]);
  const chapters = catalog.chapters.filter((chapter) => chapter.id !== "tools");
  const expectedAtlas = catalog.site_atlas_menu.map((entry) => entry.targets[0]);
  const toolsChapter = catalog.chapters.find((chapter) => chapter.id === "tools");
  if (!toolsChapter) throw new Error("Missing Tools chapter");
  const expectedTools = [toolsChapter.landing, ...catalog.site_tools_menu.map((entry) => entry.target)];
  if (JSON.stringify(targets(atlasMenu)) !== JSON.stringify(expectedAtlas) ||
      JSON.stringify(targets(toolsMenu)) !== JSON.stringify(expectedTools)) {
    throw new Error("Existing website navigation must remain intact");
  }
  const demoMenu = config.match(/- text: "?Demos"?\s+menu:([\s\S]*?)\n\s+- text: "?Studies"?/)?.[1];
  const demos = demoMenu ? [...demoMenu.matchAll(/href:\s*"?([^"\s]+)"?/g)].map((match) => match[1]) : [];
  const expectedDemos = [catalog.directory_pages.demos, ...catalog.demo_pages.filter((item) =>
    item.publication_status !== "private_evaluation")]
    .map((item) => item.public_path);
  const expectedStudies = [catalog.directory_pages.studies, ...catalog.study_pages.filter((item) =>
    item.publication_status !== "private_evaluation")]
    .map((item) => item.public_path);
  if (JSON.stringify(demos) !== JSON.stringify(expectedDemos) ||
      JSON.stringify([...config.matchAll(/- text: "?Studies"?\s+menu:([\s\S]*?)(?=      # END ATLAS DIRECTORIES)/g)]
        .flatMap(([, menu]) => [...menu.matchAll(/href:\s*"?([^"\s]+)"?/g)].map((match) => match[1]))) !==
        JSON.stringify(expectedStudies)) {
    throw new Error("Demos and Studies navigation must follow the catalogue and retain the studies overview");
  }
  for (const prefix of ["", "fr/", "de/"]) {
    const page = await Deno.readTextFile(new URL(`../${prefix}demos/business_intelligence/index.qmd`, import.meta.url));
    const testing = await Deno.readTextFile(new URL(`../${prefix}experiments.qmd`, import.meta.url));
    if ((page.match(/<iframe\b/g) ?? []).length !== 1 ||
        !page.includes('src="/assets/data_atlas/Demo-Luxembourg-Population/index.html"') ||
        !page.includes("body-classes: population-demo-page") ||
        !page.includes("{.column-screen}") || testing.includes("<iframe")) {
      throw new Error(`${prefix}demos/business_intelligence/index.qmd must embed the demo once, separately from Testing`);
    }
  }

  const diagramChapters: Record<string, string> = {
    engineering: "data-engineering",
    bi: "business-intelligence",
    statistics: "stat",
    science: "data-science",
    analysis: "data-analysis",
    ml: "machine-learning",
  };
  for (const path of ["../index.qmd", "../fr/index.qmd", "../de/index.qmd"]) {
    const home = await Deno.readTextFile(new URL(path, import.meta.url));
    for (const [label, chapterId] of Object.entries(diagramChapters)) {
      const chapter = chapters.find((item) => item.id === chapterId);
      const target = chapter && `href="/data-atlas/${chapter.landing_page.id}/"`;
      if (!target || !home.includes(target)) {
        throw new Error(`${path}: homepage link ${label} does not target its chapter introduction`);
      }
    }
  }
});

Deno.test("embedded demo resizes its outer frame to the content", async () => {
  const script = await Deno.readTextFile("assets/population-demo.js");
  const properties = new Map<string, string>();
  const listeners = new Map<string, () => void>();
  let contentHeight = 950;
  const element = () => ({
    value: "", hidden: false, disabled: false, title: "", textContent: "", id: "",
    setAttribute() {}, addEventListener() {}, after() {}, append() {}, before() {},
    querySelector() { return null; },
  });
  const elements = new Map(["work", "steps", "code", "raw", "result"].map((id) => [id, element()]));
  Object.assign(elements.get("code")!, { parentElement: element() });
  const child = {
    getElementById: (id: string) => elements.get(id),
    querySelector: () => element(),
    querySelectorAll: () => [],
    documentElement: { style: { setProperty: (key: string, value: string) => properties.set(key, value) } },
    body: { getBoundingClientRect: () => ({ height: contentHeight }) },
    createElement: () => ({ ...element(), rel: "", href: "" }),
    head: { append() {} },
    addEventListener() {},
  };
  const frame = {
    contentDocument: child, style: { height: "" }, src: "https://example.test/demo/index.html",
    contentWindow: { location: { href: "https://example.test/demo/index.html", hash: "" }, addEventListener() {} },
    addEventListener: (name: string, callback: () => void) => listeners.set(name, callback),
  };
  const header = { getBoundingClientRect: () => ({ height: 60 }) };
  const window = { innerHeight: 800, location: { search: "", hash: "" }, addEventListener: (name: string, callback: () => void) => listeners.set(name, callback) };
  let resizeContent = () => {};
  class ResizeObserver {
    constructor(callback: () => void) { resizeContent = callback; }
    observe() {}
    disconnect() {}
  }
  class MutationObserver {
    observe() {}
  }
  new Function("document", "window", "location", "ResizeObserver", "MutationObserver", script)(
    { querySelector: (selector: string) => selector === "#quarto-header" ? header : frame },
    window, { href: "https://example.test/" }, ResizeObserver, MutationObserver,
  );
  if (properties.get("--population-viewport-height") !== "740px" || frame.style.height !== "950px") {
    throw new Error("The pane viewport must exclude the site header while the outer frame follows its content");
  }
  window.innerHeight = 400;
  contentHeight = 620;
  listeners.get("resize")!();
  resizeContent();
  if (properties.get("--population-viewport-height") !== "340px" || String(frame.style.height) !== "620px") {
    throw new Error("The pane viewport and outer frame must follow browser and content size changes");
  }
});

Deno.test("demo runs each editable JavaScript example with its dependencies", async () => {
  const demo = await Deno.readTextFile("assets/data_atlas/Demo-Luxembourg-Population/demo.js");
  const lessonsScript = await Deno.readTextFile("assets/data_atlas/Demo-Luxembourg-Population/source/lessons.js");
  const lessons: Record<string, string> = new Function(`${lessonsScript}\nreturn lessons;`)();
  const handler = demo.match(/\$\('run'\)\.onclick\s*=\s*async\s*\(\)\s*=>\s*\{([\s\S]*?)\n\};/)?.[1];
  const exampleFor = demo.match(/function exampleFor\(key, inputs, settings\) \{[\s\S]*?\n\}/)?.[0];
  const exampleCode = demo.match(/function exampleCode\(text\) \{[\s\S]*?\n\}/)?.[0];
  if (!handler || !exampleFor || !exampleCode) throw new Error("Missing demo Run handler or source assembly");
  const run = new Function(
    "$", "selected", "runJS", "lessons", "rows", "drafts",
    `let serial=0; const ds=false, isSQL=key=>key.endsWith('SQL');
     const renderRows=rows=>JSON.stringify(rows), formatResult=rows=>JSON.stringify(rows);
     ${exampleFor}
     ${exampleCode}
     const example=exampleFor(selected,{data:rows},{year:2026,canton:'C',place:'',rank:'pop'});
     return (async()=>{${handler}\n})();`,
  );
  const rows = [{ code: "0302", canton: "C", municipality: "Contern", y2025: 4716, y2026: 5006 }];
  for (const key of ["filter.js", "measure.js", "rank.js"]) {
    const edits: Record<string, [string, string]> = {
      "filter.js": ["return peers.filter(row => !code || row.code === code);",
        "return peers.filter(row => !code || row.code === code).map(row => ({...row, municipality:'Edited'}));"],
      "measure.js": ["return { pop, prior, change, growth };", "return { pop: 42, prior, change, growth };"],
      "rank.js": ["return eligible.slice(0, 10);", "return eligible.slice(0, 10).map(row => ({...row, municipality:'Edited'}));"],
    };
    const edit = { value: lessons[key].replace(...edits[key]) };
    if (edit.value === lessons[key]) throw new Error(`Could not edit ${key}`);
    const output = { hidden: true, textContent: "" };
    const controls: Record<string, unknown> = {
      edit, out: output, run: { disabled: false }, result: { contentWindow: { location: { hash: "" } } },
    };
    await run((id: string) => controls[id], key,
      (program: string) => {
        let result: { rows?: unknown; error?: string } = {};
        const receive = new Function("postMessage", `let onmessage; ${program}\nreturn onmessage;`)((message: typeof result) => result = message);
        receive({});
        if (result.error) throw new Error(result.error);
        return result.rows;
      }, lessons, rows, {});
    if (output.hidden || !output.textContent.includes(key === "measure.js" ? '"pop":42' : "Edited")) {
      throw new Error(`${key} did not run its selected source: ${output.textContent}`);
    }
  }
});

Deno.test("live notebook is opened on demand without replacing the saved view", async () => {
  const script = await Deno.readTextFile("assets/population-live.js");
  class Element {
    hidden = false;
    textContent = "";
    className = "";
    src = "";
    title = "";
    type = "";
    id = "";
    children: Element[] = [];
    events = new Map<string, () => void>();
    attributes = new Map<string, string>();
    append(...nodes: Element[]) { this.children.push(...nodes); }
    querySelector() { return null; }
    after(node: Element) { this.children.push(node); }
    addEventListener(name: string, handler: () => void) { this.events.set(name, handler); }
    setAttribute(name: string, value: string) { this.attributes.set(name, value); }
    click() { this.events.get("click")!(); }
  }
  const result = new Element();
  const tools = new Element();
  const label = new Element();
  const work = new Element() as Element & { dataset: Record<string, string> };
  work.dataset = {};
  const classes = new Set<string>();
  const listeners = new Map<string, () => void>();
  const location = { hash: "#analyse", search: "", pathname: "/Demo-Luxembourg-Population/index.html" };
  const document = {
    getElementById: (id: string) => ({ result, rightTools: tools, renderLabel: label, work }[id]),
    createElement: () => new Element(),
    head: new Element(),
    body: { classList: {
      toggle: (name: string, enabled: boolean) => enabled ? classes.add(name) : classes.delete(name),
      remove: (name: string) => classes.delete(name),
    } },
  };
  new Function("document", "window", "location", "fetch", script)(
    document, { addEventListener: (name: string, fn: () => void) => listeners.set(name, fn) }, location,
    async (url: string) => ({ ok: true, text: async () => url.includes("index.html")
      ? "../atlas-config-v232.js" : "config.contentsStorageName = name" }),
  );
  const [open, saved] = tools.children[0].children;
  if (result.children.length || result.hidden || open.attributes.get("aria-pressed") !== "false") {
    throw new Error("The saved notebook must open without loading JupyterLite");
  }
  open.click();
  const live = result.children[0];
  if (!result.hidden || live.hidden || live.src !== "/jupyterlite/notebooks/index.html?path=analyse.ipynb" ||
      !classes.has("population-live-active")) {
    throw new Error("Opening the live notebook must preserve and hide the saved result");
  }
  saved.click();
  if (result.hidden || !live.hidden || classes.has("population-live-active")) {
    throw new Error("Returning to the saved notebook must retain its original frame");
  }
  open.click();
  location.hash = "#present";
  listeners.get("hashchange")!();
  if (result.hidden || !live.hidden || !tools.children[0].hidden || classes.has("population-live-active")) {
    throw new Error("Other demo modes must not show the live notebook controls or frame");
  }
});

Deno.test("new and changed content falls back to English without losing translations", async () => {
  const root = await Deno.makeTempDir();
  const write = async (path: string, value: string) => {
    const fullPath = `${root}/${path}`;
    await Deno.mkdir(fullPath.substring(0, fullPath.lastIndexOf("/")), { recursive: true });
    await Deno.writeTextFile(fullPath, value);
  };
  const notebook = (sources: string[]) => JSON.stringify({
    cells: sources.map((source) => ({ cell_type: "markdown", source })),
    metadata: {},
  });

  const run = async () => {
    const result = await new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-read", "--allow-write", script],
      cwd: root,
      stdout: "piped",
      stderr: "piped",
    }).output();
    if (!result.success) throw new Error(decoder.decode(result.stderr));
    return decoder.decode(result.stderr);
  };

  try {
    await write("assets/disciplines-diagram.svg", '<?xml version="1.0"?><svg><text>English</text></svg>');
    await write("new page.qmd", "New page");
    await write("index.qmd", "Home");
    await write("about.qmd", "About");
    await write("blog.qmd", "Blog");
    await write("demo.qmd", "Demo");
    await write("experiments.qmd", "Experiments");
    await write("demos/luxembourg-population/index.qmd", "Population demo");
    await write("fr/demos/luxembourg-population/index.qmd", "Démo population");
    await write("posts/article.qmd", "Article");
    await write("atlas/internal.qmd", "Atlas build source");
    await write("archive/retired.qmd", "Archived source");
    await write("assets/data_atlas/sample_data/clinic_report.ipynb", notebook(["Supplied sample"]));
    await write("_translations/fr/clinic_report.json", JSON.stringify({ sources: ["Supplied sample"], cells: ["Traduction"] }));
    await write("fr/posts/article.qmd", "Article français");
    await write("fr/existing.qmd", "French page");
    await write("de/existing.qmd", "German page");
    await write("de/new page.qmd", "German page");
    const orphan = JSON.stringify({
      cells: [{ cell_type: "markdown", source: "Keep this generated content" }],
      metadata: { localized_from: "old/orphan.ipynb" },
    });
    await write("fr/old/orphan.ipynb", orphan);
    await write("fr/manual.ipynb", notebook(["Manual translation"]));
    await write("posts/example.ipynb", notebook(["New", "Second", "Changed", "Empty"]));
    await write("_translations/fr/example.json", JSON.stringify({
      sources: ["Second", "Old", "Empty"],
      cells: ["Deuxième\n\nDétails", "Ancien", ""],
    }));

    const warnings = await run();
    if (!warnings.includes("using English")) throw new Error("Missing fallback warning");
    try {
      await Deno.stat(`${root}/fr/assets/data_atlas/sample_data/clinic_report.ipynb`);
      throw new Error("Supplied Atlas sample notebooks must not be translated");
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
    const backups = [];
    for await (const entry of Deno.readDir(`${root}/_translations/.orphaned/fr/old`)) backups.push(entry.name);
    if (backups.length !== 1 ||
        await Deno.readTextFile(`${root}/_translations/.orphaned/fr/old/${backups[0]}`) !== orphan ||
        await Deno.readTextFile(`${root}/fr/manual.ipynb`) !== notebook(["Manual translation"])) {
      throw new Error("Orphan backup or manually maintained notebook was not preserved");
    }
    const localized = JSON.parse(await Deno.readTextFile(`${root}/fr/posts/example.ipynb`));
    const sources = localized.cells.map((cell: { source: string | string[] }) =>
      Array.isArray(cell.source) ? cell.source.join("") : cell.source);
    if (JSON.stringify(sources) !== JSON.stringify(["New", "Deuxième\n\nDétails", "Changed", "Empty"]) ||
        !Array.isArray(localized.cells[1].source)) {
      throw new Error(`Unexpected translated cells: ${JSON.stringify(sources)}`);
    }
    const manifest = await Deno.readTextFile(`${root}/_translations/available-pages.html`);
    const pages = JSON.parse(manifest.match(/window\.localizedPages = (.*);<\/script>/)![1]);
    if (!pages.fr.includes("posts/example.html") || pages.fr.includes("new%20page.html") ||
        !pages.de.includes("new%20page.html") || pages.de.includes("posts/example.html")) {
      throw new Error(`Unexpected localized page manifest: ${manifest}`);
    }
    const listing = async (language: string) =>
      JSON.parse(await Deno.readTextFile(`${root}/_translations/blog-${language}.yml`)).listing.contents;
    const enArticles: string[] = await listing("en");
    const frArticles: string[] = await listing("fr");
    const deArticles: string[] = await listing("de");
    if (JSON.stringify(enArticles.sort()) !== JSON.stringify(["/new page.qmd", "/posts/article.qmd"]) ||
        JSON.stringify(frArticles.sort()) !== JSON.stringify(["../new page.qmd", "/posts/article.qmd"]) ||
        JSON.stringify(deArticles.sort()) !== JSON.stringify(["../posts/article.qmd", "/new page.qmd"])) {
      throw new Error(`Unexpected article listings: ${JSON.stringify({ enArticles, frArticles, deArticles })}`);
    }
    try {
      await Deno.stat(`${root}/de/posts/example.ipynb`);
      throw new Error("Created a German notebook without a translation");
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }

    const manifestPath = `${root}/_translations/available-pages.html`;
    const listingPath = `${root}/_translations/blog-fr.yml`;
    const timestamp = new Date("2020-01-01T00:00:00Z");
    await Deno.utime(manifestPath, timestamp, timestamp);
    await Deno.utime(listingPath, timestamp, timestamp);
    await run();
    if ((await Deno.stat(manifestPath)).mtime?.getTime() !== timestamp.getTime() ||
        (await Deno.stat(listingPath)).mtime?.getTime() !== timestamp.getTime()) {
      throw new Error("Unchanged page manifest or listing was rewritten");
    }

    await Deno.remove(`${root}/fr/posts/article.qmd`);
    await run();
    if (!(await listing("fr")).includes("../posts/article.qmd")) {
      throw new Error("Removed article translation did not fall back to English");
    }

    await Deno.remove(`${root}/_translations/fr/example.json`);
    await run();
    const fallback = JSON.parse(await Deno.readTextFile(`${root}/fr/posts/example.ipynb`));
    if (fallback.cells[1].source !== "Second") throw new Error("Removed translation remained visible");
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});

Deno.test("blog listings discover articles and sort them by their QMD dates", async () => {
  const root = await Deno.makeTempDir();
  const write = async (path: string, value: string) => {
    const fullPath = `${root}/${path}`;
    await Deno.mkdir(fullPath.substring(0, fullPath.lastIndexOf("/")), { recursive: true });
    await Deno.writeTextFile(fullPath, value);
  };
  const article = (title: string, date: string) => `---\ntitle: "${title}"\ndate: ${date}\n---\n`;
  const run = async () => {
    const result = await new Deno.Command("quarto", {
      args: ["render", "--no-execute"],
      cwd: root,
      stdout: "piped",
      stderr: "piped",
    }).output();
    if (!result.success) throw new Error(decoder.decode(result.stderr));
  };
  const check = async (path: string, expected: string[]) => {
    const html = await Deno.readTextFile(`${root}/_site/${path}`);
    const titles = [...html.matchAll(/class="no-anchor listing-title">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/g)]
      .map((match) => match[1].trim());
    if (JSON.stringify(titles) !== JSON.stringify(expected)) {
      throw new Error(`Unexpected article order in ${path}: ${JSON.stringify(titles)}`);
    }
    return html;
  };

  try {
    await write("_quarto.yml", "project:\n  type: website\n  pre-render: _translations/build-notebooks.ts\n");
    await Deno.mkdir(`${root}/_translations`, { recursive: true });
    await Deno.copyFile(script, `${root}/_translations/build-notebooks.ts`);
    await write("assets/disciplines-diagram.svg", '<?xml version="1.0"?><svg><text>English</text></svg>');
    const blog = (language: string, prefix: string) =>
      `---\ntitle: Blog\nmetadata-files: [${prefix}_translations/blog-${language}.yml]\nlisting:\n  sort: "date desc"\n---\n`;
    await write("blog.qmd", blog("en", ""));
    await write("fr/blog.qmd", blog("fr", "../"));
    await write("de/blog.qmd", blog("de", "../"));
    await write("fr/_metadata.yml", "lang: fr\n");
    await write("de/_metadata.yml", "lang: de\n");
    await write("index.qmd", article("Home", "2024-01-01"));
    await write("older.qmd", article("Older article", "2024-01-01"));
    await write("fr/older.qmd", article("Article traduit", "2024-01-01"));
    await write("newer.qmd", article("Newer article", "2025-01-01"));
    await run();
    await check("blog.html", ["Newer article", "Older article"]);
    const french = await check("fr/blog.html", ["Newer article", "Article traduit"]);
    if (!french.includes("../newer.html") || !french.includes("older.html")) {
      throw new Error("Translated listing does not link to both fallback and translated articles");
    }
    await check("de/blog.html", ["Newer article", "Older article"]);

    await write("fresh.qmd", article("Fresh article", "2027-01-01"));
    await write("older.qmd", article("Older article", "2028-01-01"));
    await write("fr/older.qmd", article("Article traduit", "2028-01-01"));
    await run();
    await check("blog.html", ["Older article", "Fresh article", "Newer article"]);
    await check("fr/blog.html", ["Article traduit", "Fresh article", "Newer article"]);
    await check("de/blog.html", ["Older article", "Fresh article", "Newer article"]);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});

Deno.test("publication dates move to the end without moving other title metadata", async () => {
  const html = await Deno.readTextFile(new URL("./publication-date.html", import.meta.url));
  const script = html.replace(/^<script>\s*/, "").replace(/\s*<\/script>\s*$/, "");
  const entry = { name: "publication date" };
  const author = { name: "author" };
  const appended: object[] = [];
  const footer = {
    className: "",
    append(value: object) { appended.push(value); },
  };
  let hasDate = true;
  const main = {
    querySelector() {
      return hasDate ? { closest() { return { parentElement: entry }; } } : null;
    },
    append(value: object) { appended.push(value); },
  };
  const document = {
    querySelector() { return main; },
    createElement() { return footer; },
  };
  new Function("document", script)(document);
  if (footer.className !== "publication-date" ||
      appended.length !== 2 || appended[0] !== entry || appended[1] !== footer ||
      appended.includes(author)) {
    throw new Error("Publication date was not moved independently");
  }
  hasDate = false;
  new Function("document", script)(document);
  if (appended.length !== 2) throw new Error("A footer was created without a publication date");
});

Deno.test("navigation uses the approved logo without portrait substitution", async () => {
  const source = await Deno.readTextFile("assets/site-navigation.js");
  const config = await Deno.readTextFile("_quarto.yml");
  if (!/logo:\s+assets\/Data-Science-Navy\.svg/.test(config) ||
      source.includes("data-science-lu-horizontal.svg") ||
      source.includes('createElement("picture")')) {
    throw new Error("Use the approved navy logo directly in every orientation");
  }
});

Deno.test("navigation remembers the selected language across English fallbacks", async () => {
  const script = await Deno.readTextFile("assets/site-navigation.js");
  const values = new Map<string, string>();
  const dropdownActions: string[] = [];
  let canHover = true;
  type ClickEvent = { target: object; preventDefault(): void; stopPropagation(): void };
  const clickCaptures: ((event: ClickEvent) => void)[] = [];
  const window = {
    matchMedia() { return { matches: canHover }; },
    addEventListener(type: string, listener: (event: ClickEvent) => void, capture: boolean) {
      if (type === "click" && capture) clickCaptures.push(listener);
    },
    localizedPages: { fr: ["index.html", "data-disciplines.html", "experiments.html", "demos/business_intelligence/index.html"], de: ["index.html", "data-disciplines.html", "new%20page.html"] },
    bootstrap: {
      Dropdown: {
        getOrCreateInstance(toggle: { setAttribute(name: string, value: string): void }) {
          return {
            show() { dropdownActions.push("show"); toggle.setAttribute("aria-expanded", "true"); },
            hide() { dropdownActions.push("hide"); toggle.setAttribute("aria-expanded", "false"); },
          };
        },
      },
    },
    localStorage: {
      getItem(key: string) { return values.get(key) ?? null; },
      setItem(key: string, value: string) { values.set(key, value); },
    },
  };
  const render = (pathname: string, lang: string) => {
    clickCaptures.length = 0;
    const makeLink = (href: string, textContent: string) => ({
      href,
      textContent,
      attributes: new Map<string, string>(),
      focused: false,
      inserted: null as null | { href: string; textContent: string },
      before(element: { href: string; textContent: string }) { this.inserted = element; },
      contains(target: object) { return target === this; },
      closest() { return null; },
      focus() { this.focused = true; },
      click: () => {},
      classList: {
        values: new Map<string, boolean>(),
        add() {},
        toggle(name: string, value: boolean) { this.values.set(name, value); },
      },
      label: { textContent: "", classList: { add() {} } },
      querySelector() { return this.label; },
      getAttribute(name: string) { return this.attributes.get(name) ?? null; },
      setAttribute(name: string, value: string) { this.attributes.set(name, value); },
      removeAttribute(name: string) { this.attributes.delete(name); },
      addEventListener(_type: string, listener: () => void) { this.click = listener; },
    });
    const home = makeLink("https://example.com/index.html", "Home");
    const overview = makeLink("https://example.com/data-disciplines.html", "Data Disciplines");
    const overviewContentLink = makeLink("https://example.com/data-disciplines.html", "data disciplines overview");
    const stats = makeLink("https://example.com/stats-foundations.html", "Statistics");
    const analytics = makeLink("https://example.com/data-analytics.html", "Data Analytics");
    const visualization = makeLink("https://example.com/data-visualization.html", "Data Visualization");
    const analysis = makeLink("https://example.com/data-analysis-foundations.html", "Data Analysis / Business Analytics");
    const experiments = makeLink("https://example.com/experiments.html", "Experiments");
    const demos = makeLink("https://example.com/demos/index.html", "All demos");
    const population = makeLink("https://example.com/demos/business_intelligence/index.html", "Luxembourg Population");
    const study = makeLink("https://example.com/studies/luxembourg-population/index.html", "Luxembourg Population");
    const python = makeLink("https://example.com/python.html", "Python");
    const sql = makeLink("https://example.com/sql.html", "SQL");
    const atlasStats = makeLink("https://example.com/data-atlas/statistics_overview/", "Statistics");
    const atlasPython = makeLink("https://example.com/data-atlas/python-overview/", "Python");
    const atlasPublishing = makeLink("https://example.com/data-atlas/publishing-overview/", "Data Publishing & CMS Integration");
    const atlasDirectory = makeLink("https://example.com/data-atlas/other-tools/", "Tool Directory");
    const toolsLabel = { textContent: "" };
    const brand = makeLink("https://example.com/index.html", "");
    Object.assign(brand, { querySelectorAll: () => [] });
    const english = makeLink("", "English");
    const french = makeLink("", "Français");
    const german = makeLink("", "Deutsch");
    const selector = {
      hidden: false,
      classList: { add() {} },
      querySelectorAll() { return [english, french, german]; },
    };
    const collapse = { open: false, classList: { contains() { return collapse.open; } } };
    const listeners = new Map<string, (event: { pointerType?: string; relatedTarget?: object | null }) => void>();
    const worldNav = {
      classList: { add() {} },
      querySelector(query: string) {
        return query === ".dropdown-menu a.dropdown-item[href]"
          ? makeLink("https://example.com/data-atlas/data_fundamentals/", "Introduction")
          : { style: { setProperty() {} } };
      },
      focused: false,
      hovered: false,
      contains() { return this.focused; },
      matches() { return this.hovered; },
      addEventListener(type: string, listener: (event: { pointerType?: string; relatedTarget?: object | null }) => void) {
        listeners.set(type, listener);
      },
    };
    const toolsListeners = new Map<string, (event: { pointerType?: string; relatedTarget?: object | null }) => void>();
    let toolsOverviewRemoved = false;
    const toolsOverview = {
      ...makeLink("https://example.com/data-atlas/tools-overview/", "Tools"),
      closest() { return { remove() { toolsOverviewRemoved = true; } }; },
    };
    const toolsNav = {
      classList: { add() {} },
      querySelector(query: string) {
        return query === ".dropdown-menu a.dropdown-item[href]"
          ? toolsOverview
          : { style: { setProperty() {} } };
      },
      focused: false,
      hovered: false,
      contains() { return this.focused; },
      matches() { return this.hovered; },
      addEventListener(type: string, listener: (event: { pointerType?: string; relatedTarget?: object | null }) => void) {
        toolsListeners.set(type, listener);
      },
    };
    const toolsDropdown = Object.assign(makeLink("", "Tools"), { parentElement: toolsNav });
    const demoNav = { ...toolsNav, querySelector(query: string) {
      return query === ".dropdown-menu a.dropdown-item[href]" ? demos : { style: { setProperty() {} } };
    }, addEventListener() {} };
    const demoDropdown = Object.assign(makeLink("", "Demo"), { parentElement: demoNav });
    const studiesNav = { ...toolsNav, querySelector(query: string) {
      return query === ".dropdown-menu a.dropdown-item[href]" ? study : { style: { setProperty() {} } };
    }, addEventListener() {} };
    const studiesDropdown = Object.assign(makeLink("", "Studies"), { parentElement: studiesNav });
    const dropdown = Object.assign(makeLink("", "The data atlas"), {
      id: "nav-menu-the-data-atlas", parentElement: worldNav,
    });
    const navbar = {
      querySelector(query: string) {
        if (query === "a.navbar-brand") return brand;
        if (query === "#nav-menu-the-data-atlas") return dropdown;
        if (query === "#nav-menu-tools") return toolsDropdown;
        if (query === "#nav-menu-demos, #nav-menu-demo" || query === "#nav-menu-demo") return demoDropdown;
        if (query === "#nav-menu-studies") return studiesDropdown;
        if (query === "#nav-menu-tools .menu-text") return toolsLabel;
        if (query === "#navbarCollapse") return collapse;
        return selector;
      },
      querySelectorAll() { return [home, overview, stats, analytics, visualization, analysis, experiments, population, study, python, sql, atlasStats, atlasPython, atlasPublishing, atlasDirectory]; },
      setAttribute() {},
    };
    const ready: (() => void)[] = [];
    const document = {
      documentElement: { lang },
      querySelector(query: string) { return query === "#quarto-header nav" ? navbar : null; },
      querySelectorAll(query: string) {
        return query === "a[href]" ? [home, brand, english, french, german, overviewContentLink] : [overviewContentLink];
      },
      addEventListener(type: string, callback: () => void) { if (type === "DOMContentLoaded") ready.push(callback); },
      createElement() { return makeLink("", ""); },
    };
    new Function("document", "window", "location", script)(document, window, { pathname });
    for (const link of [home, brand, english, french, german]) {
      link.href = link.href.replace(/\/index\.html(?=[?#]|$)/, "/");
    }
    ready.forEach((callback) => callback());
    return { home, overview, overviewContentLink, stats, analytics, visualization, analysis, experiments, population, study, demoDropdown, studiesDropdown, python, sql, atlasStats, atlasPython, atlasPublishing, atlasDirectory, toolsLabel, brand, dropdown, toolsDropdown, toolsOverviewRemoved, worldNav, listeners, toolsNav, toolsListeners, english, french, german, selector, collapse };
  };

  const frenchPage = render("/fr/index.html", "fr");
  if (frenchPage.selector.hidden) {
    throw new Error("Translated pages must keep the language selector");
  }
  if (frenchPage.stats.href !== "https://example.com/stats-foundations.html" ||
      frenchPage.stats.label.textContent !== "Statistiques" ||
      frenchPage.analytics.href !== "https://example.com/data-analytics.html" ||
      frenchPage.analytics.label.textContent !== "Data analytics" ||
      frenchPage.visualization.href !== "https://example.com/data-visualization.html" ||
      frenchPage.visualization.label.textContent !== "Visualisation des données" ||
      frenchPage.analysis.href !== "https://example.com/data-analysis-foundations.html" ||
      frenchPage.analysis.label.textContent !== "Analyse de données / business analytics" ||
      frenchPage.overview.href !== "https://example.com/fr/data-disciplines.html" ||
      frenchPage.experiments.href !== "https://example.com/fr/experiments.html" ||
      frenchPage.experiments.label.textContent !== "Tests" ||
      frenchPage.population.href !== "https://example.com/fr/demos/business_intelligence/" ||
      frenchPage.population.label.textContent !== "Population luxembourgeoise (BI)" ||
      frenchPage.demoDropdown.inserted?.href !== "https://example.com/demos/" ||
      frenchPage.demoDropdown.inserted?.textContent !== "Démos" ||
      frenchPage.demoDropdown.attributes.get("aria-label") !== "Ouvrir le menu Démos" ||
      frenchPage.study.href !== "https://example.com/studies/luxembourg-population/" ||
      frenchPage.studiesDropdown.inserted?.href !== "https://example.com/studies/luxembourg-population/" ||
      frenchPage.studiesDropdown.inserted?.textContent !== "Études" ||
      frenchPage.studiesDropdown.attributes.get("aria-label") !== "Ouvrir le menu Études" ||
      frenchPage.python.href !== "https://example.com/python.html" ||
      frenchPage.sql.href !== "https://example.com/sql.html" ||
      frenchPage.toolsLabel.textContent !== "Outils" ||
      frenchPage.toolsDropdown.inserted?.href !== "https://example.com/data-atlas/tools-overview/" ||
      frenchPage.toolsDropdown.inserted?.textContent !== "Outils" ||
      !frenchPage.toolsOverviewRemoved ||
      frenchPage.brand.attributes.get("aria-label") !== "Accueil" ||
      frenchPage.dropdown.inserted?.textContent !== "L'atlas des données" ||
      frenchPage.dropdown.inserted?.href !== "https://example.com/data-atlas/data_fundamentals/" ||
      frenchPage.atlasStats.label.textContent !== "Statistiques" ||
      frenchPage.atlasDirectory.label.textContent !== "Répertoire des outils" ||
      frenchPage.atlasDirectory.href !== "https://example.com/data-atlas/other-tools/" ||
      frenchPage.atlasPublishing.label.textContent !== "Publication de données et intégration CMS" ||
      frenchPage.atlasPublishing.href !== "https://example.com/data-atlas/publishing-overview/" ||
      frenchPage.atlasPython.href !== "https://example.com/data-atlas/python-overview/") {
    throw new Error("Missing English fallback");
  }
  frenchPage.collapse.open = true;
  frenchPage.toolsListeners.get("pointerenter")?.({ pointerType: "mouse" });
  if (dropdownActions.length) throw new Error("Collapsed navigation should open menus on click, not hover");
  frenchPage.collapse.open = false;
  frenchPage.listeners.get("pointerenter")?.({ pointerType: "touch" });
  frenchPage.listeners.get("pointerenter")?.({ pointerType: "mouse" });
  frenchPage.listeners.get("pointerleave")?.({ pointerType: "mouse" });
  frenchPage.worldNav.focused = true;
  frenchPage.listeners.get("pointerleave")?.({ pointerType: "mouse" });
  frenchPage.worldNav.focused = false;
  frenchPage.listeners.get("focusout")?.({ relatedTarget: null });
  if (dropdownActions.join(",") !== "show,hide,hide") {
    throw new Error(`Unexpected hover menu actions: ${dropdownActions.join(",")}`);
  }
  dropdownActions.length = 0;
  frenchPage.toolsListeners.get("pointerenter")?.({ pointerType: "touch" });
  frenchPage.toolsListeners.get("pointerenter")?.({ pointerType: "mouse" });
  frenchPage.toolsListeners.get("pointerleave")?.({ pointerType: "mouse" });
  frenchPage.toolsNav.focused = true;
  frenchPage.toolsListeners.get("pointerleave")?.({ pointerType: "mouse" });
  frenchPage.toolsNav.focused = false;
  frenchPage.toolsListeners.get("focusout")?.({ relatedTarget: null });
  if (dropdownActions.join(",") !== "show,hide,hide") {
    throw new Error(`Unexpected Tools hover menu actions: ${dropdownActions.join(",")}`);
  }
  dropdownActions.length = 0;
  frenchPage.toolsListeners.get("pointerenter")?.({ pointerType: "" });
  frenchPage.toolsListeners.get("pointerleave")?.({ pointerType: "" });
  canHover = false;
  frenchPage.toolsListeners.get("pointerenter")?.({ pointerType: "" });
  frenchPage.toolsListeners.get("pointerleave")?.({ pointerType: "" });
  canHover = true;
  if (dropdownActions.join(",") !== "show,hide") {
    throw new Error(`Unknown pointer types must only open menus on hover-capable devices: ${dropdownActions.join(",")}`);
  }
  for (const [toggle, listeners] of [
    [frenchPage.dropdown, frenchPage.listeners],
    [frenchPage.toolsDropdown, frenchPage.toolsListeners],
  ] as const) {
    listeners.get("pointerenter")?.({ pointerType: "mouse" });
    let prevented = false;
    let stopped = false;
    const click = {
      target: toggle,
      preventDefault() { prevented = true; },
      stopPropagation() { stopped = true; },
    };
    clickCaptures.forEach((listener) => listener(click));
    if (!prevented || !stopped || !toggle.focused || toggle.getAttribute("aria-expanded") !== "true") {
      throw new Error("First click after hover must keep the menu open and focus its toggle");
    }
    prevented = false;
    stopped = false;
    clickCaptures.forEach((listener) => listener(click));
    if (prevented || stopped) throw new Error("A second click must reach Bootstrap to close the menu");
    window.bootstrap.Dropdown.getOrCreateInstance(toggle).hide();
  }
  const fallback = render("/stats-foundations.html", "en");
  if (!fallback.selector.hidden || !render("/data-atlas/", "en").selector.hidden) {
    throw new Error("Pages without translations must hide the language selector");
  }
  if (fallback.home.href !== "https://example.com/fr/index.html" ||
      fallback.brand.href !== "https://example.com/fr/index.html" ||
      fallback.overviewContentLink.href !== "https://example.com/data-atlas/data_disciplines/") {
    throw new Error("French preference was lost on the fallback page");
  }
  const analyticsFallback = render("/data-analytics.html", "en");
  if (analyticsFallback.overviewContentLink.href !== "https://example.com/data-atlas/data_disciplines/" ||
      !analyticsFallback.dropdown.classList.values.get("active") ||
      analyticsFallback.analytics.attributes.get("aria-current") !== "page") {
    throw new Error("Analytics fallback lost its language preference or active navigation state");
  }
  const toolsFallback = render("/python.html", "en");
  if (toolsFallback.toolsLabel.textContent !== "Outils" ||
      toolsFallback.python.attributes.get("aria-current") !== "page" ||
      toolsFallback.dropdown.classList.values.get("active")) {
    throw new Error("Tools fallback lost its language preference or active navigation state");
  }
  const visualizationFallback = render("/data-visualization.html", "en");
  if (!visualizationFallback.dropdown.classList.values.get("active") ||
      visualizationFallback.visualization.attributes.get("aria-current") !== "page") {
    throw new Error("Visualization fallback lost its active navigation state");
  }
  fallback.german.click();
  const germanFallback = render("/stats-foundations.html", "en");
  if (germanFallback.home.href !== "https://example.com/de/index.html" ||
      germanFallback.overviewContentLink.href !== "https://example.com/data-atlas/data_disciplines/" ||
      germanFallback.stats.label.textContent !== "Statistik" ||
      germanFallback.visualization.label.textContent !== "Datenvisualisierung" ||
      germanFallback.toolsLabel.textContent !== "Werkzeuge") {
    throw new Error("German preference was not preserved on the fallback page");
  }
  window.localizedPages.de = ["index.html", "new%20page.html"];
  if (render("/stats-foundations.html", "en").overviewContentLink.href !== "https://example.com/data-atlas/data_disciplines/") {
    throw new Error("Overview link did not target the atlas");
  }
  germanFallback.english.click();
  const englishFallback = render("/stats-foundations.html", "en");
  if (englishFallback.home.href !== "https://example.com/" ||
      englishFallback.overviewContentLink.href !== "https://example.com/data-atlas/data_disciplines/" ||
      englishFallback.stats.label.textContent !== "Statistics") {
    throw new Error("Explicit English selection was not preserved");
  }
  const directGerman = render("/de/new%20page.html", "de");
  if (directGerman.selector.hidden || directGerman.french.href !== "https://example.com/new%20page.html" ||
      directGerman.german.href !== "https://example.com/de/new%20page.html" ||
      render("/stats-foundations.html", "en").home.href !== "https://example.com/de/index.html") {
    throw new Error("Direct translated page did not set the language preference");
  }
  const englishTranslated = render("/new%20page.html", "en");
  if (englishTranslated.english.getAttribute("aria-current") !== "true" ||
      englishTranslated.german.getAttribute("aria-current") !== null ||
      englishTranslated.home.href !== "https://example.com/" ||
      render("/stats-foundations.html", "en").stats.label.textContent !== "Statistics") {
    throw new Error("An English page with translations must stay English and reset the remembered language");
  }
});
