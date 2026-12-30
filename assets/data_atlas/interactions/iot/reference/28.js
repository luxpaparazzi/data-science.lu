const ui = __ATLAS_UI__,
  data = __ATLAS_IOT__;
document.querySelectorAll("button.cp").forEach((button) =>
  button.addEventListener("click", async () => {
    const source = JSON.parse(
      document.getElementById("src-" + button.dataset.src).textContent,
    );
    let success = false;
    try {
      await navigator.clipboard.writeText(source);
      success = true;
    } catch (error) {
      const area = document.createElement("textarea");
      area.value = source;
      document.body.append(area);
      area.select();
      try {
        success = document.execCommand("copy");
      } catch (e) {}
      area.remove();
      button.focus({ preventScroll: true });
    }
    button.textContent = success ? ui.copied : ui.failed;
    setTimeout(() => (button.textContent = ui.copy), 1700);
  }),
);

const byId = (id) => document.getElementById(id);
const app = byId("content"),
  side = byId("side"),
  menu = byId("toggle"),
  mode = byId("mode"),
  viewer = byId("zoom");
const nav = [...side.querySelectorAll("a")],
  ids = nav.map((a) => a.hash.slice(1)),
  pages = ids.map(byId);
const controls = byId("display"),
  field = byId("find"),
  results = byId("matches");
const toolbar = byId("toolbar"),
  primary = byId("mainReading"),
  other = byId("moreReading");
const titleOf = (section) =>
  section.querySelector(".subject h1,.subject h2").textContent;
const groupOf = (section) =>
  data.groupNames[+section.dataset.group] || ui.subtitle;
const clean = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/₂/g, "2")
    .replace(/[^a-z0-9]/g, "");
const terms = pages.map((s) =>
  clean(
    [
      titleOf(s),
      groupOf(s),
      s.querySelector(".subject p").textContent,
      data.keywords[s.id] || "",
    ].join(" "),
  ),
);
let active,
  showingOther = false,
  scrollTick = 0;
function collapseFind() {
  results.hidden = true;
  field.value = "";
}
function toggleSide(open) {
  side.classList.toggle("isopen", open);
  menu.setAttribute("aria-expanded", String(open));
}
function offset() {
  return toolbar.getBoundingClientRect().bottom + 14;
}
function highlight(section) {
  if (active === section) return;
  active = section;
  const index = pages.indexOf(section);
  nav.forEach((a, i) => {
    if (i === index) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const current = nav[index];
  byId("context").open = showingOther;
  side
    .querySelectorAll(".branch")
    .forEach((b) => (b.open = b.contains(current)));
  byId("crumb").textContent = groupOf(section);
  const number = index,
    size = showingOther
      ? pages.length - data.primaryCount - 1
      : data.primaryCount;
  byId("pos").textContent =
    section.id === "recap"
      ? ui.summary
      : number + 1 - (showingOther ? data.primaryCount + 1 : 0) + " / " + size;
  document.title = titleOf(section) + " · " + ui.brand;
  const link = current.getBoundingClientRect(),
    box = side.getBoundingClientRect();
  if (side.clientHeight && (link.bottom > box.bottom || link.top < box.top))
    side.scrollTop += link.top - box.top - box.height * 0.3;
}
function currentPage() {
  const source = showingOther ? other : primary;
  if (
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 3
  )
    return source.lastElementChild;
  let picked = source.firstElementChild;
  for (const el of source.children) {
    if (el.getBoundingClientRect().top > offset() + 12) break;
    picked = el;
  }
  return picked;
}
function locate(id, focus = true) {
  const key = ids.includes(id) ? id : data.aliases[id] || data.launch,
    section = byId(key);
  collapseFind();
  toggleSide(false);
  controls.open = false;
  showingOther = section.parentNode === other;
  primary.hidden = showingOther;
  other.hidden = !showingOther;
  highlight(section);
  jump(section);
  if (focus)
    section
      .querySelector(".subject h1,.subject h2")
      .focus({ preventScroll: true });
}
function jump(node, margin = 0) {
  const target = scrollY + node.getBoundingClientRect().top - offset() + margin;
  window.scrollTo({ top: Math.max(0, target), behavior: "instant" });
}
function go(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  locate(hash.slice(1));
}
function setLayout(preserve) {
  const section = active,
    old = section?.getBoundingClientRect();
  const layout = ["auto", "wide", "narrow", "both"][mode.selectedIndex];
  const w = document.querySelector(".pages").clientWidth;
  const desired =
    layout === "auto"
      ? w <=
          parseFloat(getComputedStyle(document.documentElement).fontSize) *
            45 || innerHeight > innerWidth
        ? "narrow"
        : "wide"
      : layout;
  if (app.dataset.view === desired) return;
  app.dataset.view = desired;
  if (preserve && section && old && window.scrollY > 1) {
    const ratio = Math.max(0, (offset() - old.top) / old.height);
    jump(section, section.getBoundingClientRect().height * ratio);
  }
}
mode.onchange = () => setLayout(true);
addEventListener("resize", () => setLayout(true));
addEventListener(
  "scroll",
  () => {
    if (scrollTick) return;
    scrollTick = requestAnimationFrame(() => {
      scrollTick = 0;
      highlight(currentPage());
    });
  },
  { passive: true },
);
menu.onclick = () => {
  const next = !side.classList.contains("isopen");
  controls.open = false;
  collapseFind();
  toggleSide(next);
  if (next) side.querySelector("[aria-current]").focus();
};
function find() {
  const val = clean(field.value);
  results.replaceChildren();
  if (!val) {
    results.hidden = true;
    return;
  }
  for (const [i, t] of terms.entries()) {
    if (!t.includes(val)) continue;
    const a = document.createElement("a");
    a.href = "#" + ids[i];
    a.textContent = titleOf(pages[i]);
    results.append(a);
  }
  if (!results.childElementCount) results.textContent = ui.noHits;
  results.hidden = false;
}
field.oninput = find;
field.onfocus = () => {
  controls.open = false;
  toggleSide(false);
  find();
};
byId("findArea").onkeydown = (ev) => {
  const a = [...results.querySelectorAll("a")],
    i = a.indexOf(document.activeElement);
  if (ev.key === "Enter" && i < 0 && a.length) {
    ev.preventDefault();
    a[0].click();
  }
  if (ev.key === "ArrowDown" && a.length) {
    ev.preventDefault();
    a[(i + 1) % a.length].focus();
  }
  if (ev.key === "ArrowUp" && a.length) {
    ev.preventDefault();
    if (i === 0) field.focus();
    else a[i < 0 ? a.length - 1 : i - 1].focus();
  }
};
document.addEventListener("click", (ev) => {
  const dest = ev.target.closest('a[href^="#"]');
  if (dest && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
    ev.preventDefault();
    go(dest.hash);
    return;
  }
  if (!controls.contains(ev.target)) controls.open = false;
  if (!ev.target.closest("#findArea")) collapseFind();
  if (!menu.contains(ev.target) && !side.contains(ev.target)) toggleSide(false);
});
document.addEventListener("keydown", (ev) => {
  if (viewer.open || document.querySelector(".atlasSplit[data-full]")) return;
  if (ev.key === "Escape") {
    if (controls.open) {
      controls.open = false;
      controls.querySelector("summary").focus();
    }
    if (side.classList.contains("isopen")) {
      toggleSide(false);
      menu.focus();
    }
    if (!results.hidden) {
      collapseFind();
      field.focus();
    }
  }
  if (
    ev.target.closest(
      'input,textarea,select,button,[role="separator"],[contenteditable]',
    ) ||
    ev.metaKey ||
    ev.ctrlKey ||
    ev.altKey
  )
    return;
  if (ev.key === "/") {
    ev.preventDefault();
    field.focus();
  }
  if (["ArrowRight", "ArrowLeft"].includes(ev.key)) {
    const next =
      ev.key === "ArrowRight"
        ? active.nextElementSibling
        : active.previousElementSibling;
    if (next) {
      ev.preventDefault();
      go("#" + next.id);
    }
  }
});
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
addEventListener("popstate", () => locate(location.hash.slice(1)));
addEventListener("hashchange", () => locate(location.hash.slice(1)));
function applyPref(id, doSave) {
  const which = byId(id),
    isPython = id === "pythonPref",
    on = which.checked;
  const distance = active.getBoundingClientRect().top;
  for (const f of document.querySelectorAll(".fold")) {
    if (
      isPython
        ? f.querySelector(
            ":scope > .pad > [data-split-pair],:scope > .pad > .atlasSplit",
          )
        : f.querySelector(":scope > .pad > .resources")
    )
      f.open = on;
  }
  if (isPython) byId("ha-meter").closest("details.simulation").open = on;
  if (isPython && doSave)
    try {
      localStorage.setItem("atlas-iot-review-python", String(on));
    } catch (e) {}
  window.scrollBy(0, active.getBoundingClientRect().top - distance);
}
for (const pref of ["pythonPref", "refsPref"])
  byId(pref).onchange = () => applyPref(pref, true);
document.querySelectorAll(".viewpic").forEach(
  (button) =>
    (button.onclick = () => {
      const img = button.querySelector("img"),
        large = viewer.querySelector("img");
      large.src = img.src;
      large.alt = img.alt;
      large.hidden = false;
      large.style.width = button.classList.contains("wide")
        ? "max(70rem,87vw)"
        : "min(37rem,87vw)";
      viewer.showModal();
      viewer.scrollTo(0, 0);
    }),
);
viewer.querySelector("button").onclick = () => viewer.close();
viewer.onclick = (evt) => {
  if (evt.target === viewer) viewer.close();
};
function outage() {
  const n = byId("condition").selectedIndex;
  document.querySelectorAll("#routeOutcome tbody tr").forEach((r, i) => {
    const available = data.outage.routes[i][2][n];
    r.cells[2].textContent = data.outage.states[available];
    r.cells[2].style.color = available ? "#00695e" : "#8c4513";
  });
}
function savedResult(key) {
  const [id, setup, text] = data.saved[key],
    area = byId("s" + id);
  const block = area.querySelector(".inputs pre");
  block.innerHTML = setup;
  area.querySelector(".txtout").textContent = text;
  byId("src-iot-" + id).textContent = JSON.stringify(
    block.textContent + "\n\n" + area.querySelector(".snippet>pre").textContent,
  );
}
function planner() {
  const [step, bytes, days] = [0, 1, 2].map((n) =>
    Number(byId("plan" + n).value),
  );
  savedResult([step, bytes, days].join("/"));
  const p = data.planner,
    daily = p.fixed + (p.plugCount * p.sec) / step;
  const formatted = [
    daily.toLocaleString("en-GB"),
    ((daily * p.days * bytes) / 1e9).toFixed(2) + " GB",
    ((daily * days * bytes) / 1e9).toFixed(2) + " GB",
  ];
  document
    .querySelectorAll("#planresult b")
    .forEach((b, i) => (b.textContent = formatted[i]));
}
function request() {
  const d = data.request,
    time = byId("until").value,
    ok = byId("account").selectedIndex === 0;
  savedResult(time);
  byId("querypath").textContent = d.request + time + ":00Z";
  byId("reply").querySelector("b").textContent = d.labels[ok ? 6 : 5];
  byId("reply").querySelector(".scroll").hidden = !ok;
  byId("reply")
    .querySelectorAll("tbody tr")
    .forEach((tr, i) => (tr.hidden = !ok || d.rows[i][0] >= time));
}
for (const fn of [outage, planner, request]) {
  const form = byId(fn.name);
  form.addEventListener("change", fn);
  form.addEventListener("reset", () => setTimeout(fn, 0));
  fn();
}
setLayout(false);
locate(location.hash.slice(1), false);
try {
  if (localStorage.getItem("atlas-iot-review-python") === "true") {
    byId("pythonPref").checked = true;
    applyPref("pythonPref", false);
  }
} catch (e) {}
addEventListener(
  "load",
  () => {
    if (!location.hash) window.scrollTo(0, 0);
    else locate(location.hash.slice(1), false);
  },
  { once: true },
);
