(() => {
  const result = document.getElementById("result");
  const tools = document.getElementById("rightTools");
  const label = document.getElementById("renderLabel");
  if (!result || !tools || !label || tools.querySelector(".population-live-controls")) return;
  const controls = document.createElement("div");
  controls.className = "population-live-controls";
  const open = document.createElement("button");
  open.type = "button";
  open.textContent = "Open live notebook";
  const saved = document.createElement("button");
  saved.type = "button";
  saved.textContent = "Saved view";
  const notebook = location.pathname.includes("/ds/") ? "ds/analyse.ipynb" : "analyse.ipynb";
  const download = document.createElement("a");
  download.href = "/jupyterlite/files/" + notebook;
  download.download = notebook.startsWith("ds/") ? "DS-ML-original.ipynb" : "BI-original.ipynb";
  download.textContent = "Download original";
  download.title = "Save an untouched notebook. Keep it beside the original inputs.";
  const fresh = document.createElement("button");
  fresh.type = "button";
  fresh.textContent = "Open original copy ↗";
  fresh.title = "Open a fresh workspace in a new tab. Your current notebook stays open.";
  fresh.hidden = true;
  fresh.addEventListener("click", () => {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const key = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
    const url = new URL("/jupyterlite/notebooks/index.html", location.origin);
    url.searchParams.set("path", notebook);
    url.searchParams.set("atlasCopy", key);
    window.open(url.href, "_blank", "noopener,noreferrer");
  });
  let checked = false;
  async function checkRecovery() {
    if (checked) return;
    checked = true;
    try {
      const entry = await fetch("/jupyterlite/notebooks/index.html", { cache: "no-cache" });
      if (!entry.ok || !(await entry.text()).includes("../atlas-config-v232.js")) {
        throw new Error("Notebook recovery configuration is unavailable");
      }
      const script = await fetch("/jupyterlite/atlas-config-v232.js", { cache: "no-cache" });
      if (!script.ok || !(await script.text()).includes("config.contentsStorageName = name")) {
        throw new Error("Notebook recovery script is unavailable");
      }
      fresh.hidden = false;
    } catch (error) {
      checked = false;
      console.error("Could not enable the original notebook copy", error);
    }
  }
  controls.append(open, saved, fresh, download);
  const styles = document.createElement("link");
  styles.rel = "stylesheet";
  styles.href = "/assets/population-live-copy.css";
  document.head.append(styles);
  tools.append(controls);
  const work = document.getElementById("work");
  let live;

  function showLive(active) {
    if (active) checkRecovery();
    if (active && !live) {
      live = document.createElement("iframe");
      live.id = "population-live-notebook";
      live.title = "Live Luxembourg Population notebook";
      live.src = `/jupyterlite/notebooks/index.html?path=${encodeURIComponent(notebook)}`;
      result.after(live);
    }
    result.hidden = active;
    if (live) live.hidden = !active;
    work.dataset.session = active ? "live" : "saved";
    document.body.classList.toggle("population-live-active", active);
    open.setAttribute("aria-pressed", String(active));
    saved.setAttribute("aria-pressed", String(!active));
    label.textContent = active ? "Notebook · live" : "Notebook · saved outputs";
  }
  open.addEventListener("click", () => showLive(true));
  saved.addEventListener("click", () => showLive(false));
  function changeMode() {
    const analyse = location.hash === "#analyse";
    controls.hidden = !analyse;
    if (!analyse) {
      result.hidden = false;
      if (live) live.hidden = true;
      document.body.classList.remove("population-live-active");
    } else {
      showLive(new URLSearchParams(location.search).get("session") === "live");
    }
  }
  window.addEventListener("hashchange", changeMode);
  changeMode();
})();
