const examples = __ATLAS_ROC__;
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const data = {},
  pending = new Map(),
  sent = new Set();
let serial = 0,
  worker,
  pySent = false;
function payload(key) {
  return (data[key] ??= JSON.parse($("#data-" + key).textContent));
}
function newWorker() {
  const u = URL.createObjectURL(
    new Blob([$("#engine").textContent], { type: "text/javascript" }),
  );
  const instance = new Worker(u);
  URL.revokeObjectURL(u);
  return instance;
}
function terminate() {
  if (worker) worker.terminate();
  worker = null;
  sent.clear();
  pySent = false;
  const waiting = [...pending.values()];
  pending.clear();
  for (const callback of waiting) callback({ error: "Please retry." });
}
async function request(i, value, lang, edited) {
  const item = examples[i],
    key = item.key,
    id = ++serial,
    d = { key, i, value, lang, id, code: item[lang], edited };
  if (edited) {
    d.source = payload(key);
    if (lang === "py") d.engine = $("#python").textContent;
    const isolated = newWorker();
    return new Promise((resolve, reject) => {
      const done = (obj) => {
        clearTimeout(limit);
        isolated.terminate();
        if (obj.error) reject(Error(obj.error));
        else resolve(obj);
      };
      const limit = setTimeout(
        () => done({ error: "Code timed out. Check the listing." }),
        25000,
      );
      isolated.onmessage = (e) => done(e.data);
      isolated.onerror = () =>
        done({ error: "Please check the listing and retry." });
      isolated.postMessage(d);
    });
  }
  if (!worker) {
    worker = newWorker();
    worker.onmessage = (e) => {
      const cb = pending.get(e.data.id);
      pending.delete(e.data.id);
      cb?.(e.data);
      if (e.data.error) terminate();
    };
    worker.onerror = terminate;
  }
  if (!sent.has(key)) {
    d.source = payload(key);
    sent.add(key);
  }
  if (lang === "py" && !pySent) {
    d.engine = $("#python").textContent;
    pySent = true;
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(terminate, 40000);
    pending.set(id, (x) => {
      clearTimeout(timer);
      if (x.error) reject(Error(x.error));
      else resolve(x);
    });
    worker.postMessage(d);
  });
}
let plotJob;
async function loadPlots() {
  if (!plotJob)
    plotJob = (async () => {
      const bytes = Uint8Array.from(atob($("#bundle").textContent), (c) =>
        c.charCodeAt(0),
      );
      const stream = new Blob([bytes])
        .stream()
        .pipeThrough(new DecompressionStream("gzip"));
      const script = document.createElement("script");
      script.textContent = await new Response(stream).text();
      document.head.append(script);
      script.remove();
      if (!window.Plotly)
        throw Error("The offline chart library could not start.");
    })().catch((e) => {
      plotJob = null;
      throw e;
    });
  return plotJob;
}

function stats(i, fig, v, raw) {
  const [a, b, c] = fig.data,
    towns = Object.values(raw),
    n = towns.length;
  const pct = (x) => (x * 100).toFixed(2) + "%",
    num = (x) => x.toLocaleString("en-GB");
  if (i === 0) {
    const fell = (t) => t.counts.at(-2) < t.counts.at(-3);
    const p = towns.filter(fell).length;
    const hits = Math.round(b.y[0] * p),
      alerts = Math.round(b.x[0] * (n - p));
    const reference = v === 12 ? 10 : 12,
      ref = towns.filter((t) => t.score >= reference / 100),
      base = ref.filter(fell).length;
    const delta = (change, unit) =>
      change
        ? Math.abs(change) +
          (change > 0 ? " more " : " fewer ") +
          unit +
          (Math.abs(change) === 1 ? "" : "s")
        : "the same number of " + unit + "s";
    const compare =
      v === 10 && hits > base && alerts > ref.length - base
        ? "Lowering the threshold from 12% to 10% catches " +
          delta(hits - base, "decline") +
          " and raises " +
          delta(alerts - (ref.length - base), "false alarm") +
          "."
        : v === 12 && hits < base && alerts < ref.length - base
          ? "Raising the threshold from 10% to 12% avoids " +
            (ref.length - base - alerts) +
            " false alarms but misses " +
            (base - hits) +
            " additional declines."
          : "Compared with " +
            reference +
            "%, this threshold gives " +
            delta(hits - base, "detection") +
            " and " +
            delta(alerts - (ref.length - base), "false alarm") +
            ".";
    return [
      "Detected " +
        hits +
        " of " +
        p +
        " (" +
        pct(b.y[0]) +
        ") · False alarms " +
        alerts +
        " of " +
        (n - p) +
        " (" +
        pct(b.x[0]) +
        ")",
      compare +
        " " +
        (hits + alerts === 0
          ? "All scores fall below the threshold. No alerts means every decline is missed."
          : "The choice depends on the cost of missing a decline compared with investigating a false alarm."),
    ];
  }
  if (i === 1) {
    const low = c.x[0],
      high = c.x.at(-1),
      days = raw.filter((t) => low <= t && t <= high);
    let probability = 0;
    for (let j = 0; j < 2000; j++) {
      const z = (v * (j + 0.5)) / 2000;
      probability +=
        (Math.exp((-z * z) / 2) * 2 * v) / 2000 / Math.sqrt(2 * Math.PI);
    }
    const included =
      (Math.ceil(low * 10) / 10).toFixed(1) +
      "–" +
      (Math.floor(high * 10) / 10).toFixed(1) +
      " °C";
    return [
      days.length +
        " of " +
        n +
        " days (" +
        pct(days.length / n) +
        ") · Normal model " +
        pct(probability),
      "At the recorded precision, the interval includes " +
        included +
        ". The observed share is " +
        Math.abs(100 * (days.length / n - probability)).toFixed(2) +
        " percentage points " +
        (days.length / n > probability ? "above" : "below") +
        " the model prediction. The shaded area represents the model probability.",
    ];
  }
  if (i === 2) {
    const annual = a.y[a.x.indexOf(2023)],
      smoothed = b.y[b.x.indexOf(2023)];
    return [
      "2023 growth " +
        annual.toFixed(2) +
        "% · " +
        v +
        "-year mean " +
        smoothed.toFixed(2) +
        "%",
      "The shaded years " +
        (2024 - v) +
        "–2023 contribute to the highlighted mean. A longer window can bring higher earlier values back into the average. The first mean needs " +
        v +
        " complete years of growth.",
    ];
  }
  if (i === 3) {
    const explanation =
      v === 0.5
        ? "One step reaches the mean for this loss function."
        : v === 1
          ? "The estimate switches sides at a fixed distance. It never settles."
          : v > 1
            ? "The distance from the mean grows by 10% at every step. The squared distance grows by 21%."
            : v > 0.5
              ? "The estimate crosses the mean each step, getting closer each time."
              : "Each step approaches the mean from below.";
    return [
      "After 10 steps " +
        a.y.at(-1).toFixed(2) +
        " °C · Mean " +
        b.y[0].toFixed(2) +
        " °C",
      explanation +
        " Compare 0.5, 1 and 1.05. These rates depend on the chosen loss.",
    ];
  }
  if (i === 4) {
    const [before, after] = a.y;
    return [
      "Growth " +
        pct((after - before) / before) +
        " · Second bar ÷ first bar " +
        ((after - v) / (before - v)).toFixed(2) +
        "×",
      "The visible lengths represent " +
        num(before - v) +
        " and " +
        num(after - v) +
        " residents. The increase stays at " +
        num(after - before) +
        ". " +
        (v
          ? "A cropped baseline exaggerates the change."
          : "Starting at zero makes bar lengths proportional to the totals."),
    ];
  }
  const rows = a.y.map((name, j) => [
    name,
    a.z[j][0],
    a.z[j][0] + a.z[j][1],
    b.z[j][0],
  ]);
  const leaders = (k) =>
    rows
      .filter((r) => r[k] === Math.max(...rows.map((x) => x[k])))
      .map((r) => r[0])
      .join(", ");
  const compare = (name) => {
    const r = rows.find((x) => x[0] === name);
    return (
      name + " has " + r[1] + " of " + r[2] + " (" + r[3].toFixed(1) + "%)"
    );
  };
  return [
    "Highest count · " + leaders(1) + " — Highest share · " + leaders(3),
    compare("Esch") +
      ". " +
      compare("Capellen") +
      ". Each municipality counts once. The shares use the total in each canton.",
    rows,
  ];
}
function options(fig, width) {
  const x = structuredClone(fig.layout || {}),
    small = width < 470,
    heat = fig.data[0].type === "heatmap";
  const size = small ? 10 : 12;
  for (const k of ["xaxis", "xaxis2", "yaxis"]) {
    if (!x[k]) continue;
    const ax = x[k],
      title = typeof ax.title === "string" ? ax.title : ax.title?.text;
    ax.fixedrange = true;
    ax.automargin = true;
    ax.gridcolor = "#e4edf1";
    if (title) ax.title = { text: title, font: { size }, standoff: 6 };
    if (heat && k !== "yaxis") ax.side = "top";
    if (title === "Year") ax.dtick = small ? 4 : 2;
  }
  if (x.title)
    x.title = {
      text: typeof x.title === "string" ? x.title : x.title.text,
      font: { size: small ? 11 : 14 },
      x: 0.5,
    };
  const legend = {
    orientation: "h",
    y: 1.04,
    yanchor: "bottom",
    x: 0,
    font: { size: small ? 9 : 11 },
  };
  const margin = heat
    ? { l: small ? 75 : 99, r: 7, t: x.title ? 87 : 52, b: 8 }
    : { l: small ? 43 : 53, r: 18, b: 44, t: x.title ? 59 : 45 };
  return {
    ...x,
    colorway: ["#246898", "#bd5415", "#128576"],
    font: { family: "Arial, sans-serif", size, color: "#163b54" },
    legend,
    margin,
    autosize: true,
  };
}
async function plot(el, fig) {
  if (!window.Plotly) await loadPlots();
  const width = el.clientWidth || 560;
  const tr = structuredClone(fig.data);
  if (tr[0].type === "heatmap")
    for (const t of tr) {
      t.textfont = { size: width < 385 ? 10 : 12 };
      t.xgap = 2;
      t.ygap = 2;
    }
  await Plotly.newPlot(el, tr, options(fig, width), {
    displayModeBar: false,
    responsive: true,
    scrollZoom: false,
  });
}

const format = (i, v) =>
  i === 0 || i === 5 ? v + "%" : i === 1 ? v + " σ" : v.toLocaleString("en-GB");
const pages = all("#content > section");
function colour(node, source) {
  node.replaceChildren();
  const parts = source.split(
    /(#[^\n]*|\/\/[^\n]*|"[^"\n]*"|\b(?:import|for|in|return|const|let|def|from|as|with|if|else|of|await|function|new|true|false|True|False)\b|\b[0-9]+(?:\.[0-9]+)?\b)/g,
  );
  for (let n = 0; n < parts.length; n++) {
    if (n % 2 === 0) {
      node.append(parts[n]);
      continue;
    }
    const span = document.createElement("span"),
      val = parts[n];
    span.className =
      val.startsWith("#") || val.startsWith("//")
        ? "hljs-comment"
        : /^["0-9]/.test(val)
          ? "hljs-number"
          : "hljs-keyword";
    span.textContent = val;
    node.append(span);
  }
}
function mount(group, i, language) {
  const find = (s) => group.querySelector(s),
    item = examples[i],
    lang = item[language];
  const shell = find(".snippet"),
    pair = find(".pair"),
    head = find(".codehead");
  atlasSplit.attach(pair, find(".source"), find(".result"), shell);
  find(".splitControls").prepend(head);
  const grip = find(".splitGrip");
  for (const e of ["pointerdown", "keydown"])
    grip.addEventListener(e, () => shell.setAttribute("data-resized", ""));
  grip.addEventListener("dblclick", () =>
    shell.removeAttribute("data-resized"),
  );
  const control = find("input"),
    setup = find(".atlas-sample-setup"),
    code = find(".code textarea"),
    prep = find(".prep textarea");
  const panel = find(".screen"),
    run = find(".run"),
    status = find(".status"),
    reset = find(".reset"),
    copy = find(".copy");
  const initialReading = find(".reading").innerHTML,
    initialImage = panel.innerHTML;
  let index = item.default,
    busy = false,
    customOutput = false;
  const sliderReset = find(".sliderReset");
  const src = (j) => lang.code.replace("VALUE", String(item.controls[j]));
  const originalSetup = lang.setup;
  const custom = () =>
    code.value !== src(index) || prep.value !== originalSetup;
  const program = () => prep.value + "\n\n" + code.value;
  function notice(message) {
    status.textContent = message;
    status.hidden = !message;
  }
  function updateEditor(el) {
    colour(el.previousElementSibling.firstElementChild, el.value + "\n");
  }
  function sync() {
    const v = item.controls[index];
    control.value = index;
    control.setAttribute("aria-valuetext", format(i, v));
    find("output").textContent = format(i, v);
    control.disabled = busy || custom() || customOutput;
    sliderReset.disabled =
      busy || custom() || customOutput || index === item.default;
    reset.hidden = index === item.default && !custom() && !customOutput;
    for (const field of [code, prep]) updateEditor(field);
  }
  function lock(value) {
    busy = value;
    group.setAttribute("aria-busy", String(value));
    run.disabled = reset.disabled = copy.disabled = value;
    code.readOnly = prep.readOnly = value;
    sync();
  }
  function replaceImage(el) {
    const prev = panel.firstElementChild;
    if (prev && prev.classList.contains("js-plotly-plot")) Plotly.purge(prev);
    panel.replaceChildren(el);
  }
  function fit() {
    const plot = panel.querySelector(".js-plotly-plot");
    if (plot && panel.clientWidth > 0)
      Plotly.Plots.resize(plot).catch(() => {});
  }
  new ResizeObserver(fit).observe(panel);
  for (const el of [prep, code])
    el.oninput = () => {
      sync();
      notice(
        "Code changed. Run to update the plot or reset the example to use the slider.",
      );
    };
  find(".setupSlot").append(find(".prep"));
  setup.ontoggle = () => {
    find(".setupSlot").hidden = !setup.open;
  };
  const info = find(".atlas-run-info");
  info.onclick = () => {
    const t = find(".runtime");
    t.hidden = !t.hidden;
    info.setAttribute("aria-expanded", !t.hidden);
  };
  group.ontoggle = () => {
    if (group.open) requestAnimationFrame(fit);
  };
  async function render(j) {
    if (busy) return;
    const edited = custom(),
      v = item.controls[j];
    lock(true);
    notice("Calculating…");
    let next;
    try {
      const { fig } = await request(i, v, language, edited ? program() : null);
      const values = edited ? null : stats(i, fig, v, payload(item.key));
      next = document.createElement("div");
      next.className = i === 5 ? "chart heat" : "chart";
      next.style.width = (panel.clientWidth || 480) + "px";
      next.style.position = "fixed";
      next.style.visibility = "hidden";
      document.body.append(next);
      await plot(next, fig);
      replaceImage(next);
      next.style.cssText = "";
      fit();
      customOutput = edited;
      find(".reading").hidden = edited;
      find(".control").hidden = edited;
      panel.setAttribute(
        "aria-label",
        edited ? "Plot from edited code" : values[0],
      );
      if (!edited) {
        find(".numbers").textContent = values[0];
        find(".take").textContent = values[1];
        if (values[2])
          find("tbody").innerHTML = values[2]
            .map(
              (x) =>
                "<tr><td>" +
                x[0] +
                "</td><td>" +
                x[1] +
                " / " +
                x[2] +
                "</td><td>" +
                x[3].toFixed(1) +
                "%</td></tr>",
            )
            .join("");
        index = j;
        code.value = src(j);
      }
      notice(
        "Ran in " +
          group.dataset.tech +
          (edited
            ? " · Custom result. Reset to restore the slider and interpretation."
            : ""),
      );
    } catch (e) {
      if (next && next.parentNode === document.body) next.remove();
      notice(
        "Kept the previous result. " +
          String(e.message).trim().split("\n").at(-1).slice(0, 200),
      );
    } finally {
      lock(false);
    }
  }
  reset.onclick = () => {
    index = item.default;
    code.value = src(index);
    prep.value = originalSetup;
    const image = document.createElement("template");
    image.innerHTML = initialImage;
    replaceImage(image.content.firstElementChild);
    panel.setAttribute("aria-label", panel.querySelector("img").alt);
    find(".reading").innerHTML = initialReading;
    find(".reading").hidden = false;
    customOutput = false;
    find(".control").hidden = false;
    notice("");
    sync();
  };
  copy.onclick = async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(program());
      copied = true;
    } catch {
      const box = document.createElement("textarea");
      box.value = program();
      shell.append(box);
      box.select();
      copied = document.execCommand("copy");
      box.remove();
    }
    copy.textContent = copied ? "Copied" : "Copy failed";
    setTimeout(() => (copy.textContent = "Copy"), 1400);
  };
  sliderReset.onclick = () => {
    if (!busy && !custom() && !customOutput) reset.click();
  };
  run.onclick = () => render(index);
  control.oninput = () => {
    find("output").textContent = format(i, item.controls[+control.value]);
  };
  control.onchange = () => render(+control.value);
  sync();
}
function navigate() {
  let name = location.hash.slice(1);
  if (name === "heatmap-denominators") name = "counts-and-percentages";
  if (name.startsWith("code-heatmap-denominators"))
    name = name.replace("heatmap-denominators", "counts-and-percentages");
  if (name === "code-lu-classification-thresholds-roc-2-js")
    name = "code-lu-classification-thresholds-roc-2";
  const target = document.getElementById(name),
    requested = target?.closest(".exampleCode");
  const page = target?.closest("#content > section") || pages[0];
  pages.forEach((a, i) => {
    a.hidden = a !== page;
    a === page
      ? all("nav a")[i].setAttribute("aria-current", "page")
      : all("nav a")[i].removeAttribute("aria-current");
  });
  if (requested) {
    for (const el of page.querySelectorAll(".exampleCode"))
      el.open = el === requested;
    requested.querySelector("summary").focus({ preventScroll: true });
    requested.scrollIntoView();
  } else window.scrollTo(0, 0);
  document.title = page.querySelector("h1").textContent + " · Data-Science.lu";
}
for (const a of all("[download]"))
  a.onclick = () => {
    const link = URL.createObjectURL(
      new Blob([$("#data-" + a.dataset.key).textContent], {
        type: "application/json",
      }),
    );
    a.href = link;
    setTimeout(() => URL.revokeObjectURL(link), 5000);
  };
const explorer = $("#inputs");
for (const a of all("[data-explore]"))
  a.onclick = () => {
    const key = a.dataset.explore,
      rows = payload(key),
      pop = key === "population",
      head = explorer.querySelector("thead tr"),
      body = explorer.querySelector("tbody");
    explorer.querySelector("h2").textContent = key + ".json";
    explorer.querySelector("[data-description]").textContent =
      examples[pop ? 0 : 1].description;
    explorer.querySelector("a").dataset.key = key;
    explorer.querySelector("a").download = key + ".json";
    const columns = pop
      ? ["Municipality", "2024", "2025", "2026", "2025 score"]
      : ["Date", "High (°C)"];
    const values = pop
      ? Object.values(rows).map((t) => [
          t.name,
          ...t.counts.slice(-3),
          (t.score * 100).toFixed(2) + "%",
        ])
      : rows.map((h, i) => [
          (i % 31) + 1 + " July " + (1991 + Math.floor(i / 31)),
          h.toFixed(1),
        ]);
    function fill(tr, list, kind) {
      tr.replaceChildren(
        ...list.map((v) => {
          const td = document.createElement(kind);
          td.textContent = v;
          return td;
        }),
      );
    }
    fill(head, columns, "th");
    body.replaceChildren(
      ...values.map((r) => {
        const tr = document.createElement("tr");
        fill(tr, r, "td");
        return tr;
      }),
    );
    explorer.showModal();
    explorer.querySelector(".tableWrap").scrollTop = 0;
  };
explorer.querySelector("button").onclick = () => explorer.close();
const modal = $("#large");
for (const button of all(".zoom"))
  button.onclick = () => {
    const pic = button.querySelector("img"),
      big = modal.querySelector("img");
    big.src = pic.currentSrc;
    big.alt = pic.alt;
    modal.showModal();
    modal.scrollTo(0, 0);
  };
modal.querySelector("button").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
pages.forEach((page, i) =>
  page
    .querySelectorAll(".exampleCode")
    .forEach((group) =>
      mount(group, i, group.dataset.tech === "Python" ? "py" : "js"),
    ),
);
navigate();
addEventListener("hashchange", navigate);
