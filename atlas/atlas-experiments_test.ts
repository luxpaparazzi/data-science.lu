import { experimentMarkup, experimentResult, initializeExperiments, initializeIntegratedArticleControls, initializeSeriesLabs, seriesMarkup, seriesResult } from "./runtime/atlas-experiments.js";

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
const catalogTopic = (id: string) => {
  const found = topics.find((item: { id: string }) => item.id === id);
  if (!found) throw new Error(`Missing topic ${id}`);
  return found;
};

Deno.test("integrated method filtering updates visible records and count", () => {
  let change = () => {};
  const filter = {
    value: "",
    addEventListener: (_type: string, handler: () => void) => { change = handler; },
  };
  const count = { textContent: "" };
  const rows = [
    { dataset: { route: "cloud local" }, hidden: false },
    { dataset: { route: "local" }, hidden: false },
    { dataset: { route: "cloud" }, hidden: false },
  ];
  const root = {
    querySelector: (selector: string) => selector.endsWith("#method52") ? filter
      : selector.endsWith("#count52") ? count : null,
    querySelectorAll: () => rows,
  };
  initializeIntegratedArticleControls(root, {});
  if (count.textContent !== "3 of 3" || rows.some((row) => row.hidden)) throw new Error("All methods must be visible initially");
  filter.value = "local";
  change();
  if (String(count.textContent) !== "2 of 3" || rows.map((row) => row.hidden).join() !== "false,false,true") {
    throw new Error("The selected method must filter the matching routes");
  }
  filter.value = "";
  change();
  if (String(count.textContent) !== "3 of 3" || rows.some((row) => row.hidden)) throw new Error("Clearing the filter must restore all methods");
});

Deno.test("integrated temperature recovery uses the catalogue observations", () => {
  let input = () => {};
  const tolerance = { value: "0.5", addEventListener: (_type: string, handler: () => void) => { input = handler; } };
  const result = { textContent: "" };
  const root = {
    querySelector: (selector: string) => selector.endsWith("#tol") ? tolerance
      : selector.endsWith("#rt") ? result : null,
  };
  initializeIntegratedArticleControls(root, catalogTopic("raspberry_pi"));
  if (!result.textContent.includes("09:23 UTC")) throw new Error(`Incorrect recovery: ${result.textContent}`);
  tolerance.value = "0";
  input();
  if (!result.textContent.startsWith("0.0 °C")) throw new Error("Temperature tolerance must update");
});

Deno.test("integrated meter retains total energy when the tariff boundary is missing", () => {
  let change = () => {};
  const gap = { checked: false, addEventListener: (_type: string, handler: () => void) => { change = handler; } };
  const cost = { textContent: "" };
  const labels = ["boundary", "first", "second", "sum"].map((key) => ({
    dataset: { cost83: key }, textContent: "", closest: () => false,
  }));
  const desc = { textContent: "" }, attributes: Record<string, string> = {};
  const graphic = { querySelector: () => desc, setAttribute: (name: string, value: string) => { attributes[name] = value; } };
  const diagram = { querySelectorAll: (selector: string) => selector === "[data-cost83]" ? labels : [graphic] };
  const root = { querySelector: (selector: string) => selector.endsWith("#gap") ? gap
    : selector.endsWith("#cost") ? cost : selector.includes("data-visual71") ? diagram : null };
  initializeIntegratedArticleControls(root, {});
  if (!cost.textContent.includes("€1.0644")) throw new Error("The known cost is missing");
  gap.checked = true;
  change();
  if (!cost.textContent.includes("3.56 kWh") || !cost.textContent.includes("€0.8544 to €1.2104") ||
      labels[0].textContent !== "Reading missing" || !attributes["aria-label"].includes("exact cost is unknown")) {
    throw new Error("Missing tariff reading must retain the total and explain its cost range");
  }
});

Deno.test("integrated route choices switch the visible path", () => {
  const paths = [{ dataset: { name: "One" }, hidden: false }, { dataset: { name: "Two" }, hidden: false }];
  const buttons: { textContent: string; pressed: string; click: () => void }[] = [];
  const root = {
    ownerDocument: { createElement: () => {
      const button = {
        type: "", textContent: "", pressed: "", click: () => {},
        addEventListener: (_type: string, handler: () => void) => { button.click = handler; },
        setAttribute: (_name: string, value: string) => { button.pressed = value; },
      };
      return button;
    } },
    querySelector: (selector: string) => selector.endsWith("#routebuttons")
      ? { append: (button: typeof buttons[number]) => buttons.push(button) } : null,
    querySelectorAll: () => paths,
  };
  initializeIntegratedArticleControls(root, {});
  if (paths[0].hidden || !paths[1].hidden || buttons[0].pressed !== "true") throw new Error("The first route must be selected");
  buttons[1].click();
  if (!paths[0].hidden || paths[1].hidden || buttons[1].pressed !== "true") throw new Error("Selecting a route must update both paths");
});

Deno.test("integrated compatibility matrix uses the selected catalogue entry", () => {
  const callbacks: Record<string, () => void> = {};
  const select = (name: string, count: number) => ({
    selectedIndex: 0,
    options: Array.from({ length: count }, (_, index) => ({ text: `${name} ${index}` })),
    addEventListener: (_type: string, handler: () => void) => { callbacks[name] = handler; },
  });
  const product = select("product", 4), platform = select("platform", 6);
  const pair = { textContent: "" }, verdict = { textContent: "" }, path = { textContent: "" }, history = { textContent: "" };
  let link = { href: "", target: "", rel: "", className: "", append: (..._children: unknown[]) => {} };
  const reference = {
    dataset: { address: "https://example.test/requirements" }, className: "ref610 external6",
    childNodes: ["Requirements"],
    ownerDocument: { createElement: () => {
      link = { href: "", target: "", rel: "", className: "", append: (..._children: unknown[]) => {} };
      return link;
    } },
    replaceWith: (_anchor: typeof link) => {},
  };
  const sources = { innerHTML: "", querySelectorAll: () => [reference] };
  let focused = false, scrolled = false;
  const disclosure = {
    open: false, querySelector: () => ({ focus: () => { focused = true; } }),
    scrollIntoView: () => { scrolled = true; },
  };
  const cells = Array.from({ length: 24 }, (_, index) => ({
    dataset: { i: String(index) }, pressed: "",
    setAttribute(_name: string, value: string) { this.pressed = value; },
    addEventListener(_type: string, handler: () => void) { callbacks[`cell${index}`] = handler; },
  }));
  const elements: Record<string, object> = {
    prod5: product, platform5: platform, pair61: pair, verdict5: verdict,
    path5: path, history5: history, sources62: sources, check63: disclosure,
  };
  const root = {
    querySelector: (selector: string) => elements[selector.split("#")[1]] ?? null,
    querySelectorAll: () => cells,
  };
  const matrix = catalogTopic("smart_home_platforms").compatibility_matrix;
  initializeIntegratedArticleControls(root, { compatibility_matrix: matrix });
  product.selectedIndex = 1;
  platform.selectedIndex = 2;
  callbacks.platform();
  if (verdict.textContent !== matrix.verdict612[8] || path.textContent !== matrix.routes62[8] ||
      !history.textContent.includes(matrix.tips612[8]) || !sources.innerHTML.includes(matrix.proof62[8]) ||
      cells[8].pressed !== "true" || link.href !== "https://example.test/requirements" ||
      link.target !== "_blank" || link.rel !== "noopener noreferrer") {
    throw new Error("Dropdown selection must show the matching catalogue values and usable source links");
  }
  callbacks.cell17();
  if (product.selectedIndex !== 2 || platform.selectedIndex !== 5 || !disclosure.open || !focused || !scrolled ||
      verdict.textContent !== matrix.verdict612[17]) throw new Error("Matrix selection must open and focus the matching details");
});

Deno.test("integrated API comparison reflects the selected method and missing report", () => {
  const listeners: Record<string, () => void> = {};
  const method = { selectedIndex: 0, addEventListener: (_type: string, handler: () => void) => { listeners.method = handler; } };
  const gap = { checked: false, addEventListener: (_type: string, handler: () => void) => { listeners.gap = handler; } };
  const mode = { textContent: "" }, middle = { textContent: "" }, why = { textContent: "" };
  const panel = { querySelector: (selector: string) => ({ ".mode": mode, ".middle": middle, ".why": why })[selector] };
  const root = { querySelector: (selector: string) => selector.endsWith("#apiCompare") ? panel
    : selector.endsWith("#apiMethod612") ? method : selector.endsWith("#apiGap612") ? gap : null };
  const topic = catalogTopic("web_api_data_import");
  initializeIntegratedArticleControls(root, topic);
  if (middle.textContent !== "ON") throw new Error("All reports should arrive without a gap");
  method.selectedIndex = 3;
  gap.checked = true;
  listeners.method();
  if (String(middle.textContent) !== "Missing" || mode.textContent !== topic.transport_comparison[3][0] ||
      why.textContent !== topic.transport_comparison[3][1]) throw new Error("The selected API comparison was not shown");
  gap.checked = false;
  listeners.gap();
  if (String(middle.textContent) !== "ON") throw new Error("Clearing the gap must restore the received report");
});

Deno.test("integrated plug calculator reports energy, power, cost and invalid readings", () => {
  let input = () => {};
  const values = [12400, 12640, 2, 0.24].map((valueAsNumber) => ({ valueAsNumber }));
  const output = { textContent: "" };
  const panel = {
    querySelectorAll: () => values,
    querySelector: () => output,
    addEventListener: (_type: string, handler: () => void) => { input = handler; },
  };
  initializeIntegratedArticleControls({ querySelector: (selector: string) =>
    selector.endsWith("#calc613") ? panel : null }, {});
  if (output.textContent !== "0.240 kWh · 120.0 W average · €0.058") throw new Error(`Incorrect calculation: ${output.textContent}`);
  values[1].valueAsNumber = 12000;
  input();
  if (!output.textContent.startsWith("Counter decreased")) throw new Error("A counter reset must be reported");
  values[2].valueAsNumber = 0;
  input();
  if (!output.textContent.startsWith("Enter non-negative values")) throw new Error("A zero duration must be rejected");
});

Deno.test("density experiment uses radius-major runs and marks their points", () => {
  const e = topic("density_based_clustering").experiment;
  for (let radius = 0; radius < e.radii.length; radius++) {
    for (let minimum = 0; minimum < e.minimum.length; minimum++) {
      const [labels, cores] = e.runs[radius * e.minimum.length + minimum];
      const html = experimentResult(e, radius, minimum);
      const count = new Set<number>(labels.filter((value: number) => value >= 0)).size;
      const noise = labels.filter((value: number) => value < 0).length;
      const expectedCores = e.points.map((point: number, index: number) =>
        e.points.filter((neighbour: number) => Math.abs(neighbour - point) <= e.radii[radius]).length >= e.minimum[minimum] ? index : -1)
        .filter((index: number) => index >= 0);
      if (!html.includes(`${count} clusters · ${noise} noise points`) ||
          (html.match(/<circle /g) ?? []).length !== e.points.length ||
          (html.match(/fill="white"/g) ?? []).length !== labels.filter((value: number, i: number) => value >= 0 && !cores.includes(i)).length ||
          expectedCores.join(",") !== cores.join(",")) {
        throw new Error(`Incorrect density run ${radius}, ${minimum}`);
      }
    }
  }
  const radius = e.radii.indexOf(1.1), minimum = e.minimum.indexOf(2);
  const [, cores] = e.runs[radius * e.minimum.length + minimum];
  if (!cores.includes(0)) throw new Error("The observation at 0 must count itself toward its neighbourhood minimum");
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
    const selected = 51;
    const html = experimentResult(e, name, undefined, selected);
    const circles = [...html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="3" stroke="([^"]+)"/g)];
    if (circles.length !== 150 || new Set(circles.slice(0, 50).map((circle) => circle[3])).size !== 1 ||
        circles[0][3] === circles[50][3] || circles[50][3] === circles[100][3]) {
      throw new Error(`Incorrect species or observations for ${name}`);
    }
    const xScale = (Number(circles[1][1]) - Number(circles[0][1])) / (data[1][0] - data[0][0]);
    const yScale = -(Number(circles[1][2]) - Number(circles[0][2])) / (data[1][1] - data[0][1]);
    if (Math.abs(xScale - yScale) > 1e-8) throw new Error(`Unequal scales for ${name}`);
    const neighbours = data.map((point, index) => ({
      number: index + 1,
      distance: Math.hypot(point[0] - data[selected - 1][0], point[1] - data[selected - 1][1]),
    })).filter((point) => point.number !== selected)
      .sort((a, b) => a.distance - b.distance || a.number - b.number)
      .slice(0, 3).map((point) => point.number);
    if (!html.includes(`Flower ${selected} is selected; its three closest neighbours in this projection are flowers ${neighbours.join(", ")}.`) ||
        (html.match(/class="neighbour-flower-ring"/g) ?? []).length !== 3 ||
        (html.match(/class="selected-flower-ring"/g) ?? []).length !== 1) {
      throw new Error(`Selected flower neighbours were not updated for ${name}`);
    }
  }
});

Deno.test("projection selection is one-based and persists when the view changes", () => {
  const subject = topic("nonlinear_dimensionality_reduction");
  const markup = experimentMarkup(subject, false);
  if (!markup.includes('data-flower-number type="number" min="1"') || !markup.includes('max="150" step="1" value="1"')) {
    throw new Error("Projection controls must expose a one-based flower selector");
  }
  const view = { value: "PCA" }, flower = { value: "51" }, result = { innerHTML: "" };
  let onInput = () => {};
  const element = {
    dataset: { lab: subject.id },
    querySelectorAll: () => [view, flower],
    querySelector: (selector: string) => selector === "[data-flower-number]" ? flower : result,
    addEventListener: (_type: string, handler: () => void) => { onInput = handler; },
  };
  initializeExperiments({ querySelectorAll: () => [element] }, [subject]);
  view.value = Object.keys(subject.experiment.views)[1];
  onInput();
  if (!result.innerHTML.includes("Flower 51 is selected")) {
    throw new Error("Changing the projection must retain the selected flower");
  }
  flower.value = "150";
  onInput();
  if (!result.innerHTML.includes("Flower 150 is selected")) throw new Error("Changing the flower must update its projection highlight");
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
    querySelector: (selector: string) => selector === ".atlas-experiment-result" ? result : null,
    addEventListener: (_type: string, handler: () => void) => { onInput = handler; },
  };
  initializeExperiments({ querySelectorAll: () => [element] }, [density]);
  const initial = result.innerHTML;
  first.selectedIndex = 0;
  onInput();
  if (!initial || result.innerHTML === initial) throw new Error("Experiment did not update");
});

Deno.test("all catalogue simulation labs can render without a second disclosure", () => {
  const simulations = topics.filter((item: { example_boxes?: { groups?: { kind: string }[] }[] }) =>
    item.example_boxes?.some((box) => box.groups?.some((group) => group.kind === "simulation")));
  if (simulations.length !== 5) throw new Error(`Expected five simulations, got ${simulations.length}`);
  for (const item of simulations) {
    const raw = experimentMarkup(item, false) + seriesMarkup(item, false);
    if (raw.includes('<details class="fold simulation"') || !/atlas-experiment-controls|tsInputs/.test(raw)) {
      throw new Error(`Simulation lab cannot be composed into its schema 52 disclosure: ${item.id}`);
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

Deno.test("AR(1) labs use catalogue defaults and show lag-two population values", () => {
  const dependence = catalogTopic("temporal_dependence");
  const pathMarkup = seriesMarkup(dependence, false);
  if (!pathMarkup.includes(`data-initial="${dependence.ar_explorer.initial}"`) ||
      !pathMarkup.includes(`data-horizon="${dependence.ar_explorer.horizon}"`) ||
      !pathMarkup.includes(`value="${dependence.ar_explorer.sigma}"`)) {
    throw new Error("AR(1) shock controls must use the supplied initial values");
  }
  const sample = catalogTopic("autocorrelation_pacf");
  for (const [item, field] of [[dependence, "ar_explorer"], [sample, "acf_explorer"]] as const) {
    const config = item[field];
    const markup = seriesMarkup(item, false);
    if (!markup.includes(`aria-label="${config.title}"`) || !markup.includes(`<p>${config.introduction}</p>`) ||
        !markup.includes(`data-seed="${config.seed}"`) ||
        !config.controls.every((control: { label: string; field: string; min: number; max: number; step: number }) =>
          markup.includes(`${control.label} <input type="range" min="${control.min}" max="${control.max}" step="${control.step}" value="${config[control.field]}"`))) {
      throw new Error(`Missing supplied simulation settings: ${item.id}.${field}`);
    }
  }
  const changedSeed = seriesResult("acf", 0.8, 200, 10, 20, { seed: 715 }).description;
  if (changedSeed === seriesResult("acf", 0.8, 200).description) throw new Error("The authored seed must affect the sample");
  const initial = seriesResult("acf", 0.8, 200).description;
  const changed = seriesResult("acf", -0.5, 200).description;
  if (!initial.includes("Lag 2 ACF") || !initial.includes("AR(1) population φ² = 0.640") ||
      !initial.includes("AR(1) population 0.000") ||
      !changed.includes("AR(1) population φ² = 0.250") || !changed.includes("White-noise limits ±0.139")) {
    throw new Error("Lag-two sample and AR(1) population values must update while white-noise limits remain separate");
  }
});
