import { save } from "./download.mjs";
export function generate(port, restart) {
  const n = Number(port);
  const valid =
    String(port).trim() !== "" &&
    Number.isInteger(n) &&
    n >= 1024 &&
    n <= 65535 &&
    ["no", "always", "unless-stopped", "on-failure"].includes(restart);
  const yaml = valid
    ? `services:
  report:
    build: .
    ports:
      - "127.0.0.1:${n}:8000"
    restart: "${restart}"`
    : "Invalid port";
  const commands = valid
    ? `docker compose -f compose.lab.yaml config
docker compose -f compose.lab.yaml up -d --build --wait
curl -fsS http://127.0.0.1:${n}/report.csv`
    : "";

  return { valid, yaml, commands };
}
export function mount() {
  const p = document.querySelector("#port"),
    r = document.querySelector("#rule"),
    y = document.querySelector("#yaml"),
    cmd = document.querySelector("#cmd"),
    g = document.querySelector("#generate");
  function update() {
    const { valid, yaml, commands } = generate(p.value, r.value);
    g.disabled = !valid;
    document.querySelector("#info").textContent = valid
      ? "Local URL · http://127.0.0.1:" + Number(p.value) + "/report.csv"
      : "Enter a whole number between 1024 and 65535.";
    y.textContent = yaml;
    cmd.textContent = commands;
  }
  document.querySelector('[data-action="0"]').onclick = init;
  function init() {
    p.value = "8080";
    r.selectedIndex = 0;
    update();
  }
  p.oninput = r.onchange = update;
  g.onclick = () => save("compose.lab.yaml", y.textContent + "\n");
  init();
}
