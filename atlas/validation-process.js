import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

async function terminateTree(child) {
  if (!child.pid) return;
  if (process.platform !== "win32") {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
    return;
  }
  await new Promise((resolve, reject) => {
    const killer = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
      windowsHide: true, stdio: "ignore", timeout: 15000,
    });
    killer.once("error", reject);
    killer.once("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`taskkill failed for process ${child.pid} (${code})`));
    });
  });
}

// Prefixes each complete line so output from concurrently running steps stays attributable.
function linePrefixer(prefix, destination) {
  let pending = "";
  return {
    write(chunk) {
      const lines = (pending + chunk.toString()).split(/\r?\n/);
      pending = lines.pop();
      for (const line of lines) destination.write(`${prefix}${line}\n`);
    },
    flush() {
      if (pending) destination.write(`${prefix}${pending}\n`);
      pending = "";
    },
  };
}

export async function runMonitored({ name, command, args, timeoutMs, progressMs, stallMs, env, prefixOutput = false },
  { stdout = process.stdout, stderr = process.stderr } = {}) {
  const start = Date.now();
  let lastOutput = start;
  let lastLine = "(no output)";
  let timedOut = false;
  let termination;
  let terminationError;
  const quartoOnWindows = process.platform === "win32" && command === "quarto";
  const executable = quartoOnWindows ? (process.env.ComSpec || "cmd.exe") : command;
  const arguments_ = quartoOnWindows ? ["/d", "/c", command, ...args] : args;
  const child = spawn(executable, arguments_, {
    detached: process.platform !== "win32",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: env ? { ...process.env, ...env } : process.env,
  });
  stderr.write(`[${name}] started (PID ${child.pid}, timeout ${timeoutMs / 1000}s)\n`);
  const outputs = [[child.stdout, stdout], [child.stderr, stderr]].map(([stream, destination]) => {
    const output = prefixOutput ? linePrefixer(`[${name}] `, destination) : { write: (chunk) => destination.write(chunk), flush() {} };
    stream.on("data", (chunk) => {
      lastOutput = Date.now();
      const text = chunk.toString().trim();
      if (text) lastLine = text.split(/\r?\n/).at(-1).slice(-300);
      output.write(chunk);
    });
    return output;
  });
  const elapsed = () => Math.floor((Date.now() - start) / 1000);
  const heartbeat = setInterval(() => {
    const idle = Math.floor((Date.now() - lastOutput) / 1000);
    const stalled = Date.now() - lastOutput >= stallMs ? `; no output for ${idle}s; last output: ${lastLine}` : "";
    stderr.write(`[${name}] running ${elapsed()}s${stalled}\n`);
  }, progressMs);
  const timeout = setTimeout(() => {
    timedOut = true;
    stderr.write(`[${name}] timed out after ${elapsed()}s; last output: ${lastLine}. Terminating process tree ${child.pid}.\n`);
    termination = terminateTree(child).catch((error) => {
      terminationError = error;
      if (child.exitCode === null) child.kill("SIGKILL");
      child.stdout.destroy();
      child.stderr.destroy();
    });
  }, timeoutMs);
  const result = await new Promise((resolve) => {
    child.once("error", (error) => resolve({ code: 127, error }));
    child.once("close", (code, signal) => resolve({ code, signal }));
  });
  clearInterval(heartbeat);
  clearTimeout(timeout);
  for (const output of outputs) output.flush();
  if (termination) await termination;
  if (terminationError) {
    stderr.write(`[${name}] could not terminate its process tree: ${terminationError.message}\n`);
    return 1;
  }
  if (result.error) stderr.write(`[${name}] could not start: ${result.error.message}\n`);
  const code = timedOut ? 124 : result.code ?? 1;
  stderr.write(`[${name}] finished in ${elapsed()}s (${timedOut ? "timeout" : `exit ${code}`})\n`);
  return code;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const options = JSON.parse(process.argv[2]);
  process.exitCode = await runMonitored(options);
}
