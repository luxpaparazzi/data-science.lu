const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function experiment(v) {
  const e = v.experiment;
  if (!e) return "";
  const select = (title, values, i) =>
    "<label>" +
    title +
    " <select>" +
    values
      .map(
        (s, j) =>
          "<option " +
          (i === j ? "selected" : "") +
          ">" +
          esc(String(s)) +
          "</option>",
      )
      .join("") +
    "</select></label> ";
  return (
    '<div class="experiment" data-lab="' +
    v.id +
    '" style="background:#edf6f7;padding:16px;margin-block:16px"><h3>' +
    esc(e.title) +
    "</h3>" +
    (e.kind === "density"
      ? select("Radius ε", e.radii, 1) + select("Minimum samples", e.minimum, 1)
      : e.kind === "tree"
        ? '<label>Cut height <input type="range" min="0" max="6" step=".1" value="3"></label>'
        : select("Projection", Object.keys(e.views), 0) +
          select(
            "Flower number",
            Array.from({ length: 150 }, (_, i) => i + 1),
            74,
          )) +
    '<div aria-live="polite"></div></div>'
  );
}
function drawLab(el, topic) {
  const e = topic.experiment,
    [a, b] = el.querySelectorAll("select,input"),
    colors = ["#03766a", "#a44216", "#5541ae"],
    dot = (x, y, c, r = 5, f = c) =>
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" stroke="' +
      c +
      '" stroke-width="2" fill="' +
      f +
      '"/>',
    label = (x, y, t) =>
      '<text x="' +
      x +
      '" y="' +
      y +
      '" font-size="18" text-anchor="middle" fill="#153953">' +
      t +
      "</text>";
  let art = "",
    note = "",
    h = 260;
  if (e.kind === "density") {
    h = 96;
    const [ids, cores] =
      e.runs[a.selectedIndex * e.minimum.length + b.selectedIndex];
    e.points.forEach((p, i) => {
      const x = 28 + 36 * p,
        c = colors[ids[i]] || "#78828d";
      art +=
        dot(x, 32, c, 10, ids[i] < 0 || cores.includes(i) ? c : "white") +
        label(x, 75, p);
    });
    note =
      new Set(ids.filter((i) => i >= 0)).size +
      " clusters · " +
      ids.filter((i) => i < 0).length +
      " noise points. Filled colours mark core points, rings mark border points and grey marks noise. Each point counts itself.";
  } else if (e.kind === "tree") {
    const cut = +a.value,
      y = (t) => 220 - 32 * t;
    art =
      '<path d="M75 220V188H215V220 M385 220V156H525V220 M145 188V60H455V156" fill="none" stroke="#146061" stroke-width="4"/><path d="M44 ' +
      y(cut) +
      'H565" stroke="#ab461a" stroke-dasharray="7 4" stroke-width="3"/>';
    [75, 215, 385, 525].forEach(
      (x, i) => (art += label(x, 245, "ABCD"[i] + " (" + e.positions[i] + ")")),
    );
    e.heights.forEach((t) => (art += label(23, y(t) + 5, t)));
    note =
      "Cut at " +
      cut.toFixed(1) +
      " · " +
      (4 - e.heights.filter((t) => t <= cut).length) +
      " groups. Include merges at or below the line. " +
      (cut < 1
        ? "A, B, C, D"
        : cut < 2
          ? "AB, C, D"
          : cut < 5
            ? "AB, CD"
            : "ABCD");
  } else {
    const data = e.views[a.value],
      scale = [0, 1].map((i) => {
        const values = data.map((p) => p[i]),
          min = Math.min(...values);
        return (x) => (x - min) / (Math.max(...values) - min);
      });
    const unit = Math.min(
      ...[0, 1].map((i) => {
        const v = data.map((p) => p[i]);
        return (i ? 195 : 560) / (Math.max(...v) - Math.min(...v));
      }),
    );
    const center = [0, 1].map((i) => {
      const v = data.map((p) => p[i]);
      return (Math.max(...v) + Math.min(...v)) / 2;
    });
    data.forEach(
      ([x, y], i) =>
        (art += dot(
          300 + (x - center[0]) * unit,
          108 - (y - center[1]) * unit,
          colors[Math.floor(i / 50)],
          3,
        )),
    );
    e.species.forEach(
      (s, i) =>
        (art +=
          dot(56 + i * 190, 240, colors[i]) + label(123 + i * 190, 246, s)),
    );
    const ix = b.selectedIndex,
      [sx, sy] = data[ix];
    const near = data
      .map(([x, y], i) => [i, (x - sx) ** 2 + (y - sy) ** 2])
      .filter(([i]) => i !== ix)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3);
    for (const i of [ix, ...near.map((pair) => pair[0])]) {
      const [x, y] = data[i];
      art += dot(
        300 + (x - center[0]) * unit,
        108 - (y - center[1]) * unit,
        i === ix ? "#10293b" : "#9b410b",
        i === ix ? 9 : 6,
        "none",
      );
    }
    note =
      "Flower " +
      (ix + 1) +
      " (dark ring). Closest in this view (orange rings): " +
      near.map((pair) => pair[0] + 1).join(", ") +
      ". Precomputed Iris projections. Colour shows species after fitting. Compare local neighbours across settings. Gaps between islands in t-SNE and UMAP can be misleading.";
  }
  el.querySelector("div").innerHTML =
    '<svg style="width:100%;max-width:760px;display:block;margin:auto" viewBox="0 0 600 ' +
    h +
    '" role="img" aria-label="' +
    esc(note) +
    '">' +
    art +
    "</svg>" +
    esc(note);
}

export function mount(root, topic) {
  root.innerHTML = experiment(topic);
  const panel = root.querySelector(".experiment");
  const update = () => drawLab(panel, topic);
  panel.addEventListener("input", update);
  update();
  return () => panel.removeEventListener("input", update);
}
