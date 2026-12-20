const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function experimentMarkup(topic) {
  const e = topic.experiment;
  if (!e) return "";
  const select = (title, values, selected) => `<label>${title} <select>${values.map((value, i) =>
    `<option${i === selected ? " selected" : ""}>${esc(value)}</option>`).join("")}</select></label>`;
  let controls;
  if (e.kind === "density") {
    controls = select("Radius ε", e.radii, 1) + select("Minimum samples", e.minimum, 1);
  } else if (e.kind === "tree") {
    controls = '<label>Cut height <input type="range" min="0" max="6" step=".1" value="3"></label>';
  } else if (e.kind === "projection") {
    controls = select("Projection", Object.keys(e.views), 0);
  } else {
    throw new Error(`Unknown experiment ${e.kind} for ${topic.id}`);
  }
  return `<div class="atlas-experiment" data-lab="${esc(topic.id)}"><h2>${esc(e.title)}</h2><div class="atlas-experiment-controls">${controls}</div><div class="atlas-experiment-result" aria-live="polite"></div></div>`;
}

export function experimentResult(e, first, second) {
  const colors = ["#03766a", "#a44216", "#5541ae"];
  const dot = (x, y, color, radius = 5, fill = color) =>
    `<circle cx="${x}" cy="${y}" r="${radius}" stroke="${color}" stroke-width="2" fill="${fill}"/>`;
  const label = (x, y, text) =>
    `<text x="${x}" y="${y}" font-size="18" text-anchor="middle" fill="#153953">${esc(text)}</text>`;
  let art = "", note, height = 260;
  if (e.kind === "density") {
    height = 96;
    const [ids, cores] = e.runs[first * e.minimum.length + second];
    e.points.forEach((point, i) => {
      const x = 28 + 36 * point, color = colors[ids[i]] || "#78828d";
      art += dot(x, 32, color, 10, ids[i] < 0 || cores.includes(i) ? color : "white") + label(x, 75, point);
    });
    note = `${new Set(ids.filter((id) => id >= 0)).size} clusters · ${ids.filter((id) => id < 0).length} noise points. Filled colours mark core points, rings mark border points and grey marks noise. Each point counts itself.`;
  } else if (e.kind === "tree") {
    const cut = Number(first), y = (value) => 220 - 32 * value;
    const [ab, cd, all] = e.heights;
    art = `<path d="M75 220V${y(ab)}H215V220 M385 220V${y(cd)}H525V220 M145 ${y(ab)}V${y(all)}H455V${y(cd)}" fill="none" stroke="#146061" stroke-width="4"/><path d="M44 ${y(cut)}H565" stroke="#ab461a" stroke-dasharray="7 4" stroke-width="3"/>`;
    [75, 215, 385, 525].forEach((x, i) => { art += label(x, 245, `${"ABCD"[i]} (${e.positions[i]})`); });
    e.heights.forEach((value) => { art += label(23, y(value) + 5, value); });
    const groups = cut < ab ? "A, B, C, D" : cut < cd ? "AB, C, D" : cut < all ? "AB, CD" : "ABCD";
    const count = 4 - e.heights.filter((value) => value <= cut).length;
    note = `Cut at ${cut.toFixed(1)} · ${count} ${count === 1 ? "group" : "groups"}. Include merges at or below the line. ${groups}`;
  } else if (e.kind === "projection") {
    const data = e.views[first];
    const bounds = [0, 1].map((axis) => {
      const values = data.map((point) => point[axis]);
      return [Math.min(...values), Math.max(...values)];
    });
    const unit = Math.min(560 / (bounds[0][1] - bounds[0][0]), 195 / (bounds[1][1] - bounds[1][0]));
    const center = bounds.map(([min, max]) => (min + max) / 2);
    data.forEach(([x, y], i) => { art += dot(300 + (x - center[0]) * unit, 108 - (y - center[1]) * unit, colors[Math.floor(i / 50)], 3); });
    e.species.forEach((species, i) => { art += dot(56 + i * 190, 240, colors[i]) + label(123 + i * 190, 246, species); });
    note = "Precomputed Iris projections. Colour shows species after fitting. Compare local neighbours across settings. Gaps between islands in t-SNE and UMAP can be misleading.";
  } else {
    throw new Error(`Unknown experiment ${e.kind}`);
  }
  return `<svg viewBox="0 0 600 ${height}" role="img" aria-label="${esc(note)}">${art}</svg><p>${esc(note)}</p>`;
}

export function initializeExperiments(root, topics) {
  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  root.querySelectorAll(".atlas-experiment").forEach((element) => {
    const experiment = byId.get(element.dataset.lab)?.experiment;
    if (!experiment) throw new Error(`Missing experiment for ${element.dataset.lab}`);
    const [first, second] = element.querySelectorAll("select, input");
    const draw = () => {
      const choice = experiment.kind === "density" ? first.selectedIndex : first.value;
      element.querySelector(".atlas-experiment-result").innerHTML =
        experimentResult(experiment, choice, second?.selectedIndex);
    };
    draw();
    element.addEventListener("input", draw);
  });
}
