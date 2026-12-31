export function dimensions({
  pixels: [x, y],
  diagonal,
  scale,
  zoom,
  width,
  root,
  local,
}) {
  const ppi = Math.hypot(x, y) / diagonal;
  const d = (scale * zoom) / 10000;
  const w = Math.round(x / d),
    h = Math.round(y / d);
  return {
    w,
    h,
    d,
    ppi,
    f: root,
    mm: (25.4 * d) / ppi,
    local: (root * local) / 100,
    c: (w * width) / 100,
  };
}
export function mount(host, config, markup, styles) {
  const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
  const sheetRoot = document.createElement("style");
  sheetRoot.textContent = styles;
  const scope = document.createElement("main");
  scope.innerHTML = markup;
  shadow.replaceChildren(sheetRoot, scope);

  const $ = (id) => scope.querySelector("#" + id),
    {
      sizes,
      names,
      tablet,
      colors,
      res,
      phones,
      controls,
      modes,
      choices,
      presets,
      keys,
      levels,
      demos,
    } = config,
    fmt = (n, d = 2) => n.toLocaleString("en-US", { maximumFractionDigits: d }),
    v = (id) => +$(id).value;

  function slider(id, label, min, max, step, value) {
    return (
      '<label class="row" for="' +
      id +
      '">' +
      label +
      '<output id="' +
      id +
      'Out"></output></label><input id="' +
      id +
      '" type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      value +
      '">'
    );
  }
  const paths = [
    "0,54 20,37 38,43 63,25 74,32 100,10",
    "0,47 19,54 36,35 53,41 76,19 100,26",
    "0,55 24,30 43,44 63,10 80,28 100,14",
    "0,45 15,28 29,40 50,16 75,30 100,9",
  ];
  const graphs =
    '<div class="plots"><div class="plot">Visits by week<svg viewBox="0 0 300 160" preserveAspectRatio="none">' +
    [65, 74, 60, 92, 112, 83, 104, 121, 94, 129, 117, 146]
      .map(
        (h, i) =>
          '<rect x="' +
          (i * 25 + 3) +
          '" y="' +
          (155 - h) +
          '" width="17" height="' +
          h +
          '" rx="2" fill="' +
          (i === 11 ? "#00776e" : "#64b6c3") +
          '"/>',
      )
      .join("") +
    '</svg></div><div class="plot">Sign-ups by week<svg viewBox="0 0 300 160" preserveAspectRatio="none"><path fill="#e1ecfa" d="M0 130L27 104 54 112 81 72 108 80 135 55 162 89 189 60 216 72 243 30 270 42 300 15V155H0Z"/><path fill="none" stroke="#28679e" stroke-width="4" d="M0 130L27 104 54 112 81 72 108 80 135 55 162 89 189 60 216 72 243 30 270 42 300 15"/></svg></div></div>';
  const cards = ["Visits", "Sign-ups", "Conversion", "Returning visitors"]
    .map(
      (s, i) =>
        '<div class="tile">' +
        s +
        "<b>" +
        ["12,800", "640", "5%", "3,200"][i] +
        '</b><svg viewBox="0 0 100 64" preserveAspectRatio="none"><polygon fill="' +
        colors[i] +
        '22" points="0,64 ' +
        paths[i] +
        ' 100,64"/><polyline fill="none" stroke="' +
        colors[i] +
        '" stroke-width="2.5" points="' +
        paths[i] +
        '"/></svg></div>',
    )
    .join("");
  let active = 0,
    large = false;
  const group = (i) => (i < 3 ? i : i < 5 ? 3 : 4);
  $("screens").innerHTML = names
    .map(
      (n, i) =>
        '<div class="view" style="--ink:' +
        colors[i] +
        '"><button class="choose" data-i="' +
        i +
        '"><strong>' +
        n +
        (i < 2 ? " monitor" : i === 2 ? " laptop" : "") +
        '</strong><span id="spec' +
        i +
        '"></span></button><div class="stage"><div class="shell"><div class="clip"><iframe title="' +
        n +
        ' dashboard preview" tabindex="-1"></iframe></div></div></div><div class="readout" id="stats' +
        i +
        '"></div></div>',
    )
    .join("");
  $("sliders").innerHTML = [0, 1, 2, 3, 4]
    .map(
      (q) =>
        '<div class="dev"><div>' +
        slider("r" + q, "Resolution", 0, q > 2 ? 5 : 7, 1, [5, 2, 5, 3, 2][q]) +
        "</div><div>" +
        slider(
          "s" + q,
          "Display scale",
          100,
          400,
          25,
          [125, 100, 250, 200, 300][q],
        ) +
        "</div></div>",
    )
    .join("");
  $("sliders").insertAdjacentHTML(
    "beforeend",
    '<div class="dev"><div>' +
      slider("level", "Resolution level", 1, 6, 1, 3) +
      "</div><div>" +
      slider("scale", "Display scale", 100, 400, 25, 150) +
      "</div></div>",
  );
  function linkAll() {
    for (let q = 0; q < 5; q++) {
      $("r" + q).value = q < 3 ? levels[v("level") - 1] : v("level") - 1;
      $("s" + q).value = v("scale");
    }
  }
  $("target").innerHTML =
    '<option value="7">All screens</option>' +
    names
      .map((n, i) => '<option value="' + i + '">' + n + "</option>")
      .join("");
  function selectDevice(i) {
    active = i;
    if (v("target") !== 7) $("target").value = i;
    $("device").value = i;
    render();
  }
  $("screens").onclick = (e) => {
    const el = e.target.closest(".view");
    if (el) selectDevice(+el.querySelector("button").dataset.i);
  };
  $("enlarge").onclick = () => {
    large = !large;
    render();
  };
  $("shared").innerHTML = controls
    .map((c) => "<div>" + slider(...c) + "</div>")
    .join("");
  const units = [
    ["1px", "One CSS pixel", (m) => 1],
    ["100px", "Fixed CSS length", (m) => 100],
    ["1rem", "Root font size", (m) => m.f],
    ["1em", "Local font size for a box width", (m) => (m.f * v("local")) / 100],
    [
      "1ch",
      "Width of the digit 0 in a local monospace font",
      (m) => ((m.f * v("local")) / 100) * ch,
    ],
    ["1vw", "1% of viewport width", (m) => m.w / 100],
    ["10vw", "10% of viewport width", (m) => m.w / 10],
    ["1vh", "1% of viewport height", (m) => m.h / 100],
    ["1dvh", "1% of dynamic viewport height", (m) => m.h / 100],
    [
      "1vmin",
      "1% of the shorter viewport side",
      (m) => Math.min(m.w, m.h) / 100,
    ],
    [
      "1vmax",
      "1% of the longer viewport side",
      (m) => Math.max(m.w, m.h) / 100,
    ],
    ["10%", "Child width relative to the dashboard", (m) => m.c / 10],
    ["1cqw", "1% of dashboard query container width", (m) => m.c / 100],
    ["1cqh", "1% of the dashboard panel height", (m) => m.h / 100],
    [
      "1fr",
      "One of three equal tracks after two 1rem gaps",
      (m) => Math.max(0, m.c - 2 * m.f) / 3,
    ],
    ["1cm", "CSS centimetre", (m) => 96 / 2.54],
    ["1mm", "CSS millimetre", (m) => 96 / 25.4],
    ["1in", "CSS inch", (m) => 96],
    ["1pt", "1/72 of a CSS inch", (m) => 96 / 72],
    [
      "clamp()",
      "Fluid heading, bounded by 1.5rem and 3rem",
      (m) => Math.max(1.5 * m.f, Math.min(3 * m.f, m.f + 0.02 * m.w)),
    ],
  ];
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = "100px monospace";
  const ch = ctx.measureText("0").width / 100;
  $("unit").innerHTML = units
    .map((u, i) => '<option value="' + i + '">' + u[0] + "</option>")
    .join("");
  $("head").innerHTML =
    "<tr><th>Length</th><th>Reference</th>" +
    sizes
      .map(
        (n, i) => '<th style="color:' + colors[i] + '">' + names[i] + "</th>",
      )
      .join("") +
    "</tr>";
  function out(id, s) {
    $(id + "Out").textContent = s;
    $(id).setAttribute("aria-valuetext", s);
  }
  for (const [id, options] of Object.entries(choices))
    $(id).innerHTML = options
      .map((n, i) => '<option value="' + i + '">' + n + "</option>")
      .join("");
  function preset(i) {
    if (presets[i]) keys.forEach((id, j) => ($(id).value = presets[i][j]));
    $("preset").value = i;
  }
  $("left").innerHTML = $("right").innerHTML = modes
    .map(([label], i) => '<option value="' + i + '">' + label + "</option>")
    .join("");
  $("device").innerHTML = names
    .map((n, i) => '<option value="' + i + '">' + n + "</option>")
    .join("");
  $("zcontrol").innerHTML = slider("mirror", "Page zoom", 50, 250, 10, 100);
  $("twins").innerHTML = ["Reference", "Comparison"]
    .map(
      (title) =>
        '<div class="version"><h3></h3><div class="compareRow"><pre></pre><div class="big"><div class="clip"><iframe title="' +
        title +
        ' dashboard"></iframe></div></div></div></div>',
    )
    .join("");
  function cssText(k, m) {
    const g = choices.gap[v("gap")],
      width = choices.card[v("card")],
      h = choices.tall[v("tall")],
      layout = v("layout");
    const tracks = v("card") === 6 ? "minmax(min(100%, 18rem), 1fr)" : width;
    const rule =
      layout === 0
        ? "display: grid;\n  grid-template-columns: repeat(\n    auto-fit, " +
          tracks +
          "\n  );"
        : "display: flex;\n  flex-wrap: " +
          (layout === 1 ? "wrap" : "nowrap") +
          ";";
    return `html { font-size: ${m.f}px }
.panel {
  width: ${v("width")}%;
  height: 100vh;
  font-size: ${v("local")}%;
  container-type: size;
}
.dashboard {
  font-size: ${modes[k][1]};
}
.mini {
  ${rule}
  gap: ${g};
}
.tile {
  ${layout ? "flex: 0 0 " + width + ";\n  " : ""}min-width: 0;
  height: ${h};
  overflow: hidden;
}`;
  }
  const base = `*{box-sizing:border-box}html{scrollbar-width:none}body{margin:0;color:#163750;background:#e6eef4;font:1rem/1.35 system-ui}.panel{margin:auto}.band{background:#135970;color:white;font-weight:700;padding:.7em 1em}.mini{padding-block:1em}.tile,.plot{min-width:0;background:#fff;border-radius:.5em;padding:1em;overflow-wrap:anywhere}.tile b{display:block;font-size:1.55em}.tile svg{width:100%;height:4em;display:block}.plots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,26em),1fr));gap:1em}.plot svg{width:100%;height:14em;display:block}`;
  scope.querySelectorAll("iframe").forEach((frame) => {
    const doc = frame.contentDocument;
    doc.open();
    doc.write(
      '<!doctype html><html lang="en"><title>Site activity</title><style>' +
        base +
        '</style><style id="design"></style><body><div class="panel"><div class="dashboard"><div class="band">Site activity</div><div class="mini">' +
        cards +
        "</div>" +
        graphs +
        "</div></div></body></html>",
    );
    doc.close();
  });
  function draw(node, m, k, maxW, maxH) {
    const frame = node.querySelector("iframe"),
      doc = frame.contentDocument,
      clip = node.querySelector(".clip"),
      scale = Math.max(0, Math.min(maxW / m.w, maxH / m.h));
    const css = cssText(k, m),
      style = doc.getElementById("design");
    if (style.textContent !== css) style.textContent = css;
    clip.style.width = m.w * scale + "px";
    clip.style.height = m.h * scale + "px";
    frame.style.width = m.w + "px";
    frame.style.height = m.h + "px";
    frame.style.transform = "scale(" + scale + ")";
    const font = parseFloat(
      frame.contentWindow.getComputedStyle(doc.querySelector(".dashboard"))
        .fontSize,
    );
    const grid = doc.querySelector(".mini"),
      cols = [...grid.children].filter(
        (t) => t.offsetTop === grid.firstChild.offsetTop,
      ).length;
    const box = grid.firstChild.getBoundingClientRect();
    const warn = [
      Array.from(grid.children).some(
        (x) =>
          x.scrollHeight > x.clientHeight + 1 ||
          x.scrollWidth > x.clientWidth + 1,
      )
        ? "Clipped"
        : "",
      doc.documentElement.scrollWidth > m.w + 1 ? "Scroll ↔" : "",
      doc.documentElement.scrollHeight > m.h + 1 ? "Scroll ↕" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return { font, cols, bw: box.width, bh: box.height, warn };
  }
  function render() {
    const current = v("font");
    $("screens").classList.toggle("large", large);
    $("enlarge").textContent = large ? "Show all seven" : "Enlarge selected";
    scope
      .querySelectorAll(".dev")
      .forEach(
        (el, q) => (el.hidden = q !== (v("target") === 7 ? 5 : group(active))),
      );
    scope.querySelectorAll(".view").forEach((el, i) => {
      el.classList.toggle("selected", i === active);
      el.querySelector("button").setAttribute("aria-pressed", i === active);
      el.querySelector("iframe").tabIndex = large && i === active ? 0 : -1;
    });
    const all = v("target") === 7;
    $("sliders").style.setProperty("--ink", all ? "#006d69" : colors[active]);
    out("level", v("level") + "/6");
    out("scale", v("scale") + "%");
    $("level").title =
      "Monitors and laptop " +
      res[levels[v("level") - 1]].join(" × ") +
      " · Tablet " +
      tablet[v("level") - 1].join(" × ") +
      " · Phone " +
      phones[v("level") - 1].join(" × ");
    controls.forEach(([id]) => out(id, v(id) + (id === "root" ? " px" : "%")));
    const ms = sizes.map((n, i) => {
      const q = i < 3 ? i : i < 5 ? 3 : 4;
      let [x, y] = (q === 4 ? phones : q === 3 ? tablet : res)[v("r" + q)];
      if (i === 4 || i === 6) [x, y] = [y, x];
      if (i === active) {
        out("r" + q, x + " × " + y);
        out("s" + q, v("s" + q) + "%");
      }
      const m = dimensions({
        pixels: [x, y],
        diagonal: n,
        scale: v("s" + q),
        zoom: v("zoom"),
        width: v("width"),
        root: v("root"),
        local: v("local"),
      });
      const mm = m.mm;
      const a = scope.querySelectorAll(".view")[i],
        stage = a.querySelector(".stage");

      if (!large || i === active) {
        const t = draw(
          a,
          m,
          current,
          stage.clientWidth - 10,
          stage.clientHeight - 10,
        );
        $("spec" + i).textContent = x + " × " + y + " · " + v("s" + q) + "%";
        $("stats" + i).innerHTML =
          "<b>Card " +
          fmt(t.bw, 0) +
          " × " +
          fmt(t.bh, 0) +
          "</b> · " +
          t.cols +
          " col · " +
          fmt(t.font, 1) +
          "px text" +
          (t.warn ? " <em>" + t.warn + "</em>" : "");
        $("stats" + i).title =
          "Viewport " +
          m.w +
          " × " +
          m.h +
          " CSS px. Card " +
          fmt(t.bw * mm, 1) +
          " × " +
          fmt(t.bh * mm, 1) +
          " mm. Font " +
          fmt(t.font * mm, 2) +
          " mm.";
        if (i === active)
          $("caption").textContent =
            (all ? "All screens linked · Inspecting " : "Editing ") +
            names[i] +
            " · Viewport " +
            m.w +
            " × " +
            m.h +
            " CSS px · Card " +
            fmt(t.bw, 1) +
            " × " +
            fmt(t.bh, 1) +
            " px (" +
            fmt(t.bw * mm, 1) +
            " × " +
            fmt(t.bh * mm, 1) +
            " mm) · Font " +
            fmt(t.font, 1) +
            " px (" +
            fmt(t.font * mm, 2) +
            " mm)";
      }
      return m;
    });
    const focus = ms[v("device")];
    out("mirror", v("zoom") + "%");
    ["left", "right"].forEach((id, idx) => {
      const node = $("twins").children[idx],
        screen = node.querySelector(".big"),
        k = v(id);
      const t = draw(
        node,
        focus,
        k,
        screen.clientWidth - 8,
        screen.clientHeight - 8,
      );
      node.querySelector("pre").textContent = cssText(k, focus);
      node.querySelector("h3").textContent =
        modes[k][0] +
        " · " +
        fmt(t.font) +
        " CSS px · " +
        fmt(t.font * focus.mm) +
        " mm · " +
        t.cols +
        " column" +
        (t.cols === 1 ? "" : "s");
    });
    const j = v("unit"),
      mode = $("metric").selectedIndex,
      vals = ms.map((m) => units[j][2](m) * [m.mm, 1, m.d][mode]);
    $("meaning").textContent =
      "Bar maximum: " +
      [80, 400, 800][mode] +
      " " +
      ["mm", "CSS px", "device pixels"][mode] +
      ". Stripes indicate values above this limit. " +
      units[j][1] +
      ". " +
      ({
        4: "The exact value depends on the typeface. This estimate uses your browser’s monospace font.",
        8: "With no browser bars in this model, dvh and vh are equal. Mobile toolbars can make them differ.",
        14: "This separate example uses three minmax(0, 1fr) columns regardless of the preview layout.",
        15: "Compare the result with a real centimetre of 10 mm.",
        19: "The formula is clamp(1.5rem, 1rem + 2vw, 3rem).",
      }[j] || "");
    $("bars").innerHTML = vals
      .map(
        (val, i) =>
          '<div class="bar" style="--ink:' +
          colors[i] +
          '"><b>' +
          names[i] +
          '</b><div><i style="width:' +
          Math.min(100, (100 * val) / [80, 400, 800][mode]) +
          "%;" +
          (val > [80, 400, 800][mode]
            ? "background:repeating-linear-gradient(120deg,var(--ink) 0 3px,white 3px 4px)"
            : "") +
          '"></i></div><b>' +
          fmt(val, 3) +
          [" mm", " px", " dev px"][mode] +
          "</b></div>",
      )
      .join("");
    $("body").innerHTML = units
      .map(
        ([name, desc, fn], idx) =>
          '<tr class="' +
          (idx === j ? "active" : "") +
          '"><td><code>' +
          name +
          "</code></td><td>" +
          desc +
          "</td>" +
          ms
            .map(
              (m) =>
                "<td>" +
                fmt(fn(m), 3) +
                "<small>" +
                fmt(fn(m) * m.mm, 3) +
                " mm</small></td>",
            )
            .join("") +
          "</tr>",
      )
      .join("");
  }
  function reset() {
    active = 0;
    large = false;
    $("target").value = 7;
    preset(0);
    $("left").value = 0;
    $("right").value = 3;
    $("device").value = 0;
    scope
      .querySelectorAll(".lab input,#mirror")
      .forEach((e) => (e.value = e.defaultValue));
    linkAll();
    $("unit").value = 1;
    $("metric").selectedIndex = 0;
    live();
    render();
  }
  function same() {
    for (let i = 0; i < 5; i++)
      for (const key of ["r", "s"]) $(key + i).value = $(key + i).defaultValue;
    $("target").value = active;
    large = false;
    render();
  }
  $("same").onclick = same;
  $("reset").onclick = reset;
  $("demos").innerHTML = demos
    .map(
      ([title, desc, css, html], i) =>
        '<section id="pattern' +
        i +
        '" class="box"><h3>' +
        title +
        "</h3><p>" +
        desc +
        '</p><div class="example"><div><b>CSS</b><pre></pre></div><div><b>Live result</b>' +
        slider("demo" + i, "Panel width", 25, 100, 1, 100) +
        '<div class="result">' +
        html +
        '</div><p class="feedback"></p></div></div></section>',
    )
    .join("");
  const sheet = document.createElement("style");
  sheet.textContent = demos.map((d) => d[2]).join("\n");
  scope.append(sheet);
  scope
    .querySelectorAll(".example pre")
    .forEach((el, i) => (el.textContent = demos[i][2]));
  function live() {
    scope.querySelectorAll(".example").forEach((el, i) => {
      const result = el.querySelector(".result"),
        id = "demo" + i;
      result.style.width = v(id) + "%";
      out(id, v(id) + "% · " + fmt(result.clientWidth, 0) + "px");
      const target = result.firstElementChild,
        txt = el.querySelector(".feedback");
      if (i === 0) {
        const count = [...target.children].filter(
          (t) => t.offsetTop === target.firstChild.offsetTop,
        ).length;
        txt.textContent =
          count + " column" + (count === 1 ? "" : "s") + " per row";
      }
      if (i === 1)
        txt.textContent =
          el.querySelector(".legend").getBoundingClientRect().left >
          el.querySelector("svg").getBoundingClientRect().left + 1
            ? "Legend beside chart"
            : "Legend below chart";
      if (i === 2)
        txt.textContent =
          "Fluid " +
          getComputedStyle(el.querySelector(".fluid")).fontSize +
          " · With limits " +
          getComputedStyle(el.querySelector(".bounded")).fontSize;
    });
  }
  scope.addEventListener("input", (e) => {
    const id = e.target.id;
    if (id === "knob" || id === "room") return;
    if (id === "target") {
      if (v(id) === 7) {
        linkAll();
        render();
        return;
      }
      return selectDevice(v(id));
    }
    if (id === "level" || id === "scale") linkAll();
    if (id === "preset") preset(v(id));
    if (keys.includes(id)) {
      if (id === "card" && v("card") === 6) $("layout").value = 0;
      if (id === "layout" && v("layout") !== 0 && v("card") === 6)
        $("card").value = 0;
      $("preset").value = 7;
    }
    if (id === "mirror") $("zoom").value = e.target.value;
    if (e.target.id === "zoom") $("mirror").value = e.target.value;
    e.target.id.startsWith("demo") ? live() : render();
  });
  const redraw = () => {
    live();
    render();
  };
  const observer = new ResizeObserver(redraw);
  observer.observe(scope);
  reset();
  (() => {
    const tests = [],
      probe = document.createElement("iframe");
    probe.className = "probe8";
    probe.tabIndex = -1;
    probe.title = "CSS measurement frame";
    probe.setAttribute("aria-hidden", "true");
    scope.appendChild(probe);
    const doc = probe.contentDocument;
    doc.body.innerHTML =
      '<style id="rules"></style><div class="panel"><div class="card"></div><div></div></div>';
    const add = (
      group,
      key,
      title,
      definition,
      use,
      variable,
      range,
      css,
      formula,
      question,
      options,
      correct,
      why,
    ) =>
      tests.push({
        group,
        key,
        title,
        definition,
        use,
        variable,
        range,
        css,
        formula,
        question,
        options,
        correct,
        why,
      });
    const fontRange = [12, 32, 1, 16, 24],
      wide = [240, 1200, 20, 600, 900],
      high = [200, 900, 20, 400, 700];
    add(
      "Text and boxes",
      "px",
      "CSS pixel",
      "A px is a logical length. A 200px card keeps its CSS width when the viewport changes. Its share of the row changes.",
      "Use px for a precise length. Leave room for zoom and long labels.",
      "Viewport width",
      wide,
      (n) => ".card { width: 200px }",
      (n) => "200 ÷ " + n + " × 100 = " + fmt(20000 / n) + "% of the viewport.",
      "A 200px card sits in an 800px viewport. How much width does it occupy?",
      ["20%", "25%", "50%"],
      1,
      "200 ÷ 800 = 0.25. Doubling the viewport halves the share.",
    );
    add(
      "Text and boxes",
      "rem",
      "Root-relative length",
      "One rem equals the font size of the root element, usually html. The card below is ten times that size.",
      "Use rem for spacing and sizes that should follow the page’s base text.",
      "Root font size",
      fontRange,
      (n) => "html { font-size: " + n + "px }\n.card { width: 10rem }",
      (n) => "10 × " + n + " = " + 10 * n + " CSS px.",
      "With a 20px root font, how wide is 10rem?",
      ["100px", "160px", "200px"],
      2,
      "10 × 20px = 200px, even if the parent uses a different font size.",
    );
    add(
      "Text and boxes",
      "em",
      "Element-relative length",
      "For width, 1em equals the element’s own computed font size. In a font-size declaration, em uses the parent’s font size.",
      "Use em for padding or controls that should grow with their own text.",
      "Local font size",
      fontRange,
      (n) =>
        "html { font-size: 16px }\n.card {\n  font-size: " +
        n +
        "px;\n  width: 10em;\n}",
      (n) => "10 × " + n + " = " + 10 * n + " CSS px. The root stays at 16px.",
      "Root 16px, card font 24px. Which width is larger?",
      ["10rem", "10em", "Equal"],
      1,
      "10em is 240px on this card. 10rem is 160px.",
    );
    add(
      "Text and boxes",
      "ch",
      "Width of the zero glyph",
      "One ch uses the advance width of the digit 0 in the selected font. This sample uses a monospace font.",
      "Use ch to limit line length. Proportional fonts fit a variable number of characters.",
      "Monospace font size",
      fontRange,
      (n) => ".card {\n  font: " + n + "px monospace;\n  width: 20ch;\n}",
      (n, x) => "20 × approximately " + fmt(x / 20, 3) + " CSS px per zero.",
      "Does 20ch always fit 20 letters in a proportional font?",
      ["Yes", "No"],
      1,
      "A row of wide letters can take more space than 20 zeros.",
    );
    add(
      "Containers",
      "%",
      "Percentage width",
      "A percentage needs a reference. For this card, 50% means half the content width of its parent.",
      "Use percentages to split a report area. Allow space for gaps and padding.",
      "Parent width",
      wide,
      (n) => ".panel { width: " + n + "px }\n.card { width: 50% }",
      (n) => n + " × 0.5 = " + n / 2 + " CSS px.",
      "A sidebar reduces the parent to 640px. How wide is the card?",
      ["320px", "500px", "640px"],
      0,
      "Half of 640px is 320px. The browser window can stay unchanged.",
    );
    for (const height of [false, true]) {
      const key = height ? "cqh" : "cqw",
        dim = height ? "height" : "width";
      add(
        "Containers",
        key,
        "Query container " + dim,
        "One " +
          key +
          " is 1% of the " +
          dim +
          " of the nearest eligible query container. This panel has explicit dimensions.",
        "Use container units when a chart can appear in different panels on the same page.",
        "Container " + dim,
        height ? high : wide,
        (n) =>
          ".panel {\n  container-type: size;\n  width: " +
          (height ? 600 : n) +
          "px;\n  height: " +
          (height ? n : 400) +
          "px;\n}\n.card { " +
          dim +
          ": 25" +
          key +
          " }",
        (n) => n + " ÷ 4 = " + n / 4 + " CSS px.",
        "The panel is 800px wide and 400px tall. What is 25" + key + "?",
        ["100px", "200px", "400px"],
        height ? 0 : 1,
        "Use the " + dim + " of the panel and divide by four.",
      );
    }
    for (const [key, title, desc, ref, ans] of [
      ["vw", "Viewport width", "the full viewport width", (n) => n, 2],
      ["vh", "Viewport height", "the large viewport height", (n) => n, 1],
      [
        "dvh",
        "Dynamic viewport height",
        "the current dynamic viewport height",
        (n) => n,
        1,
      ],
      [
        "vmin",
        "Shorter viewport side",
        "the shorter of the viewport dimensions",
        (n) => Math.min(n, 500),
        1,
      ],
      [
        "vmax",
        "Longer viewport side",
        "the longer of the viewport dimensions",
        (n) => Math.max(n, 500),
        2,
      ],
    ]) {
      const vertical = key.endsWith("h"),
        dim = vertical ? "height" : "width";
      add(
        "Viewport",
        key,
        title,
        "One " +
          key +
          " equals 1% of " +
          desc +
          ". " +
          (key === "dvh"
            ? "Mobile browser controls can change this height. The test resizes a frame to model that change."
            : key === "vh"
              ? "On mobile, visible browser controls may cover part of that height."
              : "The test viewport has a fixed height of 500px."),
        key === "vw"
          ? "Check text at high zoom. Pure vw text can shrink in CSS pixels as zoom increases."
          : key === "dvh"
            ? "In a frame without browser toolbars, vh and dvh match."
            : "Try both portrait and landscape proportions.",
        "Viewport " + dim,
        vertical ? high : [240, 1200, 20, 300, 800],
        (n) => ".card { " + dim + ": 20" + key + " }",
        (n) => ref(n) + " × 0.2 = " + fmt(ref(n) * 0.2) + " CSS px.",
        "With an 800 × 500 CSS px viewport and no browser bars, what is 20" +
          key +
          "?",
        ["20px", "100px", "160px"],
        ans,
        "Use 20% of " + desc + ".",
      );
    }
    add(
      "Layout",
      "fr",
      "Fraction of free grid space",
      "Grid divides remaining space among flexible tracks. The first column gets one share, the second gets two.",
      "Use fr for columns that share the space left after gaps and fixed tracks.",
      "Grid width",
      wide,
      (n) =>
        ".panel {\n  width: " +
        n +
        "px;\n  display: grid;\n  gap: 20px;\n  grid-template-columns: 1fr 2fr;\n}",
      (n) =>
        "First track = (" +
        n +
        " − 20) ÷ 3 = " +
        fmt((n - 20) / 3) +
        " CSS px.",
      "Grid width 620px, gap 20px. What is the first track?",
      ["200px", "300px", "400px"],
      0,
      "600px remains for three shares. The first track gets one share.",
    );
    add(
      "Layout",
      "clamp()",
      "Bounded fluid width",
      "clamp() is a function. It keeps a preferred value between a minimum and a maximum.",
      "Try both ends of the slider. The width stops growing at 320px.",
      "Viewport width",
      wide,
      (n) => ".card {\n  width: clamp(160px, 40vw, 320px);\n}",
      (n) =>
        "Preferred width = " +
        fmt(n * 0.4) +
        "px. " +
        (n < 400
          ? "The minimum applies."
          : n > 800
            ? "The maximum applies."
            : "The preferred value fits."),
      "At a viewport width of 1000px, what width wins?",
      ["160px", "320px", "400px"],
      1,
      "40vw is 400px. The upper limit is 320px.",
    );
    for (const [key, name, per, qty] of [
      ["in", "inch", 96, 2],
      ["cm", "centimetre", 96 / 2.54, 5],
      ["mm", "millimetre", 96 / 25.4, 50],
      ["pt", "point", 96 / 72, 72],
    ]) {
      add(
        "Absolute lengths",
        key,
        "CSS " + name,
        "CSS fixes the conversion at 1" +
          key +
          " = " +
          fmt(per, 4) +
          " CSS px. Physical length on a monitor depends on pixel density and scaling.",
        "The simulated display is 1200 device pixels wide at 150 pixels per inch and 100% page zoom. Scaling changes how much of the display the box fills.",
        "Display scale",
        [100, 300, 25, 100, 200],
        (n) => ".card { width: " + qty + key + " }",
        (n, x) =>
          fmt(x) +
          " CSS px × " +
          n / 100 +
          " × 25.4 ÷ 150 = " +
          fmt((((x * n) / 100) * 25.4) / 150) +
          " physical mm.",
        "When scaling doubles, what happens to the CSS width of " +
          qty +
          key +
          "?",
        ["It doubles", "It stays the same", "It halves"],
        1,
        "The CSS conversion stays fixed. The model uses twice as many device pixels.",
      );
    }
    let index = 0;
    for (const group of new Set(tests.map((t) => t.group))) {
      const row = document.createElement("div");
      row.className = "family";
      row.innerHTML =
        "<strong>" +
        group +
        "</strong>" +
        tests
          .map((t, i) =>
            t.group === group
              ? '<button data-idx="' + i + '">' + t.key + "</button>"
              : "",
          )
          .join("");
      $("families").append(row);
    }
    function measure(t, n) {
      probe.width = ["ch", "rem", "em"].includes(t.key)
        ? v("room")
        : t.key === "vw" ||
            t.key === "px" ||
            t.key === "clamp()" ||
            t.key.startsWith("vm")
          ? n
          : 1400;
      probe.height = t.key === "vh" || t.key === "dvh" ? n : 500;
      doc.getElementById("rules").textContent =
        "html,body{margin:0;overflow:hidden}" + t.css(n);
      const rect = doc.querySelector(".card").getBoundingClientRect();
      return ["vh", "dvh", "cqh"].includes(t.key) ? rect.height : rect.width;
    }
    function update8() {
      const t = tests[index],
        n = v("knob"),
        base = t.range[3],
        abs = t.group === "Absolute lengths",
        suffix = abs ? "%" : "px",
        x = measure(t, n);
      $("reading").textContent = n + suffix;
      $("snippet").textContent = t.css(n);
      $("math8").textContent = t.formula(n, x);
      const key = t.key,
        font = ["rem", "em", "ch"].includes(key),
        vertical = ["vh", "dvh", "cqh"].includes(key),
        grid = key === "fr";
      $("extra9").hidden = !font;
      $("roomOut").textContent = v("room") + "px";
      if (font)
        $("snippet").textContent =
          ".panel { width: " + v("room") + "px }\n" + t.css(n);
      const total = abs ? (1200 * 25.4) / 150 : font ? v("room") : n,
        used = abs ? (((x * n) / 100) * 25.4) / 150 : x;
      const ref = font
        ? "Parent width"
        : abs
          ? "Physical display width"
          : t.variable;
      const max = font ? 800 : abs ? total : t.range[1],
        unit = abs ? " mm" : "px",
        free = total - used,
        percent = (used * 100) / total;
      const part = (size, cls) =>
        '<i class="' +
        cls +
        '" style="flex:0 0 ' +
        (size * 100) / total +
        '%"></i>';
      const label = (s, l, cls) =>
        '<div class="key9 ' +
        cls +
        '"><span>' +
        s +
        "</span><b>" +
        fmt(l) +
        unit +
        " · " +
        fmt((l * 100) / total, 1) +
        "%</b></div>";
      const seg =
        part(Math.min(total, used), "used9") +
        (grid
          ? part(20, "gap9") + part(free - 20, "other9")
          : free > 0
            ? part(free, "free9")
            : "");
      const legend =
        label(
          grid ? "First column · 1fr" : vertical ? "Card height" : "Card width",
          used,
          "used9",
        ) +
        (grid
          ? label("Gap", 20, "gap9") +
            label("Second column · 2fr", free - 20, "other9")
          : label(
              free >= 0 ? "Space left" : "Overflow",
              Math.abs(free),
              free >= 0 ? "free9" : "over9",
            ));
      $("pair8").innerHTML =
        '<div class="row"><strong>' +
        ref +
        "</strong><strong>" +
        fmt(total) +
        unit +
        '</strong></div><div class="diagram9 ' +
        (vertical ? "vertical9" : "") +
        '"><div class="canvas9"><div class="space9" style="' +
        (vertical ? "height" : "width") +
        ":" +
        (total / max) * 100 +
        '%">' +
        seg +
        (free < 0
          ? '<i class="over9" style="flex:0 0 ' +
            (-free * 100) / total +
            '%"></i>'
          : "") +
        '</div></div><div class="legend9">' +
        legend +
        "</div></div>";
      if (key === "px")
        $("math8").textContent =
          "The card stays 200px wide. A wider viewport leaves more room beside it.";
      if (free < 0)
        $("math8").textContent +=
          " The striped section extends beyond the parent.";
    }
    function choose8(i) {
      $("room").value = 400;
      index = (i + tests.length) % tests.length;
      const t = tests[index];
      scope
        .querySelectorAll("[data-idx]")
        .forEach((el, j) => el.setAttribute("aria-pressed", j === index));
      $("testTitle").textContent = t.key + " · " + t.title;
      $("definition").textContent = t.definition;
      $("use").textContent = t.use;
      $("variable").textContent = t.variable;
      const [min, max, step, start, value] = t.range;
      Object.assign($("knob"), { min, max, step, value });
      $("counter").textContent = index + 1 + " of " + tests.length;
      $("question").textContent = t.question;
      $("answers").innerHTML = t.options
        .map((a, j) => '<button data-choice="' + j + '">' + a + "</button>")
        .join("");
      $("explain").textContent = "";
      update8();
    }
    $("knob").oninput = $("room").oninput = update8;
    $("families").onclick = (e) => {
      if (e.target.dataset.idx !== undefined) choose8(+e.target.dataset.idx);
    };
    $("restart").onclick = () => choose8(index);
    $("next8").onclick = () => choose8(index + 1);
    $("back8").onclick = () => choose8(index - 1);
    $("answers").onclick = (e) => {
      if (e.target.dataset.choice === undefined) return;
      const t = tests[index];
      const ok = +e.target.dataset.choice === t.correct;
      $("explain").textContent =
        (ok ? "Correct. " : "The answer is " + t.options[t.correct] + ". ") +
        t.why;
      Array.from($("answers").children).forEach((b) =>
        b.setAttribute("aria-pressed", b === e.target),
      );
    };
    scope
      .querySelectorAll("[data-open]")
      .forEach(
        (a) =>
          (a.onclick = () =>
            choose8(tests.findIndex((t) => t.key === a.dataset.open))),
      );
    choose8(0);
  })();

  scope.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = scope.querySelector(link.hash);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ block: "start" });
    }
  });
  return () => {
    observer.disconnect();
    shadow.replaceChildren();
  };
}

const payload=JSON.parse(document.getElementById('config').textContent);
mount(document.getElementById('atlas'),payload,payload.markup,document.getElementById('style').textContent);