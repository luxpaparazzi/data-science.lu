import { spawn, spawnSync } from "node:child_process";
import { createReadStream, realpathSync } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { connect } from "node:net";
import { dirname, extname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const PREVIEW_HOST = "127.0.0.1";
export const PREVIEW_PORT = 18765;
export const PREVIEW_HEALTH_PATH = "/__data-science-lu-preview-health";
const SERVER_NAME = "data-science-lu-static-preview";
const SERVER_VERSION = 1;
const REPOSITORY_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_SITE_ROOT = resolve(REPOSITORY_ROOT, "_site");
const SCRIPT_PATH = fileURLToPath(import.meta.url);

const MIME_TYPES = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "application/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".mjs", "application/javascript; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".wasm", "application/wasm"],
  [".xml", "application/xml; charset=utf-8"],
  [".bin", "application/octet-stream"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".gif", "image/gif"],
  [".webp", "image/webp"],
  [".woff", "font/woff"],
  [".woff2", "font/woff2"],
  [".ttf", "font/ttf"],
  [".ico", "image/x-icon"],
]);

function noCacheHeaders() {
  return {
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Pragma": "no-cache",
    "Expires": "0",
    "X-Content-Type-Options": "nosniff",
  };
}

function normalizedPath(value) {
  const path = process.platform === "win32" && value.startsWith("\\\\?\\")
    ? value.slice(4)
    : value;
  const resolved = resolve(path);
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

function insideRoot(root, target) {
  const path = relative(normalizedPath(root), normalizedPath(target));
  return path === "" || (path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path));
}

function errorResponse(response, status, message) {
  const body = `${message}\n`;
  response.writeHead(status, {
    ...noCacheHeaders(),
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  response.end(body);
}

async function serveRequest(request, response, root, host, configuredPort) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    errorResponse(response, 405, "Method not allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", `http://${host}`).pathname);
  } catch {
    errorResponse(response, 400, "Invalid request path");
    return;
  }

  if (pathname === PREVIEW_HEALTH_PATH) {
    const address = response.socket.address();
    const body = JSON.stringify({
      name: SERVER_NAME,
      version: SERVER_VERSION,
      host,
      port: typeof address === "object" && address ? address.port : configuredPort,
      root,
      pid: process.pid,
    });
    response.writeHead(200, {
      ...noCacheHeaders(),
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(body),
    });
    response.end(body);
    return;
  }

  let target = resolve(root, `.${pathname}`);
  if (!insideRoot(root, target)) {
    console.warn(`[preview] Refused ${target}; outside site root ${root}`);
    errorResponse(response, 403, "Forbidden");
    return;
  }

  try {
    const info = await stat(target);
    if (info.isDirectory()) target = resolve(target, "index.html");
    target = realpathSync(target);
    if (!insideRoot(root, target)) {
      console.warn(`[preview] Refused ${target}; outside site root ${root}`);
      errorResponse(response, 403, "Forbidden");
      return;
    }
    const fileInfo = await stat(target);
    if (!fileInfo.isFile()) {
      errorResponse(response, 404, "Not found");
      return;
    }

    response.writeHead(200, {
      ...noCacheHeaders(),
      "Content-Type": MIME_TYPES.get(extname(target).toLowerCase()) ?? "application/octet-stream",
      "Content-Length": fileInfo.size,
    });
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    const stream = createReadStream(target);
    stream.on("error", (error) => {
      console.error(`[preview] Could not read ${target}: ${error.message}`);
      response.destroy(error);
    });
    stream.pipe(response);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      errorResponse(response, 404, "Not found");
      return;
    }
    if (error.code === "EACCES" || error.code === "EPERM") {
      errorResponse(response, 403, "Forbidden");
      return;
    }
    throw error;
  }
}

export function createPreviewServer({
  root = DEFAULT_SITE_ROOT,
  host = PREVIEW_HOST,
  port = PREVIEW_PORT,
} = {}) {
  const siteRoot = realpathSync(root);
  const server = createServer((request, response) => {
    void serveRequest(request, response, siteRoot, host, port).catch((error) => {
      console.error(`[preview] Request failed: ${error.stack ?? error.message}`);
      if (!response.headersSent) errorResponse(response, 500, "Preview server error");
      else response.destroy(error);
    });
  });
  return server;
}

async function readHealth(fetchImpl, host, port) {
  try {
    const response = await fetchImpl(`http://${host}:${port}${PREVIEW_HEALTH_PATH}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(1000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return { reachable: true, payload: null };
    }
    try {
      return { reachable: true, payload: await response.json() };
    } catch {
      await response.body?.cancel();
      return { reachable: true, payload: null };
    }
  } catch {
    return { reachable: false, payload: null };
  }
}

function samePath(left, right) {
  return normalizedPath(left) === normalizedPath(right);
}

function isExpectedServer(payload, root, host, port) {
  return payload?.name === SERVER_NAME &&
    payload.version === SERVER_VERSION &&
    payload.host === host &&
    payload.port === port &&
    typeof payload.root === "string" &&
    samePath(payload.root, root);
}

function portIsOccupied(host, port) {
  return new Promise((resolveResult, reject) => {
    const socket = connect({ host, port });
    let settled = false;
    const finish = (occupied, error) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (error) reject(error);
      else resolveResult(occupied);
    };
    socket.setTimeout(800);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(true));
    socket.once("error", (error) => {
      if (error.code === "ECONNREFUSED" || error.code === "EHOSTUNREACH") finish(false);
      else finish(false, error);
    });
  });
}

function identifyPortOwner(port) {
  if (process.platform === "win32") {
    const script = [
      `$port = ${Number(port)}`,
      "$connections = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue",
      "$owners = foreach ($connection in $connections) {",
      "  $process = Get-CimInstance Win32_Process -Filter \"ProcessId = $($connection.OwningProcess)\" -ErrorAction SilentlyContinue",
      "  [PSCustomObject]@{ PID = $connection.OwningProcess; Name = $process.Name; CommandLine = $process.CommandLine }",
      "}",
      "$owners | ConvertTo-Json -Compress",
    ].join("; ");
    const result = spawnSync("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-Command", script,
    ], { encoding: "utf8", timeout: 5000 });
    if (result.error) return `process lookup failed: ${result.error.message}`;
    if (result.status !== 0) return `process lookup failed: ${result.stderr.trim() || `exit ${result.status}`}`;
    try {
      const parsed = JSON.parse(result.stdout.trim() || "[]");
      const owners = (Array.isArray(parsed) ? parsed : [parsed]).map((item) =>
        `PID ${item.PID} (${item.Name || "unknown process"})${item.CommandLine ? `: ${item.CommandLine}` : ""}`);
      return owners.join("; ") || "no listening process details returned by Windows";
    } catch {
      return result.stdout.trim() || "Windows returned no process details";
    }
  }

  const ss = spawnSync("ss", ["-ltnp", `sport = :${Number(port)}`], {
    encoding: "utf8",
    timeout: 5000,
  });
  if (!ss.error && ss.status === 0) {
    const pids = [...new Set([...ss.stdout.matchAll(/pid=(\d+)/g)].map((match) => match[1]))];
    const owners = pids.map((pid) => {
      const process = spawnSync("ps", ["-p", pid, "-o", "args="], {
        encoding: "utf8",
        timeout: 5000,
      });
      return `PID ${pid}${process.stdout.trim() ? `: ${process.stdout.trim()}` : ""}`;
    });
    if (owners.length) return owners.join("; ");
  }

  const lsof = spawnSync("lsof", ["-nP", `-iTCP:${Number(port)}`, "-sTCP:LISTEN"], {
    encoding: "utf8",
    timeout: 5000,
  });
  if (!lsof.error && lsof.status === 0) {
    const lines = lsof.stdout.trim().split(/\r?\n/).slice(1);
    if (lines.length) return lines.join("; ");
  }
  return "the port is listening, but the available OS tools returned no process details";
}

async function launchDetachedServer() {
  const child = spawn(process.execPath, [SCRIPT_PATH, "serve"], {
    cwd: REPOSITORY_ROOT,
    detached: true,
    stdio: "ignore",
  });
  await new Promise((resolveSpawn, rejectSpawn) => {
    child.once("error", rejectSpawn);
    child.once("spawn", () => {
      child.removeListener("error", rejectSpawn);
      child.unref();
      resolveSpawn();
    });
  });
}

function ownerDescription(owner) {
  return typeof owner === "string" ? owner : JSON.stringify(owner);
}

export async function ensurePreviewServer({
  root = DEFAULT_SITE_ROOT,
  host = PREVIEW_HOST,
  port = PREVIEW_PORT,
  fetchImpl = fetch,
  launchServer = launchDetachedServer,
  identifyOwner = identifyPortOwner,
  timeoutMs = 15000,
  intervalMs = 250,
  log = console.log,
} = {}) {
  const siteRoot = realpathSync(root);
  const siteInfo = await stat(siteRoot);
  if (!siteInfo.isDirectory()) throw new Error(`Preview root is not a directory: ${siteRoot}`);

  const current = await readHealth(fetchImpl, host, port);
  if (isExpectedServer(current.payload, siteRoot, host, port)) {
    log(`Reusing static preview at http://${host}:${port}/ (${siteRoot})`);
    return { started: false, root: siteRoot, host, port };
  }

  if (current.reachable || await portIsOccupied(host, port)) {
    const owner = await identifyOwner(port);
    throw new Error(
      `Port ${port} on ${host} is occupied by a server that is not the expected static preview: ` +
      `${ownerDescription(owner)}. No process was terminated.`,
    );
  }

  await launchServer();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const health = await readHealth(fetchImpl, host, port);
    if (isExpectedServer(health.payload, siteRoot, host, port)) {
      log(`Started static preview at http://${host}:${port}/ (${siteRoot})`);
      return { started: true, root: siteRoot, host, port };
    }
    if (health.reachable || await portIsOccupied(host, port)) {
      const owner = await identifyOwner(port);
      throw new Error(
        `Port ${port} on ${host} became occupied by a server that is not the expected static preview: ` +
        `${ownerDescription(owner)}. No process was terminated.`,
      );
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, intervalMs));
  }
  throw new Error(`Static preview did not become ready at http://${host}:${port}/ within ${timeoutMs}ms`);
}

async function serve() {
  const server = createPreviewServer();
  server.on("error", (error) => {
    console.error(`[preview] Could not listen on ${PREVIEW_HOST}:${PREVIEW_PORT}: ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(PREVIEW_PORT, PREVIEW_HOST, () => {
    console.log(`[preview] Serving ${DEFAULT_SITE_ROOT} at http://${PREVIEW_HOST}:${PREVIEW_PORT}/`);
  });
}

async function main() {
  const [command] = process.argv.slice(2);
  if (command === "serve") {
    await serve();
    return;
  }
  if (command === "ensure") {
    await ensurePreviewServer();
    return;
  }
  throw new Error("Usage: node atlas/preview-server.mjs <ensure|serve>");
}

if (process.argv[1] && samePath(resolve(process.argv[1]), SCRIPT_PATH)) {
  main().catch((error) => {
    console.error(`[preview] ${error.stack ?? error.message}`);
    process.exitCode = 1;
  });
}
