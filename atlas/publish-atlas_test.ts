const publisher = new URL("./publish-atlas.ts", import.meta.url);
const catalog = new URL("../assets/data_atlas/infographics.json", import.meta.url);
const decoder = new TextDecoder();

Deno.test("publishing preserves the reader and maps retired pages and sitemap entries", async () => {
  const root = await Deno.makeTempDir();
  const write = async (path: string, value: string) => {
    const full = `${root}/${path}`;
    await Deno.mkdir(full.slice(0, full.lastIndexOf("/")), { recursive: true });
    await Deno.writeTextFile(full, value);
  };
  try {
    await Deno.mkdir(`${root}/assets/data_atlas`, { recursive: true });
    await Deno.copyFile(catalog, `${root}/assets/data_atlas/infographics.json`);
    const source = JSON.parse(await Deno.readTextFile(catalog));
    const topics = [
      ...source.root_pages,
      ...source.chapters.flatMap((chapter: {
        landing_page?: { id: string; png_path?: string };
        infographics?: { id: string; png_path?: string }[];
        groups?: { landing_page?: { id: string; png_path?: string }; infographics: { id: string; png_path?: string }[]; further?: { id: string; png_path?: string } }[];
        further?: { id: string; png_path?: string };
        other_tools?: { id: string; png_path?: string };
      }) => [
        chapter.landing_page,
        ...(chapter.groups
          ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics, group.further])
          : chapter.infographics ?? []),
        chapter.other_tools ?? chapter.further,
      ].filter(Boolean)),
    ];
    await Deno.mkdir(`${root}/_site/assets/data_atlas/png`, { recursive: true });
    const imagePaths = topics.map((topic: { open_graph: { image_path: string } }) => topic.open_graph.image_path);
    for (const path of new Set<string>(imagePaths)) {
      await Deno.copyFile(new URL(`../assets/data_atlas/${path}`, import.meta.url), `${root}/_site/assets/data_atlas/${path}`);
    }
    await write("assets/data_atlas/sample_data/example.csv", "id\n1\n");
    const reader = "<!doctype html><title>Unchanged reader</title>";
    await write("_site/assets/data_atlas/index.html", reader);
    await write("atlas/runtime/atlas-reader.html", "<!doctype html><title>Site reader</title>");
    await write("atlas/runtime/atlas-catalog.js", "site runtime");
    await write("atlas/runtime/atlas-reader.css", "body { color: red; }");
    await write("_site/business-intelligence-foundations.html", "old page");
    await write("_site/stats-foundations.html", "old page");
    await write("_site/data-atlas.html", "<html><head></head><body></body></html>");
    await write("_site/Data preparations/example.html", "<html><head></head><body></body></html>");
    await write("_site/sitemap.xml", `<?xml version="1.0"?><urlset>
      <url><loc>https://www.data-science.lu/business-intelligence-foundations.html</loc></url>
      <url><loc>https://www.data-science.lu/retired-code-snippets.html</loc></url>
      <url><loc>https://www.data-science.lu/Data preparations/example.html</loc></url>
      </urlset>`);
    const result = await new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-read", "--allow-write", publisher.pathname.replace(/^\/([A-Za-z]:)/, "$1")],
      cwd: root,
      stdout: "piped",
      stderr: "piped",
    }).output();
    if (!result.success) throw new Error(decoder.decode(result.stderr));

    if (await Deno.readTextFile(`${root}/_site/assets/data_atlas/index.html`) !== reader) {
      throw new Error("The supplied atlas resource was modified");
    }
    if (await Deno.readTextFile(`${root}/_site/assets/atlas-catalog.js`) !== "site runtime") {
      throw new Error("The Atlas runtime was not published at its existing URL");
    }
    if (await Deno.readTextFile(`${root}/_site/assets/atlas-reader.css`) !== "body { color: red; }") {
      throw new Error("The Atlas stylesheet was not published");
    }
    if (await Deno.readTextFile(`${root}/_site/sample_data/example.csv`) !== "id\n1\n") {
      throw new Error("The supplied sample data was not published at the domain root");
    }
    if (topics.length !== 108 || new Set(topics.map((topic: { id: string }) => topic.id)).size !== topics.length) {
      throw new Error("Atlas topic IDs must be unique");
    }
    const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
    for (const topic of topics) {
      const share = await Deno.readTextFile(`${root}/_site${topic.share.url_path}index.html`);
      const old = await Deno.readTextFile(`${root}/_site/share/${topic.id}.html`);
      const url = `https://www.data-science.lu${topic.share.url_path}`;
      const image = `https://www.data-science.lu/assets/data_atlas/${topic.open_graph.image_path}`;
      const destination = `/data-atlas.html#${topic.id}`;
      if (!share.includes(`<link rel="canonical" href="${url}">`) ||
          !share.includes(`<title>${escape(topic.seo.title)}</title>`) ||
          !share.includes(`<meta name="description" content="${escape(topic.seo.description)}">`) ||
          !share.includes(`<meta property="og:title" content="${escape(topic.open_graph.title)}">`) ||
          !share.includes(`<meta property="og:url" content="${url}">`) ||
          !share.includes(`<meta property="og:image" content="${image}">`) ||
          !share.includes(`<meta property="og:image:width" content="${topic.open_graph.image_width}">`) ||
          !share.includes(`<meta property="og:image:height" content="${topic.open_graph.image_height}">`) ||
          !share.includes(`<meta property="og:image:alt" content="${escape(topic.open_graph.image_alt)}">`) ||
          !share.includes(`<a href="${destination}">`) || !share.includes("<main>") ||
          !old.includes(`url=${topic.share.url_path}`) ||
          share.includes('name="robots" content="noindex')) {
        throw new Error(`Incorrect sharing page for ${topic.id}`);
      }
      for (const keyword of topic.seo.keywords) {
        if (!share.includes(`<meta property="article:tag" content="${escape(keyword)}">`)) {
          throw new Error(`Missing topic keyword for ${topic.id}`);
        }
      }
    }
    for (const id of ["python-further", "sql-further", "git-further", "other-tools"]) {
      if (!topics.some((topic: { id: string }) => topic.id === id)) throw new Error(`Missing grouped topic ${id}`);
    }
    const furtherShare = await Deno.readTextFile(`${root}/_site/data-atlas/python-further/index.html`);
    if (!furtherShare.includes("<main>") || !furtherShare.includes("<section>")) {
      throw new Error("Missing visible content for a topic without a graphic");
    }
    const retiredRedirect = await Deno.readTextFile(`${root}/_site/retired-code-snippets-analysis.html`);
    const retiredScript = retiredRedirect.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    if (!retiredScript) throw new Error("Missing archived page redirect");
    const archivedLocation = {
      hash: "#operational-and-analytical-queries",
      search: "?source=old",
      destination: "",
      replace(value: string) { this.destination = value; },
    };
    new Function("location", retiredScript)(archivedLocation);
    if (archivedLocation.destination !== "/data-atlas.html?source=old#oltp_vs_olap") {
      throw new Error(`Incorrect archived page redirect: ${archivedLocation.destination}`);
    }
    const redirect = await Deno.readTextFile(`${root}/_site/business-intelligence-foundations.html`);
    const script = redirect.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    if (!script) throw new Error("Missing redirect script");
    const location = {
      hash: "#data-visualization-principles",
      search: "?source=old",
      destination: "",
      replace(value: string) { this.destination = value; },
    };
    new Function("location", script)(location);
    if (location.destination !== "/data-atlas.html?source=old#data_visualization_principles") {
      throw new Error(`Incorrect redirect: ${location.destination}`);
    }
    location.hash = "#python-overview";
    new Function("location", script)(location);
    if (String(location.destination) !== "/data-atlas.html?source=old#python-overview") {
      throw new Error(`Incorrect group landing redirect: ${location.destination}`);
    }
    location.hash = "#stat-further";
    new Function("location", script)(location);
    if (String(location.destination) !== "/data-atlas.html?source=old#stat-further") {
      throw new Error(`Incorrect chapter resources redirect: ${location.destination}`);
    }
    const sitemap = await Deno.readTextFile(`${root}/_site/sitemap.xml`);
    if (sitemap.includes("business-intelligence-foundations.html") ||
        sitemap.includes("retired-code-snippets.html") ||
        sitemap.includes("/share/") ||
        !sitemap.includes("Data%20preparations/example.html") ||
        sitemap.includes("/assets/data_atlas/index.html") ||
        !sitemap.includes("/data-atlas.html")) {
      throw new Error(`Incorrect sitemap: ${sitemap}`);
    }
    for (const topic of topics) {
      if (!sitemap.includes(`<loc>https://www.data-science.lu${topic.share.url_path}</loc>`)) {
        throw new Error(`Missing topic from sitemap: ${topic.id}`);
      }
    }
    const page = await Deno.readTextFile(`${root}/_site/Data preparations/example.html`);
    if (!page.includes('rel="canonical" href="https://www.data-science.lu/Data%20preparations/example.html"')) {
      throw new Error("Missing canonical URL");
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
