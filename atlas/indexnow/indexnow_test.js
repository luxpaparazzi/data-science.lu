import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildManifest, buildEditorialManifest, changes, editorialChanges, ORIGIN, verifyMigrationBaseline } from "./manifest.js";
import { audit, movedDestinations, previousEditorialState, processChanges, run, submit } from "./submit.js";
import { acceptedFromLog, reportLastDeployment } from "./last-deployment.js";
import { CATALOGUE_PATH } from "../catalogue.js";

test("migration requires an exact, nonempty legacy deployment baseline", () => {
  const url = `${ORIGIN}/lesson/`;
  const stored = { version: 1, pages: { [url]: "a".repeat(64) } };
  assert.equal(verifyMigrationBaseline(stored, { version: 1, pages: { ...stored.pages } }), 1);
  for (const baseline of [
    null,
    { version: 1, pages: {} },
    { version: 2, pages: stored.pages },
    { version: 1, pages: { [url]: ["a".repeat(64)] } },
    { version: 1, pages: { [url]: "b".repeat(64) } },
    { version: 1, pages: { ...stored.pages, [`${ORIGIN}/extra/`]: "c".repeat(64) } },
  ]) {
    assert.throws(() => verifyMigrationBaseline(stored, baseline), /migration baseline|does not exactly match/);
  }
});

test("last deployment reports only accepted URLs, in submission order and with timestamps", () => {
  const log = [
    `2026-12-24T23:10:50Z MODIFIED ${ORIGIN}/z/`,
    `2026-12-24T23:10:50Z NEW ${ORIGIN}/a/`,
    "2026-12-24T23:10:51Z IndexNow accepted 1 URLs (HTTP 202; key validation pending)",
  ].join("\n");
  assert.deepEqual(acceptedFromLog(log), {
    noChanges: false,
    batches: [{ time: "2026-12-24T23:10:51Z", count: 1, status: 202, urls: [`${ORIGIN}/a/`] }],
  });
  assert.deepEqual(acceptedFromLog(log.split("\n").slice(0, 2).join("\n")).batches, []);
  assert.throws(() => acceptedFromLog("2026-12-24T23:10:51Z IndexNow accepted 1 URLs (HTTP 200)"),
    /Cannot match accepted/);
});

test("last deployment reports exact submitted batches without counting rejected or unattempted URLs", () => {
  const log = [
    `2026-12-24T23:10:50Z NEW ${ORIGIN}/not-submitted/`,
    `2026-12-24T23:10:51Z SUBMIT ${ORIGIN}/moved-destination/`,
    `2026-12-24T23:10:51Z SUBMIT ${ORIGIN}/old/`,
    "2026-12-24T23:10:52Z IndexNow accepted 2 URLs (HTTP 200)",
    `2026-12-24T23:10:53Z SUBMIT ${ORIGIN}/failed/`,
    "2026-12-24T23:10:54Z IndexNow failed: HTTP 400",
  ].join("\n");
  assert.deepEqual(acceptedFromLog(log), {
    noChanges: false,
    batches: [{
      time: "2026-12-24T23:10:52Z", count: 2, status: 200,
      urls: [`${ORIGIN}/moved-destination/`, `${ORIGIN}/old/`],
    }],
  });
  assert.throws(() => acceptedFromLog(log.replace("accepted 2 URLs", "accepted 1 URLs")),
    /Cannot match accepted IndexNow batch/);
});

test("submission logs round-trip exact accepted URLs", async (t) => {
  const lines = [];
  t.mock.method(console, "log", (line) => lines.push(`2026-12-24T23:10:50Z ${line}`));
  const urls = [`${ORIGIN}/moved-to/`, `${ORIGIN}/removed/`];
  await submit(urls, async () => new Response("", { status: 202 }));
  assert.deepEqual(acceptedFromLog(lines.join("\n")).batches, [{
    time: "2026-12-24T23:10:50Z", count: 2, status: 202, urls,
  }]);
});

test("last deployment reports missing log access without claiming a submission", async (t) => {
  const output = [];
  t.mock.method(console, "log", (...args) => output.push(args.join(" ")));
  const fetcher = async (url) => {
    if (url.includes("/workflows/")) return Response.json({ workflow_runs: [{
      id: 1, html_url: "https://github.com/example/run", run_started_at: "2026-12-24T23:00:00Z",
      status: "completed", conclusion: "success",
    }] });
    if (url.endsWith("/runs/1/jobs?per_page=100")) return Response.json({ jobs: [{
      id: 2, name: "indexnow", status: "completed", conclusion: "failure", completed_at: "2026-12-24T23:10:59Z",
    }] });
    return new Response("", { status: 403 });
  };
  await assert.rejects(reportLastDeployment(fetcher, ""), /Actions read access.*HTTP 403/);
  assert.ok(output.some((line) => line.includes("conclusion: failure")));
  assert.ok(output.every((line) => !line.includes("accepted")));
});

test("last deployment lists the confirmed URLs and acceptance time", async (t) => {
  const output = [];
  t.mock.method(console, "log", (...args) => output.push(args.join(" ")));
  const fetcher = async (url, options) => {
    assert.equal(options.headers.authorization, "Bearer test-token");
    if (url.includes("/workflows/")) return Response.json({ workflow_runs: [{
      id: 1, html_url: "https://github.com/example/run", run_started_at: "2026-12-24T23:00:00Z",
      status: "completed", conclusion: "success",
    }] });
    if (url.endsWith("/runs/1/jobs?per_page=100")) return Response.json({ jobs: [{
      id: 2, name: "indexnow", status: "completed", conclusion: "success", completed_at: "2026-12-24T23:11:00Z",
    }] });
    return new Response([
      `2026-12-24T23:10:50Z NEW ${ORIGIN}/lesson/`,
      "2026-12-24T23:10:51Z IndexNow accepted 1 URLs (HTTP 200)",
    ].join("\n"));
  };
  await reportLastDeployment(fetcher, "test-token");
  assert.ok(output.some((line) => line.includes("2026-12-24T23:10:51Z") && line.includes("HTTP 200")));
  assert.ok(output.some((line) => line.trim() === `${ORIGIN}/lesson/`));
});

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "indexnow-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  async function write(file, content) {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  async function page(name, body = "Original", description = "Description", extra = "", modified = null) {
    const url = `${ORIGIN}/${name}/`;
    const editorial = name.startsWith("data-atlas/") ?
      `<script type="application/ld+json">${JSON.stringify({
        "@graph": [{ "@type": ["LearningResource"], ...(modified ? { dateModified: modified } : {}) }],
      })}</script>${modified ? `<meta property="article:modified_time" content="${modified}">` : ""}` : "";
    await write(`${name}/index.html`, `<!doctype html><html><head><title>${name}</title>
      <link rel="canonical" href="${url}"><meta name="description" content="${description}">
      <meta name="generated-at" content="2026-01-01">${editorial}</head><body><main>${body}${extra}</main></body></html>`);
  }
  async function sitemap(names) {
    await write("sitemap.xml", `<urlset>${names.map((name) => `<url><loc>${ORIGIN}/${name}/</loc></url>`).join("")}</urlset>`);
  }
  return { root, write, page, sitemap };
}

test("editorial dates detect major updates without resubmitting cosmetic changes or date repairs", async (t) => {
  const f = await fixture(t);
  await f.page("data-atlas/alpha", "Before", "Description", "", "2026-12-20");
  await f.sitemap(["data-atlas/alpha"]);
  const before = await buildEditorialManifest(f.root);
  await f.page("data-atlas/alpha", "<div>Cosmetic change</div>", "New metadata", "", "2026-12-20");
  assert.deepEqual(editorialChanges(before, await buildEditorialManifest(f.root)).urls, []);
  await f.page("data-atlas/alpha", "Before", "Description", "", "2026-12-21");
  const updated = await buildEditorialManifest(f.root);
  assert.deepEqual(editorialChanges(before, updated).modified, [`${ORIGIN}/data-atlas/alpha/`]);
  await f.page("data-atlas/alpha", "Before", "Description", "", "2026-12-19");
  assert.deepEqual(editorialChanges(before, await buildEditorialManifest(f.root)).urls, []);
  assert.deepEqual(editorialChanges(updated, updated).urls, []);
});

test("Atlas editorial audits reject inconsistent or missing published metadata", async (t) => {
  const f = await fixture(t);
  await f.sitemap(["data-atlas/alpha"]);
  await f.page("data-atlas/alpha");
  assert.equal((await buildEditorialManifest(f.root)).pages[`${ORIGIN}/data-atlas/alpha/`], null);
  await f.write("data-atlas/alpha/index.html", `<html><head><link rel="canonical" href="${ORIGIN}/data-atlas/alpha/">
    <meta property="article:modified_time" content="2026-12-20">
    <script type="application/ld+json">{"@graph":[{"@type":["LearningResource"],"dateModified":"2026-12-21"}]}</script>
    </head><body><main>Topic</main></body></html>`);
  await assert.rejects(buildEditorialManifest(f.root), /Inconsistent Atlas editorial metadata/);
  await f.write("data-atlas/alpha/index.html", `<html><head><link rel="canonical" href="${ORIGIN}/data-atlas/alpha/">
    </head><body><main>Topic</main></body></html>`);
  await assert.rejects(buildEditorialManifest(f.root), /Missing or ambiguous Atlas editorial metadata/);
});

test("migration accepts only the verified prior state and rejects missing state", async () => {
  const manifest = { version: 2, pages: { [`${ORIGIN}/lesson/`]: null } };
  const baseline = { stateCommit: "known", marker: "42-1", sourceCommit: "a".repeat(40), manifest };
  assert.deepEqual(await previousEditorialState({ manifest: { version: 1 }, commit: "known" }, async () => baseline),
    { manifest: { ...manifest, migration: { marker: "42-1", commit: "a".repeat(40) } }, migrate: true });
  await assert.rejects(previousEditorialState({ manifest: { version: 1 }, commit: "different" }, async () => baseline),
    /state changed/);
  await assert.rejects(previousEditorialState({ manifest: null }, async () => baseline), /invalid IndexNow state/);
  assert.throws(() => editorialChanges({ version: 2, pages: {} }, manifest), /invalid IndexNow editorial state/);
  assert.throws(() => editorialChanges({ version: 2, pages: { [`${ORIGIN}/lesson/`]: "2026-02-31" } }, manifest),
    /invalid IndexNow editorial state/);
});

test("moves include both the retired URL and its existing destination", async (t) => {
  const f = await fixture(t);
  await f.page("old");
  await f.page("existing");
  await f.sitemap(["old", "existing"]);
  const before = await buildEditorialManifest(f.root);
  await f.sitemap(["existing"]);
  await f.write("old/index.html", `<html><head><link rel="canonical" href="${ORIGIN}/existing/">
    <script>location.replace("/existing/"+location.search+location.hash)</script>
    <noscript><meta http-equiv="refresh" content="0;url=/existing/"></noscript></head></html>`);
  const current = await buildEditorialManifest(f.root);
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "warn", () => {});
  const diff = await audit(f.root, before, current);
  assert.deepEqual(diff.urls, [`${ORIGIN}/existing/`, `${ORIGIN}/old/`]);
  await f.write("old/index.html", '<html><head><meta http-equiv="refresh" content="0;url=/missing/"></head></html>');
  await assert.rejects(movedDestinations(f.root, diff.deleted, current), /Unverified moved-page destination/);
});

test("a retired index.html alias resolves to its published canonical page", async (t) => {
  const f = await fixture(t);
  const canonical = `${ORIGIN}/studies/`;
  const alias = `${canonical}index.html`;
  await f.page("studies", "Directory", "Published studies", '<script src="/site.js"></script>');
  const current = { version: 2, pages: { [canonical]: null } };
  assert.deepEqual(await movedDestinations(f.root, [alias], current), [canonical]);
  await f.write("studies/index.html", `<link rel="canonical" href="${ORIGIN}/other/"><script src="/site.js"></script>`);
  await assert.rejects(movedDestinations(f.root, [alias], current), /Unrecognized retired-page script/);
});

test("failed and unexpectedly large submissions do not advance state", async () => {
  const before = { version: 2, pages: { [`${ORIGIN}/lesson/`]: null } };
  const after = { version: 2, pages: { [`${ORIGIN}/lesson/`]: "2026-12-26" } };
  const events = [];
  const save = async () => events.push("save");
  await assert.rejects(processChanges(before, after, { urls: [`${ORIGIN}/lesson/`] },
    async () => { throw new Error("send failed"); }, save), /send failed/);
  assert.deepEqual(events, []);
  await assert.rejects(processChanges(before, after, { urls: Array(51).fill(`${ORIGIN}/lesson/`) },
    async () => events.push("send"), save), /exceeds 50/);
  assert.deepEqual(events, []);
  await processChanges(before, after, { urls: [`${ORIGIN}/lesson/`] }, async () => events.push("send"), save);
  assert.deepEqual(events, ["send", "save"]);
  events.length = 0;
  assert.deepEqual(await processChanges(after, after, { urls: [] }, async () => events.push("send"), save),
    { count: 0, advanced: false });
  assert.deepEqual(events, []);
});

test("deployment submits dated changes and saves only after IndexNow accepts them", async (t) => {
  const f = await fixture(t);
  await f.page("data-atlas/alpha", "Original", "Description", "", "2026-12-20");
  await f.sitemap(["data-atlas/alpha"]);
  await f.write("indexnow-deployment.txt", "42-1");
  const previous = await buildEditorialManifest(f.root);
  await f.page("data-atlas/alpha", "Original", "Description", "", "2026-12-21");
  const env = {
    GITHUB_ACTIONS: "true", GH_TOKEN: "test-token", GITHUB_REPOSITORY: "example/site",
    GITHUB_RUN_ID: "42", GITHUB_RUN_ATTEMPT: "1", GITHUB_SHA: "b".repeat(40),
  };
  const original = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  Object.assign(process.env, env);
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "warn", () => {});
  const events = [];
  let accepted = false;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const address = String(url);
    if (address.includes("/indexnow-deployment.txt")) return new Response("42-1");
    if (address.startsWith(ORIGIN) && address.endsWith(".txt")) {
      return new Response(new URL(address).pathname.slice(1, -4));
    }
    if (address.includes("/git/ref/heads/indexnow-state")) return Response.json({ object: { sha: "branch-commit" } });
    if (address.includes("/contents/manifest.json?ref=")) {
      return Response.json({ encoding: "base64", sha: "old-blob", content: Buffer.from(JSON.stringify(previous)).toString("base64") });
    }
    if (address === "https://api.indexnow.org/indexnow") {
      events.push(["send", JSON.parse(options.body).urlList]);
      return new Response("", { status: accepted ? 200 : 400 });
    }
    if (address.includes("/contents/manifest.json") && options.method === "PUT") {
      const body = JSON.parse(options.body);
      events.push(["save", body.sha, JSON.parse(Buffer.from(body.content, "base64").toString("utf8"))]);
      return Response.json({ content: { sha: "new-blob" } });
    }
    throw new Error(`Unexpected request: ${address}`);
  });
  await assert.rejects(run(f.root), /IndexNow HTTP 400/);
  assert.deepEqual(events, [["send", [`${ORIGIN}/data-atlas/alpha/`]]]);
  events.length = 0;
  accepted = true;
  await run(f.root);
  assert.equal(events[0][0], "send");
  assert.equal(events[1][0], "save");
  assert.equal(events[1][1], "old-blob");
  assert.equal(events[1][2].pages[`${ORIGIN}/data-atlas/alpha/`], "2026-12-21");
  assert.deepEqual(events[1][2].deployment, { marker: "42-1", commit: "b".repeat(40) });
});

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
  await f.page("demos/business_intelligence", '<iframe data-src="/assets/data_atlas/Demo-Luxembourg-Population/index.html"></iframe>');
  await f.write(`${demo}/data/rows.json`, '{"rows":[1]}');
  await f.write(`${demo}/present.js`, 'const label = "People";');
  await f.sitemap(["demos/business_intelligence"]);
  const original = await buildManifest(f.root);
  await f.write(`${demo}/present.js`, 'const label="People"; // formatting only');
  assert.equal(changes(original, await buildManifest(f.root)).urls.length, 0);
  await f.write(`${demo}/data/rows.json`, '{"rows":[2]}');
  const changed = await buildManifest(f.root);
  assert.deepEqual(changes(original, changed).modified, [`${ORIGIN}/demos/business_intelligence/`]);
  await f.write(`${demo}/present.js`, 'const label="Residents";');
  assert.deepEqual(changes(changed, await buildManifest(f.root)).modified, [`${ORIGIN}/demos/business_intelligence/`]);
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
  const catalogPath = CATALOGUE_PATH;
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

test("batches mocked requests, retries transient failures and accepts 200 and 202", async (t) => {
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "warn", () => {});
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
