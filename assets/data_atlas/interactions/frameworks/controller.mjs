// Pass the selected record from examples/<index><view>.json. CSS belongs in an isolated output.
export function result(
  example,
  libraryCSS,
  { framework = true, report = true } = {},
) {
  const css = example.files.find((file) => file.lang === "css");
  return {
    markup: framework
      ? example.output
      : example.output.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ""),
    toolkit: framework && example.styles.sheet ? libraryCSS : "",
    authored: report && css ? css.source : "",
    files: example.files,
    install: example.install,
    note: example.note,
  };
}
export function select(config, index, view) {
  if (
    !Number.isInteger(index) ||
    !config.kits[index] ||
    !config.views.some((option) => option.value === view)
  )
    throw RangeError("Unknown toolkit or component");
  return {
    kit: config.kits[index],
    example: "examples/" + index + view + ".json",
    stylesheet: "styles/" + index + ".css",
    theme: index === 8 ? "light" : null,
  };
}
export function outputDocument(parts, theme) {
  return (
    '<!doctype html><html lang="en"' +
    (theme ? ' data-mantine-color-scheme="light"' : "") +
    '><meta charset="utf-8">' +
    [parts.toolkit, parts.authored]
      .filter(Boolean)
      .map((s) => "<style>" + s + "</style>")
      .join("") +
    "<body>" +
    parts.markup +
    "</body></html>"
  );
}
