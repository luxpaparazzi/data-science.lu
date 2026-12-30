import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { parse } from "parse5";
import { transform } from "esbuild";
import { CATALOGUE_PATH } from "../catalogue.js";

export const ORIGIN = "https://www.data-science.lu";
const hash = (value) => createHash("sha256").update(value).digest("hex");
const validDate = (value) => typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value) &&
  Number.isFinite(Date.parse(value)) && Number.isFinite(Date.parse(`${value.slice(0, 10)}T00:00:00Z`)) &&
  new Date(`${value.slice(0, 10)}T00:00:00Z`).toISOString().slice(0, 10) === value.slice(0, 10);
const excludedPath = (pathname) => /^\/(?:fr\/|de\/)?(?:experiments\.html|Analysis\/salary_evolution_notebook\.html|Data%20preparations\/(?:salaire_annuel_secteur|european_wages)_notebook\.html)$/i.test(pathname) ||
  pathname === "/sharable-pages.html" || /^\/(?:assets|site_libs|sample_data|jupyterlite)(?:\/|$)/i.test(pathname) ||
  !/(?:\/|\.html?)$/i.test(pathname);
const attrs = (node) => Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
const children = (node) => node.childNodes ?? [];
const text = (node) => node.nodeName === "#text" ? node.value : children(node).map(text).join("");
const walk = (node, fn) => { fn(node); for (const child of children(node)) walk(child, fn); };
const normalizedText = (value) => value.replace(/\s+/g, " ").trim();
const stable = (value) => {
  if (Array.isArray(value)) return value.map(stable);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.keys(value).sort()
    .filter((key) => !/^(?:generated_?at|generated_?on|build_?timestamp|highlighted|setuphtml)$/i.test(key))
    .map((key) => [key, stable(value[key])]));
};

function localPath(site, url, base) {
  const resolved = new URL(url, base);
  if (resolved.origin !== ORIGIN) return null;
  const pathname = decodeURIComponent(resolved.pathname);
  const result = path.resolve(site, `.${pathname}`);
  if (path.relative(site, result).startsWith("..")) throw new Error(`Invalid local path: ${url}`);
  return result;
}

async function exists(file) {
  try { return (await stat(file)).isFile(); }
  catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}

function pageContent(html, embedded = false, atlas = false) {
  const doc = parse(html);
  const head = [];
  let main, article;
  walk(doc, (node) => {
    const a = attrs(node);
    if (node.tagName === "title") head.push(["title", normalizedText(text(node))]);
    if (node.tagName === "meta" && /^(description|keywords|robots|og:.*|twitter:.*|article:.*)$/i.test(a.name ?? a.property ?? "")) {
      head.push([a.name ?? a.property, a.content ?? ""]);
    }
    if (node.tagName === "link" && a.rel === "canonical") head.push(["canonical", a.href]);
    if (node.tagName === "script" && a.type === "application/ld+json") {
      head.push(["jsonld", stable(JSON.parse(text(node)))]);
    }
    if (node.tagName === "article" && !article) article = node;
  });
  walk(doc, (node) => { if (!main && node.tagName === "main") main = node; });
  if (atlas && article) main = article;
  if (!main && embedded) walk(doc, (node) => { if (!main && node.tagName === "body") main = node; });
  if (!main) throw new Error("Page has no main content");
  const parts = [], refs = [];
  function visit(node, pre = false) {
    if (["script", "style", "nav", "noscript", "button"].includes(node.tagName)) return;
    const a = attrs(node);
    if (node.nodeName === "#text") {
      const value = pre ? node.value.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "") : normalizedText(node.value);
      if (value.trim()) parts.push(value);
      return;
    }
    for (const name of ["alt", "aria-label", "title"]) if (a[name]) parts.push([name, normalizedText(a[name])]);
    if (node.tagName === "a" && a.href) parts.push(["href", a.href]);
    for (const name of ["src", "data-src", "href", "poster"]) if (a[name]) refs.push(a[name]);
    if (a.srcset) for (const item of a.srcset.split(",")) refs.push(item.trim().split(/\s+/)[0]);
    if (/^h[1-6]$/.test(node.tagName ?? "")) parts.push(node.tagName);
    for (const child of children(node)) visit(child, pre || node.tagName === "pre");
  }
  visit(main);
  for (const [, value] of head) if (typeof value === "string" && /\.(?:png|jpe?g|svg|webp)(?:[?#]|$)/i.test(value)) refs.push(value);
  const content = parts.join(" ");
  refs.push(...(content.match(/(?:sample_data|data)\/[A-Za-z0-9_.%/-]+\.(?:csv|json|parquet|sqlite|db|svg|sql|py)/gi) ?? [])
    .map((ref) => ref.startsWith("sample_data/") ? `/${ref}` : ref));
  return { head, parts, refs };
}

async function filesIn(directory) {
  const result = [];
  try {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) result.push(...await filesIn(file));
      else if (entry.isFile() && /\.(?:json|csv|parquet|sqlite|db)$/i.test(entry.name)) result.push(file);
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return result;
}

export async function buildManifest(directory, { editorial = false } = {}) {
  const site = path.resolve(directory);
  const sitemap = await readFile(path.join(site, "sitemap.xml"), "utf8");
  const urls = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => match[1].replaceAll("&amp;", "&"));
  if (!urls.length || new Set(urls).size !== urls.length) throw new Error("Sitemap is empty or contains duplicate URLs");
  const lastmods = new Map([...sitemap.matchAll(/<url>\s*<loc>\s*([^<]+?)\s*<\/loc>([\s\S]*?)<\/url>/g)]
    .map((match) => [match[1].replaceAll("&amp;", "&"), match[2].match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1] ?? null]));
  const topics = new Map();
  if (!editorial && urls.some((url) => /^https:\/\/www\.data-science\.lu\/data-atlas\/[^/]+\/$/.test(url))) {
    const catalog = JSON.parse(await readFile(path.join(site, CATALOGUE_PATH), "utf8"));
    function collect(value) {
      if (!value || typeof value !== "object") return;
      if (value.id && value.share && value.editorial) {
        if (topics.has(value.id)) throw new Error(`Duplicate Atlas topic: ${value.id}`);
        topics.set(value.id, value);
        return;
      }
      for (const nested of Object.values(value)) collect(nested);
    }
    collect(catalog.root_pages);
    collect(catalog.chapters);
  }
  const cache = new Map();
  async function assetHash(file) {
    if (!cache.has(file)) {
      const data = await readFile(file);
      const ext = path.extname(file).toLowerCase();
      let value = data;
      if (ext === ".json") {
        const json = JSON.parse(data.toString("utf8"));
        if (file.includes(`${path.sep}atlas-pages${path.sep}data${path.sep}`)) {
          delete json.fragment;
          delete json.python;
          delete json.sql;
        }
        value = JSON.stringify(stable(json));
      }
      if (ext === ".html") {
        const { head, parts } = pageContent(data.toString("utf8"), true);
        value = JSON.stringify([head, parts]);
      }
      if (ext === ".js" || ext === ".mjs") value = (await transform(data.toString("utf8"), { minifyWhitespace: true, legalComments: "none" })).code;
      if (ext === ".svg") {
        const svg = parse(data.toString("utf8"));
        const values = [];
        function visitSvg(node) {
          if (["script", "metadata"].includes(node.tagName)) return;
          if (node.nodeName === "#text" && normalizedText(node.value)) values.push(normalizedText(node.value));
          if (node.tagName) {
            values.push([node.tagName, (node.attrs ?? [])
              .map(({ name, value, prefix }) => [prefix ? `${prefix}:${name}` : name, normalizedText(value)])
              .sort(([a], [b]) => a.localeCompare(b))]);
          }
          for (const child of children(node)) visitSvg(child);
          if (node.tagName) values.push(`/${node.tagName}`);
        }
        visitSvg(svg);
        value = JSON.stringify(values);
      }
      cache.set(file, hash(value));
    }
    return cache.get(file);
  }
  const pages = {};
  const excluded = [];
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.origin !== ORIGIN || parsed.search || parsed.hash || !/^https:$/.test(parsed.protocol)) {
      throw new Error(`Invalid canonical sitemap URL: ${url}`);
    }
    if (excludedPath(parsed.pathname)) {
      excluded.push(url);
      continue;
    }
    const filename = localPath(site, parsed.pathname.endsWith("/") ? `${parsed.pathname}index.html` : parsed.pathname, url);
    const html = await readFile(filename, "utf8");
    const content = pageContent(html, false, /^\/data-atlas\/[^/]+\/$/.test(parsed.pathname));
    const canonical = content.head.filter(([name]) => name === "canonical");
    if (canonical.length !== 1 || canonical[0][1] !== url) throw new Error(`Canonical mismatch: ${url}`);
    if (content.head.some(([name, value]) => name?.toLowerCase() === "robots" && /\bnoindex\b/i.test(value))) {
      excluded.push(url);
      continue;
    }
    if (editorial) {
      const id = parsed.pathname.match(/^\/data-atlas\/([^/]+)\/$/)?.[1];
      let date = lastmods.get(url);
      if (id) {
        const graphs = content.head.filter(([name]) => name === "jsonld")
          .flatMap(([, value]) => Array.isArray(value["@graph"]) ? value["@graph"] : [value]);
        const lessons = graphs.filter((item) => {
          const types = Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]];
          return types.includes("LearningResource");
        });
        if (lessons.length !== 1) throw new Error(`Missing or ambiguous Atlas editorial metadata: ${url}`);
        date = lessons[0].dateModified ?? null;
        const socialDates = content.head.filter(([name]) => name === "article:modified_time")
          .map(([, value]) => value);
        if ((date === null && socialDates.length !== 0) ||
            (date !== null && (socialDates.length !== 1 || socialDates[0] !== date))) {
          throw new Error(`Inconsistent Atlas editorial metadata: ${url}`);
        }
      }
      if (date != null && !validDate(date)) {
        throw new Error(`Invalid editorial update date: ${url}`);
      }
      pages[url] = date ?? null;
      continue;
    }
    const dependencies = new Set();
    for (const ref of content.refs) {
      if (!/\.(?:svg|png|jpe?g|webp|csv|json|parquet|sqlite|db|sql|py)(?:[?#]|$)/i.test(ref)) continue;
      const file = localPath(site, ref, url);
      if (file && await exists(file)) dependencies.add(file);
    }
    const topic = parsed.pathname.match(/^\/data-atlas\/([^/]+)\/$/)?.[1];
    let catalogueEntry;
    if (topic) {
      catalogueEntry = topics.get(topic);
      if (!catalogueEntry) throw new Error(`Missing Atlas catalogue entry: ${topic}`);
      const refs = [];
      function collectRefs(value) {
        if (typeof value === "string" && value.length < 500 && /\.(?:svg|png|jpe?g|webp|csv|json|parquet|sqlite|db|html|js|mjs|sql|py|ipynb|qmd)(?:[?#]|$)/i.test(value)) refs.push(value);
        else if (value && typeof value === "object") for (const nested of Object.values(value)) collectRefs(nested);
      }
      collectRefs(catalogueEntry);
      for (const ref of refs) {
        if (/(?:^|\/)infographics\.json(?:[?#]|$)/i.test(ref)) continue;
        const base = ref.startsWith("sample_data/") ? `${ORIGIN}/` : `${ORIGIN}/assets/data_atlas/`;
        const file = localPath(site, ref, base);
        if (file && await exists(file)) dependencies.add(file);
      }
      const file = path.join(site, "assets", "atlas-pages", "data", `${topic}.json`);
      if (await exists(file)) dependencies.add(file);
    }
    if (/^\/(?:fr\/|de\/)?demos\/(?:luxembourg-population(?:-ds-ml)?|business_intelligence|machine_learning)\/$/.test(parsed.pathname)) {
      const demo = path.join(site, "assets", "data_atlas", "Demo-Luxembourg-Population");
      const machineLearning = /(?:-ds-ml|machine_learning)\/$/.test(parsed.pathname);
      for (const file of await filesIn(path.join(demo, "data"))) dependencies.add(file);
      if (machineLearning) for (const file of await filesIn(path.join(demo, "ds"))) dependencies.add(file);
      for (const dir of [demo, ...(machineLearning ? [path.join(demo, "ds")] : [])]) {
        for (const entry of await readdir(dir, { withFileTypes: true })) {
          if (entry.isFile() && entry.name.endsWith(".js")) dependencies.add(path.join(dir, entry.name));
        }
      }
      for (const file of ["analyse.html", "present.html", "compare-js.html", "compare-parquet.html", "explore.html"]) {
        const target = path.join(demo, machineLearning ? "ds" : "", file);
        if (await exists(target)) dependencies.add(target);
      }
    }
    if (/^\/(?:fr\/|de\/)?studies\/luxembourg-population\/$/.test(parsed.pathname)) {
      const study = path.join(site, "assets", "data_atlas", "studies", "luxembourg-population");
      for (const name of ["index.html", "population.js", "study.js"]) {
        const file = path.join(study, name);
        if (await exists(file)) dependencies.add(file);
      }
      for (const file of await filesIn(study)) dependencies.add(file);
    }
    const assets = [];
    for (const file of [...dependencies].sort()) assets.push([path.relative(site, file).replaceAll("\\", "/"), await assetHash(file)]);
    pages[url] = hash(JSON.stringify([content.head, content.parts, catalogueEntry ? stable(catalogueEntry) : null, assets]));
  }
  return { version: editorial ? 2 : 1, pages, excluded };
}

export async function buildEditorialManifest(directory) {
  return buildManifest(directory, { editorial: true });
}

export function editorialChanges(previous, current) {
  for (const manifest of [previous, current]) {
    if (!manifest || manifest.version !== 2 || !manifest.pages || Array.isArray(manifest.pages) ||
        typeof manifest.pages !== "object" || !Object.keys(manifest.pages).length ||
        Object.values(manifest.pages).some((date) => date !== null && !validDate(date))) {
      throw new Error("Missing or invalid IndexNow editorial state");
    }
    for (const url of Object.keys(manifest.pages)) {
      const parsed = new URL(url);
      if (parsed.origin !== ORIGIN || parsed.search || parsed.hash) {
        throw new Error(`Invalid IndexNow editorial URL: ${url}`);
      }
    }
  }
  const added = Object.keys(current.pages).filter((url) => !Object.hasOwn(previous.pages, url));
  const modified = Object.keys(current.pages).filter((url) => {
    const before = previous.pages[url], after = current.pages[url];
    return Object.hasOwn(previous.pages, url) && after !== null &&
      (before === null || Date.parse(after) > Date.parse(before));
  });
  const ignored = new Set(current.excluded ?? []);
  const deleted = Object.keys(previous.pages).filter((url) => !Object.hasOwn(current.pages, url) &&
    !ignored.has(url) && !excludedPath(new URL(url).pathname));
  return { added, modified, deleted, urls: [...added, ...modified, ...deleted].sort() };
}

export function changes(previous, current) {
  if (previous && (previous.version !== 1 || !previous.pages || Array.isArray(previous.pages) ||
      typeof previous.pages !== "object" || Object.values(previous.pages).some((value) => !/^[a-f0-9]{64}$/.test(value)))) {
    throw new Error("Invalid IndexNow manifest");
  }
  const old = previous?.pages ?? {}, now = current.pages;
  const added = Object.keys(now).filter((url) => !Object.hasOwn(old, url));
  const modified = Object.keys(now).filter((url) => Object.hasOwn(old, url) && old[url] !== now[url]);
  const ignored = new Set(current.excluded ?? []);
  const deleted = Object.keys(old).filter((url) => !Object.hasOwn(now, url) &&
    !ignored.has(url) && !excludedPath(new URL(url).pathname));
  for (const url of [...added, ...modified, ...deleted]) {
    const parsed = new URL(url);
    if (parsed.origin !== ORIGIN || parsed.search || parsed.hash) throw new Error(`Invalid manifest URL: ${url}`);
  }
  return { added, modified, deleted, urls: [...added, ...modified, ...deleted].sort() };
}

export function verifyMigrationBaseline(stored, baseline) {
  for (const manifest of [stored, baseline]) {
    if (!manifest || manifest.version !== 1 || !manifest.pages || Array.isArray(manifest.pages) ||
        typeof manifest.pages !== "object" || Object.keys(manifest.pages).length === 0 ||
        Object.values(manifest.pages).some((value) => typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value))) {
      throw new Error("Missing or invalid legacy IndexNow migration baseline");
    }
  }
  const storedUrls = Object.keys(stored.pages);
  const baselineUrls = Object.keys(baseline.pages);
  if (storedUrls.length !== baselineUrls.length ||
      storedUrls.some((url) => !Object.hasOwn(baseline.pages, url) || stored.pages[url] !== baseline.pages[url])) {
    throw new Error("The deployment artifact does not exactly match the stored IndexNow manifest");
  }
  return storedUrls.length;
}
