const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

export function installBenchmarks(section, policy) {
  section.querySelectorAll("details.atlasBenchmark").forEach((details) => {
    if (details.dataset.benchmarkInstalled) return;
    details.dataset.benchmarkInstalled = "true";
    const viewer = details.dataset.viewer;
    if (!viewer) throw new Error("Missing Atlas panel URL");
    const size = policy?.panel_mb?.[new URL(viewer, location.origin).pathname.split("/").pop()];
    const load = () => {
      if (details.querySelector("iframe")) return;
      const viewer = details.dataset.viewer;
      if (!viewer) throw new Error("Missing Atlas panel URL");
      const url = new URL(viewer, location.origin);
      if (url.origin !== location.origin) throw new Error(`Invalid Atlas panel origin: ${url.origin}`);
      url.searchParams.set("embed", "atlas");
      const frame = document.createElement("iframe");
      frame.title = details.querySelector("summary")?.textContent || "Interactive benchmark";
      frame.loading = "eager";
      frame.allowFullscreen = true;
      frame.src = url.href;
      details.append(frame);
      frame.addEventListener("load", () => {
        try {
          const doc = frame.contentDocument;
          if (!doc?.body) return;
          const fit = () => {
            if (details.open && frame.clientWidth && doc.body.offsetHeight) {
              const height = Math.ceil(doc.body.getBoundingClientRect().height) + 3;
              if (Math.abs(frame.offsetHeight - height) > 1) frame.style.height = `${height}px`;
            }
          };
          const observer = new ResizeObserver(fit);
          observer.observe(doc.body);
          fit();
        } catch (error) {
          console.warn("Could not fit benchmark frame", error);
        }
      });
    };
    if (size !== undefined && size >= policy.threshold_mb) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `Load full demo (${size} MB)`;
      button.addEventListener("click", () => {
        load();
        button.remove();
      });
      details.append(button);
    } else {
      details.addEventListener("toggle", () => { if (details.open) load(); });
    }
  });
}

function sampleLink(path, label, download = false, allowDemo = false) {
  const raw = String(path ?? "");
  const sample = /^\/?sample_data\//.test(raw);
  const demo = allowDemo && /^\/?Demo-Luxembourg-Population\//.test(raw);
  const value = raw.replace(sample ? /^\/?sample_data\// : /^\/?Demo-Luxembourg-Population\//, "");
  if ((!sample && !demo) ||
      !/^[A-Za-z0-9._~/-]+$/.test(value) ||
      value.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error(`Invalid catalogue sample path: ${String(path)}`);
  }
  const root = sample ? "/sample_data/" : "/assets/data_atlas/Demo-Luxembourg-Population/";
  return `<a href="${root}${esc(value)}"${download ? " download" : ' target="_blank" rel="noopener noreferrer"'}>${esc(label)}</a>`;
}

function table(columns, rows, label, pairs = false) {
  return `<table class="atlas-benchmark-table" aria-label="${esc(label)}"><thead><tr>${columns.map((column) =>
    `<th scope="col">${esc(column)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) =>
    `<tr><th scope="row">${esc(row[0])}</th>${row.slice(1).map((cell, index) => {
      const values = String(cell).split(" / ");
      const contents = pairs && values.length === 2 ? `${esc(values[0])} / <b>${esc(values[1])}</b>` : esc(cell);
      return `<td data-label="${esc(columns[index + 1])}"><span>${contents}</span></td>`;
    }).join("")}</tr>`).join("")}</tbody></table>`;
}

// topicLink returns trusted link markup for a catalogue ID and a plain-text label.
export function benchmarkMarkup(topic, topicLink) {
  const sections = [];
  const related = topic.benchmark_link;
  if (related) {
    sections.push(`<div class="atlas-benchmark-related">${topicLink(related.target, related.label)} · <details class="atlasBenchmark" data-viewer="/${related.viewer}"><summary>Interactive benchmark — Three million simulated visits</summary></details></div>`);
  }
  const b = topic.benchmark;
  if (b) {
    const links = [
      sampleLink(b.viewer, "Open interactive results"),
      sampleLink(b.browser_file, "Browser CSV", true),
      sampleLink(b.server_file, "Query CSV", true),
    ].join("");
    sections.push(`<section class="atlas-benchmark"><p>${esc(b.intro)}</p>` +
      `<div class="atlas-benchmark-links">${links}</div>` +
      `<h3>Browser · median milliseconds</h3><p>Without result cache / <b>with result cache</b></p>` +
      table(b.columns, b.browser_rows, "Browser time without and with result cache, in milliseconds", true) +
      `<p class="atlas-benchmark-note">${esc(b.browser_note)}</p>` +
      `<h3>Query and JSON encoding · median milliseconds</h3><p>Without result cache</p>` +
      table(b.columns, b.query_rows, "Server query time without result cache, in milliseconds") +
      `<p class="atlas-benchmark-note">${esc(b.query_note)}</p><aside>${esc(b.takeaway)}</aside>` +
      `<details><summary>Test method, cache and limitations</summary>` +
      `<p>${esc(b.rows)} rows · ${esc(b.runs)} rounds</p>` +
      [b.method, b.cache, b.version, b.limits].map((text) => `<p>${esc(text)}</p>`).join("") +
      `</details><details class="atlasBenchmark" id="clinic-performance" data-viewer="/${b.viewer}"><summary>Interactive benchmark — Three million simulated visits</summary></details></section>`);
  }
  return sections.join("");
}
