async function loadAtlas(render) {
  try {
    const catalogUrl = new URL("data_atlas/infographics.json", location.href);
    const [response, deltaResponse, { mergeAtlasDeltas }] = await Promise.all([
      fetch(catalogUrl),
      fetch(new URL("atlas-git-output.json", location.href)),
      import("./atlas-catalog-deltas.js"),
    ]);
    if (!response.ok) throw new Error(`Catalogue: HTTP ${response.status}`);
    if (!deltaResponse.ok) throw new Error(`Site deltas: HTTP ${deltaResponse.status}`);
    const { catalog, unmatched } = mergeAtlasDeltas(await response.json(), await deltaResponse.json());
    if (unmatched.length) console.warn("Atlas example deltas need review:", unmatched);
    catalog.url = catalogUrl.href;
    const pages = [...catalog.root_pages, ...catalog.chapters.flatMap(c => [
      {...c.landing_page, c},
      ...(c.groups ? c.groups.flatMap(g =>
        [g.landing_page, ...g.infographics, g.further].filter(Boolean).map(v => ({...v, c, g})))
        : (c.infographics || []).map(v => ({...v, c}))),
      {...(c.other_tools || c.further), c}
    ])];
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
