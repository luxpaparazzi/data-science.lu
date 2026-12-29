import assert from "node:assert/strict";
import { realpathSync } from "node:fs";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import {
  createPreviewServer, ensurePreviewServer, PREVIEW_HEALTH_PATH,
} from "./preview-server.mjs";

const servers = new Set();
const directories = new Set();

afterEach(async () => {
  await Promise.all([...servers].map((server) => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  })));
  servers.clear();
  await Promise.all([...directories].map((directory) => rm(directory, { recursive: true, force: true })));
  directories.clear();
});

async function makeSite() {
  const root = await mkdtemp(join(tmpdir(), "data-science-preview-"));
  directories.add(root);
  await mkdir(join(root, "data-atlas", "python-overview"), { recursive: true });
  await writeFile(join(root, "index.html"), "<h1>Homepage</h1>");
  await writeFile(join(root, "data-atlas", "python-overview", "index.html"), "<h1>Python</h1>");
  await writeFile(join(root, "module.mjs"), "export const value = 42;");
  await writeFile(join(root, "engine.wasm"), Buffer.from([0, 97, 115, 109]));
  return root;
}

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  servers.add(server);
  return server.address().port;
}

test("static preview serves current files, correct MIME types, and disables caching", async () => {
  const root = await makeSite();
  const server = createPreviewServer({ root, port: 0 });
  const port = await listen(server);
  const origin = `http://127.0.0.1:${port}`;

  const homepage = await fetch(`${origin}/`);
  assert.equal(homepage.status, 200);
  assert.equal(await homepage.text(), "<h1>Homepage</h1>");
  assert.match(homepage.headers.get("cache-control"), /no-store/);
  assert.match(homepage.headers.get("content-type"), /^text\/html/);

  const module = await fetch(`${origin}/module.mjs`);
  assert.equal(module.status, 200);
  assert.match(module.headers.get("content-type"), /^application\/javascript/);
  assert.match(module.headers.get("cache-control"), /no-store/);
  assert.equal(await module.text(), "export const value = 42;");

  const wasm = await fetch(`${origin}/engine.wasm`);
  assert.equal(wasm.status, 200);
  assert.equal(wasm.headers.get("content-type"), "application/wasm");
  assert.deepEqual(Buffer.from(await wasm.arrayBuffer()), Buffer.from([0, 97, 115, 109]));

  await writeFile(join(root, "index.html"), "<h1>Updated</h1>");
  assert.equal(await (await fetch(`${origin}/`)).text(), "<h1>Updated</h1>");

  const health = await fetch(`${origin}${PREVIEW_HEALTH_PATH}`).then((response) => response.json());
  assert.equal(health.name, "data-science-lu-static-preview");
  assert.equal(health.root, realpathSync(root));
  assert.equal(health.port, port);
});

test("ensure reuses only a matching static preview", async () => {
  const root = await makeSite();
  const server = createPreviewServer({ root, port: 0 });
  const port = await listen(server);
  let launches = 0;

  const result = await ensurePreviewServer({
    root,
    port,
    launchServer: async () => { launches++; },
    log: () => {},
  });

  assert.equal(result.started, false);
  assert.equal(launches, 0);
});

test("ensure starts a static preview when the port is free", async () => {
  const root = await makeSite();
  const reservation = createServer();
  const port = await listen(reservation);
  await new Promise((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
  servers.delete(reservation);

  let server;
  const result = await ensurePreviewServer({
    root,
    port,
    launchServer: async () => {
      server = createPreviewServer({ root, port });
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
      });
      servers.add(server);
    },
    log: () => {},
  });

  assert.equal(result.started, true);
  assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status, 200);
});

test("ensure identifies a different port occupant and never terminates it", async () => {
  const root = await makeSite();
  const unrelated = createServer((_request, response) => {
    response.writeHead(200, { "Content-Type": "text/plain" });
    response.end("unrelated");
  });
  const port = await listen(unrelated);
  let launches = 0;
  let identifications = 0;

  await assert.rejects(ensurePreviewServer({
    root,
    port,
    launchServer: async () => { launches++; },
    identifyOwner: async () => {
      identifications++;
      return "PID 1234 (unrelated-server)";
    },
    log: () => {},
  }), /PID 1234 \(unrelated-server\).*No process was terminated/);

  assert.equal(identifications, 1);
  assert.equal(launches, 0);
  assert.equal(await (await fetch(`http://127.0.0.1:${port}/`)).text(), "unrelated");
});
