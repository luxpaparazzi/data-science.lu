export function memory(billions) {
  const n = Number(billions);
  if (!(n > 0 && Number.isFinite(n)))
    throw RangeError("Invalid parameter count");
  return [16, 8, 4].map((bits) => ({ bits, gb: (n * bits) / 8 }));
}
export function bill(config, rate, minutes, days) {
  const charge = Number(rate),
    duration = Number(minutes),
    limit = Number(days) * 1440;
  if (
    !config.billing.days.includes(Number(days)) ||
    !config.options.hardware.some((v) => Number(v.value) === charge) ||
    !String(minutes).trim() ||
    !Number.isInteger(duration) ||
    duration < 0 ||
    duration > limit
  )
    throw RangeError("Invalid billing input");
  const usage = (charge * duration) / 60;
  return {
    usage,
    base: config.billing.base,
    total: usage + config.billing.base,
    limit,
  };
}
// Call only from the reader's explicit request. Inject a local provider or a mock for tests.
export async function dataset(config, request = fetch) {
  const spec = config.rowdemo,
    url = new URL(spec.url);
  url.search = new URLSearchParams(spec.params);
  const response = await request(url);
  if (!response.ok) throw Error(spec.failed);
  const { rows } = await response.json(),
    { text, label } = rows[0].row;
  return (
    spec.prefix +
    text.slice(0, spec.length) +
    "…\n" +
    spec.label +
    label +
    " (" +
    spec.fields[label] +
    ")"
  );
}
export function inference(config, load = () => import(config.cdn)) {
  const pipelines = new Map();
  async function run(task, input) {
    if (!["generation", "sentiment"].includes(task) || !input.trim())
      throw RangeError("Invalid task or empty input");
    const generate = task === "generation",
      q = config.qwen;
    if (!pipelines.has(task))
      pipelines.set(
        task,
        load()
          .then(({ env, pipeline }) => {
            env.allowLocalModels = false;
            env.backends.onnx.wasm.numThreads = 1;
            return pipeline(
              generate ? "text-generation" : "sentiment-analysis",
              generate ? q.id : config.model,
              {
                device: "wasm",
                dtype: "q8",
                revision: generate ? q.revision : config.versions.distilbert,
              },
            );
          })
          .catch((error) => {
            pipelines.delete(task);
            throw error;
          }),
      );
    const pipe = await pipelines.get(task);
    if (!generate) {
      const [answer] = await pipe(input.trim());
      return { label: answer.label, score: answer.score };
    }
    const prompt = [q.instruction, q.prompt + input.trim(), q.suffix].join(
      "\n",
    );
    const [reply] = await pipe([{ role: "user", content: prompt }], {
      max_new_tokens: 24,
      do_sample: false,
    });
    const answer = reply.generated_text.at(-1).content;
    return {
      answer,
      format: /^[0-9]+$/.test(answer),
      containsExpected:
        input.trim() === q.message
          ? (answer.match(/[0-9]+/g) || []).includes(q.expected)
          : null,
    };
  }
  return {
    run,
    async dispose() {
      const jobs = [...pipelines.values()];
      pipelines.clear();
      await Promise.allSettled(
        jobs.map(async (job) => (await job).dispose?.()),
      );
    },
  };
}
