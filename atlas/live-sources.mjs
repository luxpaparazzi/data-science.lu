// Maps published files that are verbatim copies of repository sources, so browser checks can serve
// edited CSS, JavaScript and SVG sources without a render. The map is recorded right after a render,
// while _site still matches the sources it was built from.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const STATE_DIR = ".atlas-dev";
export const LIVE_SOURCES_PATH = join(STATE_DIR, "live-sources.json");
const LIVE_EXTENSIONS = new Set([".css", ".js", ".mjs", ".svg"]);
const SOURCE_EXCLUDES = new Set(["_site", "node_modules", ".git", "archive", STATE_DIR, ".quarto", "test-results", "_freeze"]);
export const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
};

export async function* walkFiles(root, excludes = new Set(), prefix = "") {
  let entries;
  try {
    entries = await readdir(join(root, prefix), { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (excludes.has(entry.name) && !prefix) continue;
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) yield* walkFiles(root, excludes, relative);
    else if (entry.isFile()) yield relative;
  }
}

async function digest(path) {
  return createHash("sha256").update(await readFile(path)).digest("hex");
}

export async function recordLiveSources({ root = ".", site = "_site", output = LIVE_SOURCES_PATH, assume = [] } = {}) {
  const sources = new Map();
  for await (const relative of walkFiles(root, SOURCE_EXCLUDES)) {
    if (!LIVE_EXTENSIONS.has(extname(relative).toLowerCase())) continue;
    const hash = await digest(join(root, relative));
    sources.set(hash, [...(sources.get(hash) ?? []), relative]);
  }
  const entries = {};
  let ambiguous = 0;
  for await (const relative of walkFiles(site)) {
    if (!LIVE_EXTENSIONS.has(extname(relative).toLowerCase())) continue;
    const candidates = sources.get(await digest(join(site, relative)));
    if (!candidates) continue;
    // Identical sources at several paths are only unambiguous when one shares the published path.
    const source = candidates.includes(relative) ? relative : candidates.length === 1 ? candidates[0] : null;
    if (source) entries[`/${relative}`] = source;
    else ambiguous += 1;
  }
  // Explicitly named sources already edited since the render, published at the same path.
  for (const relative of assume) {
    if (!existsSync(join(root, relative)) || !existsSync(join(site, relative))) {
      throw new Error(`--assume ${relative} must exist in the repository and in ${site}`);
    }
    entries[`/${relative}`] = relative;
  }
  const manifest = { recordedAt: new Date().toISOString(), site, entries };
  await mkdir(STATE_DIR, { recursive: true });
  await writeFile(output, `${JSON.stringify(manifest, null, 2)}\n`);
  return { count: Object.keys(entries).length, ambiguous, output };
}

export async function loadLiveSources({ root = ".", manifest = LIVE_SOURCES_PATH } = {}) {
  if (!existsSync(manifest)) {
    throw new Error(`${manifest} is missing. It is recorded after each successful render; run node atlas/live-sources.mjs record only while _site matches the sources.`);
  }
  const { entries, recordedAt } = JSON.parse(await readFile(manifest, "utf8"));
  const map = new Map(Object.entries(entries).map(([url, source]) => [url, resolve(root, source)]));
  return { map, recordedAt };
}

// Lists live sources edited since the manifest was recorded; only these differ from the preview.
export async function editedLiveSources(options = {}) {
  const { map, recordedAt } = await loadLiveSources(options);
  const since = Date.parse(recordedAt);
  const edited = [];
  for (const [url, path] of map) {
    const info = await stat(path).catch(() => null);
    if (info && info.mtimeMs > since) edited.push(url);
  }
  return edited;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv[2] !== "record" || (process.argv[3] && process.argv[3] !== "--assume")) {
    console.error("Usage: node atlas/live-sources.mjs record [--assume path,path]");
    process.exit(2);
  }
  const assume = process.argv[3] ? (process.argv[4] ?? "").split(",").filter(Boolean) : [];
  const { count, ambiguous, output } = await recordLiveSources({ assume });
  console.log(`Recorded ${count} live sources in ${output}${ambiguous ? ` (${ambiguous} ambiguous copies left to the preview)` : ""}.`);
}
