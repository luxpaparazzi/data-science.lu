const data = __ATLAS_HUGGING_FACE__;
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  pane = $("#content"),
  chapters = all("#content>section"),
  nav = all('.list a[href^="#"]');
let current = 0;
function track() {
  current = Math.max(
    0,
    chapters.filter(
      (x) =>
        x.getBoundingClientRect().top <= pane.getBoundingClientRect().top + 42,
    ).length - 1,
  );
  nav.forEach((a, i) => {
    a.classList.toggle("active", i === current);
    a.setAttribute("aria-current", i === current ? "location" : "false");
  });
  $("#position").textContent = current + 1 + " / " + chapters.length;
  $("#prev").disabled = !current;
  $("#next").disabled = current === chapters.length - 1;
}
pane.onscroll = track;
function layout() {
  let v = $("#view").selectedIndex;
  pane.classList.toggle(
    "narrow",
    v === 2 ||
      (!v &&
        (pane.clientWidth < 721 ||
          pane.clientHeight > pane.clientWidth ||
          innerHeight > innerWidth)),
  );
  track();
}
$("#view").onchange = layout;
window.addEventListener("resize", layout);
layout();
$("#menu").onclick = () => {
  $("#panel").classList.add("open");
  $("#closeNav").focus();
};
function closeMenu() {
  $("#panel").classList.remove("open");
}
$("#closeNav").onclick = () => {
  closeMenu();
  $("#menu").focus();
};
document.onkeydown = (e) => {
  if (e.key === "Escape") closeMenu();
};
all('a[href^="#"]').forEach((a) => (a.onclick = closeMenu));
$("#prev").onclick = () => (location.hash = chapters[current - 1].id);
$("#next").onclick = () => (location.hash = chapters[current + 1].id);
all('a[href^="https"]').forEach((a) => {
  a.target = "_blank";
  a.rel = "noopener";
});
function meter(label, value, fraction, i) {
  return (
    '<div class="meter c' +
    i +
    '"><b>' +
    label +
    '</b><div><span style="width:' +
    100 * fraction +
    '%"></span></div><strong>' +
    value +
    "</strong></div>"
  );
}
function weights() {
  let n = +$("#size").value;
  $("#weights").innerHTML = [16, 8, 4]
    .map((x, i) =>
      meter(
        x + " " + data.widget.weights[1],
        (n * x) / 8 + " GB",
        x / 16,
        i + 1,
      ),
    )
    .join("");
}
function bill() {
  const names = data.widget.bill,
    cfg = data.billing,
    m = $("#minutes"),
    max = +$("#period").value * 1440;
  m.max = String(max);
  if (!m.value || !m.checkValidity()) {
    $("#bill").textContent = names[3] + " " + max.toLocaleString("en-GB") + ".";
    return;
  }
  const cost = +$("#hardware").value * (+m.value / 60);
  $("#bill").textContent = [
    names[8] +
      " · " +
      Math.floor(m.value / 60) +
      " " +
      names[9] +
      " " +
      (m.value % 60) +
      " " +
      names[10],
    names[5] + " · $" + cfg.base.toFixed(2),
    names[6] + " · $" + cost.toFixed(2),
    names[2] + " · $" + (cfg.base + cost).toFixed(2),
  ].join("\n");
}
$("#size").onchange = weights;
$("#hardware").onchange = $("#period").onchange = $("#minutes").oninput = bill;
$("#full").onclick = () => {
  $("#minutes").value = $("#period").value * 1440;
  bill();
};
weights();
bill();
all(".reset").forEach(
  (b) =>
    (b.onclick = () => {
      let root = b.closest(".controls");
      root.querySelectorAll("input,select").forEach((e) => {
        if (e.tagName === "SELECT") e.selectedIndex = +e.dataset.start || 0;
        else e.value = e.defaultValue;
      });
      weights();
      bill();
    }),
);
all(".controls select").forEach((el) => {
  let holder = document.createElement("span"),
    txt = document.createElement("span");
  holder.className = "picker";
  el.before(holder);
  holder.append(el, txt);
  txt.setAttribute("aria-hidden", "true");
  let show = () => (txt.textContent = el.selectedOptions[0].textContent);
  el.addEventListener("change", show);
  el.closest(".controls")
    .querySelector(".reset")
    .addEventListener("click", show);
  show();
});
function setupModel(kind) {
  const isQ = kind === "qwen",
    v = data.panel,
    cfg = isQ ? data.qwen : data.ui;
  const field = $(isQ ? "#qmsg" : "#review"),
    button = $(isQ ? "#qrun" : "#load"),
    restore = $(isQ ? "#qreset" : "#resetSentiment"),
    status = $(isQ ? "#qstatus" : "#status");
  const description = status.parentElement.querySelector("small");
  let pipe = null,
    version = 0;
  field.oninput = () => {
    version++;
    status.textContent = field.value.trim() ? (isQ ? v.qReady : v.ready) : "";
  };
  restore.onclick = () => {
    version++;
    field.value = field.defaultValue;
    status.textContent = "";
    field.focus();
  };
  button.onclick = async () => {
    const text = field.value.trim(),
      instance = ++version;
    if (!text) {
      status.textContent = isQ ? cfg.empty : data.widget.model[1];
      return;
    }
    button.disabled = true;
    status.textContent = pipe && !isQ ? cfg.working : cfg.loading;
    try {
      if (!pipe) {
        const { pipeline, env } = await import(data.cdn);
        env.allowLocalModels = false;
        env.backends.onnx.wasm.numThreads = 1;
        pipe = await pipeline(
          isQ ? "text-generation" : "sentiment-analysis",
          isQ ? cfg.id : data.model,
          {
            device: "wasm",
            dtype: "q8",
            revision: isQ ? cfg.revision : data.versions.distilbert,
          },
        );
        description.textContent = isQ ? v.qAgain : v.again;
        button.textContent = cfg.again;
      }
      if (instance !== version) return;
      let answer;
      if (isQ) {
        const prompt = [cfg.instruction, cfg.prompt + text, cfg.suffix].join(
          "\n",
        );
        const [result] = await pipe([{ role: "user", content: prompt }], {
          max_new_tokens: 24,
          do_sample: false,
        });
        answer = result.generated_text.at(-1).content;
        const contains = (answer.match(/[0-9]+/g) || []).includes(cfg.expected);
        const format = /^[0-9]+$/.test(answer);
        const value =
          text === cfg.message
            ? cfg.valueCheck + " · " + (contains ? cfg.yes : cfg.no)
            : cfg.unknown;
        answer +=
          "\n" +
          value +
          "\n" +
          cfg.formatCheck +
          " · " +
          (format ? cfg.yes : cfg.no);
      } else {
        const [result] = await pipe(text);
        answer = result.label + " · " + v.score + " " + result.score.toFixed(4);
      }
      if (instance === version)
        status.textContent = (isQ ? v.qLive : v.new) + "\n" + answer;
    } catch (error) {
      if (instance === version)
        status.textContent = isQ ? cfg.failure : cfg.offline;
    } finally {
      button.disabled = false;
    }
  };
}
setupModel("model");
setupModel("qwen");
all(".copy").forEach(
  (button) =>
    (button.onclick = async () => {
      const pane = button.parentElement;
      const source = [...pane.querySelectorAll("pre.imports,pre.source")]
        .map((e) => e.textContent)
        .join("\n\n");
      try {
        await navigator.clipboard.writeText(source);
        button.textContent = data.ui.copied;
      } catch {
        const temp = document.createElement("textarea");
        temp.value = source;
        document.body.append(temp);
        temp.select();
        button.textContent = document.execCommand("copy")
          ? data.ui.copied
          : data.ui.nocopy;
        temp.remove();
      }
      setTimeout(() => (button.textContent = data.ui.copy), 1600);
    }),
);
$("#getrow").onclick = async function () {
  const spec = data.rowdemo,
    out = $("#rowout");
  this.disabled = true;
  out.textContent = spec.waiting;
  try {
    const url = new URL(spec.url);
    url.search = new URLSearchParams(spec.params);
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    const { rows } = await response.json();
    const { text, label } = rows[0].row;
    out.textContent =
      spec.prefix +
      text.slice(0, spec.length) +
      "…\n" +
      spec.label +
      label +
      " (" +
      spec.fields[label] +
      ")";
    this.textContent = spec.done;
    this.dataset.loaded = "1";
  } catch (error) {
    out.textContent = spec.failed;
  } finally {
    this.disabled = !!this.dataset.loaded;
  }
};

function reveal() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  if (target.matches("details")) target.open = true;
  requestAnimationFrame(() => {
    target.scrollIntoView({ block: "start" });
    track();
  });
}
all('a[href^="#"]').forEach((a) =>
  a.addEventListener("click", () => {
    if (a.hash === location.hash) reveal();
  }),
);
window.addEventListener("hashchange", reveal);
reveal();
