import { catalogTopics, editorialDates, type Editorial } from "./catalog-topics.ts";
import { readCatalogue } from "./catalogue.js";

const origin = "https://www.data-science.lu";
const root = "_site";
const fail = (message: string): never => { throw new Error(`SEO validation: ${message}`); };
const attrs = (tag: string) => new Map(
  [...tag.matchAll(/([\w:.-]+)\s*=\s*(["'])(.*?)\2/g)].map((match) => [match[1].toLowerCase(), match[3].replaceAll("&amp;", "&")]),
);
const tags = (html: string, name: string) => [...html.matchAll(new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, "gi"))].map((match) => attrs(match[0]));
const localFile = (url: string) => {
  const parsed = new URL(url);
  if (parsed.origin !== origin) fail(`Non-canonical local URL: ${url}`);
  const path = decodeURIComponent(parsed.pathname);
  if (path.split("/").includes("..")) fail(`Invalid path: ${url}`);
  return `${root}${path}${path.endsWith("/") ? "index.html" : ""}`;
};
const exists = async (path: string) => {
  try { return (await Deno.stat(path)).isFile; }
  catch (error) {
    if (error instanceof Deno.errors.NotFound || error instanceof Deno.errors.NotADirectory) return false;
    throw error;
  }
};
const one = (values: (string | undefined)[], description: string) => {
  if (values.length !== 1 || !values[0]) fail(`Expected one ${description}`);
  return values[0]!;
};

const catalog = await readCatalogue();
const topics = catalogTopics<{ id: string; editorial: Editorial & { blog_status: "new" | "updated" | "excluded" }; share: { url: string; url_path: string } }>(catalog)
  .map(({ topic }) => topic);
const topicsByUrl = new Map(topics.map((topic) => [topic.share.url, topic]));
const sitemap = await Deno.readTextFile(`${root}/sitemap.xml`);
const sitemapEntries = new Map([...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)]
  .map((match) => [match[1].replaceAll("&amp;", "&"), match[2]]));
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replaceAll("&amp;", "&"));
if (new Set(urls).size !== urls.length) fail("Duplicate sitemap URL");
const sitemapUrls = new Set(urls);
const directoryUrl = `${origin}/atlas-topics.html`;
let directoryLinked = false;
const alternateGroups = new Map<string, Map<string, string>>();
const images = new Set<string>();
const imageObjects: { url: string; width?: number; height?: number }[] = [];

async function checkRedirects(directory: string, relative = ""): Promise<void> {
  for await (const entry of Deno.readDir(directory)) {
    const path = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory) {
      await checkRedirects(`${directory}/${entry.name}`, path);
    } else if (entry.isFile && entry.name.endsWith(".html")) {
      const html = await Deno.readTextFile(`${directory}/${entry.name}`);
      const targets = tags(html, "meta")
        .filter((tag) => tag.get("http-equiv")?.toLowerCase() === "refresh")
        .map((tag) => tag.get("content")?.match(/^\s*\d+(?:\.\d+)?\s*;\s*url\s*=\s*(.+?)\s*$/i)?.[1])
        .filter((value): value is string => Boolean(value));
      targets.push(...[...html.matchAll(/location\.(?:replace|assign)\(\s*(["'])(.*?)\1/gi)].map((match) => match[2]));
      for (const target of targets) {
        const url = new URL(target, new URL(`/${path}`, origin));
        if (url.origin === origin && !url.pathname.endsWith("/") &&
            await exists(`${root}${decodeURIComponent(url.pathname)}/index.html`)) {
          fail(`Directory redirect missing trailing slash: /${path} -> ${url.pathname}`);
        }
      }
    }
  }
}
await checkRedirects(root);

async function checkStandaloneCrawlerPolicy(directory: string, relative = ""): Promise<void> {
  try {
    for await (const entry of Deno.readDir(directory)) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (!relative && (entry.name === "index.html" || entry.name === "metadata" || entry.name === "templates" ||
          entry.name === "website-changes" || entry.name === "quality-checks")) continue;
      if (entry.isDirectory) {
        await checkStandaloneCrawlerPolicy(`${directory}/${entry.name}`, path);
      } else if (entry.isFile && entry.name.toLowerCase().endsWith(".html")) {
        const html = await Deno.readTextFile(`${directory}/${entry.name}`);
        const head = html.split(/<\/head>/i)[0];
        const robots = tags(head, "meta")
          .filter((tag) => tag.get("name") === "robots").map((tag) => tag.get("content")?.toLowerCase());
        if (robots.length !== 1 || !robots[0]?.includes("noindex")) {
          fail(`Standalone HTML missing noindex: /${path}`);
        }
      }
    }
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound || error instanceof Deno.errors.NotADirectory)) throw error;
  }
}
await checkStandaloneCrawlerPolicy(`${root}/assets/data_atlas/Demo-Luxembourg-Population`);
await checkStandaloneCrawlerPolicy(`${root}/assets/data_atlas`);
await checkStandaloneCrawlerPolicy(`${root}/jupyterlite`);

const robots = await Deno.readTextFile(`${root}/robots.txt`);
for (const disallow of [
  "/assets/",
  "/jupyterlite/",
]) {
  if (!new RegExp(`^\\s*Disallow:\\s*${disallow.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}\\s*$`, "im").test(robots)) {
    fail(`Missing robots.txt disallow: ${disallow}`);
  }
}

// Longest matching rule of the `User-agent: *` group wins; Allow wins ties (RFC 9309).
const wildcardRules = robots.split(/\r?\n(?:\s*\r?\n)+/)
  .find((group) => /^\s*User-agent:\s*\*\s*$/im.test(group))?.split(/\r?\n/)
  .map((line) => line.match(/^\s*(Allow|Disallow):\s*(\S*)\s*$/i))
  .filter((match): match is RegExpMatchArray => Boolean(match?.[2]))
  .map((match) => ({ allow: match[1].toLowerCase() === "allow", path: match[2] })) ?? [];
function robotsBlockingRule(pathname: string) {
  const winner = wildcardRules.filter((rule) => pathname.startsWith(rule.path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return winner && !winner.allow ? `Disallow: ${winner.path}` : undefined;
}

for (const url of urls) {
  const parsed = new URL(url);
  if (!parsed.pathname.endsWith("/") && await exists(`${root}${decodeURIComponent(parsed.pathname)}/index.html`)) {
    fail(`Directory URL missing trailing slash in sitemap: ${url}`);
  }
  const expectedModified = topicsByUrl.has(url)
    ? editorialDates(topicsByUrl.get(url)!.editorial, topicsByUrl.get(url)!.id).sitemapModified : undefined;
  const lastmods = [...(sitemapEntries.get(url) ?? "").matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((match) => match[1]);
  if (lastmods.length !== (expectedModified ? 1 : 0) || lastmods[0] !== expectedModified) {
    fail(`Unverified sitemap date: ${url}`);
  }
  if (parsed.origin !== origin || parsed.hash ||
      ["/sharable-pages.html", "/demo.html", "/fr/demo.html", "/de/demo.html",
        "/assets/atlas-reader.html", "/assets/data_atlas/index.html", "/data-atlas.html", "/data-atlas/index.html"].includes(parsed.pathname)) {
    fail(`Unexpected sitemap entry: ${url}`);
  }
  const file = localFile(url);
  const html = await Deno.readTextFile(file);
  if (url !== directoryUrl && tags(html, "a").some((tag) =>
    tag.has("href") && new URL(tag.get("href")!, url).href === directoryUrl)) {
    directoryLinked = true;
  }
  const head = html.split(/<\/head>/i)[0];
  if ((head.match(/<title\b[^>]*>[^<]+\s*<\/title>/gi) ?? []).length !== 1) fail(`Invalid title: ${url}`);
  const meta = tags(head, "meta");
  const links = tags(head, "link");
  const getMeta = (key: string) => meta.filter((tag) => tag.get("name") === key || tag.get("property") === key)
    .map((tag) => tag.get("content"));
  const canonical = one(links.filter((tag) => tag.get("rel") === "canonical").map((tag) => tag.get("href")), `canonical in ${url}`);
  if (canonical !== url || one(getMeta("og:url"), `og:url in ${url}`) !== url) fail(`Inconsistent canonical: ${url}`);
  if (one(getMeta("og:site_name"), `og:site_name in ${url}`) !== "Data-Science.lu") fail(`Incorrect site name: ${url}`);
  for (const key of ["description", "og:title", "og:description", "og:image", "og:image:alt", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"]) {
    one(getMeta(key), `${key} in ${url}`);
  }
  if (getMeta("share:url").length && one(getMeta("share:url"), `share:url in ${url}`) !== url) fail(`Incorrect sharing URL: ${url}`);
  if (/\/blog\.html$/.test(parsed.pathname) && one(getMeta("share:url"), `share:url in ${url}`) !== url) fail(`Incorrect blog sharing URL: ${url}`);
  if (getMeta("robots").some((value) => /noindex/i.test(value ?? ""))) fail(`Indexed sitemap page is noindex: ${url}`);
  for (const key of ["og:image", "twitter:image"]) images.add(one(getMeta(key), `${key} in ${url}`));
  imageObjects.push({
    url: one(getMeta("og:image"), `og:image in ${url}`),
    width: Number(one(getMeta("og:image:width"), `og:image:width in ${url}`)),
    height: Number(one(getMeta("og:image:height"), `og:image:height in ${url}`)),
  });
  if (parsed.pathname === "/data-atlas/" || !parsed.pathname.startsWith("/data-atlas/")) one(getMeta("og:locale"), `og:locale in ${url}`);
  if (!/<html\b[^>]*\blang=["'][^"']+["']/i.test(head)) fail(`Missing language: ${url}`);
  for (const image of tags(html, "img")) if (!image.has("alt")) fail(`Image missing alt: ${url}`);

  const blocks = [...head.matchAll(/<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi)];
  if (blocks.length !== 1) fail(`Expected one JSON-LD block: ${url}`);
  let graph: Record<string, unknown>[];
  try {
    const data = JSON.parse(blocks[0][1]);
    if (data["@context"] !== "https://schema.org" || !Array.isArray(data["@graph"])) fail(`Invalid graph: ${url}`);
    graph = data["@graph"];
  } catch (error) {
    fail(`Invalid JSON-LD in ${url}: ${error}`);
  }
  const ids = graph!.map((node) => node["@id"]).filter((id): id is string => typeof id === "string");
  const topic = topicsByUrl.get(url);
  if (new Set(ids).size !== ids.length || !ids.includes(url) ||
      (!topic && (!ids.includes(`${origin}/#website`) || !ids.includes(`${origin}/#publisher`)))) {
    fail(`Missing or duplicate structured-data entities: ${url}`);
  }
  if (parsed.pathname !== "/data-atlas/" && parsed.pathname.startsWith("/data-atlas/") &&
      (!graph!.some((node) => node["@type"] === "BreadcrumbList") ||
       !graph!.some((node) => Array.isArray(node["@type"]) && node["@type"].includes("LearningResource")))) {
    fail(`Incomplete topic graph: ${url}`);
  }
  if (topic) {
    const lesson = graph!.find((node) => Array.isArray(node["@type"]) && node["@type"].includes("LearningResource"));
    const dates = editorialDates(topic.editorial, topic.id);
    if (!lesson || (lesson.author as { "@id"?: string } | undefined)?.["@id"] !== `${origin}/about.html#person` ||
        lesson.datePublished !== dates.published || lesson.dateModified !== dates.modified) {
      fail(`Incorrect article authorship or dates: ${url}`);
    }
  }
  const collectImages = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(collectImages);
    else if (value && typeof value === "object") {
      const object = value as Record<string, unknown>;
      if (object["@type"] === "ImageObject") {
        const image = object.contentUrl ?? object.url;
        if (typeof image === "string") {
          imageObjects.push({
            url: image, width: typeof object.width === "number" ? object.width : undefined,
            height: typeof object.height === "number" ? object.height : undefined,
          });
        }
      }
      Object.values(object).forEach(collectImages);
    }
  };
  graph!.forEach(collectImages);
  const alternates = links.filter((tag) => tag.get("rel") === "alternate" && tag.has("hreflang"));
  const group = new Map<string, string>();
  for (const alternate of alternates) {
    const language = alternate.get("hreflang")!;
    const href = one([alternate.get("href")], `hreflang URL in ${url}`);
    if (group.has(language) || !sitemapUrls.has(href)) fail(`Invalid hreflang in ${url}`);
    group.set(language, href);
  }
  if (group.size) alternateGroups.set(url, group);
  const currentPath = decodeURIComponent(parsed.pathname);
  const basePath = currentPath === "/" ? "/index.html" : currentPath.replace(/^\/(?:fr|de)\//, "/");
  const expected = [
    new URL(basePath === "/index.html" ? "/" : basePath, origin).href,
    new URL(`/fr${basePath}`, origin).href,
    new URL(`/de${basePath}`, origin).href,
  ].filter((candidate) => sitemapUrls.has(candidate));
  if (expected.length > 1 && (group.size !== expected.length + 1 ||
      expected.some((candidate) => ![...group.values()].includes(candidate)) || group.get("x-default") !== expected[0])) {
    fail(`Missing hreflang alternatives: ${url}`);
  }
}

for (const [url, group] of alternateGroups) {
  for (const [language, target] of group) {
    if (language === "x-default") continue;
    const reciprocal = alternateGroups.get(target);
    if (!reciprocal || [...group].some(([key, value]) => reciprocal.get(key) !== value)) {
      fail(`Non-reciprocal hreflang: ${url} -> ${target}`);
    }
  }
}
for (const image of images) {
  const path = localFile(image);
  if (!await exists(path)) fail(`Missing social image: ${image}`);
  if (!path.endsWith(".png")) fail(`Unexpected social image format: ${image}`);
  const bytes = await Deno.readFile(path);
  if (bytes.length < 24 || ![137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)) {
    fail(`Invalid social PNG: ${image}`);
  }
  for (const image of imageObjects) {
    const path = localFile(image.url);
    if (!await exists(path)) fail(`Missing structured image: ${image.url}`);
    const blockedBy = robotsBlockingRule(new URL(image.url).pathname);
    if (blockedBy) fail(`Structured image blocked by robots.txt (${blockedBy}): ${image.url}`);
    if (image.width === undefined || image.height === undefined) continue;
    if (path.endsWith(".png")) {
      const bytes = await Deno.readFile(path);
      if (bytes.length < 24 || ![137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)) {
        fail(`Invalid structured PNG: ${image.url}`);
      }
      const dimensions = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (dimensions.getUint32(16) !== image.width || dimensions.getUint32(20) !== image.height) {
        fail(`Incorrect PNG dimensions: ${image.url}`);
      }
    } else if (path.endsWith(".svg")) {
      const svg = await Deno.readTextFile(path);
      const svgTag = svg.match(/<svg\b[^>]*>/i)?.[0];
      const properties = attrs(svgTag ?? "");
      const viewBox = properties.get("viewbox")?.trim().split(/[\s,]+/).map(Number);
      const length = (value: string | undefined) =>
        value && /^(?:\d+(?:\.\d*)?|\.\d+)(?:px)?$/i.test(value) ? parseFloat(value) : undefined;
      const width = length(properties.get("width")) ?? viewBox?.[2];
      const height = length(properties.get("height")) ?? viewBox?.[3];
      if (!viewBox || viewBox.length !== 4 || viewBox.some((value) => !Number.isFinite(value)) ||
          width === undefined || height === undefined ||
          Math.abs(width - image.width) > 1 || Math.abs(height - image.height) > 1) {
        fail(`Incorrect SVG dimensions: ${image.url}`);
      }
    } else {
      fail(`Unsupported structured image format: ${image.url}`);
    }
  }
}

const blog = await Deno.readTextFile(`${root}/blog.html`);
const blogEntries = [...blog.matchAll(/<article\b[^>]*\bclass="[^"]*\bblog-post\b[^"]*"[^>]*>[\s\S]*?<\/article>/gi)]
  .map((match) => match[0]).join("");
const blogLinks = new Set(tags(blogEntries, "a").map((tag) => tag.get("href"))
  .filter((href): href is string => Boolean(href)).map((href) => new URL(href, `${origin}/blog.html`).href));
for (const topic of topics) {
  if (!sitemapUrls.has(topic.share.url) ||
      (topic.editorial.blog_status !== "excluded" && !blogLinks.has(topic.share.url))) {
    fail(`Undiscoverable Atlas topic: ${topic.id}`);
  }
  if (topic.editorial.blog_status === "excluded" && blogLinks.has(topic.share.url)) {
    fail(`Excluded Atlas topic in blog: ${topic.id}`);
  }
}
if (!sitemapUrls.has(directoryUrl)) fail("Missing Atlas topic directory in sitemap");
const directory = await Deno.readTextFile(`${root}/atlas-topics.html`);
const directoryContent = directory.match(/<!-- atlas-topics:start -->([\s\S]*?)<!-- atlas-topics:end -->/)?.[1];
if (!directoryContent) fail("Missing Atlas topic directory");
const directoryLinks = tags(directoryContent!, "a").map((tag) => tag.get("href"))
  .filter((href): href is string => Boolean(href)).map((href) => new URL(href, directoryUrl).href);
for (const topic of topics) {
  if (directoryLinks.filter((url) => url === topic.share.url).length !== 1) fail(`Invalid directory link: ${topic.id}`);
}
if (!directoryLinked) fail("Missing Atlas directory link from an indexed page");
for (const path of ["sharable-pages.html", "demo.html", "fr/demo.html", "de/demo.html", "assets/atlas-reader.html"]) {
  const html = await Deno.readTextFile(`${root}/${path}`);
  const robots = tags(html.split(/<\/head>/i)[0], "meta")
    .filter((tag) => tag.get("name") === "robots").map((tag) => tag.get("content")?.toLowerCase().split(/\s*,\s*/));
  if (robots.length !== 1 || !robots[0]?.includes("noindex") || !robots[0]?.includes("follow") || robots[0]?.includes("nofollow")) {
    fail(`Missing noindex,follow: ${path}`);
  }
}
if (/^\s*Disallow:\s*\/sharable-pages\.html\s*$/im.test(await Deno.readTextFile(`${root}/robots.txt`))) {
  fail("Sharing utility is blocked by robots.txt");
}
console.log(`SEO validation: ${urls.length} pages, ${topics.length} Atlas topics, ${images.size} social images.`);
