import { atlasExampleCaption } from "./atlas-example-caption.js";

const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function simulationMarkup(topic, content, wrap = true) {
  const simulation = topic.simulation;
  if (!simulation || !wrap) return content;
  const label = String(simulation.label ?? "").trim();
  const description = String(simulation.description ?? "").trim();
  const lead = String(simulation.lead ?? "").trim();
  if (!label || !description || !lead) throw new Error(`Incomplete simulation metadata for ${topic.id}`);
  return `<div class="projectSamples"><div class="problem"><p class="problemLead">${esc(lead)}</p><details class="fold simulation"><summary>${atlasExampleCaption(label, description)}</summary>${content}</details></div></div>`;
}

export function experimentMarkup(topic, wrapSimulation = true) {
  const e = topic.experiment;
  if (!e) return "";
  const select = (title, values, selected, attribute = "") => `<label>${title} <select${attribute ? ` ${attribute}` : ""}>${values.map((value, i) =>
    `<option${i === selected ? " selected" : ""}>${esc(value)}</option>`).join("")}</select></label>`;
  let controls;
  if (e.kind === "density") {
    controls = select("Radius ε", e.radii, 1) + select("Minimum samples", e.minimum, 1);
  } else if (e.kind === "tree") {
    controls = '<label>Cut height <input type="range" min="0" max="6" step=".1" value="3"></label>';
  } else if (e.kind === "projection") {
    const flowerCount = Math.max(...Object.values(e.views).map((view) => view.length));
    controls = select("Projection", Object.keys(e.views), 0, "data-projection-view") +
      `<label>Flower number <input data-flower-number type="number" min="1" max="${flowerCount}" step="1" value="1"></label>`;
  } else {
    throw new Error(`Unknown experiment ${e.kind} for ${topic.id}`);
  }
  return simulationMarkup(topic, `<div class="atlas-experiment" data-lab="${esc(topic.id)}"><div class="atlas-experiment-controls">${controls}</div><div class="atlas-experiment-result" aria-live="polite"></div></div>`, wrapSimulation);
}

export function experimentResult(e, first, second, selectedFlower = 1) {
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
    const selectedIndex = Math.min(Math.max(Math.trunc(Number(selectedFlower) || 1) - 1, 0), data.length - 1);
    const selected = data[selectedIndex];
    const nearest = data.map((point, index) => ({
      index,
      distance: Math.hypot(point[0] - selected[0], point[1] - selected[1]),
    })).filter((point) => point.index !== selectedIndex)
      .sort((a, b) => a.distance - b.distance || a.index - b.index)
      .slice(0, 3);
    const highlighted = new Set([selectedIndex, ...nearest.map((point) => point.index)]);
    const coordinates = [];
    data.forEach(([x, y], i) => {
      const cx = 300 + (x - center[0]) * unit, cy = 108 - (y - center[1]) * unit;
      coordinates[i] = [cx, cy];
      art += dot(cx, cy, colors[Math.floor(i / 50)], 3);
    });
    for (const index of highlighted) {
      const [cx, cy] = coordinates[index];
      art += `<circle class="${index === selectedIndex ? "selected-flower-ring" : "neighbour-flower-ring"}" cx="${cx}" cy="${cy}" r="${index === selectedIndex ? 11 : 9}" stroke="#142d39" stroke-width="${index === selectedIndex ? 3 : 2}" fill="none"/>`;
    }
    e.species.forEach((species, i) => { art += dot(56 + i * 190, 240, colors[i]) + label(123 + i * 190, 246, species); });
    const numbers = [selectedIndex + 1, ...nearest.map((point) => point.index + 1)];
    note = "Precomputed Iris projections. Colour shows species after fitting. Compare local neighbours across settings. Gaps between islands in t-SNE and UMAP can be misleading.";
    const selectionNote = `Flower ${numbers[0]} is selected; its three closest neighbours in this projection are flowers ${numbers.slice(1).join(", ")}.`;
    return `<svg viewBox="0 0 600 ${height}" role="img" aria-label="${esc(`${note} ${selectionNote}`)}">${art}</svg><p>${esc(note)}</p><p class="atlas-experiment-selection">${esc(selectionNote)}</p>`;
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
    const flower = element.querySelector("[data-flower-number]");
    const draw = () => {
      const choice = experiment.kind === "density" ? first.selectedIndex : first.value;
      const flowerNumber = flower
        ? Math.min(Math.max(Math.trunc(Number(flower.value) || 1), 1), Math.max(...Object.values(experiment.views).map((view) => view.length)))
        : 1;
      if (flower && flower.value !== String(flowerNumber)) flower.value = String(flowerNumber);
      element.querySelector(".atlas-experiment-result").innerHTML =
        experimentResult(experiment, choice, second?.selectedIndex, flowerNumber);
    };
    draw();
    element.addEventListener("input", draw);
  });
}

export function seriesMarkup(topic, wrapSimulation = true) {
  const table = topic.reference_table;
  const reference = table ? `<div class="atlasWorkflow"><table><caption>${esc(table.title)}</caption><thead><tr>${
    table.columns.map((column) => `<th scope="col">${esc(column)}</th>`).join("")
  }</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell, index) =>
    index ? `<td data-label="${esc(table.columns[index])}">${esc(cell)}</td>` : `<th scope="row">${esc(cell)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  const path = topic.ar_explorer;
  const sample = topic.id === "autocorrelation_pacf" && table;
  if (!path && !sample) return reference;
  const description = path
    ? "Change φ to compare the conditional mean with one possible path. The path uses the same standardised shocks at each setting."
    : "Compare a reproducible AR(1) sample with the population above. The dashed lines mark approximate pointwise white-noise limits of ±1.96/√n. They are a reference for a white-noise null, not confidence intervals for the true correlations.";
  return reference + simulationMarkup(topic, `<div class="tsLab" data-series-plot="${path ? "path" : "acf"}"${
    path ? ` data-initial="${esc(path.initial)}" data-horizon="${esc(path.horizon)}"` : ""
  }><p>${description}</p><div class="tsInputs">` +
    `<label>Coefficient φ <input type="range" min="${path ? "-1" : "-0.95"}" max="${path ? "1" : "0.95"}" step="0.05" value="${path ? esc(path.coefficient) : "0.8"}"></label>` +
    (path
      ? `<label>Innovation SD <input type="range" min="0" max="3" step="0.25" value="${esc(path.sigma)}"></label>`
      : '<label>Sample size <input type="range" min="50" max="1000" step="50" value="200"></label>') +
    '<button type="button">Reset</button></div><div class="tsPlot"></div><output aria-live="polite"></output></div>', wrapSimulation);
}

export function seriesResult(kind, coefficient, amount, initial = 10, horizon = 20) {
  let seed = 714;
  const uniform = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const shock = () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
  let drawing = "", description;
  if (kind === "path") {
    const means = [initial], path = [initial];
    for (let h = 1; h <= horizon; h++) {
      means.push(means[h - 1] * coefficient);
      path.push(path[h - 1] * coefficient + amount * shock());
    }
    const bound = Math.max(10, Math.ceil(Math.max(...path.map(Math.abs), ...means.map(Math.abs)) / 5) * 5);
    const x = (step) => 56 + 620 * step / horizon;
    const points = (values) => values.map((value, i) => `${x(i)},${133 - 97 * value / bound}`).join(" ");
    drawing = '<path d="M56 36V230 M56 133H676" stroke="#7191a6"/>';
    for (const value of [-bound, 0, bound]) drawing += `<text x="46" text-anchor="end" y="${139 - 97 * value / bound}">${value}</text>`;
    for (let step = 0; step <= horizon; step += 5) drawing += `<text x="${x(step)}" y="252" text-anchor="middle">${step}</text>`;
    if (amount) drawing += `<polyline stroke="#ad4926" stroke-width="3" fill="none" points="${points(path)}"/>`;
    drawing += `<polyline stroke="#155984" stroke-width="4" fill="none" points="${points(means)}"/><text x="56" y="21" fill="#155984">Conditional mean</text><text x="420" y="21" fill="#ad4926">${amount ? "Simulated path" : "No random shocks"}</text><text x="365" y="275" text-anchor="middle">Horizon in steps</text>`;
    description = `φ = ${coefficient.toFixed(2)} · SD = ${amount.toFixed(2)} · At step ${horizon} the mean is ${means[horizon].toFixed(2)} and this path reaches ${path[horizon].toFixed(2)}.`;
  } else if (kind === "acf") {
    const values = [];
    let value = 0;
    for (let i = 0; i < amount + 200; i++) {
      value = coefficient * value + shock();
      if (i >= 200) values.push(value);
    }
    const mean = values.reduce((sum, item) => sum + item, 0) / amount;
    const centered = values.map((item) => item - mean);
    const sum = centered.reduce((total, item) => total + item * item, 0);
    const acf = [1], pacf = [1];
    let coefficients = [], variance = 1;
    for (let lag = 1; lag <= 12; lag++) {
      let cross = 0;
      for (let i = lag; i < amount; i++) cross += centered[i] * centered[i - lag];
      acf.push(cross / sum);
      const last = (acf[lag] - coefficients.reduce((total, item, j) => total + item * acf[lag - 1 - j], 0)) / variance;
      pacf.push(last);
      coefficients = coefficients.map((item, j) => item - last * coefficients[lag - 2 - j]).concat(last);
      variance *= 1 - last * last;
    }
    const limit = 1.96 / Math.sqrt(amount);
    [acf, pacf].forEach((values, index) => {
      const left = 44 + index * 350, color = index ? "#007569" : "#215b91";
      drawing += `<text x="${left}" y="24" fill="${color}">${index ? "PACF" : "ACF"}</text>`;
      for (const level of [-1, -limit, 0, limit, 1]) {
        const y = 137 - level * 96;
        const dashed = Math.abs(level) === limit;
        drawing += `<path d="M${left} ${y}h300" stroke="${dashed ? "#ad4926" : "#91abba"}"${dashed ? ' stroke-dasharray="6 3"' : ""}/>`;
        if (Number.isInteger(level)) drawing += `<text x="${left - 6}" y="${y + 6}" text-anchor="end">${level}</text>`;
      }
      for (let lag = 1; lag <= 12; lag++) {
        const x = left + 25 * lag - 13, y = 137 - 96 * values[lag];
        drawing += `<path d="M${x} 137V${y}" stroke="${color}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="4" fill="${color}"/><text text-anchor="middle" x="${x}" y="254">${lag}</text>`;
      }
    });
    drawing += '<text x="360" y="276" text-anchor="middle">Lag</text>';
    description = `φ = ${coefficient.toFixed(2)} · n = ${amount} · White-noise limits ±${limit.toFixed(3)} · Lag 2 ACF ${acf[2].toFixed(3)} (AR(1) population φ² = ${(coefficient ** 2).toFixed(3)}) · Lag 2 PACF ${pacf[2].toFixed(3)} (AR(1) population 0.000).`;
  } else {
    throw new Error(`Unknown time-series plot ${kind}`);
  }
  return { description, svg: `<svg role="img" aria-label="${esc(description)}" viewBox="0 0 720 284" font-size="17" fill="#12354c">${drawing}</svg>` };
}

export function initializeSeriesLabs(root) {
  root.querySelectorAll(".tsLab").forEach((element) => {
    const [coefficient, amount] = element.querySelectorAll("input");
    const draw = () => {
      const result = seriesResult(element.dataset.seriesPlot, Number(coefficient.value), Number(amount.value),
        Number(element.dataset.initial || 10), Number(element.dataset.horizon || 20));
      element.querySelector(".tsPlot").innerHTML = result.svg;
      element.querySelector("output").textContent = result.description;
    };
    element.addEventListener("input", draw);
    element.querySelector("button").addEventListener("click", () => {
      coefficient.value = coefficient.defaultValue;
      amount.value = amount.defaultValue;
      draw();
    });
    draw();
  });
}
