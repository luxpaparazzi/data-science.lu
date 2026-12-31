export function apiFilter(root, topic) {
  const $ = (q) => root.querySelector(q),
    all = (q) => [...root.querySelectorAll(q)];
  function filter52() {
    let n = 0;
    all(".get52").forEach((t) => {
      t.hidden =
        !!$("#method52").value &&
        !t.dataset.route.split(" ").includes($("#method52").value);
      if (!t.hidden) n++;
    });
    $("#count52").textContent = n + " of " + all(".get52").length;
  }
  $("#method52").onchange = filter52;
  filter52();
}
export function temperature(root, topic) {
  const $ = (q) => root.querySelector(q),
    all = (q) => [...root.querySelectorAll(q)];
  const temps = topic.temperature_series;
  function rec() {
    let v = +$("#tol").value,
      i = temps.findIndex(
        (t, k) =>
          k >= 15 &&
          Math.abs(Math.round(t * 100) - Math.round(temps[9] * 100)) <=
            Math.round(v * 100),
      );
    $("#rt").textContent =
      v.toFixed(1) +
      " °C · " +
      (i < 0 ? "not observed" : i - 15 + " min, at 09:" + i + " UTC");
  }
  $("#tol").oninput = rec;
  rec();
}
export function cost(root, topic) {
  const $ = (q) => root.querySelector(q),
    all = (q) => [...root.querySelectorAll(q)];
  function meter() {
    let gap = $("#gap").checked;
    $("#cost").textContent = gap
      ? "3.56 kWh · exact cost unknown · €0.8544 to €1.2104"
      : "1.46 + 2.10 = 3.56 kWh · €0.3504 + €0.7140 = €1.0644";
    const board = $('[data-visual71="ha7-4"]'),
      labels = {
        boundary: gap ? "Reading missing" : "1,212.59 kWh",
        first: gap ? "Unknown × €0.24" : "1.46 kWh × €0.24",
        second: gap ? "Unknown × €0.34" : "2.10 kWh × €0.34",
        sum: gap
          ? "3.56 kWh over two hours · hourly split unknown"
          : "3.56 kWh over two hours · €1.0644 before rounding",
      };
    for (let el of board.querySelectorAll("[data-cost83]")) {
      const mobile = el.closest(".small83"),
        key = el.dataset.cost83;
      el.textContent =
        mobile && key === "sum"
          ? gap
            ? "Possible range · €0.8544 to €1.2104"
            : "€0.3504 + €0.7140 = €1.0644"
          : labels[key];
    }
    for (let graph of board.querySelectorAll("svg[role=img]")) {
      const txt = gap
        ? "3.56 kWh over two hours. The exact cost is unknown because the reading at the tariff change is missing."
        : "1.46 kWh at €0.24 and 2.10 kWh at €0.34 per kWh. The total is €1.0644 before rounding.";
      graph.setAttribute("aria-label", txt);
      graph.querySelector("desc").textContent = txt;
    }
  }
  $("#gap").onchange = meter;
  meter();
}
export function routes(root, topic) {
  const $ = (q) => root.querySelector(q),
    all = (q) => [...root.querySelectorAll(q)];
  $("#routebuttons").replaceChildren();
  const routes5 = all(".path5");
  function choose5(j) {
    routes5.forEach((v, i) => {
      v.hidden = i !== j;
      $("#routebuttons").children[i].setAttribute("aria-pressed", j === i);
    });
  }
  routes5.forEach((v, j) => {
    let b = document.createElement("button");
    b.textContent = v.dataset.name;
    b.onclick = () => choose5(j);
    $("#routebuttons").append(b);
  });
  choose5(0);
}
export function compatibility(root, topic) {
  const $ = (q) => root.querySelector(q),
    all = (q) => [...root.querySelectorAll(q)];
  const { verdict612, routes62, tips612, proof62 } = topic.compatibility_matrix;
  function match5() {
    const d = $("#prod5").selectedIndex,
      p = $("#platform5").selectedIndex,
      i = d * 6 + p;
    $("#pair61").textContent =
      $("#prod5").options[d].text + " → " + $("#platform5").options[p].text;
    $("#verdict5").textContent = verdict612[i];
    $("#path5").textContent = routes62[i];
    $("#history5").textContent = "For your server · " + tips612[i];
    $("#sources62").innerHTML =
      "Check the device and integration requirements<br>" + proof62[i];
    all(".c62").forEach((t) =>
      t.setAttribute("aria-pressed", String(+t.dataset.i === i)),
    );
  }
  all(".c62").forEach(
    (t) =>
      (t.onclick = () => {
        let i = +t.dataset.i;
        $("#prod5").selectedIndex = Math.floor(i / 6);
        $("#platform5").selectedIndex = i % 6;
        match5();
        const panel = $("#check63");
        panel.open = true;
        panel.querySelector("summary").focus({ preventScroll: true });
        panel.scrollIntoView({ block: "start" });
      }),
  );
  $("#prod5").onchange = match5;
  $("#platform5").onchange = match5;
  match5();
}
export function transport(root, topic) {
  const $ = (q) => root.querySelector(q),
    all = (q) => [...root.querySelectorAll(q)];
  (() => {
    const panel = $("#apiCompare"),
      m = $("#apiMethod612"),
      gap = $("#apiGap612");
    const methods = topic.transport_comparison;
    function render() {
      const [how, why] = methods[m.selectedIndex];
      panel.querySelector(".mode").textContent = how;
      panel.querySelector(".middle").textContent = gap.checked
        ? "Missing"
        : "ON";
      panel.querySelector(".why").textContent = gap.checked
        ? why
        : "All three reports reach the receiver in this simulation.";
    }
    m.onchange = gap.onchange = render;
    render();
  })();
}
export function energy(root, topic) {
  const $ = (q) => root.querySelector(q),
    all = (q) => [...root.querySelectorAll(q)];
  (() => {
    const box = root.querySelector("#calc613");
    function update() {
      const [a, b, h, r] = [...box.querySelectorAll("input")].map(
        (e) => e.valueAsNumber,
      );
      box.querySelector("output").textContent =
        ![a, b, h, r].every(Number.isFinite) || Math.min(a, b, r) < 0 || h <= 0
          ? "Enter non-negative values and a positive duration."
          : b < a
            ? "Counter decreased. Check for a reset or another plug."
            : ((b - a) / 1000).toFixed(3) +
              " kWh · " +
              ((b - a) / h).toFixed(1) +
              " W average · €" +
              (((b - a) * r) / 1000).toFixed(3);
    }
    box.oninput = update;
    update();
  })();
}
