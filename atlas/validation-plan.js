// Shared by the consolidated validator (Deno), the development runner and the browser suite (Node).
// Keep this module free of runtime-specific imports.

export const NODE_UNIT_TESTS = [
  "atlas/atlas-catalog-deltas_test.js", "atlas/atlas-share-directory_test.js", "atlas/atlas-share_test.js",
  "atlas/atlas-sql_test.js", "atlas/atlas-shared-data_test.js", "atlas/population-demo_test.js",
  "atlas/validation-process_test.js", "atlas/validation-plan_test.js", "atlas/site-atlas-menu_test.js",
  "atlas/preview-server_test.js", "atlas/catalogue_test.js",
];

export const INDEXNOW_TESTS = ["atlas/indexnow/indexnow_test.js"];

export const PUBLICATION_TESTS = [
  "_translations/build-notebooks_test.ts", "atlas/adsense-placement_test.ts", "atlas/atlas-architecture_test.ts",
  "atlas/atlas-benchmark_test.ts", "atlas/atlas-examples_test.ts", "atlas/atlas-experiments_test.ts",
  "atlas/atlas-frame_test.ts", "atlas/atlas-pageviews_test.ts", "atlas/atlas-python-worker_test.ts",
  "atlas/atlas-tools_test.ts",
  "atlas/build-atlas-pages_test.ts", "atlas/atlas-static-render_test.ts", "atlas/atlas-generated-examples_test.ts",
  "atlas/build-blog_test.ts", "atlas/fix-blog-feed_test.ts",
  "atlas/publish-atlas_test.ts", "atlas/validate-seo_test.ts", "atlas/validate-sitebuilder_test.ts",
];

export const BROWSER_ENGINES = ["chromium", "firefox"];

// Ordered: the first matching pattern classifies a browser test. Every test must match one group.
export const BROWSER_GROUPS = [
  { name: "interactions", description: "Supplied interactive experiences (ROC, Plotly, SQLRooms, Frameworks, Hugging Face, IoT, Responsive design), legacy controls and standalone runtime files",
    pattern: /supplied interaction|standalone application|legacy clinic|responsive design simulator/i },
  { name: "home", description: "Homepage, header, footer, About and Blog layout",
    pattern: /homepage|compact header|About and Blog|blog categories|global footer/i },
  { name: "demos", description: "Demos, studies and integrated catalogue applications",
    pattern: /population demo|Demos and Studies cards|catalogue applications|private evaluation demos|Self-Service BI|demo labels|demos and studies can hide/i },
  { name: "sharing", description: "Sharing and Pinterest previews", pattern: /Pinterest|shar(e|ing) dialog/i },
  { name: "execution", description: "Live SQLite, DuckDB, Python and Git execution (slow: downloads engines)",
    pattern: /SQLite|SQL executes|\bGit\b|Python examples|DuckDB/i },
  { name: "examples", description: "Example boxes, editors, deep links, chapter endings and explorers",
    pattern: /editable examples|split editor|split controls|risk-group|example deep links|example checks|Resources filter|introductions|schema 52|chapter endings|project stages|direct panel links|notebook|explorers|plot gallery/i },
  { name: "navigation", description: "Atlas sidebar, menus, Tools, topic navigation and orientation",
    pattern: /sidebar|main menu|Tools|parent links|Atlas topics|topic context|pinned heading|navigation button|direct topic|topic starts|legacy Atlas reader|formula recap/i },
];

export function parseList(value) {
  if (value === undefined || value === null || String(value).trim() === "") return null;
  return String(value).split(",").map((item) => item.trim()).filter(Boolean);
}

export function browserTestEngine(name) {
  return BROWSER_ENGINES.find((engine) => name.startsWith(`${engine}:`)) ?? "chromium";
}

export function browserTestGroup(name) {
  const group = BROWSER_GROUPS.find(({ pattern }) => pattern.test(name));
  if (!group) throw new Error(`Browser test "${name}" matches no group in atlas/validation-plan.js`);
  return group.name;
}

export const ALL_CHECKS = ["unit", "indexnow", "publication", "menus", ...BROWSER_GROUPS.map(({ name }) => `browser:${name}`)];

// Files that never feed the rendered site: changing them needs no render.
const TOOLING = /^(AGENTS\.md|info\.txt|README\.md|\.gitignore|package(-lock)?\.json|atlas\/(validate-site\.ts|dev-check\.mjs|validation-plan(_test)?\.js|validation-process(_test)?\.js|preview-(server|validation)[^/]*|live-sources\.mjs|browser-regression_test\.js|[^/]*_test\.(js|ts)|indexnow\/.*|test-fixtures\/.*)|_translations\/[^/]*_test\.ts)$/;

// Ordered rules mapping a changed repository path to the quickest checks able to exercise it.
const CHANGE_RULES = [
  [/^atlas\/browser-regression_test\.js$/, BROWSER_GROUPS.map(({ name }) => `browser:${name}`)],
  [/^atlas\/(validation-plan|validation-process|preview-server|preview-validation|live-sources|dev-check)/, ["unit"]],
  [/^atlas\/validate-site\.ts$/, ["publication"]],
  [/^atlas\/catalogue\.js$/, ["unit", "indexnow", "publication", "menus", "browser:navigation", "browser:examples"]],
  [/^atlas\/indexnow\//, ["indexnow"]],
  [/^atlas\/[^/]*_test\.js$/, ["unit"]],
  [/^(atlas|_translations)\/[^/]*_test\.ts$/, ["publication"]],
  [/^styles\.css$/, ["browser:home", "browser:navigation"]],
  [/^assets\/home-|^(fr\/|de\/)?index\.qmd$|^(about|blog)|^_translations\/(header|footer|analytics)/i, ["browser:home"]],
  [/^atlas\/runtime\/[^/]*shar/i, ["unit", "browser:sharing"]],
  [/^atlas\/runtime\/atlas-(interactions|roc-worker)|^atlas\/(atlas-interactions-compose|sqlrooms-room-entry)|^assets\/data_atlas\/interactions\//, ["unit", "publication", "browser:interactions"]],
  [/^atlas\/runtime\/[^/]*(sql|duckdb|python|git|worker)/i, ["unit", "browser:execution"]],
  [/^atlas\/runtime\/[^/]*(example|split|editor)/i, ["unit", "browser:examples"]],
  [/^atlas\/runtime\//, ["unit", "browser:navigation", "browser:examples"]],
  [/^assets\/data_atlas\/(demos|studies|Demo-)/i, ["browser:demos"]],
  [/^(demos|studies)\//, ["browser:demos"]],
  [/^atlas\/(build-directories|site-atlas-menu|check-rendered-menus)|^_quarto\.yml$/, ["menus", "unit"]],
  [/^assets\/data_atlas\/|^atlas\/[^/]*\.(ts|mjs|js|py)$/, ["publication", "browser:navigation", "browser:examples", "browser:execution"]],
];

// Returns the checks affected by the given repository-relative paths and the paths no rule covers.
export function checksForChanges(paths) {
  const checks = new Set();
  const unmapped = [];
  for (const raw of paths) {
    const path = raw.replaceAll("\\", "/").replace(/^\.\//, "");
    const rule = CHANGE_RULES.find(([pattern]) => pattern.test(path));
    if (rule) rule[1].forEach((check) => checks.add(check));
    else unmapped.push(path);
  }
  return { checks: ALL_CHECKS.filter((check) => checks.has(check)), unmapped };
}

export function needsRender(path) {
  return !TOOLING.test(path.replaceAll("\\", "/").replace(/^\.\//, ""));
}

// Outputs the build writes into the repository (see .gitignore); they are never treated as edits.
const GENERATED = /^(_translations\/(available-pages\.html|blog-(en|fr|de)\.yml|\.orphaned\/.*)|atlas\/runtime\/(atlas-(example|sql)-results\.json|atlas-sample-files\.json|sql-wasm\.(js|wasm))|(fr|de)\/(.*\.ipynb|disciplines-diagram\.svg))$|\.quarto_ipynb$|(^|\/)(__pycache__|\.pytest_cache|\.mypy_cache|\.ruff_cache|\.ipynb_checkpoints|\.venv)\/|\.(log|py[cod])$/;

export function isGenerated(path) {
  return GENERATED.test(path.replaceAll("\\", "/").replace(/^\.\//, ""));
}

// Directories never scanned for edits: outputs, caches, dependencies and local state.
export const SCAN_EXCLUDES = ["_site", "node_modules", ".git", "archive", ".atlas-dev", ".quarto", "test-results", "_freeze", ".venv"];

// Decides which steps run: a step is skipped when a prerequisite did not pass or was itself skipped.
export function blockedBy(step, results) {
  return (step.needs ?? []).find((need) => !["passed", "reused"].includes(results.get(need)?.status));
}
