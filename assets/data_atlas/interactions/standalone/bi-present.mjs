// Quarto embeds the precomputed results. All selectors use stable area codes.
export function mount(inputs) {
  const get = (id) => document.getElementById(id);
  const number = (n) => n.toLocaleString("en-GB");
  const signed = (n) =>
    n.toLocaleString("en-GB", { signDisplay: "exceptZero" });
  const percent = (n) => (n > 0 ? "+" : "") + n.toFixed(2) + "%";
  let { places, reports, years } = inputs.snapshot;
  let byCode = new Map(places.map((row) => [row.code, row]));
  const state = new URLSearchParams(location.hash.slice(1));
  const yearMenu = get("year"),
    cantonMenu = get("canton"),
    placeMenu = get("place");
  const rankMenu = get("rank");
  for (const year of years.slice(1).reverse())
    yearMenu.add(new Option(year, year));
  for (const canton of Object.keys(reports))
    cantonMenu.add(new Option(canton || "All cantons", canton));
  if (years.slice(1).includes(Number(state.get("year"))))
    yearMenu.value = state.get("year");
  if (Object.hasOwn(reports, state.get("canton")))
    cantonMenu.value = state.get("canton");
  const rank = state.get("rank") === "change" ? "gain" : state.get("rank");
  if (["gain", "growth", "loss", "pop"].includes(rank)) rankMenu.value = rank;
  function resetPlaces(selected) {
    placeMenu.replaceChildren();
    const available = places.filter(
      (p) => !cantonMenu.value || p.canton === cantonMenu.value,
    );
    available.sort((a, b) => a.municipality.localeCompare(b.municipality));
    for (const p of available)
      placeMenu.add(new Option(p.municipality, p.code));
    if (available.some((p) => p.code === selected)) placeMenu.value = selected;
  }
  const saved = { places, reports, years };
  window.applyCalculation = (value) => {
    const before = { places, reports, years };
    const apply = (snapshot) => {
      ({ places, reports, years } = snapshot);
      byCode = new Map(places.map((r) => [r.code, r]));
      draw();
    };
    try {
      apply(value ?? saved);
    } catch (e) {
      apply(before);
      throw e;
    }
  };
  resetPlaces(state.get("place") || "0302");

  function draw() {
    const year = +yearMenu.value,
      i = years.indexOf(year);
    const canton = cantonMenu.value,
      key = rankMenu.value;
    const report = reports[canton],
      stats = report.years[year];
    const national = reports[""].years[year];
    const top = stats.rankings[key].map((code) => byCode.get(code));
    const selected = byCode.get(placeMenu.value);
    get("scope").textContent =
      (canton ? "Canton of " + canton : "Luxembourg") +
      " · 1 January " +
      (year - 1) +
      " to 1 January " +
      year;
    get("population").textContent = number(report.history[i]);
    get("previous").textContent =
      "Residents · " + number(report.history[i - 1]) + " in " + (year - 1);
    get("gain").textContent = signed(stats.change);
    get("rate").textContent = "Annual change (" + percent(stats.growth) + ")";
    get("updown").textContent = stats.up + " up · " + stats.down + " down";
    get("steady").textContent =
      "Municipalities · " + stats.unchanged + " unchanged";
    get("summary").textContent =
      "Gains of " +
      number(stats.added) +
      " residents and losses of " +
      number(stats.lost) +
      " give a net change of " +
      signed(stats.change) +
      "." +
      (canton
        ? " This canton accounts for " +
          stats.share.toFixed(2) +
          "% of residents nationwide."
        : "");
    const gainLeader = byCode.get(stats.rankings.gain[0]);
    const growthLeader = byCode.get(stats.rankings.growth[0]);
    const lossLeader = byCode.get(stats.rankings.loss[0]);
    const name = (p) =>
      p.municipality === "Luxembourg" ? "Luxembourg City" : p.municipality;
    const facts = [];
    if (gainLeader)
      facts.push(
        "Largest gain · " +
          name(gainLeader) +
          " (" +
          signed(gainLeader.years[year].change) +
          ")",
      );
    facts.push(
      "Highest growth rate · " +
        name(growthLeader) +
        " (" +
        percent(growthLeader.years[year].growth) +
        ")",
    );
    if (lossLeader)
      facts.push(
        "Largest loss · " +
          name(lossLeader) +
          " (" +
          signed(lossLeader.years[year].change) +
          ")",
      );
    get("comparison").textContent = facts.join("   /   ");

    function value(row) {
      if (key === "growth") return row.years[year].growth;
      if (key === "pop") return row.history[i];
      return row.years[year].change;
    }
    const max = Math.max(0.00001, ...top.map((r) => Math.abs(value(r))));
    get("bars").replaceChildren();
    for (const row of top) {
      const line = document.createElement("button");
      line.className = "bar" + (value(row) < 0 ? " loss" : "");
      line.setAttribute("aria-pressed", row.code === selected.code);
      const bar = document.createElement("i");
      bar.style.setProperty(
        "--share",
        (100 * Math.abs(value(row))) / max + "%",
      );
      const count = document.createElement("b");
      count.textContent =
        key === "growth"
          ? percent(value(row))
          : key === "pop"
            ? number(value(row))
            : signed(value(row));
      const track = document.createElement("span");
      track.append(bar);
      const label = document.createElement("span");
      label.textContent = row.municipality;
      line.append(label, track, count);
      line.onclick = () => {
        placeMenu.value = row.code;
        draw();
        placeMenu.focus();
        placeMenu.scrollIntoView({ block: "center" });
      };
      get("bars").append(line);
    }
    get("barNote").textContent = top.length
      ? "Top " +
        top.length +
        " · Bars show magnitude from zero. Select a place to read its history."
      : "No municipalities match this ranking for the selected year.";

    const row = selected.years[year];
    const title = document.createElement("strong");
    title.textContent =
      name(selected) +
      " · " +
      signed(row.change) +
      " residents (" +
      percent(row.growth) +
      ")";
    const gap =
      Math.abs(row.difference) < 0.005
        ? "within 0.005 percentage points of"
        : Math.abs(row.difference).toFixed(2) +
          " percentage points " +
          (row.difference > 0 ? "above" : "below");
    get("detail").replaceChildren(
      title,
      number(selected.history[i - 1]) +
        " residents in " +
        (year - 1) +
        " → " +
        number(selected.history[i]) +
        " in " +
        year +
        ". Growth was " +
        gap +
        " the national rate (" +
        percent(national.growth) +
        "). National population share · " +
        row.share.toFixed(2) +
        "%.",
    );
    get("historyTitle").textContent =
      "Residents in " + name(selected) + " · 2011–2026";
    const read = (j) =>
      (get("readout").textContent =
        years[j] +
        " · " +
        number(selected.history[j]) +
        " residents in " +
        name(selected) +
        " and " +
        number(reports[""].history[j]) +
        " nationwide.");
    const peak = Math.max(...selected.history);
    get("trend").replaceChildren();
    get("yearTable").replaceChildren();
    get("placeName").textContent = name(selected);
    get("cantonName").textContent = "Canton of " + selected.canton;
    const localHistory = reports[selected.canton].history;
    years.forEach((y, j) => {
      const button = document.createElement("button");
      button.title = y + " · " + number(selected.history[j]) + " residents";
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", j === i);
      button.style.setProperty(
        "--bar-height",
        (100 * selected.history[j]) / peak + "%",
      );
      button.onmouseenter = button.onfocus = () => read(j);
      button.onmouseleave = button.onblur = () => read(i);
      if (j === 0) button.setAttribute("aria-disabled", "true");
      button.onclick = () => {
        if (j === 0) {
          read(0);
          return;
        }
        yearMenu.value = y;
        draw();
        get("trend").children[j].focus({ preventScroll: true });
      };
      get("trend").append(button);
      const line = get("yearTable").insertRow();
      if (j === i) line.className = "highlight";
      line.insertCell().textContent = y;
      for (const series of [
        selected.history,
        localHistory,
        reports[""].history,
      ])
        line.insertCell().textContent = number(series[j]);
    });
    read(i);
    const settings = new URLSearchParams({
      year,
      canton,
      rank: key,
      place: selected.code,
    });
    history.replaceState(null, "", "#" + settings);
    if (parent !== window && location.protocol === "file:")
      parent.postMessage(
        { type: "offline-filters", params: settings.toString() },
        "*",
      );
  }
  cantonMenu.onchange = () => {
    resetPlaces(placeMenu.value);
    draw();
  };
  yearMenu.onchange = rankMenu.onchange = placeMenu.onchange = draw;
  draw();
}
