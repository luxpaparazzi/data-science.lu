import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runMonitored } from "./validation-process.js";
import {
  isTransientPreviewFailure, retryPreviewConnection, TransientPreviewError, waitForPreview,
} from "./preview-validation.js";

function capture() {
  const stream = new PassThrough();
  let text = "";
  stream.on("data", (chunk) => { text += chunk; });
  return { stream, text: () => text };
}

test("preview readiness waits for both routes and reports an unavailable preview", async () => {
  const calls = [], messages = [];
  await waitForPreview("http://127.0.0.1:18765", {
    timeoutMs: 200, intervalMs: 1, log: (message) => messages.push(message),
    fetchImpl: async (url) => {
      calls.push(url);
      return new Response(null, { status: calls.length === 1 ? 503 : 200 });
    },
  });
  assert.deepEqual(calls, [
    "http://127.0.0.1:18765/", "http://127.0.0.1:18765/",
    "http://127.0.0.1:18765/data-atlas/python-overview/",
  ]);
  assert.match(messages[0], /HTTP 503/);
  await assert.rejects(waitForPreview("http://127.0.0.1:18765", {
    timeoutMs: 20, intervalMs: 1, log: () => {},
    fetchImpl: async () => { throw new Error("connection refused"); },
  }), (error) => /not ready/.test(error.message) && error.cause.message === "connection refused");
});

test("browser retry is limited to one local connection failure, not functional errors", async () => {
  const failure = {
    origin: "http://127.0.0.1:18765", error: new Error("timed out"),
    requests: [{ url: "http://127.0.0.1:18765/assets/population-demo.js", error: "net::ERR_CONNECTION_FAILED" }],
    pageErrors: [], consoleErrors: ["Failed to load resource: net::ERR_CONNECTION_FAILED"],
  };
  assert.equal(isTransientPreviewFailure(failure), true);
  assert.equal(isTransientPreviewFailure({ ...failure, error: new assert.AssertionError({ message: "wrong result" }) }), false);
  assert.equal(isTransientPreviewFailure({
    ...failure,
    error: new assert.AssertionError({ message: "expected output, got Python runtime failed: worker could not start" }),
  }), true);
  assert.equal(isTransientPreviewFailure({ ...failure, pageErrors: ["JavaScript error"] }), false);
  assert.equal(isTransientPreviewFailure({ ...failure, requests: [{ url: "https://example.com/a.js", error: "net::ERR_CONNECTION_FAILED" }] }), false);
  assert.equal(isTransientPreviewFailure({ ...failure, requests: [{ ...failure.requests[0], error: "net::ERR_ABORTED" }] }), false);

  let attempts = 0;
  const messages = [];
  assert.equal(await retryPreviewConnection(async () => {
    attempts++;
    if (attempts === 1) throw new TransientPreviewError("script connection failed");
    return "passed";
  }, (message) => messages.push(message)), "passed");
  assert.equal(attempts, 2);
  assert.match(messages[0], /script connection failed/);
  attempts = 0;
  await assert.rejects(retryPreviewConnection(async () => {
    attempts++;
    throw new TransientPreviewError("still unavailable");
  }, () => {}), /still unavailable/);
  assert.equal(attempts, 2);
  attempts = 0;
  await assert.rejects(retryPreviewConnection(async () => {
    attempts++;
    assert.fail("functional assertion");
  }, () => {}), /functional assertion/);
  assert.equal(attempts, 1);
});

test("monitor streams output and reports the exit code", async () => {
  const stdout = capture(), stderr = capture();
  const code = await runMonitored({
    name: "version", command: process.execPath, args: ["--version"],
    timeoutMs: 5000, progressMs: 1000, stallMs: 2000,
  }, { stdout: stdout.stream, stderr: stderr.stream });
  assert.equal(code, 0);
  assert.match(stdout.text(), /^v\d/);
  assert.match(stderr.text(), /started.*PID/);
  assert.match(stderr.text(), /finished.*exit 0/);
});

test("monitor reports a missing command", async () => {
  const stdout = capture(), stderr = capture();
  const code = await runMonitored({
    name: "missing", command: join(tmpdir(), "atlas-command-that-does-not-exist"), args: [],
    timeoutMs: 5000, progressMs: 1000, stallMs: 2000,
  }, { stdout: stdout.stream, stderr: stderr.stream });
  assert.equal(code, 127);
  assert.match(stderr.text(), /could not start/);
});

test("monitor reports a stall and terminates the child process tree on timeout", async () => {
  const directory = await mkdtemp(join(tmpdir(), "atlas-validation-"));
  const marker = join(directory, "survived.txt");
  const unrelatedMarker = join(directory, "unrelated.txt");
  const stdout = capture(), stderr = capture();
  const fixture = fileURLToPath(new URL("./test-fixtures/validation-process-child.js", import.meta.url));
  const unrelated = spawn(process.execPath, [fixture, "child", unrelatedMarker], { stdio: "ignore" });
  try {
    const code = await runMonitored({
      name: "stalled fixture", command: process.execPath,
      args: [fixture, marker],
      timeoutMs: 700, progressMs: 100, stallMs: 200,
    }, { stdout: stdout.stream, stderr: stderr.stream });
    assert.equal(code, 124);
    assert.match(stdout.text(), /child started/);
    assert.match(stderr.text(), /no output for/);
    assert.match(stderr.text(), /timed out.*Terminating process tree/);
    await new Promise((resolve) => setTimeout(resolve, 1800));
    await assert.rejects(readFile(marker), { code: "ENOENT" });
    assert.equal(await readFile(unrelatedMarker, "utf8"), "child survived");
  } finally {
    if (unrelated.exitCode === null) unrelated.kill();
    await rm(directory, { recursive: true, force: true });
  }
});
