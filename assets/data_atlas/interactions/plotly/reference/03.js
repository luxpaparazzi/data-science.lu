window.Plotly ||= window.moduleName;
const saved = __ATLAS_PLOTLY__;
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
function prepareFigure(source, i) {
  const f = structuredClone(source),
    l = (f.layout ||= {});
  delete l.template;
  const axis = (item = {}) => ({
    automargin: true,
    gridcolor: "#e4edf1",
    fixedrange: false,
    ...item,
    title: { font: { size: 12 }, standoff: 7, ...item.title },
  });
  l.xaxis = axis(l.xaxis);
  l.yaxis = axis(l.yaxis);
  if (i === 2) l.xaxis.tickformat = "d";
  l.font = { family: "Arial", size: 11, color: "#163b54", ...l.font };
  l.colorway ??= ["#246898", "#c25218"];
  l.margin ??= { l: 49, r: 23, b: 18, t: 40 };
  l.legend = {
    orientation: "h",
    y: 1.03,
    yanchor: "bottom",
    itemclick: false,
    itemdoubleclick: false,
    ...l.legend,
  };
  const s = l.sliders?.[0];
  if (s) {
    s.pad = { t: 40, b: 0, l: 0, r: 0 };
    s.len = 0.96;
    s.x = 0.02;
    s.font = { size: 10 };
    s.currentvalue = {
      font: { color: "#005f60", size: 14 },
      ...s.currentvalue,
    };
  }
  return f;
}
async function direct(chart) {
  const highs = [14, 16, 15, 20, 18, 17, 22, 19, 17, 21, 24, 18, 16, 23];
  const dates = highs.map((_, i) => i + 1);
  const windows = [1, 2, 3, 4, 5, 6, 7];
  function averageLine(days) {
    const x = dates.slice(days - 1);
    const y = x.map((end) => {
      const values = highs.slice(end - days, end);
      return values.reduce((a, b) => a + b, 0) / days;
    });
    return { x, y };
  }

  const steps = windows.map((days) => ({
    label: String(days),
    method: "skip",
  }));

  await Plotly.newPlot(
    chart,
    [
      {
        x: dates,
        y: highs,
        name: "Daily high",
        mode: "lines+markers",
        line: { color: "#246898" },
      },
      {
        ...averageLine(3),
        name: "Moving average",
        mode: "lines",
        line: { color: "#B7490B", dash: "dash", width: 3 },
      },
    ],
    {
      xaxis: { title: { text: "Day" } },
      yaxis: { title: { text: "Temperature (°C)" } },
      sliders: [{ active: 2, steps, currentvalue: { prefix: "Days  " } }],
    },
  );

  chart.on("plotly_sliderchange", (event) => {
    const days = Number(event.step.label);
    const { x, y } = averageLine(days);
    Plotly.restyle(chart, { x: [x], y: [y] }, [1]);
  });
}
async function mount(group, i) {
  const find = (s) => group.querySelector(s),
    shell = find(".snippet"),
    chart = find(".chart");
  const head = find(".codehead"),
    setup = find(".atlas-sample-setup");
  atlasSplit.attach(find(".pair"), find(".source"), find(".result"), shell);
  find(".splitControls").prepend(head);
  setup.ontoggle = () => {
    find(".setupSlot").hidden = !setup.open;
  };
  const copy = find(".copycode");
  copy.onclick = async () => {
    const text =
      find(".setupSlot code").textContent +
      "\n\n" +
      find(".source code").textContent;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const temp = document.createElement("textarea");
      temp.value = text;
      shell.append(temp);
      temp.select();
      ok = document.execCommand("copy");
      temp.remove();
    }
    copy.textContent = ok ? "Copied" : "Copy failed";
    setTimeout(() => (copy.textContent = "Copy"), 1500);
  };
  if (i === 0) {
    const f = prepareFigure(saved, 0);
    await Plotly.newPlot(chart, f.data, f.layout, {
      responsive: true,
      displayModeBar: false,
    });
  } else {
    await direct(chart);
    const f = prepareFigure(
      { data: [], layout: { sliders: chart.layout.sliders } },
      1,
    );
    await Plotly.relayout(chart, {
      margin: f.layout.margin,
      legend: f.layout.legend,
      font: f.layout.font,
      sliders: f.layout.sliders,
    });
  }
  let j = 2;
  function read() {
    const y = chart.data[1].y;
    find(".num").textContent =
      "Day 14 · " + y.at(-1).toFixed(2) + " °C  ·  " + (j + 1) + "-day average";
    find(".state").textContent =
      (i
        ? "The browser calculates this line when the window changes."
        : "The browser selects one of seven lines calculated in Python.") +
      (j === 0
        ? " The average equals each daily high."
        : " The first average appears on day " + (j + 1) + ".");
    const el = find(".slider-container");
    if (!el) return;
    for (const [k, v] of Object.entries({
      role: "slider",
      tabindex: "0",
      "aria-label": "Averaging window in days",
      "aria-valuemin": 1,
      "aria-valuemax": 7,
      "aria-valuenow": j + 1,
    }))
      el.setAttribute(k, v);
    el.onkeydown = async (ev) => {
      const change = {
        ArrowRight: 1,
        ArrowUp: 1,
        ArrowLeft: -1,
        ArrowDown: -1,
        Home: -7,
        End: 7,
      }[ev.key];
      if (!change) return;
      ev.preventDefault();
      await select(Math.min(6, Math.max(0, j + change)));
      find(".slider-container").focus({ preventScroll: true });
    };
  }
  async function select(k) {
    j = k;
    const step = chart.layout.sliders[0].steps[k];
    if (i) chart.emit("plotly_sliderchange", { step, slider: { active: k } });
    else await Plotly.restyle(chart, ...structuredClone(step.args));
    await Plotly.relayout(chart, { "sliders[0].active": k });
    read();
  }
  chart.on("plotly_sliderchange", (ev) => {
    j = ev.slider.active;
    requestAnimationFrame(read);
  });
  chart.on("plotly_afterplot", read);
  find(".reset").onclick = async () => {
    await select(2);
    await Plotly.relayout(chart, {
      "xaxis.autorange": true,
      "yaxis.autorange": true,
    });
  };
  new ResizeObserver(() => {
    if (chart.clientWidth) Plotly.Plots.resize(chart).catch(() => {});
  }).observe(chart);
  read();
}
document.querySelectorAll(".exampleCode").forEach(mount);
