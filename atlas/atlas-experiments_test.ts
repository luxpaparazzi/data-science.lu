import { experimentMarkup, experimentResult, initializeExperiments } from "./runtime/atlas-experiments.js";

const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
const topics = catalog.chapters.flatMap((chapter: {
  groups?: { infographics: { experiment?: object }[] }[];
  infographics?: { experiment?: object }[];
}) => chapter.groups ? chapter.groups.flatMap((group) => group.infographics) : chapter.infographics ?? []);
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
  if (!experimentMarkup({ ...density, experiment: { ...density.experiment, title: "<test>" } }).includes("&lt;test&gt;")) {
    throw new Error("Experiment text was not escaped");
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
