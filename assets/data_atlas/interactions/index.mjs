// The host owns rendering and decides when to load a unit. Importing this module has no side effects.
const units = {
  responsive: () => import("./responsive/controller.mjs"),
  roc: () => import("./roc/controller.mjs"),
  plotly: () => import("./plotly/controller.mjs"),
  sqlrooms: () => import("./sqlrooms/controller.mjs"),
  frameworks: () => import("./frameworks/controller.mjs"),
  iot: () => import("./iot/controller.mjs"),
  "hugging-face": () => import("./hugging-face/controller.mjs"),
};
export async function loadUnit(name) {
  if (!Object.hasOwn(units, name)) throw RangeError("Unknown interaction unit");
  return units[name]();
}

// Optional host adapter. Each site can supply a resolver for its own static asset paths.
// The adapter never inserts markup or starts a model, worker, SQL connection or plot.
export function createReader(
  resolve = (path) => new URL(path, import.meta.url),
  request = fetch,
) {
  const cache = new Map();
  function json(path) {
    if (!cache.has(path)) {
      const job = request(resolve(path))
        .then((response) => {
          if (!response.ok) throw Error("Missing interaction resource " + path);
          return response.json();
        })
        .catch((error) => {
          cache.delete(path);
          throw error;
        });
      cache.set(path, job);
    }
    return cache.get(path);
  }
  async function placement(id) {
    const rows = await json("placements.json");
    const record = rows.find((item) => item.id === id);
    if (!record) throw RangeError("Missing placement " + id);
    const { unit, action } = record;
    const fragment = resolve(record.fragment.slice("interactions/".length));
    const result = { record, fragment };
    if (action === "reading") return result;
    const [controller, config] = await Promise.all([
      loadUnit(unit),
      json(unit + "/config.json"),
    ]);
    Object.assign(result, { controller, config });
    if (config.source === "population")
      result.population = await json("inputs/population.json");
    if (action === "python") {
      const key = "iot-" + record.anchor.slice(1);
      result.code = config.python[key];
      result.output = config.recorded[key];
    }
    return result;
  }
  return { placement, clear: () => cache.clear() };
}
