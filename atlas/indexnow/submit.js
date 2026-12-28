import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "parse5";
import { buildEditorialManifest, editorialChanges, ORIGIN } from "./manifest.js";

const KEY = "e3607a8c4981429b12a5b79e01595424";
const BRANCH = "indexnow-state";
const API = "https://api.indexnow.org/indexnow";
const MAX_URLS = 50;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function request(url, options = {}, fetcher = fetch, wait = sleep) {
  for (let attempt = 0; attempt < 5; attempt++) {
    let response;
    try { response = await fetcher(url, { ...options, signal: AbortSignal.timeout(30000) }); }
    catch (error) {
      if (attempt === 4) throw error;
      console.warn(`Network error; retrying (${attempt + 1}/4): ${error.message}`);
      await wait(1000 * 2 ** attempt);
      continue;
    }
    if ((response.status === 429 || response.status >= 500) && attempt < 4) {
      console.warn(`HTTP ${response.status}; retrying (${attempt + 1}/4)`);
      await wait(1000 * 2 ** attempt);
      continue;
    }
    return response;
  }
  throw new Error("Request retries exhausted");
}

export async function submit(urls, fetcher = fetch, wait = sleep) {
  for (let start = 0; start < urls.length; start += 10000) {
    const urlList = urls.slice(start, start + 10000);
    for (const url of urlList) console.log(`SUBMIT ${url}`);
    const response = await request(API, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: "www.data-science.lu", key: KEY, keyLocation: `${ORIGIN}/${KEY}.txt`, urlList }),
    }, fetcher, wait);
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow HTTP ${response.status}: ${(await response.text()).slice(0, 1000)}`);
    }
    console.log(`IndexNow accepted ${urlList.length} URLs (HTTP ${response.status}${response.status === 202 ? "; key validation pending" : ""})`);
  }
}

async function github(method, route, body) {
  const response = await request(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY || "luxpaparazzi/data-science.lu"}${route}`, {
    method,
    headers: {
      ...(process.env.GH_TOKEN ? { authorization: `Bearer ${process.env.GH_TOKEN}` } : {}),
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      "x-github-api-version": "2022-11-28",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw new Error(`GitHub ${method} ${route}: HTTP ${response.status}: ${(await response.text()).slice(0, 1000)}`);
  return response.json();
}

async function loadState() {
  const ref = await github("GET", `/git/ref/heads/${BRANCH}`);
  const commit = ref.object?.sha;
  if (!commit) throw new Error("Missing IndexNow state branch");
  const file = await github("GET", `/contents/manifest.json?ref=${commit}`);
  if (file.encoding !== "base64" || !file.sha || !file.content) throw new Error("Invalid stored IndexNow manifest response");
  return { manifest: JSON.parse(Buffer.from(file.content, "base64").toString("utf8")), sha: file.sha, commit };
}

async function saveState(manifest, sha) {
  const result = await github("PUT", "/contents/manifest.json", {
    message: "Update IndexNow deployment manifest\n\nCo-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>",
    branch: BRANCH, sha, content: Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`).toString("base64"),
  });
  if (!result.content?.sha) throw new Error("GitHub did not return the saved IndexNow state revision");
  return result.content.sha;
}

async function waitForDeployment(expected) {
  for (let attempt = 0; attempt < 18; attempt++) {
    const response = await request(`${ORIGIN}/indexnow-deployment.txt?run=${encodeURIComponent(expected)}`, {
      headers: { "cache-control": "no-cache" },
    });
    if (response.ok && (await response.text()).trim() === expected) {
      const key = await request(`${ORIGIN}/${KEY}.txt`, { headers: { "cache-control": "no-cache" } });
      if (key.ok && (await key.text()).trim() === KEY) return;
      console.log("Waiting for the public IndexNow key");
    }
    console.log(`Waiting for production deployment (${attempt + 1}/18)`);
    await sleep(10000);
  }
  throw new Error("The deployed build is not publicly visible; refusing to submit");
}

export async function previousEditorialState(state, readBaseline = async () =>
  JSON.parse(await readFile(new URL("./baseline-v1.json", import.meta.url), "utf8"))) {
  if (state.manifest?.version === 2) return { manifest: state.manifest, migrate: false };
  if (state.manifest?.version !== 1) throw new Error("Missing or invalid IndexNow state");
  const baseline = await readBaseline();
  if (state.commit !== baseline.stateCommit) throw new Error("IndexNow state changed since the verified migration baseline");
  if (!/^[0-9]+-[1-9][0-9]*$/.test(baseline.marker ?? "") ||
      !/^[a-f0-9]{40}$/.test(baseline.sourceCommit ?? "")) throw new Error("Invalid migration provenance");
  editorialChanges(baseline.manifest, baseline.manifest);
  return { manifest: { ...baseline.manifest, migration: { marker: baseline.marker, commit: baseline.sourceCommit } }, migrate: true };
}

export async function movedDestinations(site, deleted, current) {
  const targets = new Set();
  for (const url of deleted) {
    const pathname = new URL(url).pathname;
    const filename = path.resolve(site, `.${decodeURIComponent(pathname.endsWith("/") ? `${pathname}index.html` : pathname)}`);
    if (path.relative(path.resolve(site), filename).startsWith("..")) throw new Error(`Invalid retired URL: ${url}`);
    let html;
    try { html = await readFile(filename, "utf8"); }
    catch (error) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") continue;
      throw error;
    }
    const document = parse(html, { scriptingEnabled: false });
    const aliasTarget = pathname.endsWith("/index.html") ? new URL(".", url).href : null;
    if (aliasTarget && Object.hasOwn(current.pages, aliasTarget)) {
      const canonicals = [];
      let refresh = false;
      function inspectAlias(node) {
        const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
        if (node.tagName === "link" && attrs.rel?.toLowerCase() === "canonical") canonicals.push(new URL(attrs.href, url).href);
        if (node.tagName === "meta" && attrs["http-equiv"]?.toLowerCase() === "refresh") refresh = true;
        for (const child of node.childNodes ?? []) inspectAlias(child);
      }
      inspectAlias(document);
      // Both URLs resolve to the same index file; verify its published canonical.
      if (!refresh && canonicals.length === 1 && canonicals[0] === aliasTarget) {
        targets.add(aliasTarget);
        continue;
      }
    }
    const targetsFound = [];
    const canonicals = [];
    function inspect(node) {
      const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
      if (node.tagName === "link" && attrs.rel?.toLowerCase() === "canonical") canonicals.push(new URL(attrs.href, url).href);
      if (node.tagName === "meta" && attrs["http-equiv"]?.toLowerCase() === "refresh") {
        const match = (attrs.content ?? "").match(/^\s*\d+(?:\.\d+)?\s*;\s*url\s*=\s*['"]?([^'"]+)['"]?\s*$/i);
        if (!match) throw new Error(`Invalid redirect: ${url}`);
        targetsFound.push(new URL(match[1].trim(), url).href);
      }
      if (node.tagName === "script") {
        const script = (node.childNodes ?? []).map((child) => child.value ?? "").join("");
        const match = script.match(/^(?:\s*window\.)?\s*location\.replace\(\s*["']([^"'\\]+)["']\s*(?:\+\s*location\.search)?\s*(?:\+\s*location\.hash)?\s*\)\s*;?\s*$/);
        if (attrs.src || (script.trim() && !match)) throw new Error(`Unrecognized retired-page script: ${url}`);
        if (match) targetsFound.push(new URL(match[1], url).href);
      }
      for (const child of node.childNodes ?? []) inspect(child);
    }
    inspect(document);
    if (!targetsFound.length && canonicals.every((value) => value === url)) continue;
    if (!targetsFound.length || canonicals.length > 1 || new Set(targetsFound).size !== 1 ||
        (canonicals.length && canonicals[0] !== targetsFound[0]) || !Object.hasOwn(current.pages, targetsFound[0])) {
      throw new Error(`Unverified moved-page destination: ${url}`);
    }
    targets.add(targetsFound[0]);
  }
  return [...targets];
}

export async function audit(site, previous, current) {
  const diff = editorialChanges(previous, current);
  const targets = await movedDestinations(site, diff.deleted, current);
  diff.urls = [...new Set([...diff.urls, ...targets])].sort();
  console.log(`New: ${diff.added.length}; modified: ${diff.modified.length}; removed: ${diff.deleted.length}; total including move destinations: ${diff.urls.length}`);
  for (const url of diff.added) console.log(`NEW ${url}`);
  for (const url of diff.modified) console.log(`MODIFIED ${url}`);
  for (const url of diff.deleted) console.log(`DELETED ${url}`);
  for (const url of targets) console.log(`MOVE DESTINATION ${url}`);
  const undated = Object.entries(current.pages).filter(([url, date]) => date === null && !url.includes("/data-atlas/")).length;
  if (undated) console.warn(`${undated} non-Atlas pages have no update date; updates to them cannot be detected by date.`);
  return diff;
}

export async function localPreview(site, readState = loadState) {
  const state = await readState();
  const previous = await previousEditorialState(state);
  return audit(site, previous.manifest, await buildEditorialManifest(site));
}

export async function processChanges(previous, current, diff, send, save) {
  if (diff.urls.length > MAX_URLS) throw new Error(`IndexNow batch exceeds ${MAX_URLS} URLs; review before submitting`);
  if (diff.urls.length) await send(diff.urls);
  const before = Object.keys(previous.pages), after = Object.keys(current.pages);
  const advanced = before.length !== after.length || before.some((url) => !Object.hasOwn(current.pages, url) ||
    previous.pages[url] !== current.pages[url]);
  if (advanced) await save(current);
  return { count: diff.urls.length, advanced };
}

export async function run(site) {
  if (!process.env.GITHUB_ACTIONS || !process.env.GH_TOKEN || !process.env.GITHUB_REPOSITORY ||
      !process.env.GITHUB_RUN_ID || !process.env.GITHUB_RUN_ATTEMPT || !/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? "")) {
    throw new Error("IndexNow submission must run in GitHub Actions with repository credentials");
  }
  const marker = (await readFile(path.join(site, "indexnow-deployment.txt"), "utf8")).trim();
  const parts = marker.match(/^([0-9]+)-([1-9][0-9]*)$/);
  if (!parts || parts[1] !== process.env.GITHUB_RUN_ID || Number(parts[2]) > Number(process.env.GITHUB_RUN_ATTEMPT)) {
    throw new Error("Artifact deployment marker mismatch");
  }
  await waitForDeployment(marker);
  const state = await loadState();
  const previous = await previousEditorialState(state);
  const current = { ...await buildEditorialManifest(site), migration: previous.manifest.migration,
    deployment: { marker, commit: process.env.GITHUB_SHA } };
  const diff = await audit(site, previous.manifest, current);
  if (diff.urls.length > MAX_URLS) throw new Error(`IndexNow batch exceeds ${MAX_URLS} URLs; review before submitting`);
  let sha = state.sha;
  if (previous.migrate) {
    sha = await saveState(previous.manifest, sha);
    console.log("Migrated the verified baseline without submitting URLs.");
  }
  const result = await processChanges(previous.manifest, current, diff,
    async (urls) => { await waitForDeployment(marker); await submit(urls); },
    async (manifest) => { await waitForDeployment(marker); sha = await saveState(manifest, sha); });
  const message = result.count ? "manifest saved" :
    result.advanced || previous.migrate ? "reconciled manifest saved" : "manifest remains unchanged";
  console.log(`Submitted: ${result.count}; ${message}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const action = process.argv[2] === "--preview" || process.argv[2] === "--local-preview"
    ? localPreview(process.argv[3] ?? "") : run(process.argv[2] ?? "");
  action.catch((error) => { console.error(`IndexNow failed: ${error.stack}`); process.exitCode = 1; });
}
