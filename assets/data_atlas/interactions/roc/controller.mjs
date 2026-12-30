// The summary checks the Python result independently. Render the Python figure in the lesson.
export function summarize(config, population, cutoff = config.default) {
  const threshold = Number(cutoff);
  if (!config.controls.includes(threshold))
    throw RangeError("Unsupported cutoff");
  let positives = 0,
    hits = 0,
    falseAlarms = 0;
  const towns = Object.values(population);
  for (const { counts, score } of towns) {
    const declined =
      counts[config.year - config.startYear] <
      counts[config.comparisonYear - config.startYear];
    if (declined) positives++;
    if (score >= threshold / 100) {
      if (declined) hits++;
      else falseAlarms++;
    }
  }
  const negatives = towns.length - positives;
  return {
    threshold,
    hits,
    falseAlarms,
    positives,
    negatives,
    alerts: hits + falseAlarms,
    x: falseAlarms / negatives,
    y: hits / positives,
  };
}
// One worker per lesson instance. Edits use a disposable worker and cannot affect a reset.
export function pythonRunner(
  config,
  population,
  engine,
  makeWorker = () => new Worker(new URL("./worker.js", import.meta.url)),
) {
  let id = 0,
    shared;
  const tasks = new Map();
  function stop(worker, error) {
    worker.terminate();
    if (shared === worker) shared = undefined;
    for (const [key, item] of tasks)
      if (item.worker === worker) {
        clearTimeout(item.timer);
        tasks.delete(key);
        item.reject(error);
      }
  }
  function start() {
    const worker = makeWorker();
    worker.onerror = () => stop(worker, new Error("Python worker failed"));
    worker.onmessage = ({ data }) => {
      const t = tasks.get(data.id);
      if (!t) return;
      tasks.delete(data.id);
      clearTimeout(t.timer);
      if (t.isolated) worker.terminate();
      if (data.error) {
        t.reject(new Error(data.error));
        stop(worker, new Error(data.error));
      } else t.resolve(data.fig);
    };
    return worker;
  }
  return {
    run(value = config.default, edited = "") {
      const cutoff = Number(value);
      if (!config.controls.includes(cutoff))
        throw RangeError("Unsupported cutoff");
      const fresh = !!edited || !shared,
        worker = edited ? start() : (shared ??= start());
      const key = ++id;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => stop(worker, new Error("Python timed out")),
          40000,
        );
        tasks.set(key, { worker, resolve, reject, timer, isolated: !!edited });
        worker.postMessage({
          id: key,
          key: config.key,
          i: 0,
          value: cutoff,
          lang: "py",
          edited,
          code: config.py,
          ...(fresh ? { source: population, engine } : {}),
        });
      });
    },
    dispose() {
      for (const w of new Set([
        shared,
        ...Array.from(tasks.values(), (t) => t.worker),
      ]))
        if (w) stop(w, new Error("Closed"));
    },
  };
}
