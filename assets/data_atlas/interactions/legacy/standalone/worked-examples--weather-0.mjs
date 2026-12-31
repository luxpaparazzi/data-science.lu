export function mount(root, inputs) {
  const [raw, stl, bound, stations] = inputs;
  const $ = (s) => root.getElementById(s),
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "),
    seq = (n, a = 0) => Array.from({ length: n }, (_, i) => a + i),
    years = seq(80, 1947),
    sum = (a) => a.reduce((s, v) => s + v, 0),
    avg = (a) => sum(a) / a.length,
    fix = (x) => x.toFixed(1),
    signed = (x) => (x > 0 ? "+" : "") + fix(x),
    fmt = (x) => x.toLocaleString("en-GB", { maximumFractionDigits: 1 }),
    blue = "#237caa",
    red = "#d85c42",
    teal = "#00857e",
    gold = "#de941a",
    ink = "#15394b",
    cols = [red, blue, teal, gold, red],
    names = [
      "Daily high",
      "Daily low",
      "Precipitation",
      "Sunshine",
      "Temperature midpoint",
    ],
    unit = [" °C", " °C", " mm", " h", " °C"],
    by = {},
    D = raw.map(([h, l, r, s], i) => {
      let t = new Date(Date.UTC(1947, 0, i + 1)),
        y = t.getUTCFullYear(),
        m = t.getUTCMonth(),
        d = t.getUTCDate(),
        x = {
          y,
          m,
          d,
          v: [h, l, r, s, (h + l) / 2],
          date: d + " " + months[m] + " " + y,
        };
      (by[y] ??= []).push(x);
      return x;
    });
  const vals = (a, k) => a.map((x) => x.v[k]),
    agg = (a, k) => ([2, 3].includes(k) ? sum(vals(a, k)) : avg(vals(a, k))),
    annual = years
      .slice(0, -1)
      .map((y) => ({ y, v: seq(5).map((k) => agg(by[y], k)) })),
    ref = avg(
      vals(
        annual.filter((x) => x.y >= 1991 && x.y <= 2020),
        4,
      ),
    ),
    tabs = [
      "Overview",
      "Calendar",
      "Compare years",
      "Distributions",
      "Seasonality",
      "On this day",
      "Station map",
    ];
  let page,
    lo,
    hi,
    metric,
    yr,
    other,
    day,
    mon,
    dec1,
    dec2,
    sm,
    station,
    cal,
    dist,
    season,
    zoom;
  function reset() {
    page = 0;
    lo = 1947;
    hi = 2025;
    metric = 4;
    yr = 2025;
    other = 1976;
    day = 23;
    mon = 5;
    dec1 = 1950;
    dec2 = 2010;
    sm = 9;
    station = "";
    cal = 0;
    dist = 0;
    season = -1;
    zoom = 1947;
    render();
  }
  function go(i) {
    page = i;
    render();
    $("nav").scrollIntoView({ block: "start" });
  }
  const sel = (lab, key, arr, v, labels = arr) =>
      `<label>${lab}<select aria-label="${lab}" data-option="${key}">${arr.map((x, i) => `<option value="${x}" ${x === v ? "selected" : ""}>${labels[i]}</option>`).join("")}</select></label>`,
    box = (h, p, b, ctrl = "") =>
      `<section><div class=row><div><h2>${h}</h2><div class=sub>${p}</div></div><div class=flex>${ctrl}</div></div>${b}</section>`,
    cards = (a) =>
      "<div class=cards>" +
      a
        .map(
          ([l, v, s, c], i) =>
            `<article style="--c:${c || cols[i]}"><small>${l}</small><strong>${v}</strong><small>${s}</small></article>`,
        )
        .join("") +
      "</div>",
    note = (t) => "<div class=note>" + t + "</div>",
    table = (h, rows) =>
      '<div class=scroll style="max-height:410px"><table><thead><tr>' +
      h.map((x) => "<th>" + x + "</th>").join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          (r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
        )
        .join("") +
      "</tbody></table></div>",
    pick = (y) => `data-year="${y}"`,
    txt = (x, y, t, anchor = "middle") =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`,
    line = (x, y, a, b, c = "#dfe7eb", w = 1) =>
      `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${c}" stroke-width="${w}"/>`,
    svg = (s, w, h) =>
      `<div class=scroll><svg class=plot viewBox="0 0 ${w} ${h}">${s}</svg></div>`;
  function chart(labels, series, u = "", opt = {}) {
    let w = opt.w || 990,
      h = opt.h || 245,
      n = labels.length,
      dx = (w - 66) / n,
      X = (i) => 52 + (i + 0.5) * dx,
      a = series.flatMap((s) => s[0]).filter(Number.isFinite),
      min = Math.min(...a),
      max = Math.max(...a);
    if (opt.zero) {
      min = Math.min(0, min);
      max = Math.max(0, max);
    }
    if (min === max) {
      min -= 1;
      max += 1;
    }
    let step = Math.max(0.1, Math.ceil(((max - min) / 4) * 10) / 10);
    if (step > 10) step = Math.ceil(step / 10) * 10;
    let Y = (v) => h - 32 - ((v - min) / (4 * step)) * (h - 49),
      s = "";
    for (let i = 0; i < 5; i++) {
      let v = min + i * step;
      s +=
        line(52, Y(v), w - 14, Y(v)) +
        txt(45, Y(v) + 4, fmt(+v.toFixed(1)), "end");
    }
    labels.forEach((v, i) => {
      if (i % (opt.tick || Math.ceil(n / (w / 60))) === 0)
        s += txt(X(i), h - 9, v);
    });
    series.forEach(([arr, c, l, type]) => {
      if (type === "bar")
        arr.forEach((v, i) => {
          if (v != null)
            s += `<rect x="${X(i) - dx * 0.39}" y="${Math.min(Y(v), Y(0))}" width="${dx * 0.78}" height="${Math.abs(Y(0) - Y(v))}" fill="${typeof c === "function" ? c(v) : c}" rx="1"/>`;
        });
      else {
        s += `<path d="${arr.map((v, i) => (v == null ? "" : (arr[i - 1] == null ? "M" : "L") + X(i).toFixed(2) + " " + Y(v).toFixed(2))).join(" ")}" fill="none" stroke="${c}" stroke-width="${n > 200 ? 1.4 : 2.6}" stroke-linejoin="round"/>`;
        if (n <= 32 || arr.filter(Number.isFinite).length === 1)
          arr.forEach((v, i) => {
            if (v != null)
              s += `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${c}"/>`;
          });
      }
    });
    labels.forEach((v, i) => {
      let tip = [
        opt.titles?.[i] || v,
        ...series.map(([a, c, l]) =>
          a[i] == null ? "" : l + "  " + fix(a[i]) + u,
        ),
      ]
        .filter(Boolean)
        .join("&#10;");
      s += `<rect x="${X(i) - dx / 2}" y="6" width="${dx}" height="${h - 34}" fill="transparent" data-tip="${tip}" ${opt.years ? pick(v) : ""}/>`;
    });
    return svg(s, w, h);
  }
  const palette = [
      "#244e90",
      "#3076b0",
      "#519ac1",
      "#89bed4",
      "#badde6",
      "#e1eef0",
      "#fae5d6",
      "#fbc3a1",
      "#f99773",
      "#ea674d",
      "#c83f39",
      "#952639",
    ],
    color = (v, min, max, p = palette) =>
      p[
        Math.min(
          p.length - 1,
          Math.max(0, Math.floor(((v - min) / (max - min)) * p.length)),
        )
      ],
    key = (p, l, r) =>
      `<div class=flex><small>${l}</small><span style="height:10px;width:145px;background:linear-gradient(90deg,${p.join(",")});border-radius:5px"></span><small>${r}</small></div>`;
  function overview() {
    let a = annual.filter((x) => x.y >= lo && x.y <= hi),
      days = D.filter((x) => x.y >= lo && x.y <= hi),
      ext = (k, dir) =>
        days.reduce((a, b) => (dir * (a.v[k] - b.v[k]) >= 0 ? a : b)),
      avgk = (k) => avg(vals(a, k)),
      stripes = a
        .map(
          (x) =>
            `<button ${pick(x.y)} aria-label="Explore ${x.y}" style="--b:${color(x.v[4] - ref, -2.5, 2.5)}" data-tip="${x.y} · ${fix(x.v[4])} °C&#10;${signed(x.v[4] - ref)} °C vs baseline"></button>`,
        )
        .join(""),
      ys = a.map((x) => x.y);
    let out =
      `<div class=row><h2>Findel in numbers</h2><div class=flex>${sel(
        "From",
        "lo",
        years.filter((y) => y <= hi),
        lo,
      )}${sel(
        "To",
        "hi",
        years.filter((y) => y >= lo && y < 2026),
        hi,
      )}</div></div>` +
      cards([
        [
          "Mean midpoint",
          fix(avgk(4)) + " °C",
          signed(avgk(4) - ref) + " °C vs 1991–2020",
        ],
        ["Annual precipitation", fmt(avgk(2)) + " mm", "Average per year"],
        ["Annual sunshine", fmt(avgk(3)) + " h", "Average per year", gold],
        [
          "Frost days",
          fix(days.filter((x) => x.v[1] < 0).length / a.length),
          "Per year · low below 0 °C",
          teal,
        ],
      ]);
    out += box(
      "Climate stripes",
      "Each stripe represents one year. Select a stripe to open its daily calendar.",
      `<div class=bars>${stripes}</div><div class=row><small>${lo}</small>${key(palette, "−2.5 °C", "+2.5 °C")}<small>${hi}</small></div>`,
      `<small>1991–2020 baseline &nbsp; <b>${fix(ref)} °C</b></small>`,
    );
    function trend(k) {
      let v = vals(a, k),
        roll = v.map((_, i) => (i < 9 ? null : avg(v.slice(i - 9, i + 1))));
      return chart(
        ys,
        [
          [v, cols[k], "Annual", "bar"],
          [roll, ink, "10-year average"],
        ],
        unit[k],
        { zero: true, years: true, h: 218 },
      );
    }
    let v = vals(a, 4).map((x) => x - ref);
    out += box(
      "Temperature relative to 1991–2020",
      "Annual midpoint anomaly in °C · select a year to inspect it",
      chart(
        ys,
        [
          [v, (x) => (x < 0 ? blue : red), "Anomaly", "bar"],
          [
            v.map((_, i) => (i < 9 ? null : avg(v.slice(i - 9, i + 1)))),
            ink,
            "10-year average",
          ],
        ],
        " °C",
        { zero: true, years: true },
      ),
      a.length > 10 ? "━ Trailing 10-year average" : "",
    );
    out += box(
      "Annual totals",
      "Select a measure to explore variation over time.",
      trend(metric === 3 ? 3 : 2),
      sel("Measure", "metric", [2, 3], metric === 3 ? 3 : 2, [
        "Precipitation (mm)",
        "Sunshine (h)",
      ]),
    );
    out += box(
      "Weather records",
      lo + "–" + hi + " · first occurrence in case of a tie",
      cards(
        [0, 1, 2, 3].map((k) => {
          let e = ext(k, k === 1 ? -1 : 1);
          return [
            ["Hottest day", "Coldest night", "Wettest day", "Most sunshine"][k],
            fix(e.v[k]) + unit[k],
            `<button class=link data-date="${e.y},${e.m},${e.d}">${e.date} ↗</button>`,
          ];
        }),
      ),
    );
    return out;
  }
  function calendar() {
    let a = by[yr],
      p = [
        palette,
        palette,
        ["#edf3f6", "#badde6", "#80c2d6", "#489cc5", "#24679b", "#183868"],
        ["#edf2f2", "#fff0b5", "#ffd46d", "#fda638", "#d86c23"],
      ][cal],
      min = [-10, -15, 0, 0][cal],
      max = [35, 25, 25, 15][cal],
      s =
        "<div class=scroll><div class=calendar><span></span>" +
        seq(31, 1)
          .map((i) => "<span>" + i + "</span>")
          .join("");
    months.forEach((m, j) => {
      s += "<b>" + m + "</b>";
      let r = a.filter((x) => x.m === j);
      seq(31).forEach((i) => {
        let x = r[i];
        if (!x) {
          s += "<span></span>";
          return;
        }
        let v = x.v[cal],
          t = x.date + " · " + fix(v) + unit[cal];
        s += `<button style="--b:${color(v, min, max, p)}" data-date="${yr},${j},${i + 1}" aria-label="${t}" data-tip="${t}&#10;High ${x.v[0]} °C · Low ${x.v[1]} °C&#10;${x.v[2]} mm · ${x.v[3]} h sunshine"></button>`;
      });
    });
    let run = 0,
      best = 0;
    a.forEach((x) => {
      run = x.v[2] < 1 ? run + 1 : 0;
      best = Math.max(run, best);
    });
    return (
      box(
        "Daily weather · " + yr,
        "Select a day to compare its history across years." +
          (yr === 2026 ? " December is unavailable." : ""),
        s +
          "</div></div>" +
          key(p, min + unit[cal] + " or less", max + unit[cal] + " or more"),
        sel("Year", "yr", years, yr) +
          sel("Measure", "cal", seq(4), cal, names),
      ) +
      cards([
        ["Hot days", a.filter((x) => x.v[0] >= 30).length, "High ≥ 30 °C"],
        ["Frost days", a.filter((x) => x.v[1] < 0).length, "Low below 0 °C"],
        [
          "Wet days",
          a.filter((x) => x.v[2] >= 1).length,
          "Precipitation ≥ 1 mm",
        ],
        ["Longest dry spell", best + " days", "Below 1 mm within period"],
      ]) +
      box(
        "Monthly totals and averages",
        a.length + " observed days",
        table(
          [
            "Month",
            "Mean high °C",
            "Mean low °C",
            "Precipitation mm",
            "Sunshine h",
          ],
          months.flatMap((m, i) => {
            let r = a.filter((x) => x.m === i);
            return r.length ? [[m, ...seq(4).map((k) => fix(agg(r, k)))]] : [];
          }),
        ),
      )
    );
  }
  function compare() {
    let n = yr === 2026 || other === 2026 ? 11 : 12,
      ms = months.slice(0, n),
      v = (y, k) =>
        ms.map((_, i) =>
          agg(
            by[y].filter((x) => x.m === i),
            k,
          ),
        );
    return (
      box(
        "Compare two years",
        n === 11
          ? "Both years are limited to January–November."
          : "Monthly averages for temperature and totals for precipitation and sunshine.",
        `<div class=flex style="margin-top:14px"><b style="color:${red}">● ${yr}</b><b style="color:${blue}">● ${other}</b><button data-swap="">⇄ Swap years</button></div>`,
        sel("Year A", "yr", years, yr) + sel("Year B", "other", years, other),
      ) +
      "<div class=grid>" +
      seq(4)
        .map((k) => {
          let diff =
            agg(
              by[yr].filter((x) => x.m < n),
              k,
            ) -
            agg(
              by[other].filter((x) => x.m < n),
              k,
            );
          return box(
            names[k] + " (" + unit[k].trim() + ")",
            "Period difference A − B · " + signed(diff) + unit[k],
            chart(
              ms,
              [
                [v(yr, k), red, yr],
                [v(other, k), blue, other],
              ],
              unit[k],
              { w: 540, zero: k >= 2 },
            ),
          );
        })
        .join("") +
      "</div>"
    );
  }
  function distributions() {
    let decades = seq(9).map((i) => 1940 + 10 * i),
      dl = decades.map((x) => Math.max(1947, x) + "–" + Math.min(2025, x + 9)),
      edges = seq(14).map((i) => -25 + i * 5),
      hist = (y) => {
        let a = vals(
          D.filter(
            (x) =>
              x.y >= y &&
              x.y < y + 10 &&
              x.y < 2026 &&
              (season < 0 || x.m === season),
          ),
          dist,
        );
        return edges.map(
          (t) => (100 * a.filter((v) => v >= t && v < t + 5).length) / a.length,
        );
      },
      v1 = hist(dec1),
      v2 = hist(dec2);
    let out = box(
      "Temperature by decade",
      "Share of days (%) in each 5 °C interval. The lower bound is included.",
      `<div class=flex style="margin-top:12px"><b style="color:${red}">● ${dl[decades.indexOf(dec1)]}</b><b style="color:${blue}">● ${dl[decades.indexOf(dec2)]}</b></div>` +
        chart(
          edges.map((v) => v + "…" + (v + 5)),
          [
            [v1, red, "A"],
            [v2, blue, "B"],
          ],
          "%",
          { zero: true },
        ),
      sel("A", "dec1", decades, dec1, dl) +
        sel("B", "dec2", decades, dec2, dl) +
        sel("Month", "season", seq(13, -1), season, ["All", ...months]) +
        sel(
          "Measure",
          "dist",
          [0, 1, 4],
          dist,
          names.filter((_, i) => i !== 2 && i !== 3),
        ),
    );
    let s = "",
      Y = (x) => 255 - 3.5 * (x + 25);
    for (let t = -20; t <= 40; t += 10)
      s += line(42, Y(t), 971, Y(t)) + txt(35, Y(t) + 4, t + "°", "end");
    months.forEach((m, j) => {
      s += txt(80 + j * 77, 274, m);
      [dec1, dec2].forEach((y, i) => {
        let a = vals(
            D.filter(
              (x) => x.m === j && x.y >= y && x.y < y + 10 && x.y < 2026,
            ),
            dist,
          ).sort((a, b) => a - b),
          q = [0, 0.25, 0.5, 0.75, 1].map((f) => {
            let z = f * (a.length - 1),
              k = Math.floor(z);
            return a[k] + (z - k) * (a[Math.ceil(z)] - a[k]);
          }),
          [l, b, d, t, h] = q.map(Y),
          x = 80 + j * 77 + (i ? 14 : -14),
          c = i ? blue : red;
        s += `<g data-tip="${m} · ${dl[decades.indexOf(y)]}&#10;Min / Q1 / median / Q3 / max (°C)&#10;${q.map(fix).join(" · ")}">${line(x, l, x, h, c, 2) + line(x - 6, l, x + 6, l, c, 2) + line(x - 6, h, x + 6, h, c, 2)}<rect x="${x - 10}" y="${t}" width="20" height="${b - t}" fill="${c}"/>${line(x - 10, d, x + 10, d, "white", 2)}</g>`;
      });
    });
    return (
      out +
      box(
        "Monthly boxplots · " + names[dist].toLowerCase(),
        "All months for the two periods above. Boxes show the middle 50% of days, white lines mark medians and whiskers extend to the minimum and maximum.",
        svg(s, 990, 290),
      )
    );
  }
  function decomposition() {
    let start = (zoom - 1947) * 12,
      end = zoom === 1947 ? 948 : Math.min(start + 120, 948),
      labels = seq(end - start, start).map(
        (i) => months[i % 12] + " " + (1947 + Math.floor(i / 12)),
      );
    return box(
      "Seasonal decomposition",
      "Monthly temperature midpoint · °C",
      note(
        "Monthly midpoint = trend + seasonal cycle + remainder. The trend smooths short fluctuations. The remainder shows unusually warm or cold months after accounting for the trend and seasonal cycle.",
      ) +
        ["Observed monthly midpoint", "Trend", "Seasonal cycle", "Remainder"]
          .map(
            (l, i) =>
              "<h3>" +
              l +
              "</h3>" +
              chart(
                labels.map((x, j) => (j % 12 ? "" : x.slice(-4))),
                [[stl[i].slice(start, end), [ink, red, teal, blue][i], l]],
                " °C",
                { h: 155, titles: labels, tick: zoom === 1947 ? 60 : 12 },
              ),
          )
          .join("") +
        "<small>Robust STL fitted to all 948 complete months in 1947–2025 with a 12-month period and a seasonal smoother of 13. Each panel uses its own vertical scale.</small>",
      sel(
        "Period",
        "zoom",
        [1947, 1948, 1958, 1968, 1978, 1988, 1998, 2008, 2016],
        zoom,
        [
          "Full series",
          "1948–57",
          "1958–67",
          "1968–77",
          "1978–87",
          "1988–97",
          "1998–2007",
          "2008–17",
          "2016–25",
        ],
      ),
    );
  }
  function birthday() {
    let n = new Date(Date.UTC(2000, mon + 1, 0)).getUTCDate();
    day = Math.min(day, n);
    let a = D.filter((x) => x.m === mon && x.d === day),
      hot = a.reduce((x, y) => (x.v[0] >= y.v[0] ? x : y)),
      cold = a.reduce((x, y) => (x.v[1] <= y.v[1] ? x : y)),
      focus = a.find((x) => x.y === yr);
    return (
      box(
        "On this day · " + day + " " + months[mon],
        "Try your birthday or Luxembourg’s National Day. " +
          a.length +
          " matching dates in the archive.",
        (focus
          ? note(
              "<b>" +
                focus.date +
                "</b> &nbsp; High " +
                focus.v[0] +
                " °C · Low " +
                focus.v[1] +
                " °C · " +
                focus.v[2] +
                " mm precipitation · " +
                focus.v[3] +
                " h sunshine",
            )
          : note("No observation for this date in " + yr + ".")) +
          cards([
            ["Highest temperature", hot.v[0] + " °C", hot.y],
            ["Lowest temperature", cold.v[1] + " °C", cold.y],
            [
              "Wet days",
              a.filter((x) => x.v[2] >= 1).length + " of " + a.length,
              "At least 1 mm",
            ],
            ["Mean sunshine", fix(avg(vals(a, 3))) + " h", "Per matching day"],
          ]) +
          '<b style="color:' +
          red +
          '">● High</b> &nbsp; <b style="color:' +
          blue +
          '">● Low</b>' +
          chart(
            a.map((x) => x.y),
            [
              [vals(a, 0), red, "High"],
              [vals(a, 1), blue, "Low"],
            ],
            " °C",
          ),
        sel("Day", "day", seq(n, 1), day) +
          sel("Month", "mon", seq(12), mon, months) +
          sel("Year", "yr", years, yr),
      ) +
      box(
        "All matching dates",
        "Select a year for the full calendar.",
        table(
          ["Year", "High °C", "Low °C", "Precipitation mm", "Sunshine h"],
          a
            .reverse()
            .map((x) => [
              `<button class=link ${pick(x.y)}>${x.y} ↗</button>`,
              ...x.v.slice(0, 4).map(fix),
            ]),
        ),
      )
    );
  }
  function mapView() {
    let a = stations
        .filter((x) => x[3][sm] != null)
        .sort((x, y) => y[3][sm] - x[3][sm]),
      top = a[0][3][sm],
      bottom = a.at(-1)[3][sm],
      b = a.find((x) => x[0] === station) || a[0],
      s = `<polygon points="${bound.join(" ")}" fill="#ecf1f3" stroke="#92aab5" stroke-width="1.5"/>`;
    for (let [name, x, y, v] of [...a].reverse())
      s += `<circle cx="${x}" cy="${y}" r="${name === b[0] ? 10 : 7}" fill="${color(v[sm], bottom, top)}" stroke="${name === b[0] ? ink : "white"}" stroke-width="2" data-st="${name}" data-tip="${name} · ${fix(v[sm])} °C"/>`;
    return (
      box(
        "Across Luxembourg · " + months[sm] + " 2026",
        "ASTA station network · monthly mean of hourly air temperatures at 2 m",
        note(
          "Only " +
            a.length +
            " stations have a valid reading for every hour this month. Select a dot or a station name to explore its monthly values.",
        ) +
          `<div class=grid><div><svg class=map viewBox="0 0 380 565">${s}</svg>${key(palette, fix(bottom) + " °C", fix(top) + " °C")}</div><div>${table(
            ["Station", "Mean °C"],
            a.map(([name, x, y, v]) => [
              `<button class=link data-st="${name}">${name === b[0] ? "● " : ""}${name}</button>`,
              v[sm].toFixed(2),
            ]),
          )}<p class=sub>Hourly timestamps use fixed UTC+1. This separate network covers January–November 2026. Its hourly means differ from the Findel midpoint calculation.</p></div></div>`,
        sel("Month", "sm", seq(11), sm, months),
      ) +
      box(
        b[0] + " · 2026",
        "Monthly mean in °C. Gaps indicate incomplete months.",
        chart(months.slice(0, 11), [[b[3], teal, b[0]]], " °C"),
      )
    );
  }
  function render() {
    $("tip").hidden = true;
    $("nav").innerHTML = tabs
      .map(
        (t, i) =>
          `<button class="${i === page ? "on" : ""}" data-page="${i}">${t}</button>`,
      )
      .join("");
    $("app").innerHTML = [
      overview,
      calendar,
      compare,
      distributions,
      decomposition,
      birthday,
      mapView,
    ][page]();
  }
  document.addEventListener("click", (e) => {
    let d = e.target.dataset;
    if (d.year) {
      yr = +d.year;
      go(1);
    }
    if (d.date) {
      [yr, mon, day] = d.date.split(",").map(Number);
      go(5);
    }
    if (d.st) {
      station = d.st;
      render();
    }
  });
  document.addEventListener("pointermove", (e) => {
    let el = e.target.closest("[data-tip]"),
      t = $("tip");
    t.hidden = !el;
    if (el) {
      t.textContent = el.dataset.tip;
      t.style.left =
        Math.max(2, Math.min(innerWidth - t.offsetWidth - 8, e.clientX + 13)) +
        "px";
      t.style.top =
        Math.max(
          0,
          Math.min(innerHeight - t.offsetHeight - 6, e.clientY + 15),
        ) + "px";
    }
  });
  window.addEventListener("scroll", () => ($("tip").hidden = true), true);
  function csv() {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "date,max_C,min_C,precipitation_mm,sunshine_h\n" +
            D.map((x, i) =>
              [
                new Date(Date.UTC(1947, 0, i + 1)).toISOString().slice(0, 10),
                ...raw[i],
              ].join(","),
            ).join("\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "Findel_1947_2026.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const setters = {
    lo: (v) => (lo = v),
    hi: (v) => (hi = v),
    metric: (v) => (metric = v),
    yr: (v) => (yr = v),
    other: (v) => (other = v),
    day: (v) => (day = v),
    mon: (v) => (mon = v),
    dec1: (v) => (dec1 = v),
    dec2: (v) => (dec2 = v),
    sm: (v) => (sm = v),
    station: (v) => (station = v),
    cal: (v) => (cal = v),
    dist: (v) => (dist = v),
    season: (v) => (season = v),
    zoom: (v) => (zoom = v),
  };
  root.addEventListener("change", (e) => {
    const key = e.target.dataset.option;
    if (Object.hasOwn(setters, key)) {
      setters[key](+e.target.value);
      render();
    }
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-page")) go(Number(b.dataset.page));
    if (b.hasAttribute("data-swap")) {
      [yr, other] = [other, yr];
      render();
    }
    if (b.dataset.action === "0") reset();
    if (b.dataset.action === "1") csv();
  });
  reset();
}
