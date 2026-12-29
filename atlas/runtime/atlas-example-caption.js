const escape = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function atlasExampleCaption(label, description, section = "") {
  const title = String(label ?? "");
  const detail = String(description ?? "");
  if (!title.trim() || !detail.trim()) throw new Error("Example captions require a label and description");
  const code = section ? section !== "plot" : !["Example", "Numerical example", "Visualisation", "Simulation"].includes(title.trim());
  const path = code
    ? "M7 6l-5 6 5 6m10-12 5 6-5 6M14 4l-4 16"
    : "M3 3v18h18M8 16v-4m5 4V5m5 11V9";
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${path}"/></svg><span><strong>${escape(title)}</strong> · ${escape(detail)}</span>`;
}
