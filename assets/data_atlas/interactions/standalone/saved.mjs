export function showSaved(data) {
  const first = document.getElementById("firstView");
  const host = document.createElement("section");
  host.id = "saved-output";
  host.setAttribute("aria-label", "Saved SQL report");
  const title = document.createElement("p");
  title.textContent =
    "Saved report · Default filters. Start DuckDB to use the filters or recalculate.";
  host.append(title);
  const map = document.createElement("div"),
    dashboard = document.createElement("div");
  const ds = !!document.getElementById("ready");
  const a = map.attachShadow({ mode: "open" }),
    b = dashboard.attachShadow({ mode: "open" });
  a.innerHTML = data.map;
  b.innerHTML =
    "<style>" +
    data.css +
    '</style><div id="' +
    (ds ? "ready" : "report") +
    '">' +
    data.panel +
    "</div>";
  b.querySelector("#density-comparison")?.remove();
  host.append(map, dashboard);
  document.getElementById("engine").after(host);
  const note = a.querySelector("#engineNote");
  if (note) note.textContent = "Saved DuckDB result";
  // Keep live controls distinct from the inert snapshots.
  for (const root of [a, b]) {
    const ids = new Set([...root.querySelectorAll("[id]")].map((e) => e.id));
    for (const style of root.querySelectorAll("style"))
      style.textContent = style.textContent.replace(
        /#([a-zA-Z_][\w-]*)/g,
        (m, id) => (ids.has(id) ? "#saved-" + id : m),
      );
    for (const node of root.querySelectorAll("[id]"))
      node.id = "saved-" + node.id;
    for (const node of root.querySelectorAll(
      "[for],[aria-labelledby],[aria-describedby]",
    ))
      for (const key of ["for", "aria-labelledby", "aria-describedby"])
        if (node.hasAttribute(key))
          node.setAttribute(
            key,
            node
              .getAttribute(key)
              .split(" ")
              .map((id) => (ids.has(id) ? "saved-" + id : id))
              .join(" "),
          );
  }
  const sync = () => {
    if (first.hidden) host.remove();
  };
  new MutationObserver(sync).observe(first, {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  sync();
}
