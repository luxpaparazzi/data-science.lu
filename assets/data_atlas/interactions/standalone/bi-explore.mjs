// SQL produces the report rows. The display selects and formats those rows.
export function buildQueries(code, year, k, region, low) {
  if (
    !["gain", "rate", "pop"].includes(k) ||
    !Number.isInteger(year) ||
    year < 2012 ||
    year > 2026 ||
    (code && !/^\d{4}$/.test(code))
  )
    throw Error("Invalid report selection");

  // A local history should still rank the place against its whole canton.
  const group = region
    ? " WHERE canton = '" + region.replaceAll("'", "''") + "'"
    : "";
  const scope = code ? " WHERE code = '" + code + "'" : group;
  const filter = scope ? " FILTER (" + scope.trim() + ")" : "";
  const direction = low ? "ASC" : "DESC";

  const rankSQL = `-- Pair the January counts before filtering to one year.
WITH years AS (
  SELECT code, municipality, canton, yr, residents AS pop,
         lag(residents) OVER (
           PARTITION BY code ORDER BY yr
         ) AS prior_pop
  FROM observations${group}
)
SELECT code, municipality, canton, pop, prior_pop,
       pop - prior_pop AS gain,
       100.0 * (pop - prior_pop) / prior_pop AS rate
FROM years
WHERE yr = ${year}
ORDER BY ${k} ${direction}, code`;

  const trendSQL = `-- Sum first, then compare this scope with the previous January.
WITH totals AS (
  SELECT yr, sum(residents)${filter}::INTEGER AS pop,
         sum(residents)::INTEGER AS national
  FROM observations
  GROUP BY yr
), years AS (
  SELECT *, lag(pop) OVER (ORDER BY yr) AS prior_pop,
         lag(national) OVER (ORDER BY yr) AS prior_national
  FROM totals
)
SELECT yr, pop, prior_pop, pop - prior_pop AS gain,
       100.0 * (pop - prior_pop) / prior_pop AS rate,
       100.0 * pop / national AS share,
       100.0 * (national - prior_national) / prior_national AS national_rate
FROM years
ORDER BY yr`;

  const leadersSQL = `-- Find one winner per canton, regardless of the local filters.
WITH changes AS (
  SELECT a.canton, a.municipality, a.code,
         a.residents AS pop,
         a.residents - b.residents AS gain,
         100.0 * (a.residents - b.residents)
           / b.residents AS rate
  FROM observations a
  JOIN observations b
    ON a.code = b.code AND b.yr = a.yr - 1
  WHERE a.yr = ${year}
)
SELECT canton, municipality, code, ${k} AS score
FROM changes
QUALIFY row_number() OVER (
  PARTITION BY canton
  ORDER BY ${k} DESC, municipality, code
) = 1
ORDER BY canton`;

  const totalsSQL = `-- Summarise every year for the whole comparison group.
WITH changes AS (
  SELECT yr, residents - lag(residents) OVER (
           PARTITION BY code ORDER BY yr
         ) AS gain
  FROM observations${group}
)
SELECT yr,
       count(*) FILTER (WHERE gain > 0)::INTEGER AS gained,
       count(*) FILTER (WHERE gain < 0)::INTEGER AS declined,
       count(*) FILTER (WHERE gain = 0)::INTEGER AS unchanged,
       sum(greatest(gain, 0))::INTEGER AS added,
       sum(greatest(-gain, 0))::INTEGER AS lost,
       sum(gain)::INTEGER AS net
FROM changes
WHERE gain IS NOT NULL
GROUP BY yr ORDER BY yr`;
  return { rankSQL, trendSQL, leadersSQL, totalsSQL };
}

export async function mount(inputs) {
  // Only a requested activation imports DuckDB. Local files keep their saved result.
  async function initialisePopulationMap() {
    // The publisher appends the common map directory after the report scripts.
    if (document.readyState === "loading")
      await new Promise((resolve) =>
        document.addEventListener("DOMContentLoaded", resolve, { once: true }),
      );
    function element(tag, ...content) {
      const node = document.createElement(tag);
      node.append(...content);
      return node;
    }
    const offline = location.protocol === "file:";

    const $ = (id) => document.getElementById(id);
    const fmt = (x) => x.toLocaleString("en-US"),
      signed = (x) => (x > 0 ? "+" : "") + fmt(x);
    const percent = (x) => (x > 0 ? "+" : "") + x.toFixed(2) + "%";
    const show = (n, k) =>
      k === "rate" ? percent(n) : k === "gain" ? signed(n) : fmt(n);
    const labels = {
      gain: "Net change",
      rate: "Growth rate",
      pop: "Residents",
    };
    let currentSQL,
      run,
      view = "overview",
      low = false,
      zoom = false,
      seq = 0,
      exportRows;
    const directory = inputs["density-data"];
    const shape = { paths: directory.paths, width: directory.mapWidth };
    const places = directory.rows.map(({ code, canton, municipality }) => ({
      code,
      canton,
      municipality,
    }));
    function options(id, rows, selected) {
      const el = $(id);
      el.replaceChildren();
      for (const row of rows) el.add(new Option(row[1], row[0]));
      if (rows.some((r) => r[0] === selected)) el.value = selected;
    }
    function reset(hash = "") {
      const query = new URLSearchParams(hash);
      view = ["map", "detail"].includes(query.get("page"))
        ? query.get("page")
        : "overview";
      low = query.get("order") === "low";
      zoom = query.get("zoom") === "1";
      $("year").value = query.get("year") || "2026";
      if (!$("year").value) $("year").value = "2026";
      $("metric").value = query.get("metric") || "gain";
      if (!$("metric").value) $("metric").value = "gain";
      const selected = places.find((r) => r.code === query.get("code"));
      $("region").value = selected
        ? selected.canton
        : query.get("region") || "";
      if (!$("region").value) $("region").value = "";
      refresh(query.get("code") || "");
    }
    function choose(code) {
      const area = places.find((x) => x.code === code);
      if (area) $("region").value = area.canton;
      refresh(area?.code || "");
    }
    function refresh(code = $("town").value) {
      draw(code).catch((error) => {
        console.error(error);
        $("status").hidden = false;
        $("status").textContent = "The query failed. Reload the page to retry.";
      });
    }
    async function draw(code) {
      const request = ++seq,
        region = $("region").value,
        year = +$("year").value,
        k = $("metric").value;
      // The canton defines the peers used for ranking.
      const towns = [["", "All municipalities"]];
      for (const place of places) {
        if (region && place.canton !== region) continue;
        towns.push([place.code, place.municipality]);
      }
      options("town", towns, code);
      code = $("town").value;
      const name = code
        ? places.find((r) => r.code === code).municipality
        : region
          ? "Canton of " + region
          : "Luxembourg";
      history.replaceState(
        null,
        "",
        "#" +
          new URLSearchParams({
            page: view,
            year,
            region,
            code,
            metric: k,
            order: low ? "low" : "high",
            zoom: zoom ? 1 : 0,
          }),
      );
      // A cross-canton choice updates the canton and town in the same event.
      // Wait for the final selection before sending any SQL to the worker.
      await Promise.resolve();
      if (request !== seq) return;
      currentSQL = buildQueries(code, year, k, region, low);
      const { rankSQL, trendSQL, leadersSQL, totalsSQL } = currentSQL;
      let results;
      if (run) {
        results = await Promise.all([
          run(rankSQL),
          run(trendSQL),
          run(leadersSQL),
          run(totalsSQL),
        ]);
        if (request !== seq) return;
        const [ranked, trend, winners, totals] = results;
        if (
          !ranked.length ||
          trend.length !== 16 ||
          winners.length !== 12 ||
          totals.length !== 15
        )
          throw Error("Unexpected shape of the population results.");
      }
      if (parent !== window) {
        if (offline)
          parent.postMessage(
            { type: "offline-filters", params: location.hash.slice(1) },
            "*",
          );
        parent.postMessage(
          {
            type: "atlas-queries",
            ...currentSQL,
            active: !!run,
            code,
            year,
            k,
            region,
            low,
          },
          offline ? "*" : location.origin,
        );
      }
      if (!run) return;
      const [ranked, trend, winners, totals] = results;
      $("sql").textContent = Object.values(currentSQL).join(";\n\n") + ";";
      const selection = { code, name, year, region, k };
      const selected = code
        ? ranked.filter((row) => row.code === code)
        : ranked;
      const annual = trend.find((row) => row.yr === year);
      const peers = totals.find((row) => row.yr === year);
      $("report").hidden = false;
      renderHeadlines(selection, annual, peers, ranked);
      renderTitles(selection);
      renderLeaders(winners, k, year);
      renderMap(selection, ranked);
      renderRanking(ranked, code, k);
      renderTrend(trend, year);
      renderTable(selected, trend, year, name);
      $("status").hidden = true;
      $("firstView").hidden = true;
      $("viewOptions").hidden = false;
    }

    function renderLeaders(winners, k, year) {
      $("winners").hidden = false;
      $("winnerTitle").textContent =
        "Canton leaders · " + labels[k] + " · " + year;
      const rows = winners.map((place) => {
        const button = element("button", place.municipality);
        button.dataset.id = place.code;
        return element(
          "tr",
          element("td", place.canton),
          element("td", button),
          element("td", show(place.score, k)),
        );
      });
      $("winnerRows").replaceChildren(...rows);
    }

    function renderHeadlines(
      { code, region, k, name, year },
      annual,
      peers,
      ranked,
    ) {
      const {
        pop,
        prior_pop: prior,
        gain,
        rate,
        share,
        national_rate,
      } = annual;
      const { gained, declined, unchanged, added, lost, net } = peers;
      const rank = ranked.findIndex((place) => place.code === code) + 1;
      function card(title, value, note, tone = "") {
        const number = element("b", value);
        number.className = tone;
        return element("article", title, number, note);
      }
      const color = gain < 0 ? "neg" : "pos";
      $("kpi").replaceChildren(
        card("Residents", fmt(pop), "1 January " + year),
        card("Net change", signed(gain), "Since " + (year - 1), color),
        card("Annual growth", percent(rate), "From " + fmt(prior), color),
        code
          ? card(
              "Canton rank",
              rank + " / " + ranked.length,
              (low ? "Lowest " : "Highest ") + labels[k].toLowerCase(),
            )
          : card(
              "Gained residents",
              gained + " / " + ranked.length,
              "Municipalities",
            ),
      );
      const scope = region ? "Canton of " + region : "Luxembourg";
      const noun = gained === 1 ? "municipality" : "municipalities";
      const national = region
        ? ` ${name} accounts for ${share.toFixed(2)}% of residents nationwide. ` +
          `National growth was ${percent(national_rate)}.`
        : "";
      $("summary").textContent =
        `${scope} · ${gained} ${noun} gained residents, ${declined} lost residents and ` +
        `${unchanged} ${unchanged === 1 ? "was" : "were"} unchanged. ` +
        `Gains of ${fmt(added)} and losses of ${fmt(lost)} give a net change of ` +
        `${signed(net)}.${national}`;
    }

    function renderTitles({ name, year, code, k, region }) {
      $("scope").textContent = name + " · " + year;
      $("panels").className = "grid " + view;
      for (const b of $("tabs").children)
        b.classList.toggle("on", b.value === view);
      $("drill").textContent =
        view === "detail"
          ? "← Back to report"
          : code
            ? "View local history →"
            : "View annual totals →";
      $("direction").textContent =
        k === "gain"
          ? low
            ? "Show gains"
            : "Show losses"
          : low
            ? "Show highest"
            : "Show lowest";
      const rankName =
        k === "gain"
          ? low
            ? "Largest losses"
            : "Largest gains"
          : (low ? "Lowest " : "Highest ") + labels[k].toLowerCase();
      $("rankTitle").textContent = rankName + " · " + (region || "national");
    }

    function mapScale(k) {
      const bins =
        k === "rate"
          ? [-1, 0, 1, 2, 4]
          : k === "gain"
            ? [-20, 0, 50, 100, 300]
            : [2000, 5000, 10000, 20000, 50000];
      const palette =
        k === "pop"
          ? ["#e3eef1", "#c4e5e3", "#80ccc3", "#33a39a", "#087875", "#123f55"]
          : ["#b74929", "#f1a37c", "#e4eee7", "#9edbd0", "#36aa9b", "#006864"];
      function fill(n) {
        return palette[bins.filter((v) => n >= v).length];
      }
      const tick = (n) =>
        k === "pop" ? n / 1000 + "k" : n + (k === "rate" ? "%" : "");

      const legend = palette.map((color, i) => {
        const marker = element("i");
        marker.style.setProperty("--tone", color);
        let label;
        if (i === 0) label = "< " + tick(bins[0]);
        else if (i === bins.length) label = "≥ " + tick(bins.at(-1));
        else label = tick(bins[i - 1]) + " to < " + tick(bins[i]);
        return element("span", marker, label);
      });
      $("legend").replaceChildren(...legend);
      return fill;
    }

    function renderMap({ code, year, k, region }, ranked) {
      const fill = mapScale(k);
      $("maptitle").textContent = labels[k] + " · " + year;
      const dict = new Map();
      for (const place of ranked) dict.set(place.code, place);
      const tip = (r) =>
        r.municipality +
        " · " +
        show(r[k], k) +
        " · " +
        fmt(r.pop) +
        " residents";
      const base = code
        ? tip(dict.get(code))
        : "Select a municipality to update the report.";
      $("hover").textContent = base;
      const map = $("map");
      map.setAttribute("viewBox", "0 0 " + shape.width + " 608");
      const sorted = places
        .slice()
        .sort((a, b) => Number(a.code === code) - Number(b.code === code));

      const regions = sorted.map((place) => {
        const row = dict.get(place.code);
        const label = row ? tip(row) : place.municipality;
        const path = document.createElementNS(map.namespaceURI, "path");
        const title = document.createElementNS(map.namespaceURI, "title");
        title.textContent = label;
        path.append(title);
        path.dataset.id = place.code;
        path.classList.toggle("sel", code === place.code);
        path.setAttribute("d", shape.paths[place.code]);
        path.setAttribute("fill", row ? fill(row[k]) : "#dae3e9");
        path.setAttribute("fill-rule", "evenodd");
        path.setAttribute("tabindex", "0");
        path.setAttribute("role", "button");
        path.setAttribute("aria-label", label);
        return path;
      });
      map.replaceChildren(...regions);
      const bounds = [];
      for (const node of map.children) {
        const key = node.dataset.id,
          r = dict.get(key);
        node.onmouseenter = node.onfocus = () =>
          ($("hover").textContent = r
            ? tip(r)
            : node.getAttribute("aria-label") + " · Switch canton");
        node.onmouseleave = node.onblur = () => ($("hover").textContent = base);
        node.onclick = () => choose(code === key ? "" : key);
        node.onkeydown = (e) => {
          if (["Enter", " "].includes(e.key)) {
            e.preventDefault();
            node.onclick();
          }
        };
        if (zoom && region && r && view !== "detail")
          bounds.push(node.getBBox());
      }
      $("zoom").disabled = !region;
      $("zoom").textContent = zoom && region ? "Full map" : "Fit canton";
      if (bounds.length) {
        // Fit the complete canton with a six-unit margin on every side.
        let left = Infinity,
          topEdge = Infinity,
          right = -Infinity,
          bottom = -Infinity;
        for (const box of bounds) {
          left = Math.min(left, box.x - 6);
          topEdge = Math.min(topEdge, box.y - 6);
          right = Math.max(right, box.x + box.width + 6);
          bottom = Math.max(bottom, box.y + box.height + 6);
        }
        map.setAttribute(
          "viewBox",
          [left, topEdge, right - left, bottom - topEdge].join(" "),
        );
      }
    }

    function renderRanking(ranked, code, k) {
      // Keep the full set for the map and totals. Restrict only the bar chart.
      const leaders = ranked
        .filter((r) => k !== "gain" || (low ? r.gain < 0 : r.gain > 0))
        .slice(0, 10);
      const max = Math.max(1e-8, ...leaders.map((r) => Math.abs(r[k])));
      $("rankingNote").textContent = leaders.length
        ? "Top " +
          leaders.length +
          " · Select a bar to open that municipality. Ties use municipal codes."
        : "No municipalities match this ranking for the selected year.";

      const buttons = leaders.map((place) => {
        const bar = element("i");
        bar.style.setProperty(
          "--width",
          (100 * Math.abs(place[k])) / max + "%",
        );
        bar.classList.toggle("negative", place[k] < 0);
        const button = element(
          "button",
          element("span", place.municipality),
          bar,
          element("b", show(place[k], k)),
        );
        button.dataset.id = place.code;
        button.classList.toggle("chosen", code === place.code);
        return button;
      });
      $("bars").replaceChildren(...buttons);
    }

    function renderTrend(trend, year) {
      let top = 0;
      for (const yearRow of trend) top = Math.max(top, yearRow.pop);
      $("caption").textContent =
        "Choose a year to compare it with the previous January.";

      const historyButtons = trend.map((row) => {
        const bar = element("i");
        bar.style.setProperty("--height", (100 * row.pop) / top + "%");
        const button = element(
          "button",
          bar,
          element("span", "’" + String(row.yr).slice(-2)),
        );
        button.disabled = row.yr === 2011;
        button.dataset.year = row.yr;
        button.title = row.yr + " · " + fmt(row.pop);
        button.classList.toggle("on", row.yr === year);
        return button;
      });
      $("trend").replaceChildren(...historyButtons);
    }

    function renderTable(selected, trend, year, name) {
      const detail = view === "detail";
      $("tableTitle").textContent = detail
        ? "Year-by-year comparison · " + name
        : "Municipalities · " + year;
      $("note").textContent = detail
        ? "Select a year to update the cards. The first comparison uses 2011 as the baseline."
        : "Choose a name to drill through to its full annual history.";
      const headers = [
        detail ? "Year" : "Municipality",
        "Previous",
        "Residents",
        "Change",
        "Growth (%)",
      ];

      $("head").replaceChildren(
        element("tr", ...headers.map((title) => element("th", title))),
      );
      const list = detail ? trend.slice(1).reverse() : selected;
      const records = list.map((row) => {
        const button = element("button", detail ? row.yr : row.municipality);
        if (detail) button.dataset.year = row.yr;
        else button.dataset.open = row.code;
        const fields = [
          button,
          fmt(row.prior_pop),
          fmt(row.pop),
          signed(row.gain),
          percent(row.rate),
        ];
        const line = element(
          "tr",
          ...fields.map((value) => element("td", value)),
        );
        line.classList.toggle("chosen", row.yr === year);
        return line;
      });
      $("rows").replaceChildren(...records);
      exportRows = [["Municipality or scope", "Year"].concat(headers.slice(1))];
      for (const row of list) {
        exportRows.push([
          row.municipality || name,
          row.yr || year,
          row.prior_pop,
          row.pop,
          row.gain,
          row.rate.toFixed(4),
        ]);
      }
    }

    $("winners").ontoggle = () => {
      if (run && $("winners").open && parent !== window)
        parent.postMessage({ type: "atlas-leaders" }, location.origin);
    };
    $("winnerLink").onclick = () => {
      $("winners").open = true;
      $("winners").scrollIntoView({ block: "start" });
      $("winnerTitle").focus({ preventScroll: true });
    };
    $("tabs").onclick = (e) => {
      if (e.target.value) {
        view = e.target.value;
        refresh();
      }
    };
    $("drill").onclick = () => {
      view = view === "detail" ? "overview" : "detail";
      refresh();
    };
    $("year").onchange = $("metric").onchange = () => refresh();
    $("region").onchange = () => refresh("");
    $("town").onchange = () => choose($("town").value);
    $("direction").onclick = () => {
      low = !low;
      refresh();
    };
    $("zoom").onclick = () => {
      zoom = !zoom;
      refresh();
    };
    $("reset").onclick = () => reset();
    document.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.year) {
        $("year").value = b.dataset.year;
        refresh();
      }
      if (b.dataset.id) {
        choose(b.dataset.id);
        if (b.closest("#winners")) $("scope").scrollIntoView();
      }
      if (b.dataset.open) {
        view = "detail";
        choose(b.dataset.open);
        window.scrollTo(0, 0);
      }
    });

    const mb = (n) => (n / 1e6).toFixed(2) + " MB";
    function update({ phase, done, size, seconds }) {
      $("meter").hidden = false;
      const bar = $("progress");
      if (size) {
        bar.max = size;
        bar.value = done;
        phase +=
          " · " +
          mb(done) +
          " / " +
          mb(size) +
          " · " +
          Math.floor((100 * done) / size) +
          "%";
        if (seconds) phase += " · about " + seconds + " s left to transfer";
      } else bar.removeAttribute("value");
      $("message").textContent = phase;
    }

    const button = $("activate");
    if (offline || typeof DecompressionStream !== "function") {
      button.hidden = true;
      $("costNote").hidden = true;
      $("hint").textContent = offline
        ? "Open this page over HTTP or HTTPS to run SQL."
        : "Running SQL requires a browser that can decompress gzip streams.";
    }

    // The parent and the report button share one in-flight activation.
    let activation;
    async function activate() {
      if (button.hidden) throw Error($("hint").textContent);
      button.disabled = true;
      button.textContent = "Starting SQL…";
      let db;
      try {
        update({ phase: "Loading the SQL client" });
        const { connect } = await import("./sql.mjs");
        db = await connect(update);
        run = db.reportQuery;
        await window.checkDensitySQL(run);
        await draw($("town").value);
        $("activeMode").textContent = "DuckDB SQL active";
        $("hint").textContent = "The report uses local Parquet files.";
        $("costNote").hidden = true;
        $("winnerLink").hidden = false;
        $("message").textContent = "";
        button.hidden = true;
        return run;
      } catch (error) {
        db?.close();
        $("density-comparison").hidden = true;
        $("report").hidden = true;
        run = null;
        activation = null;
        button.disabled = false;
        button.textContent = "Retry SQL";
        $("message").textContent =
          "SQL could not start. The saved result is still available.";
        throw error;
      } finally {
        $("meter").hidden = true;
      }
    }
    window.activateSQL = () => (activation ??= activate());
    $("activate").onclick = () => window.activateSQL().catch(console.warn);

    // The parent supplies a fixed key. It never supplies executable SQL.
    window.runDemoPair = async (key) => {
      const pairs = window.demoQueries.bi;
      if (typeof key !== "string" || !Object.hasOwn(pairs, key))
        throw Error("Unknown example.");
      if (!run) throw Error("Load DuckDB first.");
      return run(pairs[key]);
    };
    window.runLesson = async (key) => {
      if (!run) throw Error("Load DuckDB first.");
      if (typeof key !== "string" || !Object.hasOwn(currentSQL, key))
        throw Error("Unknown query.");
      return run(currentSQL[key]);
    };

    places.sort((a, b) => a.municipality.localeCompare(b.municipality));
    if (places.length !== 100 || places.some((r) => !shape.paths[r.code]))
      throw Error("Map and directory differ");
    options(
      "year",
      Array.from({ length: 15 }, (_, i) => [String(2026 - i), 2026 - i]),
    );
    const names = new Set(places.map((place) => place.canton));
    const choices = [["", "All cantons"]];
    for (const canton of Array.from(names).sort())
      choices.push([canton, canton]);
    options("region", choices);
    window.onhashchange = () => reset(location.hash.slice(1));
    window.onhashchange();
  }
  await initialisePopulationMap();
}
