import { prepare } from "./index.mjs";
async function source(file) {
  const response = await fetch(new URL(file, import.meta.url));
  if (!response.ok) throw Error("Missing source " + file);
  return response.text();
}
// All draft execution stays in the opaque-origin, network-disabled frame.
function moduleURL(text) {
  return "data:text/javascript;charset=utf-8," + encodeURIComponent(text);
}
export async function reportEditor(id) {
  if (!["bi-present", "ml-present"].includes(id))
    throw RangeError("Choose a published report");
  const { spec, inputs, markup, css } = await prepare(id);
  const [controller, map, math] = await Promise.all([
    source(spec.controller),
    source(spec.map),
    source("density-math.mjs"),
  ]);
  const original = Object.freeze({
    HTML: markup,
    CSS: css,
    JavaScript: controller,
  });
  const isolated =
    'const parent=window,history={replaceState(){}},location={hostname:"www.data-science.lu",protocol:"https:",hash:';
  const mapURL = moduleURL(
    isolated +
      '""};\n' +
      map.replace('"./density-math.mjs"', JSON.stringify(moduleURL(math))),
  );
  function preview(frame, files, hash = "") {
    if (frame.getAttribute("sandbox") !== "allow-scripts")
      throw Error('Draft frame must use sandbox="allow-scripts"');
    const reportURL = moduleURL(
      isolated + JSON.stringify(hash) + "};\n" + files.JavaScript,
    );
    const run = moduleURL(`import {mount} from "${reportURL}"
  import {mount as drawMap} from "${mapURL}"
  const inputs=${JSON.stringify(inputs)}
  await mount(inputs,()=>[inputs.places,inputs.backtest])
  await drawMap(inputs['density-data'])
  document.documentElement.dataset.ready='true'`);
    frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src data:; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'; base-uri 'none'"><style>${files.CSS}</style><body>${files.HTML}<script type="module" src="${run}"></script>`;
  }
  return { original, preview };
}
