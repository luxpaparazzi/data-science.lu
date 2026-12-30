const $ = (id) => document.getElementById(id),
  a = JSON.parse($("assets").textContent);
const { kits, reports, patterns, caption } = a;
function table(id, labels, rows) {
  $(id).innerHTML =
    "<table><thead><tr>" +
    labels.map((x) => '<th scope="col">' + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          "<tr>" +
          r
            .map(
              (v, i) =>
                "<td" +
                (i && labels[i] ? ' data-k="' + labels[i] + '"' : "") +
                ">" +
                v +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table>";
}
const link = (r) => '<a href="https://' + r[1] + '">' + r[0] + "</a>";
table(
  "grid",
  a.tableLabels[0],
  kits.map((r, i) => [
    link(r),
    ...a.tools[i].slice(0, 3),
    '<button class="pick" data-n="' + i + '">' + caption.view + "</button>",
    a.tools[i][3],
  ]),
);
table(
  "adoption",
  a.tableLabels[2],
  kits.map((r) => [r[0], ...r[4].split(" · "), r[2]]),
);
table(
  "reports",
  a.tableLabels[1],
  reports.map((r) => [link(r), ...r.slice(2)]),
);
const rows = [2016, 2019, 2022, 2025].map((y) => [y, a.data.Differdange[y]]);
const fmt = (n) => n.toLocaleString("en-GB");
$("facts").innerHTML = rows
  .map(([t, n]) => "<span>" + t + " &nbsp;<b>" + fmt(n) + "</b></span>")
  .join("");
async function copyText(button, text) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = caption.copied;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style = "position:fixed;left:0;top:0;width:1em;height:1em;opacity:.01";
    document.body.append(area);
    area.select();
    const success = document.execCommand("copy");
    area.remove();
    button.focus({ preventScroll: true });
    if (!success) {
      const code = button.closest(".listing").querySelector("pre");
      const setup = code.querySelector(".setupCode");
      if (setup?.hidden) $("setup").click();
      const selection = getSelection(),
        range = document.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    button.textContent = success ? caption.copied : caption.selected;
  }
  setTimeout(() => (button.textContent = caption.copy), 1300);
}
let selected = a.source_language;
let expanded = false;
let viewMode = "both";
const sources = [...document.querySelectorAll(".modes button")];
const list = kits.map((r, i) => {
  const section = document.createElement("section");
  section.id = "framework-" + i;
  section.innerHTML =
    '<div class="top"><h3></h3></div><div data-split-pair><div tabindex="0"></div><div><iframe sandbox=""></iframe></div></div>';
  $("pairs").append(section);
  const pair = section.lastElementChild;
  atlasSplit.attach(pair, pair.children[0], pair.children[1]);
  return section;
});
function fileGroup(file) {
  return file.lang === "jsx" ? "html" : file.lang;
}
function highlight(code, lang) {
  const languages = {
    js: "javascript",
    html: "markup",
    css: "css",
    jsx: "jsx",
  };
  const language = languages[lang];
  const node = document.createElement("code");
  if (language)
    node.innerHTML = Prism.highlight(code, Prism.languages[language], language);
  else node.textContent = code;
  return node;
}
function listing(file, name) {
  const item = document.createElement("div");
  item.className = "listing";
  item.dataset.file = file.name;
  item.dataset.lang = file.lang;
  const head = document.createElement("div");
  head.className = "sourceHead";
  const title = document.createElement("strong");
  title.textContent = name;
  const language = document.createElement("span");
  language.textContent = caption[file.lang];
  const fname = document.createElement("span");
  fname.className = "filename";
  fname.textContent = file.name;
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = caption.copy;
  const complete = [file.setup, file.source].filter(Boolean).join("\n\n");
  copy.title = file.setup ? caption.copyFile : caption.copy + " " + file.name;
  copy.setAttribute("aria-label", [caption.copy, name, file.name].join(" "));
  copy.onclick = () => copyText(copy, complete);
  head.append(title, language, fname, copy);
  const code = document.createElement("pre");
  if (file.setup) {
    const prefix = highlight(file.setup + "\n\n", file.lang);
    prefix.className = "setupCode";
    prefix.hidden = !expanded;
    code.append(prefix);
  }
  const main = highlight(file.source, file.lang);
  main.className = "lessonCode";
  code.append(main);
  item.append(head, code);
  return item;
}
function updateToolbar() {
  const entries = list.map((s, i) => a.examples[i + $("visual").value]);
  const hasLanguage = (mode) =>
    mode === "css" ||
    entries.some((ex) => ex.files.some((f) => fileGroup(f) === mode));
  if (!hasLanguage(selected)) selected = a.source_language;
  for (const button of sources) {
    button.hidden = !hasLanguage(button.dataset.mode);
    button.disabled = viewMode === "gallery";
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.mode === selected),
    );
  }
  const canExpand = entries.some((ex) =>
    ex.files.some((f) => f.setup && fileGroup(f) === selected),
  );
  $("setup").disabled = !canExpand || viewMode === "gallery";
  $("setup").setAttribute("aria-expanded", String(expanded && canExpand));
  $("setup").title = expanded ? caption.close : caption.fold;
  $("gallery").textContent =
    viewMode === "gallery" ? caption.both : caption.gallery;
  $("gallery").setAttribute("aria-pressed", String(viewMode === "gallery"));
  $("solo").textContent = viewMode === "source" ? caption.show : caption.hide;
  $("solo").setAttribute("aria-pressed", String(viewMode === "source"));
}
function rowName(i, key) {
  return i === 2 &&
    ["layout", "kpi", "progress", "badge", "table"].includes(key)
    ? key === "table"
      ? caption.plain
      : caption.native
    : kits[i][0];
}
function cssIllustration(example, title) {
  const block = document.createElement("div");
  block.className = "sampleCss";
  const head = sourceHeader(title);
  const origin = document.createElement("span");
  origin.className = "filename";
  origin.textContent = example.styles.sheet || caption.browser;
  head.querySelector("span").textContent = caption.simple;
  head.append(origin);
  const pre = document.createElement("pre");
  const code = highlight(example.styles.illustration, "css");
  code.className = "lessonCode";
  pre.append(code);
  block.append(head, pre);
  return block;
}
function sourceHeader(title) {
  const header = document.createElement("div");
  header.className = "sourceHead";
  const name = document.createElement("strong");
  name.textContent = title;
  const language = document.createElement("span");
  language.textContent = caption[selected];
  header.append(name, language);
  return header;
}
function showSources() {
  const key = $("visual").value;
  updateToolbar();
  list.forEach((section, i) => {
    const example = a.examples[i + key];
    const framework = rowName(i, key);
    const title = framework + (key === "layout" ? " · " + patterns[i][0] : "");
    const file = example.files.find((f) => fileGroup(f) === selected);
    const pane = section.querySelector(".paneCode");
    pane.setAttribute(
      "aria-label",
      [
        caption.codeCaption,
        title,
        selected === "html" ? caption.markup : caption[selected],
      ].join(" · "),
    );
    if (selected === "css" && !file) {
      pane.replaceChildren(cssIllustration(example, title));
    } else if (file) {
      pane.replaceChildren(listing(file, title));
    } else {
      const status = document.createElement("div");
      status.className = "fileStatus";
      status.textContent =
        example.files[0].lang === "jsx" ? caption.jsx_js : caption.missing_js;
      pane.replaceChildren(sourceHeader(title), status);
    }
    pane.scrollTop = 0;
  });
}
function showCommands(key) {
  const heading = document.createElement("h3");
  heading.textContent = caption.terminal;
  const commands = [];
  list.forEach((section, i) => {
    const cmd = a.examples[i + key].install;
    if (cmd)
      commands.push(
        listing(
          { name: caption.commands, lang: "shell", setup: "", source: cmd },
          rowName(i, key),
        ),
      );
  });
  $("installs").replaceChildren(heading, ...commands);
}
function setView(mode) {
  viewMode = mode;
  $("pairs").classList.toggle("grid", mode === "gallery");
  for (const section of list) {
    const box = section.querySelector(".atlasSplit");
    if (mode === "source") box.dataset.only = "code";
    else delete box.dataset.only;
  }
  updateToolbar();
}
function renderResult(section, i, key) {
  const example = a.examples[i + key];
  const frameworkEnabled = $("frameworkCss").checked;
  const reportEnabled = $("reportCss").checked;
  const frame = section.querySelector("iframe");
  // The unstyled React cards stack as paragraphs. Reserve space for the plain text.
  const unstyledCards = key === "layout" && i === 6 && !frameworkEnabled;
  const unstyledChart =
    i === 7 &&
    !frameworkEnabled &&
    !reportEnabled &&
    ["column", "bar", "line", "area"].includes(key);
  if (unstyledCards || unstyledChart)
    section.style.setProperty("--box", unstyledCards ? "21rem" : "20rem");
  else section.style.removeProperty("--box");
  const base =
    "body{margin:0;padding:0.5rem;font:0.9375rem/1.45 system-ui,sans-serif;color:#16354d;background:#f6fafb} *{box-sizing:border-box}";
  const library = frameworkEnabled && example.styles.sheet ? a.css[i] : "";
  const report = reportEnabled
    ? example.files.find((f) => f.lang === "css")?.source || ""
    : "";
  const content = frameworkEnabled
    ? example.output
    : example.output.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  const theme = i === 8 ? ' data-mantine-color-scheme="light"' : "";
  frame.srcdoc =
    '<!doctype html><html lang="en"' +
    theme +
    '><meta charset="utf-8">' +
    "<style data-frame>" +
    base +
    "</style>" +
    (library ? "<style data-framework>" + library + "</style>" : "") +
    (report ? "<style data-report>" + report + "</style>" : "") +
    "<body>" +
    content +
    "</body></html>";
}
function changeStyles(event) {
  const key = $("visual").value;
  list.forEach((section, i) => {
    const example = a.examples[i + key];
    const usesLayer =
      event.target.id === "frameworkCss"
        ? example.styles.sheet
        : example.files.some((f) => f.lang === "css");
    if (usesLayer) renderResult(section, i, key);
  });
}
function update() {
  const key = $("visual").value;
  const label = $("visual").selectedOptions[0].text;
  $("chosen").textContent = label;
  $("pairs").style.setProperty(
    "--box",
    ({ layout: 14, kpi: 12, badge: 10, progress: 11, table: 20.5 }[key] || 19) +
      "rem",
  );
  $("reportCss").disabled = !list.some((_, i) =>
    a.examples[i + key].files.some((f) => f.lang === "css"),
  );
  list.forEach((section, i) => {
    const name = rowName(i, key);
    section.querySelector(".top h3").textContent =
      name + (key === "layout" ? " · " + patterns[i][0] : "");
    section.querySelector("iframe").title = [caption.output, name, label].join(
      " · ",
    );
    renderResult(section, i, key);
  });
  const notes = new Map();
  kits.forEach((r, i) => {
    const note = a.examples[i + key].note;
    if (!notes.has(note)) notes.set(note, []);
    notes.get(note).push(rowName(i, key));
  });
  table(
    "effects",
    [caption.task, caption.effect],
    Array.from(notes, ([note, names]) => [names.join(", "), note]),
  );
  showCommands(key);
  showSources();
}
$("setup").onclick = () => {
  expanded = !expanded;
  updateToolbar();
  for (const node of $("pairs").querySelectorAll(".setupCode"))
    node.hidden = !expanded;
  for (const pane of $("pairs").querySelectorAll(".paneCode"))
    pane.scrollTop = 0;
};
$("frameworkCss").onchange = changeStyles;
$("reportCss").onchange = changeStyles;
$("gallery").onclick = () =>
  setView(viewMode === "gallery" ? "both" : "gallery");
$("solo").onclick = () => setView(viewMode === "source" ? "both" : "source");
for (const button of sources) {
  button.onclick = () => {
    if (button.dataset.mode === selected) return;
    selected = button.dataset.mode;
    showSources();
  };
}
function openExample(i, visual) {
  $("examples").open = true;
  $("visual").value = visual;
  $("frameworkCss").checked = true;
  $("reportCss").checked = true;
  selected = fileGroup(a.examples[i + visual].files[0]);
  expanded = false;
  setView("both");
  update();
  const item = list[i];
  requestAnimationFrame(() => {
    item.scrollIntoView({ block: "start" });
    item.querySelector(".paneCode").focus({ preventScroll: true });
  });
}
function fullState(on) {
  $("lab").classList.toggle("expanded", on);
  $("full").textContent = on ? caption.exit : caption.screen;
  document.body.style.overflow = on ? "hidden" : "";
}
$("full").onclick = async () => {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }
  if ($("lab").classList.contains("expanded")) {
    fullState(false);
    return;
  }
  fullState(true);
  try {
    await $("lab").requestFullscreen();
  } catch {}
};
document.addEventListener("fullscreenchange", () =>
  fullState(!!document.fullscreenElement),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.fullscreenElement) fullState(false);
});
$("visual").onchange = update;
document.querySelectorAll(".pick").forEach((b, i) => {
  b.setAttribute("aria-label", caption.view + " " + kits[i][0]);
  b.onclick = () => openExample(i, i === 2 ? "column" : "layout");
});
$("reset").onclick = () => {
  for (const item of list) {
    item
      .querySelector(".splitGrip")
      .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    item.querySelector(".paneOutput").scrollTop = 0;
  }
  openExample(0, "layout");
};
$("equations").replaceChildren();
for (const number of a.chapter_end.formula_numbers) {
  const [id, rule, calculation, visual, index] =
    a.formula_summary.rows[number - 1];
  const row = document.createElement("div"),
    jump = document.createElement("a"),
    explanation = document.createElement("span");
  row.id = "formula-" + id;
  jump.href = "#framework-" + index;
  jump.textContent = rule;
  jump.onclick = (event) => {
    event.preventDefault();
    openExample(index, visual);
  };
  explanation.textContent = calculation;
  row.append(jump, explanation);
  $("equations").append(row);
}
document
  .querySelector('nav a[href="#examples"]')
  .addEventListener("click", () => {
    $("examples").open = true;
  });
$("examples").addEventListener("toggle", () => {
  if (
    $("examples").open &&
    !list[0].querySelector("iframe").hasAttribute("srcdoc")
  )
    update();
});
if (
  $("examples").open &&
  !list[0].querySelector("iframe").hasAttribute("srcdoc")
)
  update();
$("themeFile").append(listing(a.tremor_theme, caption.tremorSetup));
$("licenses").textContent = a.licenses;
$("versions").textContent = a.versions;
