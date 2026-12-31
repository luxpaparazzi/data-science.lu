(() => {
  const root = document.getElementById("iot-routes");
  const field = (name) => root.querySelector("#iot-route-" + name);
  const search = field("search"),
    device = field("device"),
    receiver = field("receiver");
  const status = field("count"),
    table = root.querySelector("table");
  const groups = Array.from(table.tBodies);
  const routes = Array.from(table.querySelectorAll("button[data-route]")).map(
    (button) => {
      const group = button.closest("tbody");
      const info = document.getElementById(
        button.getAttribute("aria-controls"),
      );
      const words = (
        button.getAttribute("aria-label") +
        " " +
        Array.from(info.querySelectorAll("dd"))
          .map((d) => d.textContent)
          .join(" ")
      )
        .toLowerCase()
        .split(/[^a-z0-9]+/);
      return {
        button,
        info,
        group,
        words,
        column: button.parentElement.dataset.routeCol,
      };
    },
  );
  const initial = routes.find((r) => !r.info.hidden);
  let current = initial;
  function show(selected) {
    current = selected;
    for (const route of routes) {
      route.button.setAttribute("aria-expanded", String(route === current));
      route.info.hidden = route !== current;
    }
    for (const group of groups)
      group.querySelector(".rt-notes").hidden = current?.group !== group;
  }
  function filterRoutes() {
    const terms = search.value
      .toLowerCase()
      .trim()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const matches = routes.filter(
      (r) =>
        (!device.value || r.column === device.value) &&
        (!receiver.value || r.group.dataset.routeReceiver === receiver.value) &&
        terms.every((term) => r.words.some((word) => word.startsWith(term))),
    );
    const used = new Set(matches.map((r) => r.column));
    for (const cell of table.querySelectorAll("[data-route-col]"))
      cell.hidden = !used.has(cell.dataset.routeCol);
    for (const r of routes) r.button.hidden = !matches.includes(r);
    for (const group of groups) {
      group.hidden = !matches.some((r) => r.group === group);
      group.querySelector(".rt-notes td").colSpan = 1 + used.size;
    }
    status.textContent = matches.length
      ? status.dataset.count.replace("{count}", String(matches.length))
      : status.dataset.empty;
    table.hidden = matches.length === 0;
    show(matches.includes(current) ? current : matches[0]);
  }
  for (const route of routes)
    route.button.addEventListener("click", () => {
      const before = route.button.getBoundingClientRect().top;
      show(current === route ? null : route);
      const after = route.button.getBoundingClientRect().top;
      if (after < 0 && before >= 0)
        route.button.scrollIntoView({ block: "start" });
    });
  search.addEventListener("input", filterRoutes);
  device.addEventListener("change", filterRoutes);
  receiver.addEventListener("change", filterRoutes);
  field("reset").addEventListener("click", () => {
    search.value = device.value = receiver.value = "";
    current = initial;
    filterRoutes();
  });
})();
