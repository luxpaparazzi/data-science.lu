const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function markup(v) {
  const reference = "";
  const c = v.ar_explorer || v.acf_explorer;
  if (!c) return reference;
  const kind = v.ar_explorer ? "path" : "acf";
  const controls = c.controls
    .map(
      (r) =>
        "<label>" +
        esc(r.label) +
        ' <input type="range" min="' +
        r.min +
        '" max="' +
        r.max +
        '" step="' +
        r.step +
        '" value="' +
        c[r.field] +
        '"></label>',
    )
    .join("");
  return (
    reference +
    '<div class="tsLab" role="group" aria-label="' +
    esc(c.title) +
    '" data-series-plot="' +
    kind +
    '" data-topic-id="' +
    esc(v.id) +
    '"><p>' +
    esc(c.introduction) +
    '</p><div class="tsInputs">' +
    controls +
    '<button type="button">Reset</button></div><div class="tsPlot"></div><output></output></div>'
  );
}
function activateSeriesLab(el, topic) {
  const cfg = topic.ar_explorer || topic.acf_explorer;
  const [phi, amount] = el.querySelectorAll("input"),
    sample = el.dataset.seriesPlot === "acf";
  function draw() {
    const p = +phi.value,
      n = +amount.value;
    let seed = cfg.seed;
    function uniform() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    function shock() {
      return (
        Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform())
      );
    }
    const out = el.querySelector("output");
    let s = "",
      desc = "";
    if (!sample) {
      const { initial, horizon } = cfg,
        means = [initial],
        path = [initial];
      for (let h = 1; h <= horizon; h++) {
        means.push(means[h - 1] * p);
        path.push(path[h - 1] * p + n * shock());
      }
      const bound = Math.max(
        Math.abs(initial),
        1,
        Math.ceil(Math.max(...path.map(Math.abs)) / 5) * 5,
      );
      const points = (a) =>
        a
          .map(
            (y, i) => 56 + (620 / horizon) * i + "," + (133 - (97 * y) / bound),
          )
          .join(" ");
      s = '<path d="M56 36V230 M56 133H676" stroke="#7191a6"/>';
      for (const v of [-bound, 0, bound])
        s +=
          '<text x="46" text-anchor="end" y="' +
          (139 - (97 * v) / bound) +
          '">' +
          v +
          "</text>";
      for (let h = 0; h <= horizon; h += 5)
        s +=
          '<text x="' +
          (56 + (620 / horizon) * h) +
          '" y="252" text-anchor="middle">' +
          h +
          "</text>";
      if (n)
        s +=
          '<polyline stroke="#ad4926" stroke-width="3" fill="none" points="' +
          points(path) +
          '"/>';
      s +=
        '<polyline stroke="#155984" stroke-width="4" fill="none" points="' +
        points(means) +
        '"/><text x="56" y="21" fill="#155984">Conditional mean</text><text x="420" y="21" fill="#ad4926">' +
        (n ? "Simulated path" : "No random shocks") +
        '</text><text x="365" y="275" text-anchor="middle">Horizon in steps</text>';
      desc =
        "φ = " +
        p.toFixed(2) +
        " · SD = " +
        n.toFixed(2) +
        " · At step " +
        horizon +
        " the mean is " +
        means[horizon].toFixed(2) +
        " and this path reaches " +
        path[horizon].toFixed(2) +
        ".";
    } else {
      let x = 0,
        values = [];
      for (let i = 0; i < n + cfg.burn_in; i++) {
        x = p * x + shock();
        if (i >= cfg.burn_in) values.push(x);
      }
      const mean = values.reduce((a, b) => a + b) / n,
        centered = values.map((v) => v - mean);
      const ac = [1],
        pa = [1],
        sum = centered.reduce((a, b) => a + b * b, 0);
      let coefs = [],
        variance = 1;
      // Biased sample autocovariances and the Levinson-Durbin recursion.
      for (let k = 1; k <= cfg.max_lag; k++) {
        let cross = 0;
        for (let i = k; i < n; i++) cross += centered[i] * centered[i - k];
        ac.push(cross / sum);
        const last =
          (ac[k] -
            coefs.reduce((total, c, j) => total + c * ac[k - 1 - j], 0)) /
          variance;
        pa.push(last);
        coefs = coefs.map((c, j) => c - last * coefs[k - 2 - j]).concat(last);
        variance *= 1 - last * last;
      }
      const limit = 1.96 / Math.sqrt(n);
      [ac, pa].forEach((a, j) => {
        const left = 44 + j * 350,
          color = j ? "#007569" : "#215b91";
        s +=
          '<text x="' +
          left +
          '" y="24" fill="' +
          color +
          '">' +
          (j ? "PACF" : "ACF") +
          "</text>";
        for (const level of [-1, -limit, 0, limit, 1]) {
          const y = 137 - level * 96;
          s +=
            '<path d="M' +
            left +
            " " +
            y +
            'h300" stroke="' +
            (Math.abs(level) === limit ? "#ad4926" : "#91abba") +
            '" ' +
            (Math.abs(level) === limit ? 'stroke-dasharray="6 3"' : "") +
            "/>";
          if (Number.isInteger(level))
            s +=
              '<text x="' +
              (left - 6) +
              '" y="' +
              (y + 6) +
              '" text-anchor="end">' +
              level +
              "</text>";
        }
        for (let k = 1; k <= cfg.max_lag; k++) {
          const x = left + (300 / cfg.max_lag) * k - 13,
            y = 137 - 96 * a[k];
          s +=
            '<path d="M' +
            x +
            " 137V" +
            y +
            '" stroke="' +
            color +
            '" stroke-width="4"/><circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="4" fill="' +
            color +
            '"/><text text-anchor="middle" x="' +
            x +
            '" y="254">' +
            k +
            "</text>";
        }
      });
      desc =
        "φ = " +
        p.toFixed(2) +
        " · n = " +
        n +
        " · White-noise limits ±" +
        limit.toFixed(3) +
        " · Lag 2 ACF (sample / population) " +
        ac[2].toFixed(3) +
        " / " +
        (p * p).toFixed(3) +
        " · Lag 2 PACF (sample / population) " +
        pa[2].toFixed(3) +
        " / 0" +
        ".";
      s += '<text x="360" y="276" text-anchor="middle">Lag</text>';
    }
    el.querySelector(".tsPlot").innerHTML =
      '<svg role="img" aria-label="' +
      esc(desc) +
      '" viewBox="0 0 720 284" font-size="17" fill="#12354c">' +
      s +
      "</svg>";
    out.textContent = desc;
  }
  el.oninput = draw;
  el.querySelector("button").onclick = () => {
    phi.value = phi.defaultValue;
    amount.value = amount.defaultValue;
    draw();
  };
  draw();
}

export function mount(root, topic) {
  root.innerHTML = markup(topic);
  activateSeriesLab(root.querySelector(".tsLab"), topic);
}
