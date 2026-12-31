// Calculation and selection are independent of the browser and the chart markup.
const total = (a, k) => a.reduce((s, r) => s + r[k], 0);
// Use the area in square kilometres, keeping full precision for rankings.
function calc(place, year) {
  const residents = place["y" + year];
  return residents / place.area;
}
const pop = (r, y) => r["y" + y],
  gain = (r, y) => pop(r, y) - pop(r, y - 1),
  rate = (r, y) => (100 * gain(r, y)) / pop(r, y - 1);
const den = (r, y) => r.d?.[y - 2011] ?? calc(r, y);

function selectMapData(data, byCode, p, y, m, k, low) {
  const { rows, ds, analysis: A, published } = data;
  // Published reports look up complete Python results for the current selection.
  const year = published?.years[y];
  const modelYear = year?.models?.[k];
  const order = year && (m === "error" ? modelYear.order : year.order[m]);
  const local = published?.local[p.code];
  const national = published?.country;
  const index = y - 2011;
  const current = (row, field) => year.measures[field][row.code];
  const canton = published
    ? published.cantons[p.canton]
    : rows.filter((r) => r.canton === p.canton);
  const pred = (r) => data.predictions[y][r.code][k],
    err = (r) =>
      published ? modelYear.residual[r.code] : rate(r, y) - pred(r);
  const miss = (r) => (published ? modelYear.error[r.code] : Math.abs(err(r)));
  const risk = (r) =>
    published ? current(r, "risk") : 100 * data.risk[y][r.code];
  const group = (r) =>
    published ? current(r, "group") : A.local[r.code].group + 1;
  const get = published
    ? m === "error"
      ? miss
      : (r) => current(r, m)
    : {
        rate: (r) => rate(r, y),
        gain: (r) => gain(r, y),
        density: (r) => den(r, y),
        pop: (r) => pop(r, y),
        delta: (r) => den(r, y) - den(r, y - 1),
        error: (r) => Math.abs(err(r)),
        risk: (r) => 100 * data.risk[y][r.code],
        group: (r) => A.local[r.code].group + 1,
      }[m];
  const ordered = published
    ? (low ? order.low : order.high).map((code) => byCode.get(code))
    : [...rows].sort(
        (a, b) =>
          (low ? 1 : -1) * (get(a) - get(b)) || a.code.localeCompare(b.code),
      );
  const totals = (a, t) => total(a, "y" + t),
    growth = (a) => 100 * (totals(a, y) / totals(a, y - 1) - 1),
    density = (a) => totals(a, y) / total(a, "area");
  const mae = published
    ? modelYear?.mae
    : ds
      ? rows.reduce((s, r) => s + Math.abs(err(r)), 0) / rows.length
      : 0;
  return {
    p,
    y,
    m,
    k,
    year,
    modelYear,
    order,
    local,
    national,
    index,
    current,
    canton,
    pred,
    err,
    miss,
    risk,
    group,
    get,
    ordered,
    totals,
    growth,
    density,
    mae,
  };
}

export { total, calc, pop, gain, rate, den, selectMapData };
