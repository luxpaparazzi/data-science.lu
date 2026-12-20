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
    await Deno.copyFile(new URL("./runtime/atlas-tools.js", import.meta.url), `${root}/atlas/runtime/atlas-tools.js`);
    await Deno.copyFile(new URL("./runtime/atlas-tools.css", import.meta.url), `${root}/atlas/runtime/atlas-tools.css`);
    await Deno.copyFile(new URL("./runtime/atlas-experiments.js", import.meta.url), `${root}/atlas/runtime/atlas-experiments.js`);
    await Deno.copyFile(new URL("./runtime/atlas-experiments.css", import.meta.url), `${root}/atlas/runtime/atlas-experiments.css`);
    const social = {
      title: "Test & title", description: "Test description", image: "home-disciplines.png",
      image_alt: "An illustrative image",
    };
    await write("atlas/site-social.json", JSON.stringify({
      "/index.html": social,
      "/data-atlas.html": social,
      "/Data preparations/example.html": social,
    }));
    await Deno.mkdir(`${root}/_site/assets/social`, { recursive: true });
    await Deno.copyFile(
      new URL("../assets/social/home-disciplines.png", import.meta.url),
      `${root}/_site/assets/social/home-disciplines.png`,
    );
    await write("_site/business-intelligence-foundations.html", "old page");
    await write("_site/stats-foundations.html", "old page");
    await write("_site/index.html", '<html><head><link rel="canonical" href="https://www.data-science.lu/index.html"></head><body></body></html>');
    await write("_site/data-atlas.html", '<html><head><link rel="canonical" href="https://www.data-science.lu/data-atlas.html"><meta property="og:image" content="old.svg"><meta property="og:type" content="article"></head><body></body></html>');
    await write("_site/Data preparations/example.html", "<html><head></head><body></body></html>");
    await write("_site/sitemap.xml", `<?xml version="1.0"?><urlset>
      <url><loc>https://www.data-science.lu/index.html</loc></url>
      <url><loc>https://www.data-science.lu/business-intelligence-foundations.html</loc></url>
      <url><loc>https://www.data-science.lu/retired-code-snippets.html</loc></url>
      <url><loc>https://www.data-science.lu/Data preparations/example.html</loc></url>
      <url><loc>https://www.data-science.lu/data-atlas/data_disciplines/</loc></url>
      </urlset>`);
    const publish = () => new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-read", "--allow-write", publisher.pathname.replace(/^\/([A-Za-z]:)/, "$1")],
      cwd: root,
      stdout: "piped",
      stderr: "piped",
    }).output();
    const result = await publish();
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
    if (new Set(topics.map((topic: { id: string }) => topic.id)).size !== topics.length) {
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
      if (!share.includes(`\n    <meta property="og:url" content="${url}">\n`) ||
          !share.includes(`\n    <meta property="og:image" content="${image}">\n`)) {
        throw new Error(`Social tags are not on separate readable lines for ${topic.id}`);
      }
      const redirectScript = share.match(/<script>([\s\S]*?)<\/script>/)?.[1];
      if (!redirectScript || share.includes('http-equiv="refresh"') ||
          share.includes('id="atlas-topic-share"') || share.includes("<figure>")) {
        throw new Error(`Invalid sharing redirect for ${topic.id}`);
      }
      const location = {
        search: "?utm_source=test", destination: "",
        replace(value: string) { this.destination = value; },
      };
      new Function("location", redirectScript)(location);
      if (location.destination !== `/data-atlas.html?utm_source=test#${topic.id}`) {
        throw new Error(`Incorrect sharing destination for ${topic.id}: ${location.destination}`);
      }
    }
    for (const id of ["statistics_overview", "descriptive_statistics_intro", "ab_testing", "stat-further", "python-further", "sql-further", "git-further", "other-tools"]) {
      if (!topics.some((topic: { id: string }) => topic.id === id)) throw new Error(`Missing grouped topic ${id}`);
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
    const statsRedirect = await Deno.readTextFile(`${root}/_site/stats-foundations.html`);
    const statsScript = statsRedirect.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    if (!statsScript) throw new Error("Missing Statistics redirect script");
    const statsLocation = {
      hash: "",
      search: "",
      destination: "",
      replace(value: string) { this.destination = value; },
    };
    new Function("location", statsScript)(statsLocation);
    if (statsLocation.destination !== "/data-atlas.html#statistics_overview") {
      throw new Error(`Incorrect Statistics chapter redirect: ${statsLocation.destination}`);
    }
    statsLocation.hash = "#descriptive-statistics-and-probability";
    new Function("location", statsScript)(statsLocation);
    if (String(statsLocation.destination) !== "/data-atlas.html#descriptive_statistics") {
      throw new Error(`Incorrect legacy Statistics fragment redirect: ${statsLocation.destination}`);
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
        !sitemap.includes("<loc>https://www.data-science.lu/</loc>") ||
        sitemap.includes("<loc>https://www.data-science.lu/index.html</loc>") ||
        sitemap.includes("/assets/data_atlas/index.html") ||
        !sitemap.includes("/data-atlas.html")) {
      throw new Error(`Incorrect sitemap: ${sitemap}`);
    }
    for (const topic of topics) {
      if (sitemap.includes(`<loc>https://www.data-science.lu${topic.share.url_path}</loc>`)) {
        throw new Error(`Redirect listed in sitemap: ${topic.id}`);
      }
    }
    const page = await Deno.readTextFile(`${root}/_site/Data preparations/example.html`);
    if (!page.includes('rel="canonical" href="https://www.data-science.lu/Data%20preparations/example.html"')) {
      throw new Error("Missing canonical URL");
    }
    for (const [file, canonical] of [
      ["index.html", "https://www.data-science.lu/"],
      ["data-atlas.html", "https://www.data-science.lu/data-atlas.html"],
      ["Data preparations/example.html", "https://www.data-science.lu/Data%20preparations/example.html"],
    ]) {
      const html = await Deno.readTextFile(`${root}/_site/${file}`);
      if (!html.includes(`<link rel="canonical" href="${canonical}">`)) {
        throw new Error(`Incorrect canonical URL in ${file}`);
      }
      for (const tag of [
        '<meta property="og:type" content="website">',
        `<meta property="og:url" content="${canonical}">`,
        '<meta property="og:site_name" content="data-science.lu">',
        '<meta property="og:title" content="Test &amp; title">',
        '<meta property="og:description" content="Test description">',
        '<meta property="og:image" content="https://www.data-science.lu/assets/social/home-disciplines.png">',
        '<meta property="og:image:type" content="image/png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="An illustrative image">',
        '<meta name="twitter:image" content="https://www.data-science.lu/assets/social/home-disciplines.png">',
      ]) {
        if (!html.includes(tag)) throw new Error(`Missing ${tag} in ${file}`);
      }
      if (html.includes("old.svg") || (html.match(/property="og:image"/g) ?? []).length !== 1) {
        throw new Error(`Incorrect image metadata in ${file}`);
      }
    }
    await write("atlas/site-social.json", JSON.stringify({ "/data-atlas.html": social }));
    const missingSocial = await publish();
    if (missingSocial.success || !decoder.decode(missingSocial.stderr).includes("Missing or invalid site social metadata")) {
      throw new Error("Missing social metadata did not fail the build");
    }
    await write("atlas/site-social.json", JSON.stringify({
      "/index.html": social,
      "/data-atlas.html": social,
      "/Data preparations/example.html": social,
    }));
    const image = await Deno.readFile(`${root}/_site/assets/social/home-disciplines.png`);
    new DataView(image.buffer, image.byteOffset, image.byteLength).setUint32(16, 100);
    await Deno.writeFile(`${root}/_site/assets/social/home-disciplines.png`, image);
    const wrongDimensions = await publish();
    if (wrongDimensions.success || !decoder.decode(wrongDimensions.stderr).includes("Incorrect site social PNG dimensions")) {
      throw new Error("Incorrect social-image dimensions did not fail the build");
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
