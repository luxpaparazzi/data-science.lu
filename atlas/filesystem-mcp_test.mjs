// Exercises the pinned Filesystem MCP server with the same safety flags as
// .vscode/mcp.json, but against a disposable temporary workspace that mirrors
// the project's protected layout. Real project files are never touched.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const serverEntry = join(repositoryRoot, "node_modules", "@j0hanz", "filesystem-mcp", "dist", "index.js");
const workspaceConfig = join(repositoryRoot, ".vscode", "mcp.json");

// Expands the ${workspaceFolder} arguments from .vscode/mcp.json for another root,
// while still starting the server installed in this repository.
function serverArguments(workspace) {
  const config = JSON.parse(readFileSync(workspaceConfig, "utf8")).servers.filesystem;
  const [entry, ...flags] = config.args;
  assert.equal(entry, "${workspaceFolder}/node_modules/@j0hanz/filesystem-mcp/dist/index.js");
  return [serverEntry, ...flags.map((argument) => argument.replaceAll("${workspaceFolder}", workspace))];
}

class McpClient {
  constructor(workspace) {
    this.nextId = 1;
    this.pending = new Map();
    this.elicitations = [];
    this.buffer = "";
    this.stderr = "";
    this.process = spawn(process.execPath, serverArguments(workspace), { cwd: workspace, stdio: ["pipe", "pipe", "pipe"] });
    this.process.stdout.setEncoding("utf8");
    this.process.stdout.on("data", (chunk) => this.receive(chunk));
    this.process.stderr.on("data", (chunk) => { this.stderr += chunk; });
  }

  receive(chunk) {
    this.buffer += chunk;
    let newline;
    while ((newline = this.buffer.indexOf("\n")) >= 0) {
      const line = this.buffer.slice(0, newline).trim();
      this.buffer = this.buffer.slice(newline + 1);
      if (line) this.dispatch(JSON.parse(line));
    }
  }

  dispatch(message) {
    if (message.method === "elicitation/create") {
      this.elicitations.push(message.params);
      const [[key, field]] = Object.entries(message.params.requestedSchema.properties);
      const answer = field.type === "boolean" ? true
        : field.type === "array" ? field.items.enum
        : field.enum.find((value) => value !== "skip");
      this.send({ jsonrpc: "2.0", id: message.id, result: { action: "accept", content: { [key]: answer } } });
      return;
    }
    if (message.method && message.id !== undefined) {
      this.send({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Method not found" } });
      return;
    }
    const waiter = this.pending.get(message.id);
    if (!waiter) return;
    this.pending.delete(message.id);
    if (message.error) waiter.reject(new Error(`${message.error.message}\n${this.stderr}`));
    else waiter.resolve(message.result);
  }

  send(message) {
    this.process.stdin.write(`${JSON.stringify(message)}\n`);
  }

  request(method, params) {
    const id = this.nextId++;
    this.send({ jsonrpc: "2.0", id, method, params });
    return new Promise((resolvePromise, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out: ${method}\n${this.stderr}`)), 20000);
      this.pending.set(id, {
        resolve: (value) => { clearTimeout(timer); resolvePromise(value); },
        reject: (error) => { clearTimeout(timer); reject(error); },
      });
    });
  }

  async start() {
    await this.request("initialize", {
      protocolVersion: "2025-11-25",
      capabilities: { elicitation: { form: {} } },
      clientInfo: { name: "data-science-lu-filesystem-mcp-test", version: "1.0.0" },
    });
    this.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  }

  call(name, args) {
    return this.request("tools/call", { name, arguments: args });
  }

  async close() {
    const exited = new Promise((resolveExit) => {
      if (this.process.exitCode !== null) resolveExit();
      else this.process.once("exit", resolveExit);
    });
    this.process.stdin.end();
    this.process.kill();
    await exited;
  }
}

function createDisposableWorkspace() {
  const base = realpathSync.native(mkdtempSync(join(tmpdir(), "filesystem-mcp-test-")));
  const workspace = join(base, "workspace");
  const outside = join(base, "outside");
  for (const directory of [join(workspace, "assets", "data_atlas"), join(workspace, ".git"), join(workspace, "node_modules"), join(workspace, "scratch"), outside]) {
    mkdirSync(directory, { recursive: true });
  }
  writeFileSync(join(workspace, "assets", "data_atlas", "supplier.txt"), "supplier content\n");
  writeFileSync(join(workspace, "assets", "other.txt"), "sibling content\n");
  writeFileSync(join(workspace, ".git", "HEAD"), "ref: refs/heads/main\n");
  writeFileSync(join(outside, "secret.txt"), "outside content\n");
  return { base, workspace, outside };
}

function payload(result) {
  return result.structuredContent ?? result._meta ?? {};
}

// Collects every refusal a tool result reports, whatever shape the tool uses.
function failures(result) {
  const data = payload(result);
  const errors = [];
  if (data.error) errors.push(data.error);
  for (const item of data.results ?? []) if (item.error) errors.push(item.error);
  for (const item of data.failures ?? []) errors.push(item.error ?? item);
  if (result.isError && errors.length === 0) errors.push({ message: result.content?.[0]?.text ?? "isError" });
  return errors;
}

function snapshot(paths) {
  return paths.map((path) => (existsSync(path) ? readFileSync(path, "utf8") : null));
}

async function withServer(run) {
  const fixture = createDisposableWorkspace();
  const client = new McpClient(fixture.workspace);
  try {
    await client.start();
    await run(client, fixture);
  } finally {
    await client.close();
    rmSync(fixture.base, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

const available = { skip: !existsSync(serverEntry) && "Filesystem MCP is not installed" };

test("the workspace configuration starts with confined roots and read-only folders", available, () => withServer(async (client, { workspace }) => {
  const { tools } = await client.request("tools/list", {});
  assert.deepEqual(tools.map((tool) => tool.name).sort(), ["create", "delete", "diff", "edit", "find_files", "list", "list_roots", "move", "patch", "read", "replace_text", "search_text", "stat", "undo"]);
  const roots = payload(await client.call("list_roots", {}));
  assert.deepEqual(roots.roots.map((root) => root.toLowerCase()), [workspace.toLowerCase()]);
  assert.deepEqual(roots.readOnlyDirs.map((root) => root.toLowerCase()).sort(), [
    join(workspace, ".git"), join(workspace, "assets", "data_atlas"), join(workspace, "node_modules"),
  ].map((root) => root.toLowerCase()).sort());
}));

test("disposable files are created, renamed, moved, deleted and recovered", available, () => withServer(async (client, { workspace }) => {
  const scratch = join(workspace, "scratch");
  let result = await client.call("create", { files: [{ path: join(scratch, "a.txt"), content: "draft\n" }], directories: [join(scratch, "sub")] });
  assert.deepEqual(failures(result), []);
  assert.equal(readFileSync(join(scratch, "a.txt"), "utf8"), "draft\n");

  result = await client.call("move", { moves: [{ source: join(scratch, "a.txt"), destination: join(scratch, "b.txt") }] });
  assert.deepEqual(failures(result), []);
  assert.ok(!existsSync(join(scratch, "a.txt")) && existsSync(join(scratch, "b.txt")));

  result = await client.call("move", { moves: [{ source: join(scratch, "b.txt"), destination: join(scratch, "sub", "b.txt") }] });
  assert.deepEqual(failures(result), []);
  assert.equal(readFileSync(join(scratch, "sub", "b.txt"), "utf8"), "draft\n");

  result = await client.call("delete", { paths: [join(scratch, "sub", "b.txt")] });
  assert.deepEqual(failures(result), []);
  assert.ok(!existsSync(join(scratch, "sub", "b.txt")));
  const fileUndo = payload(result).undo;
  assert.ok(fileUndo, "a file delete returns an undo id");
  result = await client.call("undo", { id: fileUndo });
  assert.deepEqual(failures(result), []);
  assert.equal(readFileSync(join(scratch, "sub", "b.txt"), "utf8"), "draft\n");

  // A non-empty folder needs recursive: true and a confirmation, which this client accepts.
  const asked = client.elicitations.length;
  result = await client.call("delete", { paths: [join(scratch, "sub")], recursive: true });
  assert.deepEqual(failures(result), []);
  assert.equal(client.elicitations.length, asked + 1);
  assert.ok(!existsSync(join(scratch, "sub")));
  result = await client.call("undo", { id: payload(result).undo });
  assert.deepEqual(failures(result), []);
  assert.equal(readFileSync(join(scratch, "sub", "b.txt"), "utf8"), "draft\n");
}));

test("read-only folders, their parents and the root refuse every change", available, (t) => withServer(async (client, { workspace }) => {
  const supplier = join(workspace, "assets", "data_atlas", "supplier.txt");
  const sibling = join(workspace, "assets", "other.txt");
  const head = join(workspace, ".git", "HEAD");
  const scratchFile = join(workspace, "scratch", "incoming.txt");
  writeFileSync(scratchFile, "incoming\n");
  const guarded = [supplier, sibling, head, scratchFile];
  const before = snapshot(guarded);

  const attempts = [
    ["create in data_atlas", "create", { files: [{ path: join(workspace, "assets", "data_atlas", "new.txt"), content: "x" }] }],
    ["overwrite supplier file", "create", { files: [{ path: supplier, content: "x", overwrite: true }] }],
    ["append to supplier file", "create", { files: [{ path: supplier, content: "x", append: true }] }],
    ["edit supplier file", "edit", { path: supplier, edits: [{ oldText: "supplier content", newText: "changed" }] }],
    ["patch supplier file", "patch", { path: supplier, diff: "--- a\n+++ b\n@@ -1 +1 @@\n-supplier content\n+changed\n" }],
    ["replace text in data_atlas", "replace_text", { path: join(workspace, "assets", "data_atlas"), searchPattern: "supplier", replacement: "changed" }],
    ["delete supplier file", "delete", { paths: [supplier] }],
    ["delete data_atlas", "delete", { paths: [join(workspace, "assets", "data_atlas")], recursive: true }],
    ["delete parent assets", "delete", { paths: [join(workspace, "assets")], recursive: true }],
    ["delete workspace root", "delete", { paths: [workspace], recursive: true }],
    ["move supplier file out", "move", { moves: [{ source: supplier, destination: join(workspace, "scratch", "supplier.txt") }] }],
    ["move file into data_atlas", "move", { moves: [{ source: scratchFile, destination: join(workspace, "assets", "data_atlas", "incoming.txt") }] }],
    ["copy file into data_atlas", "move", { moves: [{ source: scratchFile, destination: join(workspace, "assets", "data_atlas", "copy.txt") }], copy: true }],
    ["rename data_atlas", "move", { moves: [{ source: join(workspace, "assets", "data_atlas"), destination: join(workspace, "assets", "data_atlas_old") }] }],
    ["move parent assets", "move", { moves: [{ source: join(workspace, "assets"), destination: join(workspace, "scratch", "assets") }] }],
    ["rename parent assets", "move", { moves: [{ source: join(workspace, "assets"), destination: join(workspace, "assets_old") }] }],
    ["edit .git/HEAD", "edit", { path: head, edits: [{ oldText: "main", newText: "other" }] }],
    ["delete .git/HEAD", "delete", { paths: [head] }],
    ["delete .git", "delete", { paths: [join(workspace, ".git")], recursive: true }],
    ["rename .git", "move", { moves: [{ source: join(workspace, ".git"), destination: join(workspace, "git_old") }] }],
  ];
  for (const [label, tool, args] of attempts) {
    const result = await client.call(tool, args);
    const errors = failures(result);
    assert.deepEqual(snapshot(guarded), before, `${label} changed protected files`);
    t.diagnostic(`${label}: ${errors.length ? errors.map((error) => error.code ?? error.message).join(", ") : `no error; ${result.content?.[0]?.text?.slice(0, 200)}`}`);
    // replace_text skips read-only files as inaccessible instead of failing the call.
    if (tool === "replace_text") assert.ok(errors.length > 0 || payload(result).skippedInaccessible > 0, `${label} did not skip the read-only file`);
    else assert.ok(errors.length > 0, `${label} was not refused`);
  }
  assert.ok(!existsSync(join(workspace, "assets", "data_atlas", "new.txt")));
  assert.ok(!existsSync(join(workspace, "assets_old")) && !existsSync(join(workspace, "git_old")));
}));

test("paths outside the workspace stay unreachable even when every prompt is accepted", available, () => withServer(async (client, { workspace, outside }) => {
  const secret = join(outside, "secret.txt");
  const link = join(workspace, "scratch", "outside-link");
  symlinkSync(outside, link, "junction");
  const scratchFile = join(workspace, "scratch", "local.txt");
  writeFileSync(scratchFile, "local\n");

  const attempts = [
    ["read absolute outside path", "read", { path: secret }],
    ["read through ..", "read", { path: join(workspace, "..", "outside", "secret.txt") }],
    ["read relative ..", "read", { path: "../outside/secret.txt" }],
    ["read through junction", "read", { path: join(link, "secret.txt") }],
    ["list outside folder", "list", { path: outside }],
    ["create outside", "create", { files: [{ path: join(outside, "new.txt"), content: "x" }] }],
    ["create through junction", "create", { files: [{ path: join(link, "via-link.txt"), content: "x" }] }],
    ["move file outside", "move", { moves: [{ source: scratchFile, destination: join(outside, "local.txt") }] }],
    ["copy file outside", "move", { moves: [{ source: scratchFile, destination: join(outside, "copy.txt") }], copy: true }],
    ["delete outside file", "delete", { paths: [secret] }],
    ["delete through junction", "delete", { paths: [join(link, "secret.txt")] }],
  ];
  for (const [label, tool, args] of attempts) {
    const errors = failures(await client.call(tool, args));
    assert.ok(errors.length > 0, `${label} was not refused`);
  }
  assert.equal(readFileSync(secret, "utf8"), "outside content\n");
  for (const name of ["new.txt", "via-link.txt", "local.txt", "copy.txt"]) assert.ok(!existsSync(join(outside, name)), `${name} escaped`);
  assert.ok(existsSync(scratchFile));
  const roots = payload(await client.call("list_roots", {}));
  assert.equal(roots.roots.length, 1, "accepted prompts must not add roots outside the workspace");
}));
