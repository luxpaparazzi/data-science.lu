// Runs Deno tests with Quarto's bundled Deno so npm scripts need no quoted Windows path.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const candidates = [
  process.env.QUARTO_DENO,
  join(process.env.ProgramFiles ?? "C:\\Program Files", "Quarto", "bin", "tools", "x86_64", "deno.exe"),
  join(process.env.ProgramFiles ?? "C:\\Program Files", "Quarto", "bin", "tools", "deno.exe"),
].filter(Boolean);
const deno = candidates.find((path) => existsSync(path)) ?? "deno";

const result = spawnSync(
  deno,
  ["test", "--allow-read", "--allow-write", "--allow-run", "--allow-env", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
