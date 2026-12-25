import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { buildManifest, changes, ORIGIN } from "./manifest.js";

const KEY = "e3607a8c4981429b12a5b79e01595424";
const BRANCH = "indexnow-state";
const STATE_FILE = "manifest.json";
const API = "https://api.indexnow.org/indexnow";
const RECONCILIATION = new URL("./reconciliation.json", import.meta.url);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const git = promisify(execFile);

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

async function github(method, route, body, allowNotFound = false) {
  const response = await request(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${route}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.GH_TOKEN}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      "x-github-api-version": "2022-11-28",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (allowNotFound && response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub ${method} ${route}: HTTP ${response.status}: ${(await response.text()).slice(0, 1000)}`);
  return response.json();
}

async function loadState() {
  const ref = await github("GET", `/git/ref/heads/${BRANCH}`, undefined, true);
  if (!ref) return { manifest: null };
  const file = await github("GET", `/contents/${STATE_FILE}?ref=${BRANCH}`);
  if (file.encoding !== "base64" || !file.sha || !file.content) throw new Error("Invalid stored IndexNow manifest response");
  return { manifest: JSON.parse(Buffer.from(file.content, "base64").toString("utf8")), sha: file.sha };
}

export async function createOrphanState(remote, content, token) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "indexnow-state-"));
  const env = { ...process.env, GIT_TERMINAL_PROMPT: "0" };
  if (token) {
    env.GIT_CONFIG_COUNT = "1";
    env.GIT_CONFIG_KEY_0 = "http.https://github.com/.extraheader";
    env.GIT_CONFIG_VALUE_0 = `AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`).toString("base64")}`;
  }
  const runGit = (...args) => git("git", args, { cwd: directory, env });
  try {
    await runGit("init", "--quiet", "--initial-branch=bootstrap");
    await runGit("switch", "--orphan", BRANCH);
    await writeFile(path.join(directory, STATE_FILE), content);
    await runGit("add", STATE_FILE);
    await runGit("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "-c", "commit.gpgsign=false",
      "commit", "--quiet", "-m", "Initialize IndexNow deployment manifest", "-m", "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>");
    await runGit("remote", "add", "origin", remote);
    await runGit("push", "origin", `HEAD:refs/heads/${BRANCH}`);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function saveState(manifest, sha, createState) {
  const raw = `${JSON.stringify({ version: manifest.version, pages: manifest.pages, reconciled_v234: true }, null, 2)}\n`;
  const content = Buffer.from(raw).toString("base64");
  if (sha) {
    await github("PUT", `/contents/${STATE_FILE}`, {
      message: "Update IndexNow deployment manifest\n\nCo-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>",
      branch: BRANCH, sha, content,
    });
    return;
  }
  await createState(`https://github.com/${process.env.GITHUB_REPOSITORY}.git`, raw, process.env.GH_TOKEN);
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

export async function run(site, createState = createOrphanState, compare = audit) {
  if (!process.env.GITHUB_ACTIONS || !process.env.GH_TOKEN || !process.env.GITHUB_REPOSITORY ||
      !process.env.GITHUB_RUN_ID || !process.env.GITHUB_RUN_ATTEMPT) {
    throw new Error("IndexNow submission must run in GitHub Actions with repository credentials");
  }
  const marker = (await readFile(`${site}/indexnow-deployment.txt`, "utf8")).trim();
  const markerParts = marker.match(/^([0-9]+)-([0-9]+)$/);
  if (!markerParts || markerParts[1] !== process.env.GITHUB_RUN_ID ||
      Number(markerParts[2]) < 1 || Number(markerParts[2]) > Number(process.env.GITHUB_RUN_ATTEMPT)) {
    throw new Error("Artifact deployment marker mismatch");
  }
  const current = await buildManifest(site);
  await waitForDeployment(marker);
  const previous = await loadState();
  const diff = await compare(previous.manifest, current);
  if (!diff.urls.length) {
    if (diff.reconciled.length || (previous.manifest && previous.manifest.reconciled_v234 !== true)) {
      await saveState(current, previous.sha, createState);
      console.log("Submitted: 0; reconciled manifest saved.");
    } else {
      console.log("Submitted: 0; manifest remains unchanged.");
    }
    return;
  }
  await submit(diff.urls);
  await saveState(current, previous.sha, createState);
  console.log(`Submitted: ${diff.urls.length}; manifest saved.`);
}

export async function audit(previous, current) {
  let pairs = {};
  if (previous?.reconciled_v234 !== true) {
    const reconciliation = JSON.parse(await readFile(RECONCILIATION, "utf8"));
    if (reconciliation.version !== 1 || !reconciliation.pages || typeof reconciliation.pages !== "object" ||
        Array.isArray(reconciliation.pages)) throw new Error("Invalid IndexNow reconciliation");
    for (const [url, pair] of Object.entries(reconciliation.pages)) {
      const parsed = new URL(url);
      if (parsed.origin !== ORIGIN || parsed.search || parsed.hash ||
          !pair || !/^[a-f0-9]{64}$/.test(pair.previous) || !/^[a-f0-9]{64}$/.test(pair.current) ||
          pair.previous === pair.current) throw new Error(`Invalid IndexNow reconciliation entry: ${url}`);
    }
    pairs = reconciliation.pages;
  }
  const diff = changes(previous, current, pairs);
  const unchanged = Object.keys(current.pages).length - diff.added.length - diff.modified.length - diff.reconciled.length;
  console.log(`New: ${diff.added.length}; modified: ${diff.modified.length}; deleted: ${diff.deleted.length}; unchanged: ${unchanged}; reconciled: ${diff.reconciled.length}; candidates: ${diff.urls.length}`);
  for (const url of diff.added) console.log(`NEW ${url}`);
  for (const url of diff.modified) console.log(`MODIFIED ${url}`);
  for (const url of diff.deleted) console.log(`DELETED ${url}`);
  return diff;
}

async function preview(site) {
  if (!process.env.GITHUB_ACTIONS || !process.env.GH_TOKEN || !process.env.GITHUB_REPOSITORY) {
    throw new Error("IndexNow preview requires GitHub Actions and repository credentials");
  }
  const current = await buildManifest(site);
  const previous = await loadState();
  await audit(previous.manifest, current);
}

export async function localPreview(site, readPrevious = async () => {
  const { stdout } = await git("git", ["show", "refs/remotes/origin/indexnow-state:manifest.json"], {
    maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(stdout);
}) {
  console.log("IndexNow local preview uses the cached origin/indexnow-state reference; it may be out of date.");
  const previous = await readPrevious();
  const current = await buildManifest(site);
  const raw = changes(previous, current);
  console.log(`Before reconciliation: new ${raw.added.length}; modified ${raw.modified.length}; deleted ${raw.deleted.length}.`);
  for (const url of raw.added) console.log(`NEW ${url}`);
  for (const url of raw.deleted) console.log(`DELETED ${url}`);
  return audit(previous, current);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const action = process.argv[2] === "--preview" ? preview(process.argv[3] ?? "") :
    process.argv[2] === "--local-preview" ? localPreview(process.argv[3] ?? "") : run(process.argv[2] ?? "");
  action.catch((error) => { console.error(`IndexNow failed: ${error.stack}`); process.exitCode = 1; });
}
