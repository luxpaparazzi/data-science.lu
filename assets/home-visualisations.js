(() => {
  "use strict";

  const home = document.querySelector(".navy-home");
  if (!home) return;

  // Coordinates follow the same illustrative observations in the supplied homepage example.
  const records = [
    `152.8,15.8,1 74.8,119,0 92,50.2,0 118,110.4,0 74.8,110.4,0 118,76,0 118,67.4,0 74.8,101.8,0 48.8,67.4,0 22.8,93.2,0 100.8,119,0 40,76,0 100.8,67.4,0 48.8,76,0 40,84.6,0 144,41.6,0 100.8,93.2,0 126.8,93.2,0 14,119,0 14,93.2,0 126.8,50.2,0 48.8,119,0 48.8,84.6,0 152.8,93.2,0 92,93.2,0 92,119,0 118,119,0 144,76,0 152.8,101.8,0 152.8,33,1 144,58.8,0 100.8,101.8,0 144,24.4,1 144,110.4,0 66,110.4,0 92,58.8,0 48.8,93.2,0 144,84.6,0 100.8,58.8,0 92,67.4,0 92,76,0 14,101.8,0 118,101.8,0 118,84.6,0 66,101.8,0 152.8,119,0 100.8,84.6,0 144,67.4,0 126.8,110.4,0 100.8,110.4,0 92,101.8,0 144,50.2,0 152.8,50.2,0 126.8,76,0 152.8,84.6,0 144,33,1 66,119,0 118,58.8,0 22.8,101.8,0 126.8,101.8,0 126.8,67.4,0 152.8,41.6,0 48.8,101.8,0 126.8,58.8,0 144,101.8,0 152.8,24.4,1 152.8,110.4,0 92,110.4,0 144,15.8,1 144,93.2,0 126.8,84.6,0 144,119,0 152.8,67.4,0 22.8,110.4,0 152.8,76,0 118,93.2,0 66,84.6,0 14,110.4,0 126.8,119,0 40,110.4,0 92,84.6,0 40,101.8,0 100.8,76,0 40,93.2,0 40,67.4,0 100.8,41.6,0 22.8,119,0 40,119,0 100.8,50.2,0 74.8,93.2,0 66,93.2,0 92,41.6,0 152.8,58.8,0 118,50.2,0 48.8,110.4,0 74.8,84.6,0`,
    `104.232,38.644,1 134.623,51.978,0 43.453,58.796,0 87.629,51.194,0 86.725,66.464,0 118.229,73.652,0 37.262,83.896,0 101.155,73.037,0 122.13,65.776,0 131.09,68.535,0 114.499,52.333,0 141.218,68.872,1 79.435,91.432,1 31.287,82.073,0 147.747,57.12,1 64.653,61.712,0 78.638,80.293,0 92.858,71.953,0 74.423,56.579,0 99.457,56.786,0 106.79,53.158,0 25.033,76.884,0 130.416,59.693,0 23.398,67.444,1 18.736,114.261,1 73.993,88.979,0 147.841,22.924,1 79.558,68.588,0 21.463,104.785,1 69.819,77.046,0 45.8,80.087,0 60.969,72.975,0 45.061,92.383,0 143.735,51.194,1 132.861,35.761,0 21.031,82.975,1 139.543,60.765,0 51.049,72.794,0 31.072,90.15,0 109.844,73.419,0 83.509,44.35,1 16.443,72.134,1 94.363,50.891,0 129.144,45.476,0 54.618,59.668,0 89.784,57.517,0 80.583,57.89,0 113.287,41.494,0 97.915,79.861,0 119.389,57.976,0 70.518,67.176,0 118.816,35.627,0 104.922,81.474,1 86.263,80.853,0 30.3,69.263,0 58.216,65.856,0 112.229,61.208,0 150.306,10.199,1 127.066,76.975,1 33.752,73.872,0 46.141,73.289,0 119.937,46.397,0 66.943,83.285,0 80.689,52.255,0 15.547,121.587,1 62.415,92.663,0 28.98,112.845,1 112.015,34.28,0 49.582,99.932,0 103.468,65.951,0 140.527,36.972,1 138.989,44.023,1 39.891,66.461,0 78.979,75.744,0 34.418,95.645,0 104.648,41.481,0 123.211,30.709,1 22.758,100.042,1 63.426,97.77,1 140.567,27.311,1 125.801,50.619,0 56.793,81.667,0 48.788,64.647,0 35.134,61.543,1 61.864,53.704,1 129.621,26.236,1 93.933,43.917,0 93.354,65.374,0 71.049,51.636,0 43.194,103.422,1 24.433,90.624,1 54.855,88.155,0 134.269,22.497,1 115.446,66.155,0 33.909,107.851,1 40.428,95.946,0`,
    `122.65,119,0 102.35,57.96,0 92.2,111.37,0 102.35,96.11,0 82.05,65.59,0 71.9,35.07,0 61.75,103.74,0 71.9,50.33,0 82.05,35.07,0 82.05,27.44,0 102.35,73.22,0 82.05,19.81,0 51.6,73.22,0 61.75,111.37,0 92.2,27.44,0 92.2,96.11,0 61.75,73.22,0 71.9,57.96,0 92.2,88.48,0 92.2,65.59,0 102.35,80.85,0 71.9,111.37,0 92.2,42.7,0 82.05,119,0 21.15,119,1 51.6,80.85,0 142.95,111.37,1 82.05,73.22,0 31.3,119,1 71.9,73.22,0 61.75,96.11,0 71.9,80.85,0 51.6,103.74,0 102.35,50.33,0 122.65,96.11,0 61.75,119,0 92.2,35.07,0 71.9,88.48,0 51.6,111.37,0 71.9,42.7,0 112.5,119,0 71.9,119,0 102.35,88.48,0 112.5,80.85,0 92.2,103.74,0 92.2,73.22,0 92.2,80.85,0 112.5,96.11,0 61.75,57.96,0 92.2,50.33,0 82.05,80.85,0 122.65,103.74,0 61.75,50.33,0 61.75,65.59,0 82.05,111.37,0 82.05,88.48,0 92.2,57.96,0 153.1,119,1 71.9,27.44,0 71.9,103.74,0 71.9,96.11,0 112.5,88.48,0 61.75,80.85,0 102.35,103.74,0 11,119,1 51.6,88.48,0 21.15,111.37,1 122.65,111.37,0 41.45,96.11,0 82.05,50.33,0 122.65,88.48,0 112.5,73.22,0 82.05,103.74,0 71.9,65.59,0 41.45,111.37,0 112.5,103.74,0 132.8,119,1 41.45,119,0 41.45,88.48,0 132.8,103.74,1 102.35,65.59,0 61.75,88.48,0 82.05,96.11,0 92.2,119,0 102.35,119,0 132.8,111.37,1 112.5,111.37,0 82.05,57.96,0 102.35,111.37,0 31.3,103.74,1 51.6,119,0 51.6,96.11,0 142.95,119,1 82.05,42.7,0 31.3,111.37,1 41.45,103.74,0`,
    `112.284,76.103,1 146.874,46.947,1 155.56,90.09,1 64.187,28.838,0 32.904,60.784,0 28.549,13.602,0 113.437,83.963,1 99.902,95.037,1 124.258,56.365,1 28.575,26.53,0 119.428,32.098,1 135.616,63.69,1 145.381,68.38,1 153.71,64.126,1 58.053,46.51,0 109.276,29.995,1 93.789,115.536,1 76.33,25.797,0 81.933,83.412,1 17.085,85.384,0 134.199,73.01,1 73.262,65.513,0 113.513,50.518,1 54.52,75.226,0 119.992,42.531,1 12.616,40.329,0 130.424,93.45,1 64.248,55.483,0 81.585,36.608,0 49.444,104.758,0 32.137,42.489,0 120.841,103.034,1 106.657,90.558,1 33.953,80.851,0 144.39,112.267,1 86.187,70.693,1 76.17,45.605,0 29.849,51.174,0 42.975,91.811,0 98.235,72.231,1 151.123,74.159,1 44.808,38.442,0 59.104,66.022,0 107.101,56.613,1 8.098,66.134,0 98.078,84.192,1 124.432,82.66,1 105.583,124.503,1 69.458,15.624,0 51.912,29.011,0 131.002,31.554,1 46.912,67.59,0 36.742,70.617,0 96.718,103.952,1 145.106,59.101,1 65.894,74.688,0 140.278,101.66,1 107.328,102.843,1 18.437,49.784,0 85.9,97.727,1 16.874,29.344,0 101.142,62.06,1 128.407,108.369,1 21.62,60.418,0 8.03,54.664,0 143.114,79.559,1 50.548,52.215,0 41.493,46.822,0 52.821,38.489,0 52.739,86.35,0 116.075,111.338,1 112.277,62.685,1 57.41,98.439,0 133.242,122.909,1 67.054,41.118,0 18.816,76.902,0 117.074,123.314,1 46.743,6.651,0 134.702,85.151,1 122.913,68.852,1 25.026,69.868,0 22.663,94.957,0 32.319,99.215,0 79.696,54.947,0 58.854,17.873,0 115.937,91.808,1 56.335,58.133,0 104.471,45.888,1 150.931,99.579,1 43.546,78.945,0 41.758,29.864,0 47.353,18.567,0 105.005,113.876,1 141.708,90.497,1 40.994,56.551,0 134.467,45.216,1`,
  ].map((row) => row.split(" ").map((point) => point.split(",").map(Number)));
  if (records.some((row) => row.length !== 96)) throw new Error("Homepage chart observations are incomplete");

  const ns = "http://www.w3.org/2000/svg";
  const element = (name, attributes) => {
    const node = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  const path = (d, fill, stroke = "none", extra = {}) => element("path", {
    d, fill, stroke, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra,
  });
  const curve = Array.from({ length: 159 }, (_, i) => {
    const x = i + 3;
    const y = 118 - 107 * Math.exp(-0.5 * ((x - 82) / 28.5) ** 2);
    return `${i ? "L" : "M"}${x} ${Number(y.toFixed(3))}`;
  }).join("");
  const boundaryCoordinates = Array.from({ length: 125 }, (_, i) => {
    const y = i + 5;
    return `${i ? "L" : ""}${82 - 18 * Math.sin((y - 66) / 23)} ${y}`;
  }).join("");
  const boundary = `M${boundaryCoordinates}`;
  const backgrounds = [
    [path("M6 128H158", "none", "#0b4b47", { "stroke-width": "1.25" }), path("M6 37.25H158", "none", "#0b4b47", { "stroke-width": "1.8", "stroke-dasharray": "4 4" })],
    [path("M5 86.825L159 24.956v22L5 108.825Z", "#216489", "none", { "fill-opacity": ".11" })],
    [path(`${curve}V126H3Z`, "#346a87", "none", { "fill-opacity": ".11" }), path("M3 126H161", "none", "#153d54", { "stroke-width": "1.3" })],
    [path(`M4 5L${boundaryCoordinates}H4Z`, "#007873", "none", { "fill-opacity": ".11" }), path(`M160 5L${boundaryCoordinates}H160Z`, "#ed9900", "none", { "fill-opacity": ".14" })],
  ];
  const foregrounds = [null, path("M6 97.423L158 36.358", "none", "#104573", { "stroke-width": "2.4" }), path(curve, "none", "#153d54", { "stroke-width": "2.25" }), path(boundary, "none", "#254655", { "stroke-width": "2.2", "stroke-dasharray": "5 5" })];
  const buttons = [...home.querySelectorAll(".navy-chart")];
  const status = home.querySelector("#navy-selection-status");
  if (buttons.length !== records.length || !status) throw new Error("Homepage chart controls are incomplete");

  const diagrams = buttons.map((button, index) => {
    const svg = element("svg", { viewBox: "0 0 164 138", class: "navy-discipline-chart", "aria-hidden": "true", preserveAspectRatio: "none" });
    svg.append(...backgrounds[index]);
    records[index].forEach(([x, y, gold]) => svg.appendChild(element("circle", {
      cx: x, cy: y, r: [3.458, 2.866, 3.085, 3.367][index],
      fill: gold ? "#df7900" : ["#00776a", "#216489", "#346a87", "#007873"][index],
    })));
    if (foregrounds[index]) svg.appendChild(foregrounds[index]);
    button.replaceChildren(svg);
    return svg;
  });
  const foundation = home.querySelector(".navy-foundation");
  const strips = [...foundation.querySelectorAll("svg")];
  if (strips.length !== 2) throw new Error("Homepage engineering visuals are incomplete");
  foundation.insertAdjacentHTML("beforeend", `
    <svg xmlns="http://www.w3.org/2000/svg" class="navy-feeds large" aria-hidden="true" viewBox="0 0 947.219 55.281" preserveAspectRatio="none">
      <path d="M118.40234375 1 C118.40234375 30.405 313.766 16.584 313.766 53.281" stroke="#74b9b3" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="1 4.7" />
      <circle cx="118.402" cy="1" r="2.55" fill="#007e78" /><circle cx="313.766" cy="53.281" r="2.15" fill="#91c9c4" />
      <path d="M355.20703125 1 C355.20703125 30.405 420.328 16.584 420.328 53.281" stroke="#74b9b3" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="1 4.7" />
      <circle cx="355.207" cy="1" r="2.55" fill="#007e78" /><circle cx="420.328" cy="53.281" r="2.15" fill="#91c9c4" />
      <path d="M592.01171875 1 C592.01171875 30.405 526.89 16.584 526.89 53.281" stroke="#74b9b3" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="1 4.7" />
      <circle cx="592.012" cy="1" r="2.55" fill="#007e78" /><circle cx="526.89" cy="53.281" r="2.15" fill="#91c9c4" />
      <path d="M828.81640625 1 C828.81640625 30.405 633.453 16.584 633.453 53.281" stroke="#74b9b3" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="1 4.7" />
      <circle cx="828.816" cy="1" r="2.55" fill="#007e78" /><circle cx="633.453" cy="53.281" r="2.15" fill="#91c9c4" />
    </svg>
    <svg xmlns="http://www.w3.org/2000/svg" class="navy-feeds small" aria-hidden="true" viewBox="0 0 352.5 30" preserveAspectRatio="none">
      <path d="M86.3625 1 C86.3625 16.5 135.801 9 135.801 28" stroke="#74b9b3" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="1 4.7" />
      <circle cx="86.362" cy="1" r="2.55" fill="#007e78" /><circle cx="135.801" cy="28" r="2.15" fill="#91c9c4" />
      <path d="M266.1375 1 C266.1375 16.5 216.699 9 216.699 28" stroke="#74b9b3" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="1 4.7" />
      <circle cx="266.137" cy="1" r="2.55" fill="#007e78" /><circle cx="216.699" cy="28" r="2.15" fill="#91c9c4" />
    </svg>
  `);
  foundation.classList.add("navy-foundation-interactive");
  const feeds = [...foundation.querySelectorAll(".navy-feeds")];
  const beforeCoordinates = `0.0247,0.2805 0.0354,0.2795 0.0175,0.9074 0.0668,0.069 0.0609,0.7227 0.0699,0.8877 0.0909,0.0294 0.0809,0.7553 0.0772,0.8245 0.1198,0.1329 0.1214,0.3881 0.1254,0.5664 0.141,0.2328 0.1612,0.3074 0.1417,0.56 0.175,0.1006 0.1652,0.5808 0.1716,0.7209 0.2058,0.2404 0.2102,0.5704 0.2013,0.7678 0.2281,0.42 0.2479,0.5623 0.2431,0.8178 0.2632,0.4532 0.2751,0.6452 0.2785,0.54 0.2932,0.3592 0.2982,0.5057 0.2967,0.5147 0.3263,0.2767 0.3216,0.6427 0.3368,0.5205 0.3655,0.2399 0.3526,0.4676 0.3629,0.7449 0.3876,0.2214 0.3918,0.5988 0.3954,0.7727 0.4182,0.2809 0.4263,0.5146 0.4209,0.7616 0.4519,0.2911 0.4587,0.6044 0.4467,0.7615 0.4798,0.3135 0.4906,0.4611 0.4808,0.6112 0.5168,0.2588 0.5205,0.4401 0.5183,0.59 0.5506,0.2656 0.5444,0.5339 0.5497,0.7108 0.5798,0.3245 0.5752,0.565 0.5732,0.7494 0.61,0.2528 0.6114,0.519 0.6075,0.652 0.6381,0.3452 0.6375,0.5504 0.641,0.6465 0.6718,0.2718 0.6673,0.4871 0.6679,0.7332 0.6983,0.3266 0.6979,0.5331 0.6975,0.651 0.7301,0.282 0.7295,0.5107 0.7327,0.685 0.7605,0.2986 0.762,0.511 0.7608,0.6939 0.7926,0.3161 0.7917,0.4841 0.7922,0.7044 0.8224,0.31 0.8226,0.4953 0.8234,0.689 0.8542,0.3195 0.8537,0.5058 0.8541,0.6799 0.8848,0.3182 0.8847,0.4916 0.8844,0.6818 0.9154,0.3164 0.9152,0.4977 0.9154,0.687 0.9458,0.3124 0.9459,0.499 0.9459,0.6877 0.9766,0.3133 0.9766,0.5 0.9766,0.6867`
    .split(" ").map((point) => point.split(",").map(Number));
  if (beforeCoordinates.length !== records[0].length) throw new Error("Homepage engineering observations are incomplete");
  strips.forEach((svg) => {
    svg.replaceChildren();
    records[0].forEach((_, index) => {
      svg.appendChild(element("circle", { fill: index % 9 === 2 ? "#dda957" : "#69aba7" }));
    });
  });
  const plots = [...diagrams, ...strips];
  const points = plots.map((svg) => [...svg.querySelectorAll(":scope > circle")]);
  const language = document.documentElement.lang.slice(0, 2);
  const announce = {
    en: (i) => i < 0 ? "Selection cleared." : `Observation ${i + 1} of 96 highlighted in all four views.`,
    fr: (i) => i < 0 ? "Sélection effacée." : `Observation ${i + 1} sur 96 mise en évidence dans les quatre graphiques.`,
    de: (i) => i < 0 ? "Auswahl gelöscht." : `Beobachtung ${i + 1} von 96 in allen vier Ansichten hervorgehoben.`,
  }[language] || ((i) => i < 0 ? "Selection cleared." : `Observation ${i + 1} of 96 highlighted in all four views.`);
  let selected = -1;
  let locked = -1;

  function mark(index) {
    if (selected === index) return;
    selected = index;
    plots.forEach((svg, plot) => {
      let layer = svg.querySelector(".trace");
      if (!layer) {
        layer = element("g", { class: "trace" });
        svg.appendChild(layer);
      }
      layer.replaceChildren();
      if (index < 0) {
        delete layer.dataset.observation;
        return;
      }
      layer.dataset.observation = String(index);
      const point = points[plot][index];
      const radius = Number(point.getAttribute("r")) / 0.91;
      // Strips span two chart widths (164 units each), so chart ring offsets scale by width / 328.
      const sizes = plot >= diagrams.length
        ? [4.6, 2.6, 0.5].map((offset) => radius + offset * svg.getBoundingClientRect().width / 328)
        : [radius + 4.6, radius + 2.6, radius + 0.5];
      const colors = [plot < diagrams.length ? "#081e32" : "#103752", "#fff", "#efa51b"];
      for (const [size, color] of sizes.map((size, position) => [size, colors[position]])) {
        const ring = point.cloneNode(false);
        ring.setAttribute("r", size);
        ring.setAttribute("fill", color);
        layer.appendChild(ring);
      }
    });
  }
  function adjustEngineering() {
    strips.forEach((svg, strip) => {
      const { width, height } = svg.getBoundingClientRect();
      if (!width || !height) return;
      // Dots and rows scale with the strip, matching the charts' dot-to-width ratio.
      const radius = 2.15 * width / 214;
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      points[diagrams.length + strip].forEach((point, index) => {
        const [x, y] = beforeCoordinates[index];
        point.setAttribute("cx", strip ? (Math.floor(index / 3) + 0.5) * width / 32 : x * width);
        point.setAttribute("cy", strip ? height / 2 + (index % 3 - 1) * height * 0.215 : y * height);
        point.setAttribute("r", radius);
      });
    });
    const stacked = getComputedStyle(foundation).gridTemplateColumns.split(" ").length === 1;
    const upper = strips[0].getBoundingClientRect();
    for (const svg of feeds) {
      const { left, width: w, height: h } = svg.getBoundingClientRect();
      if (!(w && h)) continue;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const ends = svg.classList.contains("small") ? [.245, .755] : [.125, .375, .625, .875];
      const dots = svg.querySelectorAll("circle");
      svg.querySelectorAll("path").forEach((path, i) => {
        // Stacked layouts land arrows on the upper strip; side-by-side layouts converge on the text.
        const x = ends[i] * w, end = stacked
          ? upper.left - left + upper.width / 2 + (ends[i] - .5) * upper.width * .9
          : w / 2 + (ends[i] - .5) * w * .45;
        path.setAttribute("d", `M${x} 1 C${x} ${h * .55} ${end} ${h * .3} ${end} ${h - 2}`);
        dots[2 * i].setAttribute("cx", x);
        dots[2 * i + 1].setAttribute("cx", end);
        dots[2 * i + 1].setAttribute("cy", h - 2);
      });
    }
    if (selected >= 0) {
      const saved = selected;
      selected = -1;
      mark(saved);
    }
  }
  adjustEngineering();
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(adjustEngineering);
    [foundation, ...strips, ...feeds].forEach((item) => observer.observe(item));
  } else {
    window.addEventListener("resize", adjustEngineering);
  }
  function pin(index) {
    locked = index;
    mark(index);
    status.textContent = announce(index);
  }
  function closest(event, index) {
    const rect = diagrams[index].getBoundingClientRect();
    const x = (event.clientX - rect.left) * 164 / rect.width;
    const y = (event.clientY - rect.top) * 138 / rect.height;
    let nearest = 0;
    let best = Infinity;
    records[index].forEach(([px, py], position) => {
      const distance = (px - x) ** 2 + (py - y) ** 2;
      if (distance < best) {
        nearest = position;
        best = distance;
      }
    });
    return nearest;
  }
  buttons.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "touch" && locked < 0) mark(closest(event, index));
    });
    button.addEventListener("pointerleave", () => mark(locked));
    button.addEventListener("click", (event) => {
      if (event.detail === 0) {
        pin(locked >= 0 ? -1 : 0);
      } else {
        const nearest = closest(event, index);
        pin(nearest === locked ? -1 : nearest);
      }
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      pin(selected < 0 ? (direction > 0 ? 0 : 95) : (selected + direction + 96) % 96);
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selected >= 0) pin(-1);
  });
  document.addEventListener("click", (event) => {
    if (selected >= 0 && !event.target.closest(".navy-chart")) pin(-1);
  });
})();
