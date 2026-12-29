import { experimentMarkup, experimentResult, initializeExperiments, initializeSeriesLabs, seriesMarkup, seriesResult } from "./runtime/atlas-experiments.js";

const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
const topics = [...(catalog.root_pages ?? []), ...catalog.chapters.flatMap((chapter: {
  groups?: { infographics: { experiment?: object }[] }[];
  infographics?: { experiment?: object }[];
}) => chapter.groups ? chapter.groups.flatMap((group) => group.infographics) : chapter.infographics ?? [])];
const topic = (id: string) => {
  const found = topics.find((item: { id: string }) => item.id === id);
  if (!found?.experiment) throw new Error(`Missing experiment ${id}`);
  return found;
};

Deno.test("density experiment uses radius-major runs and marks their points", () => {
  const e = topic("density_based_clustering").experiment;
  for (let radius = 0; radius < e.radii.length; radius++) {
    for (let minimum = 0; minimum < e.minimum.length; minimum++) {
      const [labels, cores] = e.runs[radius * e.minimum.length + minimum];
      const html = experimentResult(e, radius, minimum);
      const count = new Set<number>(labels.filter((value: number) => value >= 0)).size;
      const noise = labels.filter((value: number) => value < 0).length;
      if (!html.includes(`${count} clusters · ${noise} noise points`) ||
          (html.match(/<circle /g) ?? []).length !== e.points.length ||
          (html.match(/fill="white"/g) ?? []).length !== labels.filter((value: number, i: number) => value >= 0 && !cores.includes(i)).length) {
        throw new Error(`Incorrect density run ${radius}, ${minimum}`);
      }
    }
  }
});

Deno.test("tree experiment includes merges exactly at the cut", () => {
  const e = topic("hierarchical_clustering").experiment;
  for (const [cut, expected] of [[0.9, "4 groups"], [1, "3 groups"], [2, "2 groups"], [5, "1 group."]] as const) {
    if (!experimentResult(e, cut).includes(expected)) throw new Error(`Incorrect groups at ${cut}`);
  }
});

Deno.test("projections preserve all Iris points and use equal axis scales", () => {
  const e = topic("nonlinear_dimensionality_reduction").experiment;
  for (const [name, data] of Object.entries<number[][]>(e.views)) {
    const html = experimentResult(e, name);
    const circles = [...html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="3" stroke="([^"]+)"/g)];
    if (circles.length !== 150 || new Set(circles.slice(0, 50).map((circle) => circle[3])).size !== 1 ||
        circles[0][3] === circles[50][3] || circles[50][3] === circles[100][3]) {
      throw new Error(`Incorrect species or observations for ${name}`);
    }
    const xScale = (Number(circles[1][1]) - Number(circles[0][1])) / (data[1][0] - data[0][0]);
    const yScale = -(Number(circles[1][2]) - Number(circles[0][2])) / (data[1][1] - data[0][1]);
    if (Math.abs(xScale - yScale) > 1e-8) throw new Error(`Unequal scales for ${name}`);
  }
});

Deno.test("experiments render escaped controls and update on input", () => {
  const density = topic("density_based_clustering");
  const markup = experimentMarkup({
    ...density,
    simulation: { label: "<test>", description: "A simulation", lead: "A visible introduction" },
  });
  if (!markup.includes("<strong>&lt;test&gt;</strong> · A simulation") ||
      !markup.includes('class="atlas-experiment-controls"')) {
    throw new Error("Simulation caption or experiment controls were not rendered safely");
  }
  const first = { selectedIndex: 1 }, second = { selectedIndex: 1 }, result = { innerHTML: "" };
  let onInput = () => {};
  const element = {
    dataset: { lab: density.id },
    querySelectorAll: () => [first, second],
    querySelector: () => result,
    addEventListener: (_type: string, handler: () => void) => { onInput = handler; },
  };
  initializeExperiments({ querySelectorAll: () => [element] }, [density]);
  const initial = result.innerHTML;
  first.selectedIndex = 0;
  onInput();
  if (!initial || result.innerHTML === initial) throw new Error("Experiment did not update");
});

Deno.test("all catalogue simulations use their supplied introduction and caption", () => {
  const simulations = topics.filter((item: { simulation?: object }) => item.simulation);
  if (simulations.length !== 5) throw new Error(`Expected five simulations, got ${simulations.length}`);
  for (const item of simulations) {
    const { label, description, lead } = item.simulation;
    const html = experimentMarkup(item) + seriesMarkup(item);
    const summary = `<strong>${String(label).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")}</strong> · ${String(description).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")}`;
    const leadIndex = html.indexOf(String(lead));
    const disclosureIndex = html.indexOf('<details class="fold simulation">');
    if (!html.includes(summary) || leadIndex < 0 || disclosureIndex < 0 || leadIndex > disclosureIndex ||
        !/atlas-experiment-controls|tsInputs/.test(html)) {
      throw new Error(`Incorrect simulation rendering: ${item.id}`);
    }
  }
});

Deno.test("time-series plots update independently and reset their own controls", () => {
  const createLab = (kind: string, initial: string, amount: string) => {
    const inputs = [{ value: initial, defaultValue: initial }, { value: amount, defaultValue: amount }];
    const plot = { innerHTML: "" }, output = { textContent: "" };
    const handlers: Record<string, () => void> = {};
    const button = { addEventListener: (_: string, handler: () => void) => { handlers.reset = handler; } };
    return {
      inputs, plot, output, handlers,
      element: {
        dataset: { seriesPlot: kind, initial: "10", horizon: "20" },
        querySelectorAll: () => inputs,
        querySelector: (selector: string) => selector === ".tsPlot" ? plot : selector === "output" ? output : button,
        addEventListener: (_: string, handler: () => void) => { handlers.input = handler; },
      },
    };
  };
  const path = createLab("path", "0.8", "0"), sample = createLab("acf", "0.8", "200");
  initializeSeriesLabs({ querySelectorAll: () => [path.element, sample.element] });
  const initial = path.output.textContent, sampleInitial = sample.output.textContent;
  if (!initial.includes("mean is 0.12") || !sampleInitial.includes("White-noise limits ±0.139")) {
    throw new Error("Incorrect initial time-series calculations");
  }
  path.inputs[0].value = "-0.5";
  path.inputs[1].value = "1";
  path.handlers.input();
  if (path.output.textContent === initial || sample.output.textContent !== sampleInitial) {
    throw new Error("Changing one plot must update only that plot");
  }
  sample.inputs[1].value = "50";
  sample.handlers.input();
  if (!sample.output.textContent.includes("White-noise limits ±0.277")) throw new Error("Incorrect sample size");
  path.handlers.reset();
  if (path.output.textContent !== initial || sample.inputs[1].value !== "50") {
    throw new Error("Reset must restore only its own plot");
  }
  if (seriesResult("path", 1, 0).description !== seriesResult("path", 1, 0).description ||
      !seriesResult("path", 1, 0).description.includes("mean is 10.00")) {
    throw new Error("The no-shock unit-root path must be reproducible");
  }
});
