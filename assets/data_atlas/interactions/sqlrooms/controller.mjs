export function rows(config, population) {
  return Object.values(population).map(({ name, counts }) => ({
    municipality: name,
    pop_2025: counts[config.previous - config.startYear],
    pop_2026: counts[config.current - config.startYear],
  }));
}
export function initializationQuery(config, population) {
  const values = rows(config, population).map(
    ({ municipality, pop_2025: a, pop_2026: b }) => {
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b))
        throw TypeError("Invalid annual count");
      return (
        "('" + municipality.replaceAll("'", "''") + "'," + a + "," + b + ")"
      );
    },
  );
  return (
    "CREATE OR REPLACE TABLE population AS SELECT * FROM (VALUES " +
    values.join(",") +
    ") AS t(municipality,pop_2025,pop_2026)"
  );
}
export function compare(config, population, trend = "Decline") {
  const matches = rows(config, population)
    .map((r) => ({ ...r, change: r.pop_2026 - r.pop_2025 }))
    .filter(({ change }) => {
      switch (trend) {
        case "Decline":
          return change < 0;
        case "Growth":
          return change > 0;
        case "All":
          return true;
        default:
          throw RangeError("Unknown trend");
      }
    });
  matches.sort(
    (a, b) =>
      Math.abs(b.change) - Math.abs(a.change) ||
      (a.municipality < b.municipality
        ? -1
        : a.municipality > b.municipality
          ? 1
          : 0),
  );
  return {
    count: matches.length,
    total: matches.reduce((v, r) => v + r.change, 0),
    shown: matches.slice(0, config.limit),
  };
}
