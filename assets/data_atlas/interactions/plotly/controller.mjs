export function average(config, days = config.default) {
  days = Number(days);
  if (!config.windows.includes(days))
    throw RangeError("Unsupported averaging window");
  const x = [],
    y = [];
  for (let i = days; i <= config.highs.length; i++) {
    x.push(i);
    y.push(
      config.highs.slice(i - days, i).reduce((sum, t) => sum + t, 0) / days,
    );
  }
  return { x, y };
}
// Preserve the two different strategies while sharing the axes and original observations.
export function figure(config, language, days = config.default) {
  const result = structuredClone(config.figure);
  const slider = result.layout.sliders[0],
    index = config.windows.indexOf(Number(days));
  if (index < 0) throw RangeError("Unsupported averaging window");
  slider.active = index;
  if (language === "python") {
    const update = slider.steps[index].args[0];
    for (const key of ["x", "y"]) result.data[1][key] = update[key].at(-1);
  } else if (language === "javascript") {
    Object.assign(result.data[1], average(config, days));
    slider.steps = slider.steps.map(({ label }, i) => ({
      label,
      value: String(config.windows[i]),
      method: "skip",
    }));
  } else throw TypeError("Expected python or javascript");
  return result;
}
export async function mount(plotly, element, config, language) {
  const f = figure(config, language);
  await plotly.newPlot(element, f.data, f.layout, {
    responsive: true,
    displaylogo: false,
  });
  if (language === "javascript")
    element.on("plotly_sliderchange", ({ step }) => {
      const { x, y } = average(config, step.value);
      plotly.restyle(element, { x: [x], y: [y] }, [1]);
    });
  return () => plotly.purge(element);
}
