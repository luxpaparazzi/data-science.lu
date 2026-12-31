// Client runtime for the supplier's reusable Atlas interactions (assets/data_atlas/interactions/).
// The composer (atlas/atlas-interactions-compose.js) places each placement's markup into its topic
// with ids scoped as `${placementId}-${localId}`. This module binds that markup to the supplied
// controllers and configuration. Static catalogue content stays visible until a live view renders,
// and large engines (Pyodide, Plotly.js, DuckDB/SQLRooms, Transformers.js) load only after a click.
const BASE = "/assets/data_atlas/interactions/";
const PLOTLY_URL = "https://cdn.plot.ly/plotly-2.35.2.min.js";
// Reuse the page's asset version (?v=…) for sibling runtime files so caches refresh together.
const VERSION = new URL(import.meta.url).search;
const cache = new Map();
const bound = new WeakSet();
const cleanups = new Set();

function once(key, load) {
  if (!cache.has(key)) {
    cache.set(key, load().catch((error) => {
      cache.delete(key);
      throw error;
    }));
  }
  return cache.get(key);
}
const fetchJson = (path) => once(`json:${path}`, async () => {
  const response = await fetch(BASE + path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
});
const fetchText = (path) => once(`text:${path}`, async () => {
  const response = await fetch(BASE + path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.text();
});
const config = (unit) => fetchJson(`${unit}/config.json`);
const controller = (unit) => once(`module:${unit}`, () => import(`${BASE}${unit}/controller.mjs`));
const population = () => fetchJson("inputs/population.json");

function loadPlotly() {
  if (window.Plotly) return Promise.resolve(window.Plotly);
  return once("plotly", () => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PLOTLY_URL;
    script.async = true;
    script.dataset.atlasInteractionPlotly = "";
    script.onload = () => window.Plotly ? resolve(window.Plotly) : reject(new Error("Plotly.js did not start"));
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load Plotly.js"));
    };
    document.head.append(script);
  }));
}

function element(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "className") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  node.append(...children.filter((child) => child !== undefined && child !== null));
  return node;
}
const escapeHtml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

async function copyText(button, text, labels = {}) {
  const idle = labels.copy || button.textContent;
  let success = false;
  try {
    await navigator.clipboard.writeText(text);
    success = true;
  } catch {
    const area = element("textarea", { className: "atlas-interaction-copybuffer", "aria-hidden": "true" });
    area.value = text;
    document.body.append(area);
    area.select();
    try { success = document.execCommand("copy"); } catch { success = false; }
    area.remove();
    button.focus({ preventScroll: true });
  }
  button.textContent = success ? labels.copied || "Copied" : labels.failed || "Select the code to copy";
  setTimeout(() => (button.textContent = idle), 1600);
  return success;
}

function reportFailure(anchor, message, error) {
  console.error(message, error);
  if (!anchor?.isConnected) return;
  const existing = anchor.parentElement?.querySelector(":scope > .atlas-interaction-error");
  const note = existing || element("p", { className: "atlas-interaction-error", role: "alert" });
  note.textContent = `${message}${error?.message ? ` (${error.message})` : ""}. The saved content remains available.`;
  if (!existing) anchor.after(note);
}

// Hide an equivalent static catalogue block only after its interactive replacement has rendered.
function replaceStatic(container) {
  const sibling = container.nextElementSibling;
  if (sibling?.tagName === "DIV" && !sibling.attributes.length && sibling.textContent.trim()) {
    sibling.hidden = true;
    sibling.dataset.atlasStaticReplaced = container.id;
  }
}

function collect(section) {
  const groups = new Map();
  const add = (id, unit, node) => {
    if (!groups.has(id)) groups.set(id, { id, unit, parts: [] });
    groups.get(id).parts.push(node);
  };
  for (const node of section.querySelectorAll("[data-atlas-interaction-part]")) {
    add(node.dataset.atlasInteractionPart, node.dataset.interactionUnit, node);
  }
  for (const node of section.querySelectorAll(".atlas-interaction-example[data-atlas-interaction-example]")) {
    const id = node.dataset.atlasInteractionExample;
    add(id, groups.get(id)?.unit || id.split("--")[0], node);
  }
  return groups;
}

function scope(section, id) {
  const find = (local) => section.querySelector(`[id="${CSS.escape(`${id}-${local}`)}"]`);
  return { id, section, find };
}

function repairLabels(section) {
  for (const label of section.querySelectorAll("label[for]")) {
    const name = label.htmlFor;
    if (!name || document.getElementById(name)) continue;
    const holder = label.closest(".trial, .controls, form, .pad, details, section") || section;
    const target = holder.querySelector(`[data-local-id="${CSS.escape(name)}"]`);
    if (target?.id) label.htmlFor = target.id;
  }
}

function installSectionDelegates(section) {
  section.addEventListener("click", async (event) => {
    const copy = event.target.closest("button.cp[data-src]");
    if (copy && section.contains(copy)) {
      const snippet = copy.closest(".snippet");
      if (!snippet) return;
      const setup = snippet.querySelector(".inputs pre")?.textContent || "";
      const main = [...snippet.querySelectorAll(":scope > pre")].at(-1)?.textContent || "";
      let labels = {};
      try { labels = (await config("iot")).ui || {}; } catch {}
      copyText(copy, [setup, main].filter(Boolean).join("\n\n"), labels);
      return;
    }
    const picture = event.target.closest("button.viewpic");
    if (picture && section.contains(picture)) openLightbox(picture);
  });
}

let lightbox;
function openLightbox(button) {
  const source = button.querySelector("img");
  if (!source) return;
  if (!lightbox) {
    const close = element("button", { type: "button", className: "atlas-lightbox-close", text: "Close" });
    lightbox = element("dialog", { className: "atlas-lightbox", "aria-label": "Full-size diagram" },
      close, element("img", { alt: "" }));
    close.addEventListener("click", () => lightbox.close());
    lightbox.addEventListener("click", (event) => { if (event.target === lightbox) lightbox.close(); });
    document.body.append(lightbox);
  }
  const image = lightbox.querySelector("img");
  image.src = source.currentSrc || source.src;
  image.alt = source.alt;
  lightbox.dataset.shape = button.classList.contains("narrow") ? "narrow" : "wide";
  lightbox.showModal();
  lightbox.scrollTo(0, 0);
}

// ---------------------------------------------------------------- Smart Home & IoT
function bindRoutes(root) {
  const field = (name) => root.querySelector(`[data-local-id="iot-route-${name}"]`);
  const search = field("search"), device = field("device"), receiver = field("receiver"), status = field("count");
  const table = root.querySelector("table");
  if (!search || !device || !receiver || !status || !table) throw new Error("Incomplete route explorer");
  const groups = [...table.tBodies];
  const routes = [...table.querySelectorAll("button[data-route]")].map((button) => {
    const info = document.getElementById(button.getAttribute("aria-controls"));
    if (!info) throw new Error(`Missing route details ${button.getAttribute("aria-controls")}`);
    const words = `${button.getAttribute("aria-label")} ${[...info.querySelectorAll("dd")].map((d) => d.textContent).join(" ")}`
      .toLowerCase().split(/[^a-z0-9]+/);
    return { button, info, group: button.closest("tbody"), words, column: button.parentElement.dataset.routeCol };
  });
  const initial = routes.find((route) => !route.info.hidden);
  let current = initial;
  const show = (selected) => {
    current = selected;
    for (const route of routes) {
      route.button.setAttribute("aria-expanded", String(route === current));
      route.info.hidden = route !== current;
    }
    for (const group of groups) {
      const notes = group.querySelector(".rt-notes");
      if (notes) notes.hidden = current?.group !== group;
    }
  };
  const filter = () => {
    const terms = search.value.toLowerCase().trim().split(/[^a-z0-9]+/).filter(Boolean);
    const matches = routes.filter((route) =>
      (!device.value || route.column === device.value) &&
      (!receiver.value || route.group.dataset.routeReceiver === receiver.value) &&
      terms.every((term) => route.words.some((word) => word.startsWith(term))));
    const used = new Set(matches.map((route) => route.column));
    for (const cell of table.querySelectorAll("[data-route-col]")) cell.hidden = !used.has(cell.dataset.routeCol);
    for (const route of routes) route.button.hidden = !matches.includes(route);
    for (const group of groups) {
      group.hidden = !matches.some((route) => route.group === group);
      const cell = group.querySelector(".rt-notes td");
      if (cell) cell.colSpan = 1 + used.size;
    }
    status.textContent = matches.length
      ? status.dataset.count.replace("{count}", String(matches.length))
      : status.dataset.empty;
    table.hidden = matches.length === 0;
    show(matches.includes(current) ? current : matches[0]);
  };
  for (const route of routes) {
    route.button.addEventListener("click", () => {
      const before = route.button.getBoundingClientRect().top;
      show(current === route ? null : route);
      if (route.button.getBoundingClientRect().top < 0 && before >= 0) route.button.scrollIntoView({ block: "start" });
    });
  }
  search.addEventListener("input", filter);
  device.addEventListener("change", filter);
  receiver.addEventListener("change", filter);
  field("reset")?.addEventListener("click", () => {
    search.value = device.value = receiver.value = "";
    current = initial;
    filter();
  });
}

function savedResult(form, data, key) {
  const entry = data.saved?.[key];
  const area = form.closest("details");
  if (!entry || !area) return;
  const [, setup, text] = entry;
  const block = area.querySelector(".inputs pre");
  // The supplier's saved setup is pre-highlighted HTML generated from its own listing.
  if (block) block.innerHTML = setup;
  const output = area.querySelector(".txtout");
  if (output) output.textContent = text;
}

function bindForm(form, update) {
  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", () => setTimeout(update, 0));
  update();
}

async function initIot(group) {
  const data = await config("iot");
  const { find } = scope(group.section, group.id);
  const routes = find("iot-routes");
  if (routes) bindRoutes(routes);
  const outage = find("outage");
  if (outage) {
    const condition = find("condition"), rows = find("routeOutcome")?.querySelectorAll("tbody tr") || [];
    bindForm(outage, () => {
      const n = condition.selectedIndex;
      rows.forEach((row, i) => {
        const available = data.outage.routes[i]?.[2]?.[n];
        row.cells[2].textContent = data.outage.states[available] ?? "";
        row.cells[2].classList.toggle("atlas-state-available", !!available);
        row.cells[2].classList.toggle("atlas-state-interrupted", !available);
      });
    });
  }
  const planner = find("planner");
  if (planner) {
    const results = find("planresult")?.querySelectorAll("b") || [];
    bindForm(planner, () => {
      const [step, bytes, days] = [0, 1, 2].map((n) => Number(find(`plan${n}`).value));
      savedResult(planner, data, [step, bytes, days].join("/"));
      const p = data.planner, daily = p.fixed + (p.plugCount * p.sec) / step;
      const values = [
        daily.toLocaleString("en-GB"),
        `${((daily * p.days * bytes) / 1e9).toFixed(2)} GB`,
        `${((daily * days * bytes) / 1e9).toFixed(2)} GB`,
      ];
      results.forEach((node, i) => (node.textContent = values[i]));
    });
  }
  const request = find("request");
  if (request) {
    const reply = find("reply");
    bindForm(request, () => {
      const d = data.request, time = find("until").value, ok = find("account").selectedIndex === 0;
      savedResult(request, data, time);
      find("querypath").textContent = `${d.request}${time}:00Z`;
      reply.querySelector("b").textContent = d.labels[ok ? 6 : 5];
      reply.querySelector(".scroll").hidden = !ok;
      reply.querySelectorAll("tbody tr").forEach((row, i) => (row.hidden = !ok || d.rows[i][0] >= time));
    });
  }
  const meter = find("ha-meter");
  if (meter) {
    const choice = meter.querySelector("select"), panels = meter.querySelectorAll("[data-meter-case]");
    const update = () => {
      const wasOpen = meter.querySelector("[data-meter-case]:not([hidden]) details.fold")?.open;
      for (const panel of panels) {
        panel.hidden = panel.dataset.meterCase !== choice.value;
        if (panel.hidden) continue;
        const example = panel.querySelector("details.fold");
        if (example) example.open = !!wasOpen;
        meter.querySelector(".ha-status").textContent = panel.querySelector(".ha-total")?.textContent || "";
      }
    };
    choice.addEventListener("change", update);
    find("ha-meter-reset")?.addEventListener("click", () => {
      choice.value = "complete";
      meter.querySelectorAll("details").forEach((item) => (item.open = false));
      update();
    });
    update();
  }
}

// ---------------------------------------------------------------- Hugging Face
function resetControls(controls) {
  controls.querySelectorAll("input, select").forEach((field) => {
    if (field.tagName === "SELECT") field.selectedIndex = Number(field.dataset.start) || 0;
    else field.value = field.defaultValue;
  });
}

async function initHuggingFace(group) {
  const [data, hf] = await Promise.all([config("hugging-face"), controller("hugging-face")]);
  const { find } = scope(group.section, group.id);
  const size = find("size"), weights = find("weights");
  if (size && weights) {
    const draw = () => {
      weights.innerHTML = hf.memory(size.value).map(({ bits, gb }, i) =>
        `<div class="meter c${i + 1}"><b>${bits} ${escapeHtml(data.widget.weights[1])}</b><div><span style="width:${(100 * bits) / 16}%"></span></div><strong>${gb} GB</strong></div>`).join("");
    };
    size.addEventListener("change", draw);
    const controls = size.closest(".controls");
    controls?.querySelector(".reset")?.addEventListener("click", () => { resetControls(controls); draw(); });
    draw();
  }
  const hardware = find("hardware"), billOut = find("bill");
  if (hardware && billOut) {
    const period = find("period"), minutes = find("minutes"), names = data.widget.bill;
    const draw = () => {
      const limit = Number(period.value) * 1440;
      minutes.max = String(limit);
      let result;
      try {
        if (!minutes.checkValidity()) throw new RangeError("invalid");
        result = hf.bill(data, hardware.value, minutes.value, period.value);
      } catch {
        billOut.textContent = `${names[3]} ${limit.toLocaleString("en-GB")}.`;
        return;
      }
      const m = Number(minutes.value);
      billOut.textContent = [
        `${names[8]} · ${Math.floor(m / 60)} ${names[9]} ${m % 60} ${names[10]}`,
        `${names[5]} · $${result.base.toFixed(2)}`,
        `${names[6]} · $${result.usage.toFixed(2)}`,
        `${names[2]} · $${result.total.toFixed(2)}`,
      ].join("\n");
    };
    hardware.addEventListener("change", draw);
    period.addEventListener("change", draw);
    minutes.addEventListener("input", draw);
    find("full")?.addEventListener("click", () => { minutes.value = String(Number(period.value) * 1440); draw(); });
    const controls = hardware.closest(".controls");
    controls?.querySelector(".reset")?.addEventListener("click", () => { resetControls(controls); draw(); });
    draw();
  }
  const getrow = find("getrow"), rowout = find("rowout");
  if (getrow && rowout) {
    getrow.type = "button";
    getrow.addEventListener("click", async () => {
      const spec = data.rowdemo;
      getrow.disabled = true;
      rowout.textContent = spec.waiting;
      try {
        rowout.textContent = await hf.dataset(data);
        getrow.textContent = spec.done;
        getrow.dataset.loaded = "1";
      } catch {
        rowout.textContent = spec.failed;
      } finally {
        getrow.disabled = !!getrow.dataset.loaded;
      }
    });
  }
  for (const kind of ["sentiment", "generation"]) {
    const generate = kind === "generation";
    const field = find(generate ? "qmsg" : "review");
    if (!field) continue;
    const button = find(generate ? "qrun" : "load"), restore = find(generate ? "qreset" : "resetSentiment");
    const trial = field.closest(".trial"), status = trial?.querySelector("output"), note = trial?.querySelector("small");
    if (!button || !status) throw new Error(`Incomplete ${kind} trial`);
    const panel = data.panel, text = generate ? data.qwen : data.ui;
    let engine, version = 0, loaded = false;
    button.type = "button";
    if (restore) restore.type = "button";
    field.addEventListener("input", () => {
      version++;
      status.textContent = field.value.trim() ? (generate ? panel.qReady : panel.ready) : "";
    });
    restore?.addEventListener("click", () => {
      version++;
      field.value = field.defaultValue;
      status.textContent = "";
      field.focus();
    });
    button.addEventListener("click", async () => {
      const input = field.value.trim(), instance = ++version;
      if (!input) {
        status.textContent = generate ? text.empty : data.widget.model[1];
        return;
      }
      button.disabled = true;
      status.textContent = loaded && !generate ? text.working : text.loading;
      try {
        engine ??= hf.inference(data);
        cleanups.add(() => engine?.dispose());
        const result = await engine.run(kind, input);
        if (!loaded) {
          loaded = true;
          if (note) note.textContent = generate ? panel.qAgain : panel.again;
          button.textContent = text.again;
        }
        if (instance !== version) return;
        let answer;
        if (generate) {
          const value = result.containsExpected === null ? text.unknown
            : `${text.valueCheck} · ${result.containsExpected ? text.yes : text.no}`;
          answer = `${result.answer}\n${value}\n${text.formatCheck} · ${result.format ? text.yes : text.no}`;
        } else {
          answer = `${result.label} · ${panel.score} ${result.score.toFixed(4)}`;
        }
        status.textContent = `${generate ? panel.qLive : panel.new}\n${answer}`;
      } catch (error) {
        console.error(error);
        if (instance === version) status.textContent = generate ? text.failure : text.offline;
      } finally {
        button.disabled = false;
      }
    });
  }
}

// ---------------------------------------------------------------- Frameworks
const FRAMEWORK_OPEN = "atlas-frameworks-open";
const FRAMEWORK_LAB = "report_components--examples";
let frameworkLab;

function frameworkTable(container, labels, rows) {
  const head = labels.map((label) => `<th scope="col">${escapeHtml(label)}</th>`).join("");
  const body = rows.map((row) => `<tr>${row.map((value, i) =>
    `<td${i && labels[i] ? ` data-k="${escapeHtml(labels[i])}"` : ""}>${value}</td>`).join("")}</tr>`).join("");
  container.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}
const kitLink = (row) => `<a href="https://${escapeHtml(row[1])}" target="_blank" rel="noopener noreferrer">${escapeHtml(row[0])}</a>`;

function openFrameworkExample(index, view) {
  if (frameworkLab?.root.isConnected) {
    frameworkLab.open(index, view);
    return;
  }
  try { sessionStorage.setItem(FRAMEWORK_OPEN, JSON.stringify({ index, view })); } catch {}
  location.assign(`/data-atlas/report_components/#${FRAMEWORK_LAB}-examples`);
}

async function initFrameworks(group) {
  const [data, fw] = await Promise.all([config("frameworks"), controller("frameworks")]);
  const { find } = scope(group.section, group.id);
  const caption = data.caption;
  const grid = find("grid");
  if (grid) {
    frameworkTable(grid, data.tableLabels[0], data.kits.map((row, i) => [
      kitLink(row), ...data.tools[i].slice(0, 3).map(escapeHtml),
      `<button type="button" class="pick" data-n="${i}" aria-label="${escapeHtml(`${caption.view} ${row[0]}`)}">${escapeHtml(caption.view)}</button>`,
      escapeHtml(data.tools[i][3]),
    ]));
    grid.addEventListener("click", (event) => {
      const pick = event.target.closest("button.pick");
      if (pick) openFrameworkExample(Number(pick.dataset.n), Number(pick.dataset.n) === 2 ? "column" : "layout");
    });
    replaceStatic(grid);
  }
  const adoption = find("adoption");
  if (adoption) {
    frameworkTable(adoption, data.tableLabels[2], data.kits.map((row) =>
      [row[0], ...row[4].split(" · "), row[2]].map(escapeHtml)));
    replaceStatic(adoption);
  }
  const reports = find("reports");
  if (reports) {
    frameworkTable(reports, data.tableLabels[1], data.reports.map((row) => [kitLink(row), ...row.slice(2).map(escapeHtml)]));
    replaceStatic(reports);
  }
  const equations = find("equations");
  if (equations) {
    equations.replaceChildren(...data.chapter_end.formula_numbers.map((number) => {
      const [id, rule, calculation, view, index] = data.formula_summary.rows[number - 1];
      const jump = element("a", { href: `/data-atlas/report_components/#${FRAMEWORK_LAB}-examples`, text: rule });
      jump.addEventListener("click", (event) => {
        event.preventDefault();
        openFrameworkExample(index, view);
      });
      return element("div", { id: `${group.id}-formula-${id}`, className: "atlas-formula" }, jump, element("span", { text: calculation }));
    }));
    replaceStatic(equations);
  }
  const lab = find("lab");
  if (lab) frameworkLab = buildFrameworkLab(group, data, fw);
}

function buildFrameworkLab(group, data, fw) {
  const { find } = scope(group.section, group.id);
  const { kits, patterns, caption } = data;
  const examples = find("examples"), lab = find("lab"), visual = find("visual"), pairs = find("pairs");
  const setupButton = find("setup"), frameworkCss = find("frameworkCss"), reportCss = find("reportCss");
  const gallery = find("gallery"), solo = find("solo"), full = find("full");
  const modes = [...lab.querySelectorAll(".modes button[data-mode]")];
  const fileGroup = (file) => file.lang === "jsx" ? "html" : file.lang;
  const loadExample = (i, key) => fetchJson(`frameworks/${fw.select(data, i, key).example}`);
  const loadSheet = (i) => fetchText(`frameworks/styles/${i}.css`);
  let selected = data.source_language, expanded = false, viewMode = "both", current = {}, revision = 0;

  const rowName = (i, key) => i === 2 && ["layout", "kpi", "progress", "badge", "table"].includes(key)
    ? (key === "table" ? caption.plain : caption.native) : kits[i][0];
  const list = kits.map((_, i) => {
    const section = element("section", { id: `${group.id}-framework-${i}`, className: "atlas-framework" });
    const code = element("div", { tabindex: "0" }), output = element("div", {}, element("iframe", { sandbox: "", loading: "lazy" }));
    section.append(element("div", { className: "top" }, element("h3")), element("div", { "data-split-pair": "" }, code, output));
    pairs.append(section);
    window.atlasSplit?.attach(section.lastElementChild, code, output);
    return section;
  });

  const sourceHead = (title, language) => element("div", { className: "sourceHead" },
    element("strong", { text: title }), element("span", { text: language }));
  function listing(file, name) {
    const complete = [file.setup, file.source].filter(Boolean).join("\n\n");
    const copy = element("button", {
      type: "button", text: caption.copy,
      title: file.setup ? caption.copyFile : `${caption.copy} ${file.name}`,
      "aria-label": [caption.copy, name, file.name].join(" "),
    });
    copy.addEventListener("click", () => copyText(copy, complete, { copy: caption.copy, copied: caption.copied, failed: caption.selected }));
    const head = sourceHead(name, caption[file.lang] || file.lang);
    head.append(element("span", { className: "filename", text: file.name }), copy);
    const pre = element("pre");
    if (file.setup) pre.append(element("code", { className: "setupCode", hidden: !expanded, text: `${file.setup}\n\n` }));
    pre.append(element("code", { className: "lessonCode", text: file.source }));
    return element("div", { className: "listing", "data-file": file.name, "data-lang": file.lang }, head, pre);
  }

  function updateToolbar() {
    const entries = Object.values(current);
    const hasLanguage = (mode) => mode === "css" || entries.some((ex) => ex.files.some((f) => fileGroup(f) === mode));
    if (!hasLanguage(selected)) selected = data.source_language;
    for (const button of modes) {
      button.hidden = !hasLanguage(button.dataset.mode);
      button.disabled = viewMode === "gallery";
      button.setAttribute("aria-pressed", String(button.dataset.mode === selected));
    }
    const canExpand = entries.some((ex) => ex.files.some((f) => f.setup && fileGroup(f) === selected));
    setupButton.disabled = !canExpand || viewMode === "gallery";
    setupButton.setAttribute("aria-expanded", String(expanded && canExpand));
    setupButton.title = expanded ? caption.close : caption.fold;
    gallery.textContent = viewMode === "gallery" ? caption.both : caption.gallery;
    gallery.setAttribute("aria-pressed", String(viewMode === "gallery"));
    solo.textContent = viewMode === "source" ? caption.show : caption.hide;
    solo.setAttribute("aria-pressed", String(viewMode === "source"));
  }

  function showSources(key) {
    updateToolbar();
    list.forEach((section, i) => {
      const example = current[i];
      const title = rowName(i, key) + (key === "layout" ? ` · ${patterns[i][0]}` : "");
      const file = example.files.find((f) => fileGroup(f) === selected);
      const pane = section.querySelector(".paneCode") || section.querySelector("[data-split-pair] > div, .splitBody > div");
      pane.setAttribute("aria-label", [caption.codeCaption, title, selected === "html" ? caption.markup : caption[selected]].join(" · "));
      if (selected === "css" && !file) {
        const head = sourceHead(title, caption.simple);
        head.append(element("span", { className: "filename", text: example.styles.sheet || caption.browser }));
        pane.replaceChildren(element("div", { className: "sampleCss" }, head,
          element("pre", {}, element("code", { className: "lessonCode", text: example.styles.illustration || "" }))));
      } else if (file) {
        pane.replaceChildren(listing(file, title));
      } else {
        pane.replaceChildren(sourceHead(title, caption[selected]), element("div", {
          className: "fileStatus", text: example.files[0].lang === "jsx" ? caption.jsx_js : caption.missing_js,
        }));
      }
      pane.scrollTop = 0;
    });
  }

  async function renderResult(section, i, key) {
    const example = current[i];
    const withFramework = frameworkCss.checked, withReport = reportCss.checked;
    const unstyledCards = key === "layout" && i === 6 && !withFramework;
    const unstyledChart = i === 7 && !withFramework && !withReport && ["column", "bar", "line", "area"].includes(key);
    if (unstyledCards || unstyledChart) section.style.setProperty("--box", unstyledCards ? "21rem" : "20rem");
    else section.style.removeProperty("--box");
    const library = withFramework && example.styles.sheet ? await loadSheet(i) : "";
    const report = withReport ? example.files.find((f) => f.lang === "css")?.source || "" : "";
    const content = withFramework ? example.output : example.output.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
    const theme = i === 8 ? ' data-mantine-color-scheme="light"' : "";
    const base = "body{margin:0;padding:0.5rem;font:0.9375rem/1.45 system-ui,sans-serif;color:#16354d;background:#f6fafb} *{box-sizing:border-box}";
    section.querySelector("iframe").srcdoc = `<!doctype html><html lang="en"${theme}><meta charset="utf-8">` +
      `<style data-frame>${base}</style>` +
      (library ? `<style data-framework>${library}</style>` : "") +
      (report ? `<style data-report>${report}</style>` : "") +
      `<body>${content}</body></html>`;
  }

  async function update() {
    const key = visual.value, label = visual.selectedOptions[0].text, mine = ++revision;
    find("chosen").textContent = label;
    pairs.setAttribute("aria-busy", "true");
    let loaded;
    try {
      loaded = await Promise.all(kits.map((_, i) => loadExample(i, key)));
    } catch (error) {
      pairs.removeAttribute("aria-busy");
      reportFailure(pairs, "Could not load the framework examples", error);
      return;
    }
    if (mine !== revision) return;
    current = Object.fromEntries(loaded.map((example, i) => [i, example]));
    pairs.style.setProperty("--box", `${({ layout: 14, kpi: 12, badge: 10, progress: 11, table: 20.5 })[key] || 19}rem`);
    reportCss.disabled = !loaded.some((example) => example.files.some((f) => f.lang === "css"));
    await Promise.all(list.map((section, i) => {
      const name = rowName(i, key);
      section.querySelector(".top h3").textContent = name + (key === "layout" ? ` · ${patterns[i][0]}` : "");
      section.querySelector("iframe").title = [caption.output, name, label].join(" · ");
      return renderResult(section, i, key);
    }));
    const notes = new Map();
    kits.forEach((_, i) => {
      const note = current[i].note;
      if (!notes.has(note)) notes.set(note, []);
      notes.get(note).push(rowName(i, key));
    });
    const effects = find("effects"), installs = find("installs");
    frameworkTable(effects, [caption.task, caption.effect],
      [...notes].map(([note, names]) => [escapeHtml(names.join(", ")), escapeHtml(note)]));
    const commands = kits.map((_, i) => current[i].install ? listing(
      { name: caption.commands, lang: "shell", setup: "", source: current[i].install }, rowName(i, key)) : null).filter(Boolean);
    installs.replaceChildren(element("h3", { text: caption.terminal }), ...commands);
    effects.hidden = !notes.size;
    installs.hidden = !commands.length;
    showSources(key);
    pairs.removeAttribute("aria-busy");
    pairs.dataset.rendered = key;
  }

  function setView(mode) {
    viewMode = mode;
    pairs.classList.toggle("grid", mode === "gallery");
    for (const section of list) {
      const box = section.querySelector(".atlasSplit");
      if (!box) continue;
      if (mode === "source") box.dataset.only = "code";
      else delete box.dataset.only;
    }
    updateToolbar();
  }

  async function open(index, view) {
    examples.open = true;
    visual.value = view;
    frameworkCss.checked = reportCss.checked = true;
    expanded = false;
    setView("both");
    try {
      selected = fileGroup((await loadExample(index, view)).files[0]);
    } catch {}
    await update();
    const item = list[index];
    requestAnimationFrame(() => {
      item.scrollIntoView({ block: "start" });
      item.querySelector(".paneCode")?.focus({ preventScroll: true });
    });
  }

  const fullState = (on) => {
    lab.classList.toggle("expanded", on);
    full.textContent = on ? caption.exit : caption.screen;
  };
  full.type = gallery.type = solo.type = "button";
  full.addEventListener("click", async () => {
    if (document.fullscreenElement === lab) return document.exitFullscreen();
    if (lab.classList.contains("expanded")) return fullState(false);
    fullState(true);
    try { await lab.requestFullscreen(); } catch {}
  });
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement !== lab && lab.classList.contains("expanded")) fullState(false);
  });
  lab.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.fullscreenElement && lab.classList.contains("expanded")) {
      event.stopPropagation();
      fullState(false);
      full.focus();
    }
  });
  setupButton.addEventListener("click", () => {
    expanded = !expanded;
    updateToolbar();
    for (const node of pairs.querySelectorAll(".setupCode")) node.hidden = !expanded;
  });
  const changeStyles = () => {
    const key = visual.value;
    list.forEach((section, i) => { if (current[i]) renderResult(section, i, key); });
  };
  frameworkCss.addEventListener("change", changeStyles);
  reportCss.addEventListener("change", changeStyles);
  gallery.addEventListener("click", () => setView(viewMode === "gallery" ? "both" : "gallery"));
  solo.addEventListener("click", () => setView(viewMode === "source" ? "both" : "source"));
  for (const button of modes) {
    button.addEventListener("click", () => {
      if (button.dataset.mode === selected || !Object.keys(current).length) return;
      selected = button.dataset.mode;
      showSources(visual.value);
    });
  }
  visual.addEventListener("change", update);
  find("reset").addEventListener("click", () => {
    for (const item of list) {
      item.querySelector(".splitGrip")?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      const output = item.querySelector(".paneOutput");
      if (output) output.scrollTop = 0;
    }
    open(0, "layout");
  });

  const facts = find("facts");
  if (facts) facts.innerHTML = [2016, 2019, 2022, 2025].map((year) =>
    `<span>${year} &nbsp;<b>${Number(data.data.Differdange[year]).toLocaleString("en-GB")}</b></span>`).join("");
  const themeFile = find("themeFile");
  if (themeFile) themeFile.replaceChildren(listing(data.tremor_theme, caption.tremorSetup));
  const versions = find("versions");
  if (versions) versions.textContent = data.versions;
  const licenses = find("licenses");
  if (licenses) fetchText("frameworks/LICENSES.txt").then((text) => (licenses.textContent = text))
    .catch((error) => reportFailure(licenses, "Could not load the licence texts", error));

  updateToolbar();
  // Filled by update() when the examples fold first opens; hidden until then rather than empty.
  for (const node of [find("effects"), find("installs")]) if (node && !node.childElementCount) node.hidden = true;
  const ensure = () => { if (examples.open && !pairs.dataset.rendered) update(); };
  examples.addEventListener("toggle", ensure);
  let pending = null;
  try {
    pending = JSON.parse(sessionStorage.getItem(FRAMEWORK_OPEN) || "null");
    sessionStorage.removeItem(FRAMEWORK_OPEN);
  } catch {}
  if (pending && Number.isInteger(pending.index) && kits[pending.index]) open(pending.index, pending.view);
  else ensure();
  return { root: lab, open };
}

// ---------------------------------------------------------------- Plotly
async function initPlotly(group) {
  const data = await config("plotly");
  const { find } = scope(group.section, group.id);
  ["python", "javascript"].forEach((language, i) => {
    const chart = find(`chart${i}`);
    if (!chart) return;
    const result = chart.closest(".result");
    const pair = result.closest("[data-split-pair], .splitBody");
    const outputPane = pair?.lastElementChild;
    // The live chart belongs beside the saved output, not in the code pane.
    if (outputPane && !outputPane.contains(result)) outputPane.prepend(result);
    const saved = outputPane ? [...outputPane.children].filter((node) => node !== result) : [];
    const num = result.querySelector(".num"), state = result.querySelector(".state");
    chart.hidden = true;
    let dispose, days = data.default;
    const load = element("button", { type: "button", className: "atlas-interaction-load",
      text: `Load interactive ${language === "python" ? "Python" : "JavaScript"} chart (Plotly.js)` });
    const reset = element("button", { type: "button", className: "atlas-interaction-reset", text: "Reset", hidden: true });
    result.prepend(element("div", { className: "atlas-interaction-actions" }, load, reset));
    const read = () => {
      const y = chart.data?.[1]?.y;
      if (!y?.length) return;
      num.textContent = `Day 14 · ${y.at(-1).toFixed(2)} °C  ·  ${days}-day average`;
      state.textContent = (language === "javascript"
        ? "The browser calculates this line when the window changes."
        : "The browser selects one of seven lines calculated in Python.") +
        (days === 1 ? " The average equals each daily high." : ` The first average appears on day ${days}.`);
      const slider = chart.querySelector(".slider-container");
      if (slider) {
        for (const [name, value] of Object.entries({ role: "slider", tabindex: "0", "aria-label": "Averaging window in days",
          "aria-valuemin": data.windows[0], "aria-valuemax": data.windows.at(-1), "aria-valuenow": days })) slider.setAttribute(name, value);
      }
    };
    async function select(index) {
      const Plotly = window.Plotly, step = chart.layout.sliders[0].steps[index];
      days = data.windows[index];
      if (language === "javascript") chart.emit("plotly_sliderchange", { step, slider: { active: index } });
      else await Plotly.restyle(chart, ...structuredClone(step.args));
      await Plotly.relayout(chart, { "sliders[0].active": index });
      read();
    }
    chart.addEventListener("keydown", (event) => {
      if (!event.target.closest(".slider-container")) return;
      const change = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -99, End: 99 }[event.key];
      if (!change) return;
      event.preventDefault();
      const index = Math.min(data.windows.length - 1, Math.max(0, data.windows.indexOf(days) + change));
      select(index).then(() => chart.querySelector(".slider-container")?.focus({ preventScroll: true }));
    });
    load.addEventListener("click", async () => {
      load.disabled = true;
      load.textContent = "Loading Plotly.js…";
      try {
        const Plotly = await loadPlotly();
        const controllerModule = await controller("plotly");
        chart.hidden = false;
        dispose = await controllerModule.mount(Plotly, chart, data, language);
        cleanups.add(() => dispose?.());
        chart.on("plotly_sliderchange", (event) => {
          days = data.windows[event.slider.active];
          requestAnimationFrame(read);
        });
        chart.on("plotly_afterplot", read);
        read();
        load.hidden = true;
        reset.hidden = false;
        saved.forEach((node) => { node.hidden = true; node.dataset.atlasSavedHidden = ""; });
      } catch (error) {
        chart.hidden = true;
        load.disabled = false;
        load.textContent = "Retry loading the interactive chart";
        reportFailure(load.parentElement, "Could not load the interactive chart", error);
      }
    });
    reset.addEventListener("click", async () => {
      await select(data.windows.indexOf(data.default));
      await window.Plotly.relayout(chart, { "xaxis.autorange": true, "yaxis.autorange": true });
    });
  });
}

// ---------------------------------------------------------------- ROC
async function initRoc(group) {
  const holder = group.parts.find((node) => node.matches(".atlas-interaction-example"));
  if (!holder) return;
  const [data, roc, towns] = await Promise.all([config("roc"), controller("roc"), population()]);
  const slider = holder.querySelector('input[type="range"]');
  if (!slider) throw new Error("ROC slider missing");
  const output = holder.querySelector("output"), sliderReset = holder.querySelector(".sliderReset");
  const numbers = holder.querySelector(".numbers"), take = holder.querySelector(".take"), screen = holder.querySelector(".screen");
  const savedScreen = screen?.innerHTML, savedNumbers = numbers?.textContent, savedTake = take?.textContent;
  const pct = (value) => `${(value * 100).toFixed(2)}%`;
  const plural = (n, unit) => `${Math.abs(n)} ${n > 0 ? "more" : "fewer"} ${unit}${Math.abs(n) === 1 ? "" : "s"}`;
  const delta = (n, unit) => n ? plural(n, unit) : `the same number of ${unit}s`;
  let runner, live = false, busy = false;
  const run = element("button", { type: "button", className: "atlas-interaction-load", text: "Redraw the curve with Python (Pyodide, about 12 MB)" });
  const status = element("p", { className: "atlas-interaction-status", role: "status", hidden: true });
  slider.closest(".control")?.after(element("div", { className: "atlas-interaction-actions" }, run), status);

  const describe = (cutoff) => {
    const s = roc.summarize(data, towns, cutoff);
    const reference = cutoff === 12 ? 10 : 12, r = roc.summarize(data, towns, reference);
    const compare = cutoff === 10 && s.hits > r.hits && s.falseAlarms > r.falseAlarms
      ? `Lowering the threshold from 12% to 10% catches ${delta(s.hits - r.hits, "decline")} and raises ${delta(s.falseAlarms - r.falseAlarms, "false alarm")}.`
      : cutoff === 12 && s.hits < r.hits && s.falseAlarms < r.falseAlarms
        ? `Raising the threshold from 10% to 12% avoids ${r.falseAlarms - s.falseAlarms} false alarms but misses ${r.hits - s.hits} additional declines.`
        : `Compared with ${reference}%, this threshold gives ${delta(s.hits - r.hits, "detection")} and ${delta(s.falseAlarms - r.falseAlarms, "false alarm")}.`;
    return {
      numbers: `Detected ${s.hits} of ${s.positives} (${pct(s.y)}) · False alarms ${s.falseAlarms} of ${s.negatives} (${pct(s.x)})`,
      take: `${compare} ${s.alerts === 0
        ? "All scores fall below the threshold. No alerts means every decline is missed."
        : "The choice depends on the cost of missing a decline compared with investigating a false alarm."}`,
    };
  };
  const cutoff = () => data.controls[Number(slider.value)];
  async function draw(value) {
    if (!live || busy) return;
    busy = true;
    holder.setAttribute("aria-busy", "true");
    status.hidden = false;
    status.textContent = "Calculating in Python…";
    try {
      runner ??= roc.pythonRunner(data, towns, undefined, () => new Worker(`/assets/atlas-roc-worker.js${VERSION}`, { type: "module" }));
      const [fig, Plotly] = await Promise.all([runner.run(value), loadPlotly()]);
      const chart = element("div", { className: "chart atlas-roc-chart" });
      screen.replaceChildren(chart);
      await Plotly.newPlot(chart, fig.data, { ...fig.layout, autosize: true, margin: { l: 56, r: 16, t: 48, b: 48 } },
        { responsive: true, displayModeBar: false, scrollZoom: false });
      status.textContent = "Ran in Python (Pyodide).";
    } catch (error) {
      status.textContent = `Kept the previous result. ${String(error?.message || error).trim().split("\n").at(-1).slice(0, 200)}`;
    } finally {
      busy = false;
      holder.removeAttribute("aria-busy");
      if (live && cutoff() !== value) draw(cutoff());
    }
  }
  const sync = () => {
    const value = cutoff(), text = describe(value);
    output.textContent = `${value}%`;
    slider.setAttribute("aria-valuetext", `${value}%`);
    numbers.textContent = text.numbers;
    take.textContent = text.take;
    screen?.setAttribute("aria-label", text.numbers);
    if (sliderReset) sliderReset.disabled = value === data.default;
    if (!live && screen) screen.dataset.stale = String(value !== data.default);
  };
  slider.addEventListener("input", sync);
  slider.addEventListener("change", () => { sync(); draw(cutoff()); });
  sliderReset?.addEventListener("click", () => {
    slider.value = String(data.controls.indexOf(data.default));
    sync();
    if (live) draw(cutoff());
    else {
      screen.innerHTML = savedScreen;
      numbers.textContent = savedNumbers;
      take.textContent = savedTake;
    }
  });
  run.addEventListener("click", () => {
    live = true;
    run.hidden = true;
    delete screen.dataset.stale;
    cleanups.add(() => runner?.dispose());
    draw(cutoff());
  });
  sync();
  numbers.textContent = savedNumbers;
  take.textContent = savedTake;
}

// ---------------------------------------------------------------- SQLRooms
async function initSqlRooms(group) {
  const unit = [...group.section.querySelectorAll('.unit19[data-runtime="sql"]')]
    .find((node) => node.textContent.includes("mountRoom("));
  if (!unit || unit.dataset.atlasInteractionBound) return;
  unit.dataset.atlasInteractionBound = "";
  const data = await config("sqlrooms");
  const right = unit.querySelector(".right16");
  if (!right) throw new Error("SQLRooms result pane missing");
  // The catalogue's read-only source pane omits the review's Copy button; the host supplies it.
  const toolbar = unit.querySelector(".file16 .toolbar");
  if (toolbar && !toolbar.querySelector(".atlas-interaction-copy")) {
    const copy = element("button", { type: "button", className: "atlas-interaction-copy", text: data.labels.copy });
    copy.addEventListener("click", () => {
      const source = [...unit.querySelectorAll(".file16 pre.snippet.prerequisites, .file16 pre.snippet.listing")]
        .map((pre) => pre.textContent.trim()).join("\n\n");
      copyText(copy, source, data.labels);
    });
    toolbar.append(copy);
  }
  const saved = [...right.children];
  const host = element("div", { className: "atlas-sqlrooms-room", hidden: true });
  const start = element("button", { type: "button", className: "atlas-interaction-load", text: "Start live workspace (SQLRooms + DuckDB-Wasm)" });
  const close = element("button", { type: "button", className: "atlas-interaction-reset", text: data.labels.close, hidden: true });
  const status = element("p", { className: "atlas-interaction-status", role: "status", hidden: true });
  right.prepend(element("div", { className: "atlas-interaction-actions" }, start, close), status, host);
  let room;
  start.addEventListener("click", async () => {
    start.disabled = true;
    status.hidden = false;
    status.textContent = data.labels.loading;
    try {
      const [{ mountRoom, getJsDelivrBundles }, sql, towns] = await Promise.all([
        import(`/assets/atlas-sqlrooms.js${VERSION}`), controller("sqlrooms"), population()]);
      room = element("div", { className: "atlas-sqlrooms-mount" });
      host.replaceChildren(room);
      host.hidden = false;
      await mountRoom(room, getJsDelivrBundles(), sql.initializationQuery(data, towns));
      saved.forEach((node) => { node.hidden = true; });
      status.textContent = data.labels.live;
      start.hidden = true;
      close.hidden = false;
    } catch (error) {
      host.hidden = true;
      host.replaceChildren();
      start.disabled = false;
      status.textContent = `Could not start the workspace. ${String(error?.message || error).slice(0, 200)} The saved result remains below.`;
    }
  });
  close.addEventListener("click", () => {
    host.replaceChildren();
    host.hidden = true;
    saved.forEach((node) => { node.hidden = false; });
    status.hidden = true;
    close.hidden = true;
    start.hidden = false;
    start.disabled = false;
  });
}

// ---------------------------------------------------------------- Responsive design
// The supplied controller renders the measurement guide, CSS examples and seven-screen simulator
// into a shadow root with its own stylesheet (interactions/README.md). The catalogue section
// already shows the introduction, diagrams and readings, so the opening section and the external
// resources are removed from the mounted markup and the composed shells are hidden.
async function initResponsive(group) {
  const [data, styles, module] = await Promise.all([
    config("responsive"), fetchText("responsive/simulator.css"), controller("responsive")]);
  const template = document.createElement("template");
  template.innerHTML = data.markup;
  template.content.querySelector("section.opening")?.remove();
  for (const details of template.content.querySelectorAll(":scope > details")) {
    if (details.querySelector(":scope > footer")) details.remove();
  }
  const markup = [...template.content.childNodes]
    .map((node) => node.nodeType === Node.ELEMENT_NODE ? node.outerHTML : node.textContent).join("");
  const kept = (part) => part.matches("p.note");
  const anchor = group.parts.find((part) => !kept(part) && !part.matches("figure"));
  if (!anchor) throw new Error("Missing responsive design placement");
  const host = element("div", { className: "atlas-responsive", id: `${group.id}-host` });
  anchor.before(host);
  const cleanup = module.mount(host, data, markup, styles);
  cleanups.add(cleanup);
  for (const part of group.parts) {
    if (!kept(part)) part.hidden = true;
  }
  // Links inside the catalogue text address the composed ids; follow them into the shadow root.
  group.section.addEventListener("click", (event) => {
    const link = event.target.closest(`a[href^="#${CSS.escape(group.id)}-"]`);
    const target = link && host.shadowRoot?.getElementById(link.hash.slice(group.id.length + 2));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ block: "start" });
  });
}

const UNITS = {
  iot: initIot,
  responsive: initResponsive,
  "hugging-face": initHuggingFace,
  frameworks: initFrameworks,
  plotly: initPlotly,
  roc: initRoc,
  sqlrooms: initSqlRooms,
};

export function initializeInteractions(section) {
  if (!section || bound.has(section)) return Promise.resolve();
  const groups = collect(section);
  if (!groups.size) return Promise.resolve();
  bound.add(section);
  repairLabels(section);
  installSectionDelegates(section);
  section.dataset.atlasInteractions = "loading";
  return Promise.all([...groups.values()].map(async (group) => {
    const init = UNITS[group.unit];
    if (!init) return reportFailure(group.parts[0], `Unknown interaction unit ${group.unit}`);
    try {
      await init({ ...group, section });
      for (const part of group.parts) part.dataset.atlasInteractionReady = "";
    } catch (error) {
      reportFailure(group.parts.at(-1), "This interactive example could not start", error);
    }
  })).finally(() => {
    window.atlasSplit?.scan(section);
    section.dataset.atlasInteractions = "ready";
  });
}

export function disposeInteractions() {
  for (const cleanup of cleanups) {
    try { cleanup(); } catch {}
  }
  cleanups.clear();
}
addEventListener("pagehide", disposeInteractions);
