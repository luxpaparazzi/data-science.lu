(() => {
  const result = document.getElementById("result");
  const tools = document.getElementById("rightTools");
  const label = document.getElementById("renderLabel");
  const controls = document.createElement("div");
  controls.className = "population-live-controls";
  const open = document.createElement("button");
  open.type = "button";
  open.textContent = "Open live notebook";
  const saved = document.createElement("button");
  saved.type = "button";
  saved.textContent = "Saved view";
  controls.append(open, saved);
  tools.append(controls);
  const work = document.getElementById("work");
  let live;

  function showLive(active) {
    if (active && !live) {
      live = document.createElement("iframe");
      live.id = "population-live-notebook";
      live.title = "Live Luxembourg Population notebook";
      const notebook = location.pathname.includes("/ds/") ? "ds/analyse.ipynb" : "analyse.ipynb";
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
