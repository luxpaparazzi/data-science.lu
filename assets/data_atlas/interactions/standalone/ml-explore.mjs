// Only choose known model columns and years. No visitor-supplied SQL.
export function queries(key, period, cutoff) {
  const models = [
    "average",
    "previous",
    "linear",
    "tree",
    "forest",
    "ridge",
    "knn",
  ];
  if (
    !models.includes(key) ||
    !["test", "2024", "2025", "2026"].includes(period) ||
    !Number.isFinite(cutoff) ||
    cutoff < 0 ||
    cutoff > 1
  )
    throw Error("Invalid choice");
  const year = period === "test" ? 2026 : Number(period);
  const scope =
    period === "test" ? "year BETWEEN 2024 AND 2026" : "year = " + year;
  return {
    scoreSQL: `-- One row per method. Score only the years shown.
SELECT method, avg(abs(observed - estimate)) AS mae,
       count(*)::INTEGER AS n
FROM (UNPIVOT backtest ON ${models.map((m) => '"' + m + '"').join(", ")}
      INTO NAME method VALUE estimate)
WHERE ${scope}
GROUP BY method ORDER BY mae, method`,
    errorSQL: `-- Isolate this model's residual before joining the place names.
WITH errors AS (
  SELECT code, observed, "${key}" AS predicted,
         observed - "${key}" AS residual
  FROM backtest
  WHERE year = ${year}
)
SELECT e.code, p.municipality, e.observed, e.predicted, e.residual
FROM errors e JOIN places p USING (code)
ORDER BY abs(e.residual) DESC, e.code`,
    classSQL: `-- Keep all 300 test cases when moving the threshold.
WITH decisions AS (
  SELECT observed < 0 AS declined,
         declineProbability >= ${cutoff.toFixed(2)} AS flag
  FROM backtest WHERE year BETWEEN 2024 AND 2026
), counts AS (
  SELECT count(*) FILTER (WHERE flag AND declined)::INTEGER AS tp,
         count(*) FILTER (WHERE flag AND NOT declined)::INTEGER AS fp,
         count(*) FILTER (WHERE NOT flag AND NOT declined)::INTEGER AS tn,
         count(*) FILTER (WHERE NOT flag AND declined)::INTEGER AS fn
  FROM decisions
)
SELECT tp, fp, tn, fn, tp + fp AS alerts, tp + fn AS declines,
       100.0 * tp / nullif(tp + fp, 0) AS precision,
       100.0 * tp / nullif(tp + fn, 0) AS recall,
       100.0 * (tp + tn) / (tp + fp + tn + fn) AS accuracy
FROM counts`,
    profileSQL: `-- Summarise the labels fitted in the Python notebook.
SELECT cluster AS label, count(*)::INTEGER AS count,
       avg(mean) AS mean, avg(volatility) AS volatility,
       avg(momentum) AS momentum
FROM places GROUP BY cluster ORDER BY cluster`,
  };
}

// Only the DuckDB report includes this adapter. The report controller draws
// the same charts from these rows as it draws from the other published methods.

export async function mount(inputs, readResults) {
  let run, statements;

  async function sqlResults(model, period, cutoff) {
    statements = queries(model, period, cutoff);
    if (!run) {
      publishQueries();
      return null;
    }

    // The connection reuses identical SQL. A new cutoff changes only classSQL.
    const { scoreSQL, errorSQL, classSQL, profileSQL } = statements;
    const [scores, ranked, [alerts], clusters] = await Promise.all([
      run(scoreSQL),
      run(errorSQL),
      run(classSQL),
      run(profileSQL),
    ]);
    if (
      scores.length !== 7 ||
      ranked.length !== 100 ||
      !alerts ||
      clusters.length !== 3
    )
      throw Error("Unexpected shape of the model results.");
    publishQueries();
    return { scores, ranked, alerts, clusters };
  }

  function publishQueries() {
    if (parent !== window)
      parent.postMessage(
        { type: "ds-queries", active: !!run, statements },
        location.protocol === "file:" ? "*" : location.origin,
      );
  }

  // The parent supplies a fixed key. It never supplies executable SQL.
  function attachSQL() {
    const button = el("activate");
    // The linked map can restore the model before SQL is loaded.
    for (const m of summary.models) {
      const option = node("button", m.label);
      option.dataset.key = m.key;
      el("scores").append(option);
    }
    if (
      location.protocol === "file:" ||
      typeof DecompressionStream !== "function"
    ) {
      button.hidden = true;
      el("message").textContent =
        location.protocol === "file:"
          ? "Open this page over HTTP or HTTPS to run SQL."
          : "Running SQL requires a browser that can decompress gzip streams.";
    }
    let activation;
    async function activate() {
      if (button.hidden) throw Error(el("message").textContent);
      button.disabled = true;
      button.textContent = "Starting SQL…";
      let db;
      try {
        const { connect } = await import("./sql.mjs");
        db = await connect((info) => {
          el("message").textContent =
            info.phase +
            (info.size
              ? " · " + Math.round((100 * info.done) / info.size) + "%"
              : "");
        }, true);
        await window.checkDensitySQL(db.query);
        const rows =
          await db.query(`SELECT code, municipality, population, gain, observed,
       predicted, residual, cluster, pc1, pc2, mean, volatility, momentum,
       outlier, declineProbability, nextAverage
FROM places`);
        if (rows.length !== 100) throw Error("Unexpected municipality count.");
        places = rows.slice();
        places.sort((a, b) => a.municipality.localeCompare(b.municipality));
        byCode = new Map(places.map((p) => [p.code, p]));
        prepareReport();
        run = db.reportQuery;
        await draw();
        el("message").textContent =
          "DuckDB SQL active · Scoring saved forecasts from Parquet.";
        button.hidden = true;
        el("firstView").hidden = true;
        el("ready").hidden = false;
        return run;
      } catch (error) {
        db?.close();
        run = null;
        activation = null;
        button.disabled = false;
        button.textContent = "Retry SQL";
        el("message").textContent =
          "SQL could not start. The saved result is still available.";
        throw error;
      }
    }
    window.activateSQL = () => (activation ??= activate());
    el("activate").onclick = () => window.activateSQL().catch(console.warn);
    window.runDemoPair = async (key) => {
      const pairs = window.demoQueries.ds;
      if (typeof key !== "string" || !Object.hasOwn(pairs, key))
        throw Error("Unknown example.");
      if (!run) throw Error("Load DuckDB first.");
      return run(pairs[key]);
    };
    window.runLesson = async (key) => {
      if (!run) throw Error("Load DuckDB first.");
      if (typeof key !== "string" || !Object.hasOwn(statements, key))
        throw Error("Unknown query.");
      return run(statements[key]);
    };
  }

  // Fit once, then compare the same predictions in all five delivery formats.
  const el = (id) => document.getElementById(id);
  const read = (id) => inputs[id];
  const summary = read("summary");
  const shapes = read("geometry");
  const method = el("lab").dataset.mode;
  let published = method === "present" ? read("published") : null;
  const params = new URLSearchParams(location.hash.slice(1));
  let places,
    cases,
    byCode,
    ticket = 0;
  let topic = ["forecast", "size", "groups", "risk"].includes(
    params.get("topic"),
  )
    ? params.get("topic")
    : "forecast";
  let model = summary.models.some((m) => m.key === params.get("model"))
    ? params.get("model")
    : "average";
  const signed = (v, n = 2) => (v > 0 ? "+" : "") + v.toFixed(n);
  const pct = (v) => signed(v) + "%";
  const pp = (v) => signed(v) + " pp";
  const tones = ["#177a73", "#97511c", "#495896"];
  const color = (row) =>
    tones[summary.clusters.findIndex((c) => c.label === row.cluster)];

  // The template owns the layout. JS supplies changing values only.
  function node(tag, ...content) {
    const element = document.createElement(tag);
    element.append(...content);
    return element;
  }
  function drawGraphic(tag, attributes, text) {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes))
      shape.setAttribute(name, value);
    if (text !== undefined) shape.textContent = text;
    return shape;
  }
  function dot(row) {
    const marker = node("span");
    marker.className = "dot";
    marker.style.setProperty("--color", color(row));
    return marker;
  }
  function cell(label, value) {
    return node("div", label, node("b", value));
  }
  function tableRow(...values) {
    return node("tr", ...values.map((value) => node("td", value)));
  }
  function bar(label, value, width, negative = false) {
    const track = node("i");
    track.style.setProperty("--width", width + "%");
    track.classList.toggle("negative", negative);
    return node("button", node("span", label), track, node("b", value));
  }

  const atlasLinks = {
    forecast: ["model_evaluation", "Model evaluation metrics"],
    groups: ["clustering", "Cluster analysis"],
    size: ["covariance_correlation", "Correlation and covariance"],
    risk: ["classification_thresholds_roc", "Classification thresholds"],
  };

  function chart(x, y, xLabel, yLabel, selected, groups = false) {
    const values = (f) => places.map(f);
    const x0 = Math.min(...values(x), 0),
      x1 = Math.max(...values(x));
    const y0 = Math.min(...values(y), 0),
      y1 = Math.max(...values(y));
    const X = (v) => 60 + (440 * (v - x0)) / (x1 - x0);
    const Y = (v) => 218 - (183 * (v - y0)) / (y1 - y0);
    const label = (v) =>
      Math.abs(v) > 999 ? (v / 1000).toFixed(0) + "k" : v.toFixed(1);

    const plot =
      el("scatterTemplate").content.firstElementChild.cloneNode(true);
    plot.setAttribute(
      "aria-label",
      yLabel +
        " by " +
        xLabel +
        ", " +
        selected.municipality +
        " highlighted in gold",
    );
    plot.querySelector(".y-axis").textContent = yLabel;
    plot.querySelector(".x-axis").textContent = xLabel;
    for (let i = 0; i < 5; i++) {
      const a = x0 + (i * (x1 - x0)) / 4,
        b = y0 + (i * (y1 - y0)) / 4;
      plot.append(
        drawGraphic("path", {
          d: `M60 ${Y(b)} H500 M${X(a)} 35 V218`,
          class: "gridline",
        }),
        drawGraphic(
          "text",
          { x: 52, y: Y(b) + 4, "text-anchor": "end" },
          label(b),
        ),
        drawGraphic(
          "text",
          { x: X(a), y: 237, "text-anchor": "middle" },
          label(a),
        ),
      );
    }
    plot.append(
      drawGraphic("path", { d: "M60 " + Y(0) + " H500", class: "zero" }),
    );
    for (const place of [...places.filter((p) => p !== selected), selected]) {
      const point = drawGraphic("circle", {
        "data-code": place.code,
        cx: X(x(place)),
        cy: Y(y(place)),
        r: place === selected ? 6 : 4.2,
        class: place === selected ? "chosen" : "point",
      });
      if (groups && place !== selected)
        point.style.setProperty("--color", color(place));
      const label =
        place.municipality +
        " · " +
        x(place).toLocaleString("en-GB") +
        " / " +
        y(place).toLocaleString("en-GB");
      point.append(drawGraphic("title", {}, label));
      plot.append(point);
    }
    return plot;
  }
  function list(rows, value, format) {
    const max = Math.max(...rows.map((p) => Math.abs(value(p))), 0.0001);
    return rows.map((p) => {
      const width = (100 * Math.abs(value(p))) / max;
      const button = bar(
        byCode.get(p.code).municipality,
        format(value(p)),
        width,
        value(p) < 0,
      );
      button.className = "item";
      button.dataset.code = p.code;
      return button;
    });
  }

  function forecast(p, scores, ranked, year) {
    if (!published && method !== "sql") scores.sort((a, b) => a.mae - b.mae);
    const label = (k) => summary.models.find((m) => m.key === k).label;
    el("sample").textContent = scores[0].n + " forecasts · MAE";
    const ranking = scores.map((result) => {
      const button = bar(
        label(result.method),
        result.mae.toFixed(3),
        (100 * result.mae) / scores.at(-1).mae,
      );
      button.className = "score";
      button.dataset.key = result.method;
      button.setAttribute("aria-pressed", String(model === result.method));
      return button;
    });
    el("scores").replaceChildren(...ranking);
    el("reading").textContent =
      label(scores[0].method) +
      " had the lowest error here. " +
      (el("period").value === "test"
        ? "Linear regression led on validation in 2022–23. The order changed on the test years."
        : "Compare all three years before interpreting this ranking.");
    const r = ranked.find((r) => r.code === p.code);
    el("focus").textContent = `${p.municipality} · ${year} · ${label(model)}`;
    el("errors").replaceChildren(
      cell("Forecast", pct(r.predicted)),
      cell("Observed", pct(r.observed)),
      cell("Error", pp(r.residual)),
    );
    el("residual").textContent =
      "Observed growth was " +
      (r.magnitude ?? Math.abs(r.residual)).toFixed(2) +
      " percentage points " +
      (r.direction ?? (r.residual >= 0 ? "above" : "below")) +
      " the forecast. Errors use unrounded rates.";
    el("largest").textContent = "Largest absolute errors · " + year;
    el("misses").replaceChildren(
      ...list(ranked.slice(0, 5), (r) => r.residual, pp),
    );
    const segment = summary.sizeErrors.models.find((m) => m.key === model);
    el("segmentation").textContent =
      `Across 2024–26, ${label(model)} had a mean absolute error of ` +
      `${segment.small.toFixed(3)} percentage points in the 50 municipalities with at ` +
      `most ${summary.sizeErrors.median.toLocaleString("en-GB")} residents in 2023, ` +
      `compared with ${segment.large.toFixed(3)} in the larger 50. ` +
      `Each group contributes 150 forecasts. ` +
      `A change of ten people moves a small place’s rate more.`;
    el("projectionText").textContent =
      `For ${p.municipality}, averaging the 2024–26 rates gives ${pct(p.nextAverage)}. ` +
      `This is an illustration, not an official forecast. ` +
      `In the 300 historical tests, 90% of absolute errors for this rule were at most ` +
      `${summary.errorP90.toFixed(2)} percentage points. ` +
      `That figure describes past errors across all places.`;
  }
  function risk(p, c, limit) {
    const { tp, fp, tn, fn } = c;
    const metric = (key, part, total) => {
      const value = key in c ? c[key] : total ? (100 * part) / total : null;
      return value == null ? "—" : value.toFixed(1) + "%";
    };
    const flagged = published ? c.flags[p.code] : p.declineProbability >= limit;
    const nAlerts = c.alerts ?? tp + fp;
    const declines = c.declines ?? tp + fn;
    el("cut").textContent = Math.round(limit * 100) + "%";
    for (const [id, value] of Object.entries({ tp, fp, tn, fn }))
      el(id).textContent = value;
    el("metrics").replaceChildren(
      cell("Precision", metric("precision", tp, nAlerts)),
      cell("Recall", metric("recall", tp, declines)),
      cell("Accuracy", metric("accuracy", tp + tn, tp + tn + fp + fn)),
    );
    el("auc").textContent =
      `The area under the ROC curve is ${summary.classification.auc.toFixed(3)}. ` +
      `The model barely ranks declines above non-declines more often than chance (0.500). ` +
      `Treat the warnings with caution.`;
    el("quality").textContent =
      `${tp} of ${declines} declines detected, ${fp} false alarms. ` +
      `${nAlerts ? "" : "No alerts means precision is undefined. "}Always predicting ` +
      `“no decline” already scores ${summary.classification.baseline.toFixed(1)}% ` +
      `accuracy. ` +
      `The initial 15% threshold limited alerts to at most 10% of validation cases. ` +
      `Moving it here is a sensitivity check on the test set.`;
    el("flag").textContent =
      `${p.municipality} · 2026. ` +
      `A predicted decline probability of ${(published ? published.places[p.code].risk : p.declineProbability * 100).toFixed(2)}% ` +
      `${flagged ? "triggers an alert" : "stays below the threshold"}` +
      `. ` +
      `Actual growth was ${pct(p.observed)}.`;
  }
  function groups(p, clusters) {
    el("profile").replaceChildren(
      node("b", p.municipality),
      node("br"),
      "Mean " + pct(p.mean) + " per year",
      node("br"),
      "SD " + p.volatility.toFixed(2) + " pp",
      node("br"),
      "Shift " + pp(p.momentum),
    );
    el("groupsTable").replaceChildren(
      ...clusters.map((group) =>
        tableRow(
          node("span", dot({ cluster: group.label }), group.label),
          group.count,
          pct(group.mean),
          group.volatility.toFixed(2),
          signed(group.momentum),
        ),
      ),
    );
    const selected = el("map").querySelector('[data-code="' + p.code + '"]');
    for (const path of el("map").querySelectorAll("path")) {
      path.classList.toggle("chosen", path === selected);
    }
    selected.parentNode.append(selected);
    el("pca").replaceChildren(
      chart(
        (p) => p.pc1,
        (p) => p.pc2,
        "Principal component 1",
        "Principal component 2",
        p,
        true,
      ),
    );
    const alt = summary.clusteringComparison;
    el("variance").textContent =
      `The first two principal components preserve ` +
      `${(published ? published.variance : summary.variance[0] + summary.variance[1]).toFixed(1)}% of the variation in ` +
      `the three standardised features. ` +
      `The gold point marks ${p.municipality}. ` +
      `The silhouette score is ${summary.silhouette.toFixed(3)} for three groups ` +
      `versus ${summary.silhouettes["2"].toFixed(3)} for two. ` +
      `Three gives a more detailed description, with some overlap.`;
    el("clusterComparison").textContent =
      `The grouping depends on the method. ` +
      `Ward’s three groups only partly agree with K-means (adjusted Rand index ` +
      `${alt.wardARI.toFixed(2)}, where 1 is exact agreement). ` +
      `DBSCAN found ${alt.dbscanGroups} dense group and left ${alt.dbscanNoise} places ` +
      `unassigned at the notebook settings.`;
  }
  function size(p) {
    const gain = el("axis").value === "gain";
    el("scatter").replaceChildren(
      chart(
        (p) =>
          published ? published.places[p.code].prior : p.population - p.gain,
        (p) => (gain ? p.gain : p.observed),
        "Residents in 2025",
        gain ? "Change in residents" : "Annual growth (%)",
        p,
      ),
    );
    const corr = summary.correlations;
    el("corr").textContent =
      `Pearson’s r is ${corr.gain.toFixed(3)} for the gain in residents and ` +
      `${corr.growth.toFixed(3)} for the percentage rate. ` +
      `Large places tend to add more people. ` +
      `Their starting size tells us little about the rate. ` +
      `Without Luxembourg City, the two correlations are ` +
      `${corr.gainWithoutLargest.toFixed(3)} and ` +
      `${corr.growthWithoutLargest.toFixed(3)}. ` +
      `The same distinction holds.`;
    el("local").textContent =
      `Gold point · ${p.municipality} started with ` +
      `${(published ? published.places[p.code].prior : p.population - p.gain).toLocaleString("en-GB")} residents and changed by ` +
      `${signed(p.gain, 0)} (${pct(p.observed)}).`;
    const fences = summary.outliers;
    el("fences").textContent =
      `${fences.count} growth rates fall outside ${pct(fences.lower)} to ${pct(fences.upper)}. ` +
      `These boundaries extend 1.5 interquartile ranges below the first quartile and above the third.`;
    el("outliers").replaceChildren(
      ...list(
        published
          ? published.outliers.map((code) => byCode.get(code))
          : places.filter((p) => p.outlier),
        (r) => r.observed,
        pct,
      ),
    );
  }
  function reportError(e) {
    el("status").hidden = false;
    el("status").textContent = e.message;
    console.error(e);
  }
  async function draw() {
    const mine = ++ticket;
    const p = byCode.get(el("place").value);
    const period = el("period").value,
      year = period === "test" ? 2026 : Number(period);
    const cutoff = Number(el("cutoff").value) / 100;
    const filters = new URLSearchParams({
      place: p.code,
      period,
      model,
      topic,
      axis: el("axis").value,
      cutoff: el("cutoff").value,
    });
    history.replaceState(null, "", "#" + filters);
    if (parent !== window)
      parent.postMessage(
        { type: "ds-settings", settings: Object.fromEntries(filters) },
        location.protocol === "file:" ? "*" : location.origin,
      );
    let results;
    if (method === "sql") {
      results = await sqlResults(model, period, cutoff);
      if (mine !== ticket || !results) return;
    }
    el("cluster").replaceChildren(dot(p), p.cluster);
    const picker = document.getElementById("analysisChoice");
    if (picker) {
      picker.value = topic;
      picker.onchange = () =>
        document
          .querySelector('.sections button[value="' + picker.value + '"]')
          .click();
    }
    for (const btn of document.querySelectorAll(".sections button")) {
      btn.setAttribute("aria-pressed", String(btn.value === topic));
      el(btn.value).hidden = btn.value !== topic;
    }
    const link = atlasLinks[topic];
    el("atlas").href = ["www.data-science.lu", "data-science.lu"].includes(
      location.hostname,
    )
      ? "https://www.data-science.lu/data-atlas/" + link[0] + "/"
      : "../../index.html#" + link[0];
    el("atlas").textContent = "Atlas · " + link[1] + " ↗";
    if (published) {
      // All choices were evaluated by Python before this document was published.
      results = {
        scores: published.scores[period],
        ranked: published.errors[year][model],
        alerts: published.alerts[el("cutoff").value],
        clusters: published.groups,
      };
    }
    if (method === "js" || method === "parquet") {
      results = {
        scores: summary.models.map((m) => ({
          method: m.key,
          mae: score(cases, m.key, period),
          n: period === "test" ? 300 : 100,
        })),
        ranked: residuals(cases, model, year),
        alerts: classify(cases, cutoff),
        clusters: profiles(places),
      };
    }
    forecast(p, results.scores, results.ranked, year);
    risk(p, results.alerts, cutoff);
    groups(p, results.clusters);
    size(p);
  }

  async function start() {
    if (method === "sql") {
      places = read("directory");
      attachSQL();
    } else {
      [places, cases] = await readResults();
      for (const r of cases) r.year = Number(r.year);
      if (places.length !== 100 || cases.length !== 500)
        throw Error("Unexpected prediction file. Rebuild the DS publication.");
    }
    places.sort((a, b) => a.municipality.localeCompare(b.municipality));
    if (parent !== window && ["js", "parquet"].includes(method))
      parent.postMessage(
        { type: "editor-data", format: method, inputs: { places, cases } },
        location.protocol === "file:" ? "*" : location.origin,
      );
    byCode = new Map(places.map((p) => [p.code, p]));
    for (const p of places) el("place").add(new Option(p.municipality, p.code));
    el("place").value = byCode.has(params.get("place"))
      ? params.get("place")
      : "0302";
    for (const key of ["period", "axis"])
      if ([...el(key).options].some((o) => o.value === params.get(key)))
        el(key).value = params.get(key);
    el("cutoff").value = params.get("cutoff") || "15";
    el("method").textContent = {
      js: "JS · JSON",
      parquet: "Parquet · Hyparquet",
      sql: "DuckDB-Wasm",
      present: "Quarto · Python",
    }[method];

    if (method !== "sql") prepareReport();

    for (const id of ["period", "axis", "place", "cutoff"])
      el(id).oninput = () => draw().catch(reportError);
    document.addEventListener("click", (e) => {
      const item = e.target.closest("[data-code],[data-key],.sections button");
      if (!item) return;
      if (item.dataset.code) {
        el("place").value = item.dataset.code;
        if (item.closest("#all")) el("place").scrollIntoView();
      } else if (item.dataset.key) model = item.dataset.key;
      else topic = item.value;
      draw().catch(reportError);
    });
    await draw();
    el("status").hidden = true;
    el("ready").hidden = method === "sql";
  }

  function prepareReport() {
    const localRows = places.map((place) => {
      const button = node("button", place.municipality);
      button.dataset.code = place.code;
      return tableRow(
        button,
        pct(place.observed),
        pct(place.predicted),
        signed(place.residual),
        place.cluster,
      );
    });
    el("all").replaceChildren(...localRows);
    el("legend").replaceChildren(
      ...summary.clusters.map((group) =>
        node(
          "p",
          dot({ cluster: group.label }),
          group.label + " · " + group.count,
        ),
      ),
    );
    const map = el("profileMap");
    map.replaceChildren();
    map.setAttribute("viewBox", "0 0 " + shapes.width + " 609");
    for (const place of places) {
      const region = drawGraphic("path", {
        "data-code": place.code,
        d: shapes.paths[place.code],
        fill: color(place),
      });
      region.append(
        drawGraphic("title", {}, place.municipality + " · " + place.cluster),
      );
      map.append(region);
    }
    el("sensitivity").replaceChildren(
      ...summary.sensitivity.map((row) => {
        const title = [row.method, row.metric, row.result].join(" · ");
        return node("p", node("b", title), node("br"), row.note);
      }),
    );
    const history = summary.models.map((method) => {
      const errors = [
        method.validation,
        method.test,
        ...Object.values(method.byYear),
      ];
      return tableRow(method.label, ...errors.map((value) => value.toFixed(3)));
    });
    el("history").replaceChildren(...history);
  }
  if (published) {
    const saved = published;
    window.applyCalculation = async (value) => {
      const before = published;
      try {
        published = value ?? saved;
        await draw();
      } catch (e) {
        published = before;
        await draw();
        throw e;
      }
    };
  }
  await start();
}
