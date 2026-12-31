const el = (tag, cls = "", text = "") => {
  const x = document.createElement(tag);
  if (cls) x.className = cls;
  if (text) x.textContent = text;
  return x;
};
const option = (title) => {
  const d = el("details", "exerciseOption");
  d.append(el("summary", "", title));
  return d;
};
function table(d) {
  const t = el("table", "clinicData");
  t.append(el("caption", "", d.title));
  for (const [j, row] of [d.columns, ...d.rows].entries()) {
    const tr = t.insertRow();
    row.forEach((v, k) => {
      const a = el(!j || !k ? "th" : "td", "", "" + v);
      if (!j || !k) a.scope = j ? "row" : "col";
      tr.append(a);
    });
  }
  return t;
}
function clinic(d) {
  const frame = el("div", "clinicCheck"),
    answer = el("output"),
    grid = table({ ...d, title: "January–May · clinic totals" });
  frame.append(el("b", "", d.title), el("br"));
  const actions = ["Highlight B", "Filter to B", "Reset"].map((l, i) => {
    const b = el("button", "", l);
    b.type = "button";
    b.addEventListener("click", () => refresh(i));
    frame.append(b);
    return b;
  });
  frame.append(grid, answer);
  answer.setAttribute("aria-live", "polite");
  function refresh(mode) {
    const keep = d.rows.filter((r) => mode !== 1 || r[0] === "B"),
      count = keep.reduce((n, r) => n + r[1], 0),
      minutes = keep.reduce((n, r) => n + r[2], 0);
    d.rows.forEach((r, i) => {
      const tr = grid.rows[i + 1];
      tr.hidden = !keep.includes(r);
      tr.classList.toggle("selected", mode !== 2 && r[0] === "B");
      tr.cells[0].textContent = r[0] + (mode !== 2 && r[0] === "B" ? " ✓" : "");
    });
    actions
      .slice(0, 2)
      .forEach((a, i) => a.setAttribute("aria-pressed", String(i === mode)));
    answer.textContent =
      ["B highlighted · all visits", "Only B", "All clinics"][mode] +
      " · " +
      count +
      " visits · " +
      (minutes / count).toFixed(1) +
      " min mean wait";
  }
  refresh(2);
  return frame;
}
export function mount(root, topic) {
  root.replaceChildren(clinic(topic.clinic_actions));
}
