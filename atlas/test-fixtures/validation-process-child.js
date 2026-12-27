import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";

if (process.argv[2] === "child") {
  setTimeout(() => writeFile(process.argv[3], "child survived"), 1600);
} else {
  spawn(process.execPath, [import.meta.filename, "child", process.argv[2]], { stdio: "ignore" });
  console.log("child started");
  setInterval(() => {}, 1000);
}
