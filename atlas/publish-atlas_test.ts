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
        !sitemap.includes("Data%20preparations/example.html") ||
        sitemap.includes("/assets/data_atlas/index.html") ||
        !sitemap.includes("/data-atlas.html")) {
      throw new Error(`Incorrect sitemap: ${sitemap}`);
    }
    const page = await Deno.readTextFile(`${root}/_site/Data preparations/example.html`);
    if (!page.includes('rel="canonical" href="https://www.data-science.lu/Data%20preparations/example.html"')) {
      throw new Error("Missing canonical URL");
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
