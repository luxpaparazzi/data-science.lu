import { atlasExampleCaption } from "./atlas-example-caption.js";
import { appendReferenceAlternatives } from "./atlas-reference-links.js";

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

const LEGACY_BASE = "/assets/data_atlas/interactions/legacy/";

// Mounts supplied legacy controls that the host does not implement itself (bindings.json "mount" modules).
function mountLegacyControls(root, topic) {
  for (const element of root.querySelectorAll?.("[data-atlas-legacy]") ?? []) {
    const module = element.dataset?.atlasLegacy;
    if (!module) continue;
    if (!/^[a-z]+\.mjs$/.test(module)) {
      console.error(`Ignoring invalid legacy control module ${module} for ${topic.id}`);
      continue;
    }
    import(`${LEGACY_BASE}${module}`)
      .then((control) => control.mount(element, topic))
      .catch((error) => {
        element.textContent = "This interactive check could not be loaded.";
        console.error(`Legacy control ${module} failed for ${topic.id}`, error);
      });
  }
}

export function initializeIntegratedArticleControls(root, topic) {
  mountLegacyControls(root, topic);
  const filter = root.querySelector(".integratedUnit #method52");
  if (filter) {
    const count = root.querySelector(".integratedUnit #count52");
    const methods = [...root.querySelectorAll(".integratedUnit .get52")];
    if (!count || !methods.length || methods.some((method) => !method.dataset.route)) {
      throw new Error("Incomplete integrated article method filter");
    }
    const update = () => {
      let visible = 0;
      for (const method of methods) {
        method.hidden = Boolean(filter.value) && !method.dataset.route.split(/\s+/).includes(filter.value);
        if (!method.hidden) visible++;
      }
      count.textContent = `${visible} of ${methods.length}`;
    };
    filter.addEventListener("change", update);
    update();
  }

  const tolerance = root.querySelector(".integratedUnit #tol");
  if (tolerance) {
    const result = root.querySelector(".integratedUnit #rt");
    const temperatures = topic.temperature_series;
    if (!result || !Array.isArray(temperatures) || temperatures.length <= 15) {
      throw new Error("Incomplete integrated article temperature series");
    }
    const update = () => {
      const value = Number(tolerance.value);
      const index = temperatures.findIndex((temperature, i) => i >= 15 &&
        Math.abs(Math.round(temperature * 100) - Math.round(temperatures[9] * 100)) <= Math.round(value * 100));
      result.textContent = `${value.toFixed(1)} °C · ${index < 0 ? "not observed" : `${index - 15} min, at 09:${String(index).padStart(2, "0")} UTC`}`;
    };
    tolerance.addEventListener("input", update);
    update();
  }

  const missingReading = root.querySelector(".integratedUnit #gap");
  if (missingReading) {
    const cost = root.querySelector(".integratedUnit #cost");
    const diagram = root.querySelector('.integratedUnit [data-visual71="ha7-4"]');
    if (!cost || !diagram) throw new Error("Incomplete integrated article meter comparison");
    const update = () => {
      const gap = missingReading.checked;
      cost.textContent = gap ? "3.56 kWh · exact cost unknown · €0.8544 to €1.2104"
        : "1.46 + 2.10 = 3.56 kWh · €0.3504 + €0.7140 = €1.0644";
      const labels = {
        boundary: gap ? "Reading missing" : "1,212.59 kWh",
        first: gap ? "Unknown × €0.24" : "1.46 kWh × €0.24",
        second: gap ? "Unknown × €0.34" : "2.10 kWh × €0.34",
        sum: gap ? "3.56 kWh over two hours · hourly split unknown" : "3.56 kWh over two hours · €1.0644 before rounding",
      };
      for (const element of diagram.querySelectorAll("[data-cost83]")) {
        const key = element.dataset.cost83;
        if (!(key in labels)) throw new Error(`Unknown meter diagram label: ${key}`);
        element.textContent = element.closest(".small83") && key === "sum"
          ? gap ? "Possible range · €0.8544 to €1.2104" : "€0.3504 + €0.7140 = €1.0644"
          : labels[key];
      }
      const description = gap
        ? "3.56 kWh over two hours. The exact cost is unknown because the reading at the tariff change is missing."
        : "1.46 kWh at €0.24 and 2.10 kWh at €0.34 per kWh. The total is €1.0644 before rounding.";
      for (const graphic of diagram.querySelectorAll('svg[role="img"]')) {
        const desc = graphic.querySelector("desc");
        if (!desc) throw new Error("Meter diagram is missing its description");
        graphic.setAttribute("aria-label", description);
        desc.textContent = description;
      }
    };
    missingReading.addEventListener("change", update);
    update();
  }

  const routeButtons = root.querySelector(".integratedUnit #routebuttons");
  if (routeButtons) {
    const paths = [...root.querySelectorAll(".integratedUnit .path5")];
    if (!paths.length || paths.some((path) => !path.dataset.name)) {
      throw new Error("Incomplete integrated article route choices");
    }
    const buttons = paths.map((path, index) => {
      const button = root.ownerDocument.createElement("button");
      button.type = "button";
      button.textContent = path.dataset.name;
      button.addEventListener("click", () => choose(index));
      routeButtons.append(button);
      return button;
    });
    const choose = (selected) => {
      paths.forEach((path, index) => {
        path.hidden = index !== selected;
        buttons[index].setAttribute("aria-pressed", String(index === selected));
      });
    };
    choose(0);
  }

  const product = root.querySelector(".integratedUnit #prod5");
  if (product) {
    const platform = root.querySelector(".integratedUnit #platform5");
    const pair = root.querySelector(".integratedUnit #pair61");
    const verdict = root.querySelector(".integratedUnit #verdict5");
    const path = root.querySelector(".integratedUnit #path5");
    const history = root.querySelector(".integratedUnit #history5");
    const sources = root.querySelector(".integratedUnit #sources62");
    const disclosure = root.querySelector(".integratedUnit #check63");
    const cells = [...root.querySelectorAll(".integratedUnit .c62")];
    const matrix = topic.compatibility_matrix;
    const fields = ["verdict612", "routes62", "tips612", "proof62"];
    const size = product.options.length * (platform?.options.length || 0);
    if (!platform || !pair || !verdict || !path || !history || !sources || !disclosure ||
        !size || cells.length !== size || fields.some((field) => !Array.isArray(matrix?.[field]) || matrix[field].length !== size)) {
      throw new Error("Incomplete integrated article compatibility matrix");
    }
    const update = () => {
      const index = product.selectedIndex * platform.options.length + platform.selectedIndex;
      if (index < 0 || index >= size) throw new Error("Invalid compatibility matrix selection");
      pair.textContent = `${product.options[product.selectedIndex].text} → ${platform.options[platform.selectedIndex].text}`;
      verdict.textContent = matrix.verdict612[index];
      path.textContent = matrix.routes62[index];
      history.textContent = `For your server · ${matrix.tips612[index]}`;
      sources.innerHTML = `Check the device and integration requirements<br>${matrix.proof62[index]}`;
      for (const reference of sources.querySelectorAll(".external6[data-address]")) {
        const url = new URL(reference.dataset.address);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid compatibility source URL");
        const anchor = reference.ownerDocument.createElement("a");
        anchor.className = reference.className;
        anchor.href = url.href;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.append(...reference.childNodes);
        reference.replaceWith(anchor);
        appendReferenceAlternatives(anchor, topic.reference_languages, reference.dataset.address);
      }
      cells.forEach((cell) => cell.setAttribute("aria-pressed", String(Number(cell.dataset.i) === index)));
    };
    for (const cell of cells) {
      const index = Number(cell.dataset.i);
      if (!Number.isInteger(index) || index < 0 || index >= size) throw new Error("Invalid compatibility matrix cell");
      cell.addEventListener("click", () => {
        product.selectedIndex = Math.floor(index / platform.options.length);
        platform.selectedIndex = index % platform.options.length;
        update();
        disclosure.open = true;
        const summary = disclosure.querySelector("summary");
        if (!summary) throw new Error("Compatibility details are missing their summary");
        summary.focus({ preventScroll: true });
        disclosure.scrollIntoView({ block: "start" });
      });
    }
    product.addEventListener("change", update);
    platform.addEventListener("change", update);
    update();
  }

  const api = root.querySelector(".integratedUnit #apiCompare");
  if (api) {
    const method = root.querySelector(".integratedUnit #apiMethod612");
    const gap = root.querySelector(".integratedUnit #apiGap612");
    const mode = api.querySelector(".mode"), middle = api.querySelector(".middle"), why = api.querySelector(".why");
    const comparisons = topic.transport_comparison;
    if (!method || !gap || !mode || !middle || !why || !Array.isArray(comparisons)) {
      throw new Error("Incomplete integrated article API comparison");
    }
    const update = () => {
      const entry = comparisons[method.selectedIndex];
      if (!Array.isArray(entry) || entry.length !== 2) throw new Error("Invalid API comparison selection");
      mode.textContent = entry[0];
      middle.textContent = gap.checked ? "Missing" : "ON";
      why.textContent = gap.checked ? entry[1] : "All three reports reach the receiver in this simulation.";
    };
    method.addEventListener("change", update);
    gap.addEventListener("change", update);
    update();
  }

  const calculator = root.querySelector(".integratedUnit #calc613");
  if (calculator) {
    const inputs = [...calculator.querySelectorAll("input")];
    const output = calculator.querySelector("output");
    if (inputs.length !== 4 || !output) throw new Error("Incomplete integrated article plug calculator");
    const update = () => {
      const [start, end, hours, rate] = inputs.map((input) => input.valueAsNumber);
      output.textContent = ![start, end, hours, rate].every(Number.isFinite) || Math.min(start, end, rate) < 0 || hours <= 0
        ? "Enter non-negative values and a positive duration."
        : end < start ? "Counter decreased. Check for a reset or another plug."
        : `${((end - start) / 1000).toFixed(3)} kWh · ${((end - start) / hours).toFixed(1)} W average · €${((end - start) * rate / 1000).toFixed(3)}`;
    };
    calculator.addEventListener("input", update);
    update();
  }
}

export function seriesMarkup(topic, wrapSimulation = true) {
  const table = topic.reference_table;
  const reference = table ? `<div class="atlasWorkflow"><table><caption>${esc(table.title)}</caption><thead><tr>${
    table.columns.map((column) => `<th scope="col">${esc(column)}</th>`).join("")
  }</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell, index) =>
    index ? `<td data-label="${esc(table.columns[index])}">${esc(cell)}</td>` : `<th scope="row">${esc(cell)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  const path = topic.ar_explorer;
  const config = path || topic.acf_explorer;
  if (!config) return reference;
  const expectedFields = path ? ["coefficient", "sigma"] : ["coefficient", "sample_size"];
  if (typeof config.title !== "string" || !config.title.trim() ||
      typeof config.introduction !== "string" || !config.introduction.trim() ||
      !Number.isInteger(config.seed) || config.seed <= 0 ||
      (path ? !Number.isInteger(config.horizon) || config.horizon <= 0 || !Number.isFinite(config.initial)
        : !Number.isInteger(config.burn_in) || config.burn_in < 0 ||
          !Number.isInteger(config.max_lag) || config.max_lag < 2 || config.max_lag >= config.sample_size) ||
      !Array.isArray(config.controls) || config.controls.length !== expectedFields.length ||
      !config.controls.every((control, index) => control.field === expectedFields[index] &&
        typeof control.label === "string" && control.label.trim() &&
        [control.min, control.max, control.step, config[control.field]].every(Number.isFinite) &&
        control.min < control.max && control.step > 0 &&
        config[control.field] >= control.min && config[control.field] <= control.max)) {
    throw new Error(`Invalid ${topic.id} ${path ? "ar_explorer" : "acf_explorer"} controls`);
  }
  const controls = config.controls.map((control) =>
    `<label>${esc(control.label)} <input type="range" min="${esc(control.min)}" max="${esc(control.max)}" step="${esc(control.step)}" value="${esc(config[control.field])}"></label>`
  ).join("");
  return reference + simulationMarkup(topic, `<div class="tsLab" data-topic-id="${esc(topic.id)}" aria-label="${esc(config.title)}" data-series-plot="${path ? "path" : "acf"}"` +
    ` data-seed="${esc(config.seed)}"${path
      ? ` data-initial="${esc(path.initial)}" data-horizon="${esc(path.horizon)}"`
      : ` data-burn-in="${esc(config.burn_in)}" data-max-lag="${esc(config.max_lag)}"`} ` +
    `role="region"><p>${esc(config.introduction)}</p><div class="tsInputs">` + controls +
    '<button type="button">Reset</button></div><div class="tsPlot"></div><output aria-live="polite"></output></div>', wrapSimulation);
}

export function seriesResult(kind, coefficient, amount, initial = 10, horizon = 20, settings = {}) {
  let seed = settings.seed ?? 714;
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
    const burnIn = settings.burnIn ?? 200, maxLag = settings.maxLag ?? 12;
    for (let i = 0; i < amount + burnIn; i++) {
      value = coefficient * value + shock();
      if (i >= burnIn) values.push(value);
    }
    const mean = values.reduce((sum, item) => sum + item, 0) / amount;
    const centered = values.map((item) => item - mean);
    const sum = centered.reduce((total, item) => total + item * item, 0);
    const acf = [1], pacf = [1];
    let coefficients = [], variance = 1;
    for (let lag = 1; lag <= maxLag; lag++) {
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
      for (let lag = 1; lag <= maxLag; lag++) {
        const x = left + 300 * (lag - 0.5) / maxLag, y = 137 - 96 * values[lag];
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
        Number(element.dataset.initial ?? 10), Number(element.dataset.horizon ?? 20), {
          seed: Number(element.dataset.seed ?? 714),
          burnIn: Number(element.dataset.burnIn ?? 200),
          maxLag: Number(element.dataset.maxLag ?? 12),
        });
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
