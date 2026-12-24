import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { buildManifest, changes, ORIGIN } from "./manifest.js";
import { createOrphanState, submit, run } from "./submit.js";

const git = promisify(execFile);

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "indexnow-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  async function write(file, content) {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  async function page(name, body = "Original", description = "Description", extra = "") {
    const url = `${ORIGIN}/${name}/`;
    await write(`${name}/index.html`, `<!doctype html><html><head><title>${name}</title>
      <link rel="canonical" href="${url}"><meta name="description" content="${description}">
      <meta name="generated-at" content="2026-01-01"></head><body><main>${body}${extra}</main></body></html>`);
  }
  async function sitemap(names) {
    await write("sitemap.xml", `<urlset>${names.map((name) => `<url><loc>${ORIGIN}/${name}/</loc></url>`).join("")}</urlset>`);
  }
  return { root, write, page, sitemap };
}

test("detects new, edited, renamed and deleted canonical pages without resubmitting unchanged pages", async (t) => {
  const f = await fixture(t);
  await Promise.all(["unchanged", "modified", "old-name", "deleted"].map((name) => f.page(name)));
  await f.sitemap(["unchanged", "modified", "old-name", "deleted"]);
  const previous = await buildManifest(f.root);
  await f.page("modified", "Original", "A meaningful metadata edit");
  await f.page("new-name");
  await f.page("new");
  await f.sitemap(["unchanged", "modified", "new-name", "new"]);
  const current = await buildManifest(f.root);
  const diff = changes(previous, current);
  assert.deepEqual(diff.added.sort(), [`${ORIGIN}/new-name/`, `${ORIGIN}/new/`]);
  assert.deepEqual(diff.modified, [`${ORIGIN}/modified/`]);
  assert.deepEqual(diff.deleted.sort(), [`${ORIGIN}/deleted/`, `${ORIGIN}/old-name/`]);
  assert.equal(diff.urls.length, 5);
  assert.equal(changes(current, await buildManifest(f.root)).urls.length, 0);
  assert.equal(changes(null, current).added.length, 4);
});

test("reconciliation skips only exact approved fingerprint transitions", () => {
  const url = `${ORIGIN}/lesson/`, added = `${ORIGIN}/new/`;
  const previous = { version: 1, pages: { [url]: "a".repeat(64) } };
  const current = { version: 1, pages: { [url]: "b".repeat(64), [added]: "d".repeat(64) } };
  const reviewed = { [url]: { previous: "a".repeat(64), current: "b".repeat(64) } };
  const diff = changes(previous, current, reviewed);
  assert.deepEqual(diff.reconciled, [url]);
  assert.deepEqual(diff.urls, [added]);
  assert.throws(() => changes(previous, { ...current, pages: { [url]: "c".repeat(64) } }, reviewed),
    /reconciliation no longer matches/);
  assert.deepEqual(changes({ version: 1, pages: { [url]: "c".repeat(64) } }, current, reviewed).modified, [url]);
  assert.deepEqual(changes(current, current, reviewed).urls, []);
});

test("ignores cosmetic markup and generated timestamps, but detects related data and infographic changes", async (t) => {
  const f = await fixture(t);
  await f.write("sample_data/rows.json", '{"value":1,"generated_at":"yesterday"}');
  await f.write("images/chart.svg", '<svg xmlns="http://www.w3.org/2000/svg"><metadata>yesterday</metadata><style>path { fill: blue; }</style><title>One</title><path d="M1 2"/></svg>');
  await f.page("lesson", '<p>Evidence</p><a href="/sample_data/rows.json">Data</a><img src="/images/chart.svg" alt="chart">');
  await f.sitemap(["lesson"]);
  const first = await buildManifest(f.root);
  await f.write("sample_data/rows.json", '{"generated_at":"today","value":1}');
  await f.write("images/chart.svg", '<svg xmlns="http://www.w3.org/2000/svg">\n<metadata>today</metadata><style>path { fill: blue; }</style><title>One</title> <path d="M1 2" /></svg>');
  await f.page("lesson", '<div class="new"><p>Evidence</p></div><a href="/sample_data/rows.json">Data</a><img src="/images/chart.svg" alt="chart">');
  assert.equal(changes(first, await buildManifest(f.root)).urls.length, 0);
  await f.write("sample_data/rows.json", '{"value":2}');
  const data = await buildManifest(f.root);
  assert.deepEqual(changes(first, data).modified, [`${ORIGIN}/lesson/`]);
  await f.write("images/chart.svg", '<svg><title>Two</title><path d="M1 2"/></svg>');
  assert.deepEqual(changes(data, await buildManifest(f.root)).modified, [`${ORIGIN}/lesson/`]);
});

test("tracks demo data and its own scripts without treating source formatting as a change", async (t) => {
  const f = await fixture(t);
  const demo = "assets/data_atlas/Demo-Luxembourg-Population";
  await f.page("demos/luxembourg-population", '<iframe data-src="/assets/data_atlas/Demo-Luxembourg-Population/index.html"></iframe>');
  await f.write(`${demo}/data/rows.json`, '{"rows":[1]}');
  await f.write(`${demo}/present.js`, 'const label = "People";');
  await f.sitemap(["demos/luxembourg-population"]);
  const original = await buildManifest(f.root);
  await f.write(`${demo}/present.js`, 'const label="People"; // formatting only');
  assert.equal(changes(original, await buildManifest(f.root)).urls.length, 0);
  await f.write(`${demo}/data/rows.json`, '{"rows":[2]}');
  const changed = await buildManifest(f.root);
  assert.deepEqual(changes(original, changed).modified, [`${ORIGIN}/demos/luxembourg-population/`]);
  await f.write(`${demo}/present.js`, 'const label="Residents";');
  assert.deepEqual(changes(changed, await buildManifest(f.root)).modified, [`${ORIGIN}/demos/luxembourg-population/`]);
});

test("tracks individual Atlas entries, both orientations and social images independently", async (t) => {
  const f = await fixture(t);
  const entry = (id) => ({
    id, share: {}, editorial: {}, path: `graphics/${id}.svg`,
    portrait: { path: `portrait/${id}.svg` },
    pinterest: { image_path: `png/${id}_pinterest.png` },
    data: `sample_data/${id}.sql`, script: `scripts/${id}.js`, demo: `demos/${id}.html`,
    examples: [{ code: `print("${id}")`, highlighted: "<span>old formatting</span>" }],
  });
  const catalog = { root_pages: [entry("alpha"), entry("beta")], chapters: [] };
  const catalogPath = "assets/data_atlas/infographics.json";
  await f.write(catalogPath, JSON.stringify(catalog));
  const generated = "assets/atlas-pages/data/alpha.json";
  await f.write(generated, JSON.stringify({ python: { figure: "random-image-one" }, sql: { rows: [1, 2] }, topic: { name: "alpha" } }));
  for (const id of ["alpha", "beta"]) {
    await f.page(`data-atlas/${id}`, `Lesson ${id}`);
    for (const file of [`graphics/${id}.svg`, `portrait/${id}.svg`]) {
      await f.write(`assets/data_atlas/${file}`, `<svg><title>${id}</title></svg>`);
    }
    await f.write(`assets/data_atlas/png/${id}_pinterest.png`, id);
    await f.write(`sample_data/${id}.sql`, "SELECT 1;");
    await f.write(`assets/data_atlas/scripts/${id}.js`, "const result = 1;");
    await f.write(`assets/data_atlas/demos/${id}.html`, "<html><body>Demo output</body></html>");
  }
  await f.sitemap(["data-atlas/alpha", "data-atlas/beta"]);
  const baseline = await buildManifest(f.root);
  catalog.root_pages[0].examples[0].highlighted = "<b>new formatting</b>";
  await f.write(catalogPath, JSON.stringify(catalog));
  await f.write(generated, JSON.stringify({ python: { figure: "random-image-two" }, sql: { rows: [2, 1] }, topic: { name: "alpha" } }));
  assert.equal(changes(baseline, await buildManifest(f.root)).urls.length, 0);
  catalog.root_pages[0].examples[0].code = 'print("changed")';
  await f.write(catalogPath, JSON.stringify(catalog));
  const edited = await buildManifest(f.root);
  assert.deepEqual(changes(baseline, edited).modified, [`${ORIGIN}/data-atlas/alpha/`]);
  await f.write("assets/data_atlas/portrait/alpha.svg", "<svg><title>Changed graphic</title></svg>");
  const graphic = await buildManifest(f.root);
  assert.deepEqual(changes(edited, graphic).modified, [`${ORIGIN}/data-atlas/alpha/`]);
  await f.write("assets/data_atlas/portrait/alpha.svg", '<svg><rect x="1" fill="blue"/></svg>');
  const shape = await buildManifest(f.root);
  await f.write("assets/data_atlas/portrait/alpha.svg", '<svg><rect x="2" fill="blue"/></svg>');
  assert.deepEqual(changes(shape, await buildManifest(f.root)).modified, [`${ORIGIN}/data-atlas/alpha/`]);
  await f.write("assets/data_atlas/png/alpha_pinterest.png", "new image");
  const withImage = await buildManifest(f.root);
  await f.write("assets/data_atlas/png/alpha_pinterest.png", "another image");
  assert.deepEqual(changes(withImage, await buildManifest(f.root)).modified, [`${ORIGIN}/data-atlas/alpha/`]);
  const withNewImage = await buildManifest(f.root);
  await f.write("sample_data/alpha.sql", "SELECT 2;");
  assert.deepEqual(changes(withNewImage, await buildManifest(f.root)).modified, [`${ORIGIN}/data-atlas/alpha/`]);
  const withNewData = await buildManifest(f.root);
  await f.write("assets/data_atlas/scripts/alpha.js", "const result = 2;");
  assert.deepEqual(changes(withNewData, await buildManifest(f.root)).modified, [`${ORIGIN}/data-atlas/alpha/`]);
  const withNewScript = await buildManifest(f.root);
  await f.write("assets/data_atlas/demos/alpha.html", "<html><body>Updated demo</body></html>");
  assert.deepEqual(changes(withNewScript, await buildManifest(f.root)).modified, [`${ORIGIN}/data-atlas/alpha/`]);
});

test("excludes Testing, its notebooks, utility pages and noindex pages", async (t) => {
  const f = await fixture(t);
  await f.page("lesson");
  await f.write("sitemap.xml", `<urlset>
    <url><loc>${ORIGIN}/lesson/</loc></url>
    <url><loc>${ORIGIN}/experiments.html</loc></url>
    <url><loc>${ORIGIN}/fr/Analysis/salary_evolution_notebook.html</loc></url>
    <url><loc>${ORIGIN}/de/Data%20preparations/european_wages_notebook.html</loc></url>
    <url><loc>${ORIGIN}/sharable-pages.html</loc></url>
    <url><loc>${ORIGIN}/assets/graphic.png</loc></url>
    <url><loc>${ORIGIN}/hidden/</loc></url></urlset>`);
  await f.write("hidden/index.html", `<html><head><link rel="canonical" href="${ORIGIN}/hidden/">
    <meta name="robots" content="noindex,follow"></head><body><main>Hidden</main></body></html>`);
  const current = await buildManifest(f.root);
  assert.deepEqual(Object.keys(current.pages), [`${ORIGIN}/lesson/`]);
  const previous = { version: 1, pages: { [`${ORIGIN}/hidden/`]: "0".repeat(64), [`${ORIGIN}/experiments.html`]: "1".repeat(64) } };
  assert.deepEqual(changes(previous, current).deleted, []);
});

test("creates an independent orphan branch containing only the manifest", async (t) => {
  const f = await fixture(t);
  const remote = path.join(f.root, "remote.git");
  await git("git", ["init", "--bare", "--quiet", remote]);
  await createOrphanState(remote, '{"version":1,"pages":{}}\n');
  const output = async (...args) => (await git("git", ["--git-dir", remote, ...args])).stdout.trim();
  assert.equal(await output("log", "-1", "--format=%P", "indexnow-state"), "");
  assert.equal(await output("ls-tree", "-r", "--name-only", "indexnow-state"), "manifest.json");
  const stateCommit = await output("rev-parse", "indexnow-state");
  const other = path.join(f.root, "main-work");
  await mkdir(other);
  await git("git", ["init", "--quiet"], { cwd: other });
  await git("git", ["switch", "--orphan", "main"], { cwd: other });
  await writeFile(path.join(other, "replacement.txt"), "Replacement main");
  await git("git", ["add", "replacement.txt"], { cwd: other });
  await git("git", ["-c", "user.name=Test", "-c", "user.email=test@example.test", "-c", "commit.gpgsign=false",
    "commit", "--quiet", "-m", "Replace main", "-m", "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"], { cwd: other });
  await git("git", ["push", remote, "HEAD:refs/heads/main"], { cwd: other });
  await rm(path.join(other, "replacement.txt"));
  await writeFile(path.join(other, "entirely-new.txt"), "New main content");
  await git("git", ["add", "-A"], { cwd: other });
  await git("git", ["-c", "user.name=Test", "-c", "user.email=test@example.test", "-c", "commit.gpgsign=false",
    "commit", "--quiet", "-m", "Replace all main contents", "-m", "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"], { cwd: other });
  await git("git", ["push", remote, "HEAD:refs/heads/main"], { cwd: other });
  assert.equal(await output("rev-parse", "indexnow-state"), stateCommit);
  assert.equal(await output("ls-tree", "-r", "--name-only", "indexnow-state"), "manifest.json");
});

test("rejects sitemap query strings, fragments and noncanonical pages", async (t) => {
  const f = await fixture(t);
  await f.page("lesson");
  for (const suffix of ["?utm_source=x", "#section"]) {
    await f.write("sitemap.xml", `<urlset><url><loc>${ORIGIN}/lesson/${suffix}</loc></url></urlset>`);
    await assert.rejects(buildManifest(f.root), /Invalid canonical sitemap URL/);
  }
  await f.sitemap(["wrong"]);
  await f.write("wrong/index.html", `<html><head><link rel="canonical" href="${ORIGIN}/lesson/"></head><body><main>Text</main></body></html>`);
  await assert.rejects(buildManifest(f.root), /Canonical mismatch/);
});

test("batches requests, retries transient failures and accepts 200 and 202", async () => {
  const requests = [], waits = [];
  let attempts = 0;
  const fetcher = async (_url, options) => {
    requests.push(JSON.parse(options.body));
    attempts++;
    return new Response("", { status: attempts === 1 ? 429 : attempts === 2 ? 503 : attempts === 3 ? 202 : 200 });
  };
  await submit(Array.from({ length: 10001 }, (_, i) => `${ORIGIN}/page-${i}/`), fetcher, async (ms) => waits.push(ms));
  assert.deepEqual(waits, [1000, 2000]);
  assert.equal(requests.length, 4);
  assert.equal(requests[2].urlList.length, 10000);
  assert.equal(requests[3].urlList.length, 1);
  assert.equal(requests[2].host, "www.data-science.lu");
  await assert.rejects(submit([`${ORIGIN}/`], async () => new Response("bad", { status: 400 })), /HTTP 400/);
});

test("persists only after successful submission and skips unchanged deployments", async (t) => {
  const f = await fixture(t);
  await f.page("lesson");
  await f.sitemap(["lesson"]);
  await f.write("indexnow-deployment.txt", "123-1");
  const previousEnv = { ...process.env };
  Object.assign(process.env, {
    GITHUB_ACTIONS: "true", GH_TOKEN: "test", GITHUB_REPOSITORY: "owner/repo",
    GITHUB_SHA: "abc", GITHUB_RUN_ID: "123", GITHUB_RUN_ATTEMPT: "1",
  });
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; process.env = previousEnv; });
  let saved, submitted = 0, fail = false, writes = 0;
  globalThis.fetch = async (input, options = {}) => {
    const url = String(input), method = options.method ?? "GET";
    if (url.startsWith(`${ORIGIN}/indexnow-deployment.txt`)) return new Response("123-1");
    if (url.startsWith(`${ORIGIN}/e3607a8c4981429b12a5b79e01595424.txt`)) return new Response("e3607a8c4981429b12a5b79e01595424");
    if (url === "https://api.indexnow.org/indexnow") {
      submitted++;
      return new Response("", { status: fail ? 400 : 200 });
    }
    if (url.endsWith("/git/ref/heads/indexnow-state")) return saved ? Response.json({ object: { sha: "state" } }) : new Response("", { status: 404 });
    if (url.includes("/contents/manifest.json?")) return Response.json({ sha: "blob", encoding: "base64", content: saved });
    if (url.endsWith("/contents/manifest.json") && method === "PUT") { writes++; return Response.json({}); }
    throw new Error(`Unexpected request: ${method} ${url}`);
  };
  const createState = async (_remote, content) => { saved = Buffer.from(content).toString("base64"); writes++; };
  await run(f.root, createState);
  assert.equal(submitted, 1);
  assert.equal(writes, 1);
  process.env.GITHUB_RUN_ATTEMPT = "2";
  await run(f.root, createState);
  assert.equal(submitted, 1);
  await f.page("lesson", "Changed");
  fail = true;
  await assert.rejects(run(f.root, createState), /IndexNow HTTP 400/);
  assert.equal(writes, 1);
});
