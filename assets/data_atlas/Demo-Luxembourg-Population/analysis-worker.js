// One dedicated worker, matching the single-worker DuckDB build.
let area, month, person, seconds, rows;
function prepare(n) {
  area = new Uint8Array(n);
  month = new Uint8Array(n);
  person = new Uint32Array(n);
  seconds = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i * 48271 + 17) % 2147483647;
    const b = (a * 69621 + 31) % 2147483647;
    area[i] = a % 100;
    month[i] = b % 12;
    person[i] = (b * 137 + 23) % 550003;
    seconds[i] = (a * 1171 + b * 167) % 86400;
  }
}
function query(kind, end) {
  if (kind === 'population') {
    // The population check compares one total per canton.
    const sums = new Map();
    for (const place of rows) {
      const previous = sums.get(place.canton) || 0;
      sums.set(place.canton, previous + place['y' + end]);
    }
    const results = [];
    for (const canton of Array.from(sums.keys()).sort()) {
      results.push([canton, sums.get(canton)]);
    }
    return results;
  }
  const n = area.length;
  const results = [];
  if (kind === 'sum') {
    const total = new Float64Array(100);
    for (let i = 0; i < n; i++) {
      if (month[i] < end) total[area[i]] += seconds[i];
    }
    for (let id = 0; id < 100; id++) results.push([id, total[id]]);
    return results;
  }
  if (kind === 'distinct') {
    // Keep a separate set of unique people for each area.
    const sets = [];
    for (let id = 0; id < 100; id++) sets.push(new Set());
    for (let i = 0; i < n; i++) {
      if (month[i] < end) sets[area[i]].add(person[i]);
    }
    for (let id = 0; id < 100; id++) results.push([id, sets[id].size]);
    return results;
  }
  // Exact discrete 90th percentile. Sort contiguous typed-array slices by municipality.
  const starts = new Uint32Array(101);
  for (let i = 0; i < n; i++) if (month[i] < end) starts[area[i] + 1]++;
  for (let i = 1; i <= 100; i++) starts[i] += starts[i - 1];
  const next = starts.slice(),
    values = new Uint32Array(starts[100]);
  for (let i = 0; i < n; i++) if (month[i] < end) values[next[area[i]]++] = seconds[i];
  for (let id = 0; id < 100; id++) {
    const durations = values.subarray(starts[id], starts[id + 1]);
    durations.sort();
    const position = Math.ceil(durations.length * 0.9) - 1;
    results.push([id, durations[position]]);
  }
  return results;
}
onmessage = function handleRequest(event) {
  const kind = event.data.kind;
  const end = event.data.end;
  const input = event.data.input;
  if (kind === 'ordered') {
    ordered(end);
    postMessage(true);
    return;
  }
  if (kind === 'scan' || kind === 'seek') {
    postMessage(drill(end, kind === 'seek'));
    return;
  }
  if (kind === 'seed') {
    rows = input;
    postMessage(true);
  } else if (kind === 'prepare') {
    prepare(end);
    postMessage(true);
  } else postMessage(query(kind, end));
};

let stamped, duration;
function ordered(n) {
  stamped = new Uint32Array(n);
  duration = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    stamped[i] = Math.floor((i * 31536000) / n);
    duration[i] = ((i * 48271 + 17) % 2147483647) % 86400;
  }
}
function lowerBound(v) {
  let lo = 0,
    hi = stamped.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (stamped[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function drill(day, sorted) {
  const start = day * 86400,
    stop = start + 86400;
  let sum = 0,
    count = 0;
  if (sorted) {
    const first = lowerBound(start),
      last = lowerBound(stop);
    for (let i = first; i < last; i++) sum += duration[i];
    count = last - first;
  } else {
    for (let i = 0; i < stamped.length; i++) {
      const t = stamped[i];
      if (t >= start && t < stop) {
        sum += duration[i];
        count++;
      }
    }
  }
  return [count, sum];
}
