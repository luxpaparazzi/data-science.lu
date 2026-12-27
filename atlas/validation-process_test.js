import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runMonitored } from "./validation-process.js";

function capture() {
  const stream = new PassThrough();
  let text = "";
  stream.on("data", (chunk) => { text += chunk; });
  return { stream, text: () => text };
}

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
