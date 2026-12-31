// The module is inert until the host requests a named unit.
const base = new URL("./", import.meta.url);
async function load(path) {
  const response = await fetch(new URL(path, base));
  if (!response.ok) throw Error(path + " returned " + response.status);
  if (path.endsWith(".parquet")) return response.arrayBuffer();
  return path.endsWith(".json") ? response.json() : response.text();
}
export async function prepare(id) {
  const units = await load("units.json");
  if (!Object.hasOwn(units, id)) throw RangeError("Unknown standalone unit");
  const spec = units[id];
  const entries = await Promise.all(
    Object.entries(spec.inputs).map(async ([name, path]) => [
      name,
      await load(path),
    ]),
  );
  const inputs = Object.fromEntries(entries);
  const [markup, css] = await Promise.all([
    load(spec.markup),
    spec.style ? load(spec.style) : "",
  ]);
  if (spec.decoder) {
    await import(new URL("../../" + spec.decoder, base));
    for (const name of ["places", "backtest", "snapshot"])
      if (inputs[name])
        inputs[name] = await window.readRows({ file: inputs[name] });
  }
  if (spec.map) {
    const { viewCSS, viewHTML, frameCSS, facts } = inputs;
    Object.assign(inputs["density-data"], {
      viewCSS,
      viewHTML,
      frameCSS,
      parquet: facts,
    });
  }
  return { id, spec, inputs, markup, css };
}
// For use in a dedicated document. The application owns the URL hash and document events.
export async function startPage(id) {
  const { spec, inputs, markup, css } = await prepare(id);
  const original = new URL("../../" + spec.owner, base);
  document.title = spec.title;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  const view = document.createElement("template");
  view.innerHTML = markup;
  for (const el of view.content.querySelectorAll("a[href],img[src]")) {
    const attr = el.hasAttribute("href") ? "href" : "src",
      path = el.getAttribute(attr);
    if (path === "compare-js.html") {
      el.href = pageURL(id.slice(0, 3) + "compare-js");
      continue;
    }
    if (!path.startsWith("#"))
      el.setAttribute(
        attr,
        new URL(path, path.startsWith("images/") ? base : original),
      );
  }
  document.body.replaceChildren(view.content);
  if (inputs.queries) {
    const { showSaved } = await import("./saved.mjs");
    window.demoQueries = inputs.queries;
    showSaved({
      map: inputs["saved-map"],
      panel: inputs["saved-panel"],
      css: inputs["saved-css"],
    });
  }
  const readResults = () => [inputs.places, inputs.backtest];
  if (spec.controller) {
    const unit = await import(new URL(spec.controller, base));
    if (inputs.records) unit.mount(document, inputs.records);
    else await unit.mount(inputs, readResults);
  }
  if (spec.map) {
    const map = await import("./density.mjs");
    await map.mount(inputs["density-data"], readResults);
  }
  document.documentElement.dataset.ready = id;
  return { id, inputs };
}
export function pageURL(id, hash = "") {
  const url = new URL("host.html", base);
  url.searchParams.set("unit", id);
  url.hash = hash;
  return url.href;
}
// An empty document isolates globals, listeners, workers, CSS and duplicate IDs.
export async function mount(host, id, { hash = "", title } = {}) {
  const units = await load("units.json");
  if (!Object.hasOwn(units, id)) throw RangeError("Unknown standalone unit");
  const frame = document.createElement("iframe");
  frame.title = title || units[id].title;
  frame.style.cssText =
    "display:block;width:100%;height:100%;min-height:36rem;border:0";
  frame.style.visibility = "hidden";
  frame.style.position = "absolute";
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => finish(Error("Timed out starting " + id)),
      60000,
    );
    function finish(error) {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      if (error) reject(error);
      else resolve();
    }
    function receive(e) {
      if (
        e.origin !== location.origin ||
        e.source !== frame.contentWindow ||
        e.data?.unit !== id ||
        e.data.type !== "atlas-unit"
      )
        return;
      finish(e.data.error ? Error(e.data.error) : null);
    }
    window.addEventListener("message", receive);
  });
  frame.src = pageURL(id, hash);
  host.append(frame);
  try {
    await ready;
  } catch (error) {
    frame.remove();
    throw error;
  }
  for (const child of [...host.childNodes]) if (child !== frame) child.remove();
  frame.style.visibility = "visible";
  frame.style.position = "static";
  frame.contentWindow.dispatchEvent(new Event("resize"));
  return {
    frame,
    destroy: () => frame.remove(),
    reset: () => mount(host, id, { hash, title }),
  };
}
