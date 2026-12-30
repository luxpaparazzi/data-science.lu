export function routes(
  config,
  { device = "", receiver = "", search = "" } = {},
) {
  const words = (s) =>
    s
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const terms = words(search);
  return config.routes.filter((r) => {
    if (
      (String(device) !== "" && r.device !== String(device)) ||
      (String(receiver) !== "" && r.receiver !== String(receiver))
    )
      return false;
    const tokens = words([r.label, ...r.details].join(" "));
    return terms.every((t) => tokens.some((word) => word.startsWith(t)));
  });
}
export function outage({ outage }, condition = 0) {
  if (!outage.options[condition]) throw RangeError("Invalid network condition");
  return outage.routes.map(([route, path, flags]) => ({
    route,
    path,
    available: !!flags[condition],
    state: outage.states[flags[condition]],
  }));
}
export function planner(config, step, bytes, days) {
  const key = [step, bytes, days].join("/"),
    p = config.planner;
  if (!Object.hasOwn(config.saved, key))
    throw RangeError("Invalid planner inputs");
  const daily = p.fixed + (p.plugCount * p.sec) / step;
  return {
    daily,
    annualGB: (daily * p.days * bytes) / 1e9,
    retainedGB: (daily * days * bytes) / 1e9,
    saved: config.saved[key],
  };
}
export function history(config, until, authorised = true) {
  const d = config.request;
  if (!d.times.includes(until)) throw RangeError("Unsupported time");
  return {
    path: d.request + until + ":00Z",
    status: d.labels[authorised ? 6 : 5],
    rows: authorised ? d.rows.filter((row) => row[0] < until) : [],
    saved: config.saved[until],
  };
}
export function tariff(config, key = "complete") {
  if (!Object.hasOwn(config.tariffs, key))
    throw RangeError("Unknown tariff scenario");
  return {
    summary: config.tariffs[key],
    code: config.python["ha-meter-" + key],
  };
}
