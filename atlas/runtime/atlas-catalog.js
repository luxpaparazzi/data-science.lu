async function loadAtlas(render) {
  try {
    const catalogUrl = new URL("data_atlas/atlas-content.json", location.href);
    const [response, deltaResponse, { mergeAtlasDeltas, contextualAtlasPages }] = await Promise.all([
      fetch(catalogUrl),
      fetch(new URL("atlas-git-output.json", location.href)),
      import("./atlas-catalog-deltas.js"),
    ]);
    if (!response.ok) throw new Error(`Catalogue: HTTP ${response.status}`);
    if (!deltaResponse.ok) throw new Error(`Site deltas: HTTP ${deltaResponse.status}`);
    const { catalog, unmatched } = mergeAtlasDeltas(await response.json(), await deltaResponse.json());
    if (unmatched.length) console.warn("Atlas example deltas need review:", unmatched);
    catalog.url = catalogUrl.href;
    const pages = contextualAtlasPages(catalog);
    await render(catalog, pages);
    window.atlasPages = pages;
  } catch (error) {
    console.error("Could not load the Atlas", error);
    const warning = document.createElement("p");
    warning.setAttribute("role", "alert");
    warning.textContent = "Unable to load the Atlas catalogue. Please reload the page.";
    document.body.prepend(warning);
    throw error;
  }
}
