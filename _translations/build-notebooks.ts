type Cell = { cell_type: string; source: string | string[] };
type Notebook = { cells: Cell[]; metadata: Record<string, unknown> };
type Translation = { sources: string[]; cells: (string | null)[] };

async function readOptional(path: string): Promise<string | undefined> {
  try {
    return await Deno.readTextFile(path);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return undefined;
    throw error;
  }
}

async function pages(directory = ""): Promise<string[]> {
  const result: string[] = [];
  for await (const entry of Deno.readDir(directory || ".")) {
    if (entry.name.startsWith(".") || entry.name.startsWith("_") ||
        entry.name === "node_modules" || (directory === "assets" && entry.name === "data_atlas") ||
        (!directory && ["fr", "de", "atlas", "archive"].includes(entry.name))) {
      continue;
    }
    const path = directory ? `${directory}/${entry.name}` : entry.name;
    if (entry.isDirectory) result.push(...await pages(path));
    else if (entry.isFile && /\.(qmd|md|Rmd|ipynb)$/.test(path)) result.push(path);
  }
  return result;
}

const sourcePages = await pages();
const notebooks = sourcePages.filter((path) => path.endsWith(".ipynb"));
const notebookPaths = new Set(notebooks);
const htmlPath = (path: string) =>
  path.replace(/\.(qmd|md|Rmd|ipynb)$/, ".html").split("/").map(encodeURIComponent).join("/");
const sourceHtmlPages = new Set(sourcePages.map(htmlPath));
const languagePages: Record<string, string[]> = {};

for (const language of ["fr", "de"]) {
  for (const localizedPath of (await pages(language)).filter((path) => path.endsWith(".ipynb"))) {
    const path = localizedPath.slice(language.length + 1);
    if (notebookPaths.has(path)) continue;
    const notebook: Notebook = JSON.parse(await Deno.readTextFile(localizedPath));
    if (notebook.metadata?.localized_from !== path) continue;

    const backup = `_translations/.orphaned/${localizedPath}.${crypto.randomUUID()}`;
    await Deno.mkdir(backup.substring(0, backup.lastIndexOf("/")), { recursive: true });
    await Deno.rename(localizedPath, backup);
    console.warn(`Moved orphaned generated notebook ${localizedPath} to ${backup}.`);
  }

  for (const path of notebooks) {
    const notebook: Notebook = JSON.parse(await Deno.readTextFile(path));
    const name = path.split("/").pop()!.replace(".ipynb", ".json");
    const translationPath = `_translations/${language}/${name}`;
    const translationText = await readOptional(translationPath);
    const output = `${language}/${path}`;
    const previous = await readOptional(output);
    if (previous !== undefined) {
      const existing: Notebook = JSON.parse(previous);
      if (existing.metadata.localized_from !== path) {
        // A manually maintained translation takes precedence over generation.
        continue;
      }
    }
    if (translationText === undefined && previous === undefined) {
      console.warn(`No translation: ${translationPath}; using English.`);
      continue;
    }

    const translation: Translation = translationText === undefined
      ? { sources: [], cells: [] }
      : JSON.parse(translationText);
    if (!Array.isArray(translation.sources) || !Array.isArray(translation.cells) ||
        translation.sources.some((source) => typeof source !== "string") ||
        translation.cells.some((cell) => cell !== null && typeof cell !== "string")) {
      throw new Error(`Invalid notebook translation: ${translationPath}`);
    }
    const markdown = notebook.cells.filter((cell) => cell.cell_type === "markdown");
    for (let i = 0; i < markdown.length; i++) {
      const cell = markdown[i];
      const source = Array.isArray(cell.source) ? cell.source.join("") : cell.source;
      const matches = translation.sources.flatMap((original, index) => original === source ? [index] : []);
      const translated = matches.length === 1 ? translation.cells[matches[0]] : undefined;
      if (typeof translated === "string" && translated.trim()) {
        cell.source = translated.match(/[^\n]*\n|[^\n]+$/g) ?? [];
      } else {
        console.warn(`Missing or outdated translation: ${path}, Markdown cell ${i + 1} (${translationPath}); using English.`);
      }
    }
    notebook.metadata.localized_from = path;
    const contents = JSON.stringify(notebook, null, 2) + "\n";
    if (previous === contents) continue;
    const directory = output.substring(0, output.lastIndexOf("/"));
    await Deno.mkdir(directory, { recursive: true });
    await Deno.writeTextFile(output, contents);
  }

  let diagram = await readOptional("assets/disciplines-diagram.svg");
  if (diagram !== undefined) {
    const diagramPath = `_translations/${language}/diagram.json`;
    const diagramText = await readOptional(diagramPath);
    if (diagramText === undefined) console.warn(`No translation: ${diagramPath}; using English.`);
    const diagramLabels: Record<string, string> = diagramText === undefined ? {} : JSON.parse(diagramText);
    for (const [source, translated] of Object.entries(diagramLabels)) {
      const original = `>${source}</`;
      if (!diagram.includes(original)) {
        console.warn(`Outdated diagram translation: ${source} (${diagramPath}); using English.`);
        continue;
      }
      const escaped = translated.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      diagram = diagram.replace(original, `>${escaped}</`);
    }
    const localizedDiagramPath = `${language}/disciplines-diagram.svg`;
    const previous = await readOptional(localizedDiagramPath);
    const marker = "<!-- Generated from assets/disciplines-diagram.svg; do not edit. -->";
    if (previous && !previous.includes(marker) && previous !== diagram) {
      throw new Error(`Refusing to overwrite a manually maintained diagram: ${localizedDiagramPath}`);
    }
    const localizedDiagram = diagram.replace("?>", `?>\n${marker}`);
    if (previous !== localizedDiagram) await Deno.writeTextFile(localizedDiagramPath, localizedDiagram);
  }

  const localizedPages = await pages(language);
  languagePages[language] = localizedPages.map((path) =>
    htmlPath(path.slice(language.length + 1))
  ).filter((path) => sourceHtmlPages.has(path));
}

const manifestPath = "_translations/available-pages.html";
const manifest = `<script>window.localizedPages = ${JSON.stringify(languagePages)};</script>\n`;
if (await readOptional(manifestPath) !== manifest) {
  await Deno.writeTextFile(manifestPath, manifest);
}

const nonArticles = new Set([
  "index.qmd", "about.qmd", "blog.qmd", "demo.qmd", "experiments.qmd", "demos/luxembourg-population/index.qmd",
  "demos/luxembourg-population-ds-ml/index.qmd", "demos/business_intelligence/index.qmd",
  "demos/machine_learning/index.qmd", "studies/luxembourg-population/index.qmd", "atlas-topics.qmd", "data-atlas/index.qmd",
  "data-disciplines.qmd", "data-analytics.qmd", "data-analysis-foundations.qmd",
  "business-intelligence-foundations.qmd", "data-engineering-foundations.qmd",
  "data-science-foundations.qmd", "data-visualization.qmd", "stats-foundations.qmd",
  "machine-learning-foundations.qmd", "python.qmd", "sql.qmd",
]);
const articles = sourcePages.filter((path) =>
  path.endsWith(".qmd") && !nonArticles.has(path) &&
  !/(^|\/)(README|retired-code-snippets.*)\.qmd$/i.test(path)
);
for (const language of ["en", "fr", "de"]) {
  const contents = articles.map((path) =>
    language === "en" || languagePages[language].includes(htmlPath(path))
      ? `/${path}`
      : `../${path}`
  );
  const path = `_translations/blog-${language}.yml`;
  const metadata = JSON.stringify({ listing: { contents } }, null, 2) + "\n";
  if (await readOptional(path) !== metadata) await Deno.writeTextFile(path, metadata);
}
