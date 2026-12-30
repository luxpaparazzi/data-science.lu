const script = document.createElement("script");
script.src = "https://cdn.plot.ly/plotly-basic-3.7.0.min.js";
await new Promise((resolve, reject) => {
  script.onload = resolve;
  script.onerror = reject;
  document.head.append(script);
});

const chart = document.createElement("div");
document.body.append(chart);

const highs = [14, 16, 15, 20, 18, 17, 22, 19, 17, 21, 24, 18, 16, 23];
const dates = highs.map((_, i) => i + 1);
const windows = [1, 2, 3, 4, 5, 6, 7];

function averageLine(days) {
  const x = dates.slice(days - 1);
  const y = x.map(end => {
    const values = highs.slice(end - days, end);
    return values.reduce((a, b) => a + b, 0) / days;
  });
  return {x, y};
}

const steps = windows.map(days => ({
  label: String(days), method: "skip"
}));

await Plotly.newPlot(chart, [
  {
    x: dates, y: highs, name: "Daily high",
    mode: "lines+markers",
    line: {color: "#246898"}
  },
  {
    ...averageLine(3), name: "Moving average",
    mode: "lines",
    line: {color: "#B7490B", dash: "dash", width: 3}
  }
], {
  xaxis: {title: {text: "Day"}},
  yaxis: {title: {text: "Temperature (°C)"}},
  sliders: [{active: 2, steps,
             currentvalue: {prefix: "Days  "}}]
});

chart.on("plotly_sliderchange", event => {
  const days = Number(event.step.label);
  const {x, y} = averageLine(days);
  Plotly.restyle(chart, {x: [x], y: [y]}, [1]);
});
