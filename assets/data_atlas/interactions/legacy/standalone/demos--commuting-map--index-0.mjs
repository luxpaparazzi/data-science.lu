export function mount(root, inputs) {
  const [areas, lu, residents] = inputs;
  const el = (id) => root.getElementById(id);
  const colors = { FR: "#1468ac", BE: "#934992", DE: "#007566" };
  const names = { FR: "France", BE: "Belgium", DE: "Germany" };
  const fmt = (n) => n.toLocaleString("en-GB");
  const sum = (a) => a.reduce((n, r) => n + r.count, 0);
  const radius = (n) => 24 * Math.sqrt(n / 60460);
  let canvas = false,
    selected = areas[0],
    visible = [];
  const edge = (r) => {
    const [x, y] = r.pt,
      [u, v] = lu.pt;
    return (
      "M" +
      x +
      " " +
      y +
      " Q" +
      ((x + u) / 2 + (y - v) * 0.12) +
      " " +
      ((y + v) / 2 + (u - x) * 0.12) +
      " " +
      u +
      " " +
      v
    );
  };
  function drawMap() {
    const surface = el("surface");
    surface.innerHTML = canvas
      ? '<canvas width="1400" height="1200"></canvas>'
      : '<svg viewBox="0 0 700 600"></svg>';
    const node = surface.firstChild,
      ctx = canvas ? node.getContext("2d") : null;
    if (ctx) ctx.scale(2, 2);
    function mark(path, fill, stroke, width, alpha, r) {
      if (ctx) {
        const shape = new Path2D(path);
        if (r) shape.arc(...r.pt, radius(r.count), 0, 2 * Math.PI);
        ctx.globalAlpha = alpha;
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill(shape);
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          ctx.stroke(shape);
        }
      } else {
        const obj = document.createElementNS(
          "http://www.w3.org/2000/svg",
          r ? "circle" : "path",
        );
        const attrs = r
          ? { cx: r.pt[0], cy: r.pt[1], r: radius(r.count) }
          : { d: path };
        for (const [k, v] of Object.entries({
          ...attrs,
          fill: fill || "none",
          stroke: stroke || "none",
          "stroke-width": width,
          opacity: alpha,
        }))
          obj.setAttribute(k, v);
        if (r) {
          obj.style.cursor = "pointer";
          obj.onclick = () => choose(r);
          const t = document.createElementNS(obj.namespaceURI, "title");
          t.textContent = r.name + " · " + fmt(r.count);
          obj.append(t);
        }
        node.append(obj);
      }
    }
    for (const r of areas)
      mark(
        r.path,
        colors[r.country],
        "white",
        1,
        visible.includes(r) ? 0.13 : 0.035,
      );
    mark(lu.path, "#ffdea2", "#a96811", 1.5, 1);
    for (const r of visible)
      mark(
        edge(r),
        null,
        colors[r.country],
        r === selected ? 3 : 1.2,
        r === selected ? 1 : 0.36,
      );
    for (const r of visible)
      mark(
        "",
        colors[r.country],
        r === selected ? "#092f44" : "white",
        r === selected ? 2.6 : 0.8,
        0.87,
        r,
      );
    if (canvas)
      node.onclick = (e) => {
        const rect = node.getBoundingClientRect();
        const x = ((e.clientX - rect.left) * 700) / rect.width,
          y = ((e.clientY - rect.top) * 600) / rect.height;
        const hit = visible
          .slice()
          .reverse()
          .find((r) => Math.hypot(x - r.pt[0], y - r.pt[1]) <= radius(r.count));
        if (hit) choose(hit);
      };
    const coords = [
      [535, 382],
      [64, 344],
      [535, 466],
      [64, 221],
      [431, 10],
    ];
    let labels =
      '<text x="395" y="221" text-anchor="middle" class="lu">LU</text>';
    areas.slice(0, 5).forEach((r, i) => {
      if (!visible.includes(r)) return;
      let [x, y] = coords[i],
        color = colors[r.country];
      labels +=
        '<path d="M' +
        r.pt.join(" ") +
        " L" +
        (x < 300 ? x + 145 : x) +
        " " +
        (y + 30) +
        '" stroke="' +
        color +
        '" stroke-width="1.5"/><g transform="translate(' +
        x +
        " " +
        y +
        ')"><rect width="146" height="66" rx="8" fill="white" stroke="' +
        color +
        '"/><text x="73" y="22" fill="' +
        color +
        '" text-anchor="middle" font-size="16">' +
        r.name +
        '</text><text x="73" y="52" text-anchor="middle" font-size="27" fill="#10364b">' +
        fmt(r.count) +
        "</text></g>";
    });
    el("labels").innerHTML = labels;
    if (el("status"))
      el("status").textContent =
        (canvas
          ? "Canvas · One drawing surface · Clicks use distance from circle centres"
          : "SVG · " +
            node.childElementCount +
            " map elements · Each circle receives its own clicks") +
        " · " +
        visible.length +
        " flows";
  }
  function choose(r) {
    selected = r;
    el("focusArea").innerHTML =
      "<b>" +
      r.name +
      " · " +
      names[r.country] +
      "</b><strong>" +
      fmt(r.count) +
      "</strong> workers · " +
      ((100 * r.count) / sum(visible)).toFixed(1) +
      "% of selection";
    for (const b of el("rank").children)
      b.setAttribute("aria-pressed", r.id === b.id);
    drawMap();
  }
  function filter() {
    visible = areas.filter(
      (r) =>
        r.count > 0 &&
        (!el("country").value || el("country").value === r.country) &&
        r.count >= +el("limit").value,
    );
    el("subtotal").textContent =
      fmt(sum(visible)) + " workers · " + visible.length + " origins";
    el("rank").replaceChildren();
    for (const r of visible) {
      const b = document.createElement("button");
      b.id = r.id;
      b.innerHTML =
        '<i style="background:' +
        colors[r.country] +
        '"></i><span>' +
        r.name +
        "</span><b>" +
        fmt(r.count) +
        "</b>";
      b.onclick = () => choose(r);
      el("rank").append(b);
    }
    el("rank").scrollTop = 0;
    choose(visible[0]);
  }
  el("country").onchange = el("limit").onchange = filter;
  el("reset").onclick = () => {
    el("country").selectedIndex = el("limit").selectedIndex = 0;
    filter();
  };
  if (el("methods"))
    for (const [i, b] of [...el("methods").children].entries())
      b.onclick = () => {
        canvas = !!i;
        for (const x of el("methods").children)
          x.setAttribute("aria-pressed", x === b);
        el("why").textContent = i
          ? "Canvas draws the same geometry into a bitmap. A click has pixel coordinates, so the code converts them into map units and searches circles from front to back. Changing a filter repaints the surface."
          : "SVG creates individual paths and circles. The browser detects which circle received a click. Its title carries the exact count. The ranked list also supports keyboard selection.";
        drawMap();
      };
  filter();
}
