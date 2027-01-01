import { CATALOGUE_PATH } from "./catalogue.js";
const publisher = new URL("./publish-atlas.ts", import.meta.url);
const catalog = new URL(`../${CATALOGUE_PATH}`, import.meta.url);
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
    await Deno.copyFile(new URL("../assets/data_atlas/atlas-reader.css", import.meta.url),
      `${root}/assets/data_atlas/atlas-reader.css`);
    const source = JSON.parse(await Deno.readTextFile(catalog));
    const populationDemo = source.demo_pages.find((page: { id: string }) => page.id === "luxembourg_population");
    if (!populationDemo) throw new Error("Missing Luxembourg population demo fixture");
    source.root_pages[0].editorial.creation_basis = "confirmed";
    await Deno.writeTextFile(`${root}/${CATALOGUE_PATH}`, JSON.stringify(source));
    await Deno.mkdir(`${root}/assets/data_atlas/png`, { recursive: true });
    for (const image of [...source.demo_pages, ...source.study_pages]
      .flatMap((page: { open_graph: { image_path: string }; pinterest: { image_path: string } }) => [page.open_graph, page.pinterest])) {
      await Deno.copyFile(new URL(`../assets/data_atlas/${image.image_path}`, import.meta.url), `${root}/assets/data_atlas/${image.image_path}`);
    }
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
    const imagePaths = topics.flatMap((topic: { png_path?: string; path?: string; portrait?: { path: string };
      open_graph: { image_path: string }; pinterest: { image_path: string } }) =>
      [topic.open_graph.image_path, topic.pinterest.image_path, topic.png_path, topic.path, topic.portrait?.path]
        .filter((path): path is string => Boolean(path)));
    for (const path of new Set<string>([...imagePaths, "data-science-lu-horizontal.svg"])) {
      if (path.includes("/")) {
        await Deno.mkdir(`${root}/_site/assets/data_atlas/${path.slice(0, path.lastIndexOf("/"))}`, { recursive: true });
      }
      await Deno.copyFile(new URL(`../assets/data_atlas/${path}`, import.meta.url), `${root}/_site/assets/data_atlas/${path}`);
    }
    await write("_site/data-atlas/preserved-generated/index.html", "keep this generated page");
    await write("_site/assets/data_atlas/metadata/heads/publishing-overview.html", "generated head");
    await write("_site/assets/data_atlas/templates/full-demo/index.html", "template");
    await write("_site/assets/data_atlas/website-changes/README.md", "integration source");
    await write("_site/assets/data_atlas/demos/index.html", "stale private demo directory");
    await write("_site/assets/data_atlas/blog.html", "supplier blog");
    await write("_site/assets/data_atlas/blog.css", "supplier blog styles");
    await write("_site/assets/data_atlas/blog.js", "supplier blog script");
    await write("_site/assets/data_atlas/atlas-reader.css", "supplier reader styles");
    await write("_site/assets/data_atlas/atlas-reader.js", "supplier reader script");
    await write("_site/assets/data_atlas/snippet-editor.js", "supplier editor");
    await write("_site/assets/data_atlas/atlas.js", "supplier reader loader");
    await write("_site/assets/data_atlas/compare.html", "supplier design review");
    await write("_site/assets/data_atlas/compare.css", "supplier design review styles");
    await write("_site/assets/data_atlas/compare.js", "supplier design review script");
    await write("_site/assets/data_atlas/Data_Atlas_v253_Changes.pdf", "historical notes");
    await write("_site/assets/data_atlas/Data_Atlas_v254_Changes.pdf", "historical notes");
    await write("assets/data_atlas/sample_data/example.csv", "id\n1\n");
    await write("assets/data_atlas/sample_data/population_plots/lu-feature-preparation-3.svg", "retired original");
    await write("_site/assets/data_atlas/sample_data/population_plots/lu-feature-preparation-3.svg", "stale output");
    await write("assets/data_atlas/sample_data/project/pyproject.toml", "[project]\n");
    await Deno.writeFile(`${root}/assets/data_atlas/sample_data/project/example.bin`, new Uint8Array([0, 1, 255]));
    const standaloneIndex = '<html><head><link rel="canonical" href="https://www.data-science.lu/demos/business_intelligence/">' +
      '<meta property="og:url" content="https://www.data-science.lu/demos/business_intelligence/"></head></html>';
    const standaloneScript = "const url = '/demos/business_intelligence/';";
    await write("assets/data_atlas/Demo-Luxembourg-Population/index.html", standaloneIndex);
    await write("assets/data_atlas/Demo-Luxembourg-Population/demo.js", standaloneScript);
    await write("assets/data_atlas/Demo-Luxembourg-Population/benchmark.html",
      "<html><head><title>Browser benchmark</title></head><body>Benchmark</body></html>");
    await write("assets/data_atlas/Demo-Luxembourg-Population/compare-js.html",
      "<html><head><title>JavaScript comparison</title></head><body>Comparison</body></html>");
    await write("assets/data_atlas/Demo-Luxembourg-Population/source/report.html",
      "<html><head><title>Source report</title></head><body>Source</body></html>");
    await write("assets/data_atlas/Demo-Luxembourg-Population/templates/private.html", "private template");
    await write("_site/assets/data_atlas/Demo-Luxembourg-Population/templates/stale.html", "stale template");
    await write("assets/data_atlas/Demo-Luxembourg-Population/source/templates/example.txt", "educational source");
    await write("assets/data_atlas/Demo-Luxembourg-Population/source/source.css", "pre { color: black; }");
    await write("assets/data_atlas/Demo-Luxembourg-Population/saved-sql.js", "BI saved SQL result");
    await write("assets/data_atlas/Demo-Luxembourg-Population/ds/saved-sql.js", "DS saved SQL result");
    await write("assets/data_atlas/demos/luxembourg-population/index.html", standaloneIndex);
    await write("_site/assets/data_atlas/demos/luxembourg-population/index.html", standaloneIndex);
    await Deno.mkdir(`${root}/assets/data_atlas/demos/self-service-bi`, { recursive: true });
    for (const name of ["index.html", "demo.js"]) {
      await Deno.copyFile(
        new URL(`../assets/data_atlas/demos/self-service-bi/${name}`, import.meta.url),
        `${root}/assets/data_atlas/demos/self-service-bi/${name}`,
      );
    }
    await write("assets/data_atlas/demos/self-service-bi/assets/editor.js", "editor asset");
    await write("_site/assets/data_atlas/demos/self-service-bi/assets/editor.js", "editor asset");
    await Deno.copyFile(
      new URL("../assets/data_atlas/demos/self-service-bi/demo.js", import.meta.url),
      `${root}/_site/assets/data_atlas/demos/self-service-bi/demo.js`,
    );
    await write(`_site/${CATALOGUE_PATH}`, JSON.stringify(source));
    const privateDemo = source.demo_pages.find((page: { publication_status?: string }) =>
      page.publication_status === "private_evaluation");
    if (!privateDemo) throw new Error("Missing private demo fixture");
    await write(`_site/assets/data_atlas/${privateDemo.source_path}`, "stale private guest");
    for (const path of [privateDemo.open_graph.image_path, privateDemo.pinterest.image_path]) {
      await write(`_site/assets/data_atlas/${path}`, "stale private image");
      await write(`_site/data-atlas/${path}`, "stale private image");
      const artwork = path.replace(/^png\//, "sharing-artwork/").replace(/\.png$/, ".svg");
      await write(`_site/assets/data_atlas/${artwork}`, "stale private artwork");
    }
    await write("_site/assets/data_atlas/atlas-offline.js", `window.atlasOffline = ${JSON.stringify(source)};`);
    await write("_site/assets/data_atlas/atlas-manifest.json", "private delivery manifest");
    for (const path of ["changes-content.md", "changes-technical.md", "changes-git-messages.md", "version.txt",
      "review/roc.html", "release-history/v320-verification.md"]) {
      await write(`_site/assets/data_atlas/${path}`, "private release file");
    }
    for (const path of ["README.md", "index.mjs", "placements.csv", "placements.json", "runtime/offline.js",
      "roc/fragments/roc.html", "roc/reference/08.js", "roc/controller.mjs", "roc/config.json",
      "inputs/population.json", "frameworks/LICENSES.txt", "standalone/README.md", "standalone/expected.json",
      "standalone/index.mjs", "standalone/units.json", "standalone/boot.mjs", "legacy/README.md",
      "legacy/bindings.json", "legacy/standalone.json", "legacy/clinic.mjs"]) {
      await write(`_site/assets/data_atlas/interactions/${path}`, "interaction file");
    }
    await write("assets/data_atlas/Demo-Luxembourg-Population/share-demo.mjs", "export const share = true;");
    await Deno.writeFile(`${root}/assets/data_atlas/Demo-Luxembourg-Population/worker.wasm`, new Uint8Array([0, 1, 255]));
    await write("assets/data_atlas/Demo-Luxembourg-Population/vendor/nested.js", "worker");
    await write("assets/data_atlas/Demo-Luxembourg-Population/vendor/engine.json", '{"path":"engine-test.bin"}');
    await Deno.writeFile(`${root}/assets/data_atlas/Demo-Luxembourg-Population/vendor/engine-test.bin`, new Uint8Array([31, 139, 0, 255]));
    await write("assets/data_atlas/Demo-Luxembourg-Population/vendor/duckdb-mvp.wasm", "obsolete");
    await write("assets/data_atlas/Demo-Luxembourg-Population/source/reshape.sql", "obsolete");
    const reader = "<!doctype html><title>Unchanged reader</title>";
    await write("_site/assets/data_atlas/index.html", reader);
    await write("assets/data_atlas/demos/luxembourg-population.html", "supplied redirect");
    await write("_site/assets/data_atlas/demos/luxembourg-population.html", "supplied redirect");
    await write("atlas/runtime/atlas-reader.html", "<!doctype html><title>Site reader</title>");
    await write("atlas/runtime/atlas-catalog.js", "site runtime");
    await write("atlas/runtime/atlas-share.js", "site sharing runtime");
    await write("atlas/runtime/atlas-reader.css", "body { color: red; }");
    await write("atlas/runtime/split-view.js", "site split controller");
    await write("atlas/runtime/split-view.css", "site split styles");
    await write("atlas/runtime/example-groups.js", "site example groups");
    await write("atlas/runtime/atlas-explorers.js", "site explorer controller");
    await write("atlas/runtime/atlas-explorers.css", "site explorer styles");
    await Deno.copyFile(new URL("./runtime/atlas-implementation-overrides.css", import.meta.url),
      `${root}/atlas/runtime/atlas-implementation-overrides.css`);
    await write("atlas/runtime/population-demo-source.css", ".src pre { color: white; }");
    await Deno.mkdir(`${root}/_translations`, { recursive: true });
    for (const name of ["adsense.html", "adsense-placement.html", "share-head.html"]) {
      await Deno.copyFile(new URL(`../_translations/${name}`, import.meta.url), `${root}/_translations/${name}`);
    }
    await Deno.copyFile(new URL("./runtime/atlas-tools.js", import.meta.url), `${root}/atlas/runtime/atlas-tools.js`);
    await Deno.copyFile(new URL("./runtime/atlas-tools.css", import.meta.url), `${root}/atlas/runtime/atlas-tools.css`);
    await Deno.copyFile(new URL("./runtime/atlas-experiments.js", import.meta.url), `${root}/atlas/runtime/atlas-experiments.js`);
    await Deno.copyFile(new URL("./runtime/atlas-experiments.css", import.meta.url), `${root}/atlas/runtime/atlas-experiments.css`);
    const social = {
      title: "Test & title", description: "Test description", image: "home-disciplines.png",
      image_alt: "An illustrative image",
      hashtags: ["DataScienceLU", "DataDisciplines", "Python"],
    };
    await write("atlas/site-social.json", JSON.stringify({
      "/index.html": social,
      "/fr/index.html": social,
      "/de/index.html": social,
      "/blog.html": { ...social, title: "Blog | Data-Science.lu", description: "Atlas history" },
      "/demos/index.html": { ...social, title: "Demos social card | Data-Science.lu", description: "Demos social-card description" },
      "/studies/index.html": { ...social, title: "Studies social card | Data-Science.lu", description: "Studies social-card description" },
      "/demos/business_intelligence/index.html": social,
      "/fr/demos/business_intelligence/index.html": social,
      "/de/demos/business_intelligence/index.html": social,
      "/data-atlas/index.html": social,
      "/atlas-topics.html": social,
      "/demo.html": social,
      "/fr/demo.html": social,
      "/de/demo.html": social,
      "/Data preparations/example.html": social,
    }));
    await Deno.mkdir(`${root}/_site/assets/social`, { recursive: true });
    await Deno.copyFile(
      new URL("../assets/social/home-disciplines.png", import.meta.url),
      `${root}/_site/assets/social/home-disciplines.png`,
    );
    await write("_site/business-intelligence-foundations.html", "old page");
    await write("_site/stats-foundations.html", "old page");
    await write("_site/index.html", `<html><head><title>Home</title><link rel="canonical" href="https://www.data-science.lu/index.html">
      <script>document.addEventListener('DOMContentLoaded', function () { cookieconsent.run({"consent_type":"express","page_load_consent_levels":["strictly-necessary"]}); });</script>
      </head><body><a href="/demos/luxembourg-population/index.html?year=2026#compare-js">Demo</a><div class="cookie-consent-footer"><a href="#" id="open_preferences_center">Cookie Preferences</a></div></body></html>`);
    await write("_site/fr/index.html", '<html lang="fr"><head><title>Accueil</title><link rel="canonical" href="https://www.data-science.lu/fr/index.html"></head><body></body></html>');
    await write("_site/de/index.html", '<html lang="de"><head><title>Start</title><link rel="canonical" href="https://www.data-science.lu/de/index.html"></head><body></body></html>');
    await write("_site/blog.html", '<html><head><title>Blog</title><link rel="canonical" href="https://www.data-science.lu/blog.html"></head><body></body></html>');
    for (const prefix of ["", "fr/", "de/"]) {
      await write(`_site/${prefix}demos/business_intelligence/index.html`, `<html lang="${prefix.slice(0, 2) || "en"}"><head><title>Demo</title><link rel="canonical" href="https://www.data-science.lu/${prefix}demos/business_intelligence/index.html"></head><body></body></html>`);
    }
    for (const page of [...source.demo_pages, ...source.study_pages]) {
      await write(`_site${page.public_path}index.html`, `<html lang="en"><head><title>Population</title><link rel="canonical" href="https://www.data-science.lu${page.public_path}index.html"></head><body><main>Quarto page</main></body></html>`);
    }
    for (const overview of Object.values(source.directory_pages) as {
      public_path: string; seo: { canonical_url: string; title: string; description: string };
    }[]) {
      await write(`_site${overview.public_path}index.html`,
        `<html lang="en"><head><title>Quarto directory</title><link rel="canonical" href="${overview.public_path}index.html"><meta name="description" content="Quarto description"></head><body></body></html>`);
    }
    await write("_site/data-atlas/index.html", '<html><head><link rel="canonical" href="https://www.data-science.lu/data-atlas/index.html"><meta property="og:image" content="old.svg"><meta property="og:type" content="article"></head><body></body></html>');
    await write("_site/atlas-topics.html", '<html><head><title>Topics</title></head><body><!-- atlas-topics:start --><!-- atlas-topics:end --></body></html>');
    for (const prefix of ["", "fr/", "de/"]) {
      await write(`_site/${prefix}demo.html`, '<html><head><title>Demo</title></head><body></body></html>');
    }
    await write("_site/Data preparations/example.html", "<html><head></head><body></body></html>");
    await write("_site/search.json", JSON.stringify([
      { objectID: "existing", href: "existing.html", title: "Existing", section: "", text: "" },
      { objectID: "data-atlas/index.html", href: "data-atlas/index.html", title: "The Data Atlas", section: "", text: "" },
      { objectID: "demos/index.html", href: "demos/index.html", title: "Directory", section: "", text: "Existing directory text" },
      ...["", "fr/", "de/"].map((prefix) => ({
        objectID: `${prefix}demos/luxembourg-population/index.html#compare-js`,
        href: `${prefix}demos/luxembourg-population/index.html#compare-js`,
        title: "Demo", section: "", text: "",
      })),
    ]));
    await write("_site/sitemap.xml", `<?xml version="1.0"?><urlset>
      <url><loc>https://www.data-science.lu/index.html</loc><lastmod>2026-12-21T01:00:00Z</lastmod></url>
      <url><loc>https://www.data-science.lu/fr/index.html</loc></url>
      <url><loc>https://www.data-science.lu/de/index.html</loc></url>
      <url><loc>https://www.data-science.lu/blog.html</loc></url>
      <url><loc>https://www.data-science.lu/demos/luxembourg-population/index.html</loc></url>
      <url><loc>https://www.data-science.lu/fr/demos/luxembourg-population/index.html</loc></url>
      <url><loc>https://www.data-science.lu/de/demos/luxembourg-population/index.html</loc></url>
      <url><loc>https://www.data-science.lu/demos/luxembourg-population-ds-ml/index.html</loc></url>
      <url><loc>https://www.data-science.lu/demos/business_intelligence/index.html</loc></url>
      <url><loc>https://www.data-science.lu/fr/demos/business_intelligence/index.html</loc></url>
      <url><loc>https://www.data-science.lu/de/demos/business_intelligence/index.html</loc></url>
      ${[...source.demo_pages, ...source.study_pages]
        .filter((page: { public_path: string }) => page.public_path !== "/demos/business_intelligence/")
        .map((page: { public_path: string }) =>
          `<url><loc>https://www.data-science.lu${page.public_path}index.html</loc></url>`).join("\n")}
      <url><loc>https://www.data-science.lu${privateDemo.public_path.slice(0, -1)}</loc></url>
      <url><loc>https://www.data-science.lu/demos/index.html</loc></url>
      <url><loc>https://www.data-science.lu/studies/index.html</loc></url>
      <url><loc>https://www.data-science.lu/atlas-topics.html</loc></url>
      <url><loc>https://www.data-science.lu/demo.html</loc></url>
      <url><loc>https://www.data-science.lu/fr/demo.html</loc></url>
      <url><loc>https://www.data-science.lu/de/demo.html</loc></url>
      <url><loc>https://www.data-science.lu/business-intelligence-foundations.html</loc></url>
      <url><loc>https://www.data-science.lu/retired-code-snippets.html</loc></url>
      <url><loc>https://www.data-science.lu/Data preparations/example.html</loc></url>
      <url><loc>https://www.data-science.lu/data-atlas/data_disciplines/</loc></url>
      <url><loc>https://www.data-science.lu/data-atlas.html</loc></url>
      <url><loc>https://www.data-science.lu/data-atlas/index.html</loc></url>
      <url><loc>https://www.data-science.lu/data-atlas/#statistics_overview</loc></url>
      <url><loc>https://www.data-science.lu/share/statistics_overview.html</loc></url>
      </urlset>`);
    const publish = () => new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-read", "--allow-write", publisher.pathname.replace(/^\/([A-Za-z]:)/, "$1")],
      cwd: root,
      stdout: "piped",
      stderr: "piped",
    }).output();
    const result = await publish();
    if (!result.success) throw new Error(decoder.decode(result.stderr));
    await Deno.stat(`${root}/_site/data-atlas/data-science-lu-horizontal.svg`)
      .catch(() => { throw new Error("The structured-data publisher logo must have a crawlable /data-atlas/ copy"); });
    const interactionExists = (path: string) => Deno.stat(`${root}/_site/assets/data_atlas/interactions/${path}`)
      .then(() => true, () => false);
    for (const path of ["README.md", "index.mjs", "placements.csv", "placements.json", "runtime",
      "roc/fragments", "roc/reference", "standalone/README.md", "standalone/expected.json", "legacy/README.md",
      "legacy/bindings.json", "legacy/standalone.json"]) {
      if (await interactionExists(path)) throw new Error(`interactions/${path} must stay unpublished`);
    }
    for (const path of ["roc/controller.mjs", "roc/config.json", "inputs/population.json", "frameworks/LICENSES.txt",
      "standalone/index.mjs", "standalone/units.json", "standalone/boot.mjs", "legacy/clinic.mjs"]) {
      if (!await interactionExists(path)) throw new Error(`interactions/${path} must remain public`);
    }
    const sourceDemoScript = await Deno.readTextFile(`${root}/assets/data_atlas/demos/self-service-bi/demo.js`);
    const publishedDemoScript = await Deno.readTextFile(`${root}/_site/assets/data_atlas/demos/self-service-bi/demo.js`);
    if (sourceDemoScript !== publishedDemoScript ||
        !(await Deno.readTextFile(`${root}/_site/demos/self-service-bi/index.html`)).includes("<main>Quarto page</main>") ||
        await Deno.readTextFile(`${root}/_site/assets/data_atlas/demos/self-service-bi/assets/editor.js`) !== "editor asset" ||
        !(await Deno.readTextFile(`${root}/_site/sitemap.xml`)).includes(
          "<loc>https://www.data-science.lu/demos/self-service-bi/</loc>",
        ) || (await Deno.readTextFile(`${root}/_site/sitemap.xml`)).includes("/demos/self-service-bi/index.html")) {
      throw new Error("Self-Service BI must retain its Quarto page and supplied assets");
    }
    const retiredStudy = await Deno.readTextFile(`${root}/_site/studies/smart-building/index.html`);
    if (!retiredStudy.includes(`/data-atlas/${source.page_aliases.integrating_sensor_data}/`) ||
        (await Deno.readTextFile(`${root}/_site/sitemap.xml`)).includes("/studies/smart-building/")) {
      throw new Error("Smart Building must redirect to the current sensor topic and leave the sitemap");
    }
    for (const page of [...source.demo_pages, ...source.study_pages].filter((item) =>
      item.publication_status !== "private_evaluation")) {
      const html = await Deno.readTextFile(`${root}/_site${page.public_path}index.html`);
      const canonical = `https://www.data-science.lu${page.public_path}`;
      const platforms = JSON.stringify(page.sharing.platforms).replaceAll("&", "&amp;").replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("'", "&#39;");
      if (!html.includes(`rel="canonical" href="${canonical}"`) ||
          !html.includes(`property="og:url" content="${canonical}"`) ||
          !html.includes(`content="${page.open_graph.image_url}"`) ||
          !html.includes(`content="${page.pinterest.image_url}"`) ||
          !html.includes(`name="twitter:image" content="${page.twitter.image ?? `https://www.data-science.lu/data-atlas/${page.twitter.image_path}`}">`) ||
          !html.includes(`<meta name="share:platforms" content="${platforms}">`)) {
        throw new Error(`Missing population metadata for ${page.id}`);
      }
    }
    for (const [name, overview] of Object.entries(source.directory_pages) as [
      string, { public_path: string; seo: { title: string; description: string; canonical_url: string },
        menu_title: string },
    ][]) {
      const html = await Deno.readTextFile(`${root}/_site${overview.public_path}index.html`);
      const sectionTitle = name === "demos" ? "Demos" : "Studies";
      const socialTitle = `${sectionTitle} social card | Data-Science.lu`;
      const missing = [
        ["SEO title", `<title>${overview.seo.title}</title>`],
        ["SEO description", `name="description" content="${overview.seo.description}"`],
        ["canonical", `rel="canonical" href="${overview.seo.canonical_url}"`],
        ["social title", `property="og:title" content="${socialTitle}"`],
        ["social description", `property="og:description" content="${sectionTitle} social-card description"`],
        ["social image", 'property="og:image" content="https://www.data-science.lu/assets/social/home-disciplines.png"'],
      ].filter(([, value]) => !html.includes(value)).map(([label]) => label);
      if (missing.length) {
        const ogDescription = html.match(/<meta property="og:description" content="([^"]*)">/)?.[1] ?? "missing";
        throw new Error(`Directory metadata is incorrect for ${name}: ${missing.join(", ")} (og:description=${ogDescription})`);
      }
      const data = html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
      const graph = data ? JSON.parse(data)["@graph"] : [];
      if (!graph.some((entry: { "@type": string; description: string }) =>
        entry["@type"] === "CollectionPage" && entry.description === overview.seo.description)) {
        throw new Error(`Directory structured data is incorrect for ${name}`);
      }
    }

    const publishedCatalog = await Deno.readTextFile(`${root}/_site/${CATALOGUE_PATH}`);
    if (publishedCatalog.includes(privateDemo.id) || publishedCatalog.includes(privateDemo.source_path) ||
        publishedCatalog.includes(privateDemo.public_path)) {
      throw new Error("The published catalogue must exclude private demo references");
    }
    if ((await Deno.readTextFile(`${root}/_site/sitemap.xml`)).includes(privateDemo.public_path.slice(0, -1)) ||
        (await Deno.readTextFile(`${root}/_site/search.json`)).includes(privateDemo.public_path.slice(1))) {
      throw new Error("Private demos must not appear in sitemap or search");
    }
    try {
      await Deno.stat(`${root}/_site/assets/data_atlas/${privateDemo.source_path}`);
      throw new Error("A stale private guest remains in publication output");
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
    try {
      await Deno.stat(`${root}/_site${privateDemo.public_path}index.html`);
      throw new Error("A stale private demo route remains in publication output");
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
    for (const path of [privateDemo.open_graph.image_path, privateDemo.pinterest.image_path]) {
      for (const base of ["_site/assets/data_atlas", "_site/data-atlas"]) {
        try {
          await Deno.stat(`${root}/${base}/${path}`);
          throw new Error(`A private demo image remains in publication output: ${base}/${path}`);
        } catch (error) {
          if (!(error instanceof Deno.errors.NotFound)) throw error;
        }
        const artwork = path.replace(/^png\//, "sharing-artwork/").replace(/\.png$/, ".svg");
        try {
          await Deno.stat(`${root}/_site/assets/data_atlas/${artwork}`);
          throw new Error(`Private demo artwork remains in publication output: ${artwork}`);
        } catch (error) {
          if (!(error instanceof Deno.errors.NotFound)) throw error;
        }
      }
    }
    const demosRedirect = await Deno.readTextFile(`${root}/_site/assets/data_atlas/demos/index.html`);
    if (!demosRedirect.includes('location.replace("/demos/"+location.search+location.hash)') ||
        demosRedirect.includes("private demo")) {
      throw new Error("The supplied demos directory must redirect without retaining private entries");
    }
    const readerRedirect = await Deno.readTextFile(`${root}/_site/assets/data_atlas/index.html`);
    const readerScript = readerRedirect.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    const readerLocation = { search: "?source=bookmark", hash: "#measure_additivity", target: "",
      replace(value: string) { this.target = value; } };
    if (readerScript) new Function("location", readerScript)(readerLocation);
    if (readerLocation.target !== "/data-atlas/measure_additivity/?source=bookmark#measure_additivity" ||
        !readerRedirect.includes('name="robots" content="noindex,nofollow"')) {
      throw new Error("The legacy reader must redirect to the integrated Atlas with its query and fragment");
    }
    for (const [hash, expected] of [
      ["#measure_additivity--example", "/data-atlas/measure_additivity/?source=bookmark#measure_additivity--example"],
      ["#integrating_sensor_data", "/data-atlas/home_assistant/?source=bookmark#integrating_sensor_data"],
      ["#unknown-fragment", "/data-atlas/?source=bookmark#unknown-fragment"],
      ["#%invalid", "/data-atlas/?source=bookmark#%invalid"],
    ]) {
      readerLocation.hash = hash;
      if (readerScript) new Function("location", readerScript)(readerLocation);
      if (readerLocation.target !== expected) throw new Error(`Incorrect legacy reader redirect: ${hash}`);
    }
    try {
      await Deno.stat(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/templates`);
      throw new Error("The demo template directory must not be published");
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
    for (const path of ["atlas-manifest.json", "changes-content.md", "changes-technical.md", "changes-git-messages.md",
      "version.txt", "review", "release-history", "blog.html", "blog.css", "blog.js",
      "atlas.js", "atlas-offline.js", "atlas-reader.css", "atlas-reader.js", "snippet-editor.js",
      "compare.html", "compare.css", "compare.js",
      "Data_Atlas_v253_Changes.pdf", "Data_Atlas_v254_Changes.pdf"]) {
      try {
        await Deno.stat(`${root}/_site/assets/data_atlas/${path}`);
        throw new Error(`Private Atlas source must not be published: ${path}`);
      } catch (error) {
        if (!(error instanceof Deno.errors.NotFound)) throw error;
      }
    }
    if (await Deno.readTextFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/source/templates/example.txt`) !== "educational source") {
      throw new Error("Educational files in nested namesake directories must be preserved");
    }
    if (!(await Deno.readTextFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/compare-js.html`)).includes("Comparison")) {
      throw new Error("The demo comparison viewer must remain published");
    }
    for (const prefix of ["", "fr/", "de/"]) {
      for (const folder of ["demo", "demos"]) {
        const redirect = await Deno.readTextFile(`${root}/_site/${prefix}${folder}/luxembourg-population.html`);
        const destination = `/${prefix}demos/business_intelligence/`;
        const script = redirect.match(/<script>([\s\S]*?)<\/script>/)?.[1];
        const location = { search: "?year=2026", hash: "#compare-js", target: "",
          replace(value: string) { this.target = value; } };
        if (script) new Function("location", script)(location);
        if (!redirect.includes(`href="https://www.data-science.lu${destination}"`) ||
            !redirect.includes(`http-equiv="refresh" content="1;url=${destination}"`) ||
            location.target !== `${destination}?year=2026#compare-js`) {
          throw new Error(`The old ${prefix}population URL must redirect with its search and fragment`);
        }
      }
    }
    for (const prefix of ["", "fr/", "de/"]) {
      for (const [legacy, destination] of [
        ["luxembourg-population", `/${prefix}demos/business_intelligence/`],
        ["luxembourg-population-ds-ml", "/demos/machine_learning/"],
      ]) {
        const redirect = await Deno.readTextFile(`${root}/_site/${prefix}demos/${legacy}/index.html`);
        const script = redirect.match(/<script>([\s\S]*?)<\/script>/)?.[1];
        const location = { search: "?year=2026", hash: "#explore", target: "",
          replace(value: string) { this.target = value; } };
        if (script) new Function("location", script)(location);
        if (!redirect.includes('name="robots" content="noindex,follow"') ||
            location.target !== `${destination}?year=2026#explore`) {
          throw new Error(`Incorrect redirect for ${prefix}${legacy}`);
        }
      }
    }
    for (const path of ["Demo-Luxembourg-Population/index.html", "demos/luxembourg-population/index.html"]) {
      const sourceHtml = await Deno.readTextFile(`${root}/assets/data_atlas/${path}`);
      const outputHtml = await Deno.readTextFile(`${root}/_site/assets/data_atlas/${path}`);
      if (sourceHtml !== standaloneIndex ||
          !outputHtml.includes('rel="canonical" href="https://www.data-science.lu/demos/business_intelligence/"') ||
          !outputHtml.includes('property="og:url" content="https://www.data-science.lu/demos/business_intelligence/"')) {
        throw new Error(`Incorrect standalone demo metadata: ${path}`);
      }
    }
    for (const path of [
      "Demo-Luxembourg-Population/benchmark.html",
      "Demo-Luxembourg-Population/source/report.html",
    ]) {
      const sourceHtml = await Deno.readTextFile(`${root}/assets/data_atlas/${path}`);
      const outputHtml = await Deno.readTextFile(`${root}/_site/assets/data_atlas/${path}`);
      if (sourceHtml.includes("noindex,nofollow") ||
          !outputHtml.includes('name="robots" content="noindex,nofollow"')) {
        throw new Error(`Standalone demo HTML must remain source-owned and become noindex: ${path}`);
      }
    }
    if (await Deno.readTextFile(`${root}/assets/data_atlas/Demo-Luxembourg-Population/demo.js`) !== standaloneScript ||
        !(await Deno.readTextFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/demo.js`))
          .includes("'/demos/business_intelligence/'")) {
      throw new Error("Standalone sharing must use the directory URL without modifying the source");
    }
    if (await Deno.readTextFile(`${root}/assets/data_atlas/Demo-Luxembourg-Population/source/source.css`) !== "pre { color: black; }" ||
        await Deno.readTextFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/source/source.css`) !==
          '@import url("/assets/population-demo-source.css");\npre { color: black; }') {
      throw new Error("The published source stylesheet must load the site theme without changing the supplied file");
    }
    for (const [name, content] of [["split-view.js", "site split controller"], ["split-view.css", "site split styles"],
      ["example-groups.js", "site example groups"], ["atlas-explorers.js", "site explorer controller"],
      ["atlas-explorers.css", "site explorer styles"]]) {
      if (await Deno.readTextFile(`${root}/_site/assets/data_atlas/${name}`) !== content) {
        throw new Error(`The shared ${name} URL must publish the site-owned component`);
      }
    }
    if (await Deno.readTextFile(`${root}/_site/assets/atlas-catalog.js`) !== "site runtime") {
      throw new Error("The Atlas runtime was not published at its existing URL");
    }
    if (await Deno.readTextFile(`${root}/_site/assets/atlas-reader.css`) !== "body { color: red; }") {
      throw new Error("The Atlas stylesheet was not published");
    }
    const implementationCss = await Deno.readTextFile(`${root}/_site/assets/atlas-implementation.css`);
    if (!implementationCss.includes(`[data-atlas-topic=${source.page_aliases.integrating_sensor_data}]`) ||
        !implementationCss.includes(".wearMatrix") || !implementationCss.includes(".wearCode pre code")) {
      throw new Error("The supplied implementation styles were not adapted for the site");
    }
    if (implementationCss.includes("#content .snippet:not(.du-editor) pre code span")) {
      throw new Error("The supplied base colour must not override site syntax highlighting");
    }
    if (await Deno.readTextFile(`${root}/_site/sample_data/example.csv`) !== "id\n1\n") {
      throw new Error("The supplied sample data was not published at the domain root");
    }
    if (await Deno.readTextFile(`${root}/assets/data_atlas/sample_data/population_plots/lu-feature-preparation-3.svg`) !== "retired original") {
      throw new Error("The original chart must remain unchanged");
    }
    for (const prefix of ["_site/sample_data", "_site/assets/data_atlas/sample_data"]) {
      try {
        await Deno.stat(`${root}/${prefix}/population_plots/lu-feature-preparation-3.svg`);
        throw new Error("A retired chart was published");
      } catch (error) {
        if (!(error instanceof Deno.errors.NotFound)) throw error;
      }
    }
    if (await Deno.readTextFile(`${root}/_site/sample_data/project/pyproject.toml`) !== "[project]\n") {
      throw new Error("Nested sample data was not published");
    }
    if ([...(await Deno.readFile(`${root}/_site/sample_data/project/example.bin`))].join() !== "0,1,255") {
      throw new Error("Binary sample data must be published byte-for-byte");
    }
    if (await Deno.readTextFile(`${root}/_site/assets/population-share-demo.js`) !== "export const share = true;" ||
        await Deno.readTextFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/vendor/nested.js`) !== "worker" ||
        await Deno.readTextFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/vendor/engine.json`) !== '{"path":"engine-test.bin"}' ||
        [...await Deno.readFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/worker.wasm`)].join() !== "0,1,255" ||
        [...await Deno.readFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/vendor/engine-test.bin`)].join() !== "31,139,0,255") {
      throw new Error("Demo files and nested binary assets must be published unchanged");
    }
    for (const [path, content] of [
      ["saved-sql.js", "BI saved SQL result"],
      ["ds/saved-sql.js", "DS saved SQL result"],
    ]) {
      if (await Deno.readTextFile(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/${path}`) !== content) {
        throw new Error(`Missing or modified saved SQL result: ${path}`);
      }
    }
    for (const path of ["vendor/duckdb-mvp.wasm", "source/reshape.sql"]) {
      if (await Deno.readTextFile(`${root}/assets/data_atlas/Demo-Luxembourg-Population/${path}`) !== "obsolete") {
        throw new Error("Supplied files must remain unchanged");
      }
      for (const directory of ["templates", "website-changes"]) {
        try {
          await Deno.stat(`${root}/_site/assets/data_atlas/${directory}`);
          throw new Error(`Atlas ${directory} must not be published`);
        } catch (error) {
          if (!(error instanceof Deno.errors.NotFound)) throw error;
        }
      }
      const demoHtml = await Deno.readTextFile(`${root}/_site/demos/business_intelligence/index.html`);
      if (!demoHtml.includes(`content="${populationDemo.open_graph.image_url}"`) ||
          !demoHtml.includes('property="og:url" content="https://www.data-science.lu/demos/business_intelligence/"') ||
          !demoHtml.includes(`content="${populationDemo.pinterest.image_url}"`) ||
          !demoHtml.includes('name="share:caption"')) {
        throw new Error("Demo page must publish catalogue sharing metadata at its canonical URL");
      }
      try {
        await Deno.stat(`${root}/_site/assets/data_atlas/Demo-Luxembourg-Population/${path}`);
        throw new Error(`Obsolete demo file was published: ${path}`);
      } catch (error) {
        if (!(error instanceof Deno.errors.NotFound)) throw error;
      }
    }
    if (new Set(topics.map((topic: { id: string }) => topic.id)).size !== topics.length) {
      throw new Error("Atlas topic IDs must be unique");
    }
    const tools = source.chapters.find((chapter: { id: string }) => chapter.id === "tools");
    const expectedTools = [
      tools.landing_page,
      ...tools.groups.flatMap((group: { landing_page: { id: string }; infographics: { id: string }[]; further?: { id: string } }) =>
        [group.landing_page, ...group.infographics, group.further].filter(Boolean)),
      tools.other_tools,
    ].map((topic: { id: string }) => topic.id);
    const expectedToolIds = new Set(expectedTools);
    const actualTools = topics.filter((topic: { id: string }) => expectedToolIds.has(topic.id))
      .map((topic: { id: string }) => topic.id);
    if (actualTools.join("\0") !== expectedTools.join("\0")) {
      throw new Error(`Tools topics must follow group order, with the directory last: ${actualTools.join(", ")}`);
    }
    if (await Deno.readTextFile(`${root}/_site/data-atlas/preserved-generated/index.html`) !== "keep this generated page") {
      throw new Error("Publishing must not clean previously generated pages");
    }
    try {
      await Deno.stat(`${root}/_site/assets/data_atlas/metadata`);
      throw new Error("Supplier metadata inputs must not be published");
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
    const publishing = tools.groups.find((group: { landing_page: { id: string } }) =>
      group.landing_page.id === "publishing-overview");
    for (const [asset, output] of [
      [publishing.landing_page.path, "data-atlas"],
      [publishing.landing_page.png_path, "assets/data_atlas"],
      [publishing.landing_page.open_graph.image_path, "data-atlas"],
      [publishing.landing_page.pinterest.image_path, "data-atlas"],
    ]) {
      const sourceBytes = await Deno.readFile(new URL(`../assets/data_atlas/${asset}`, import.meta.url));
      const outputBytes = await Deno.readFile(`${root}/_site/${output}/${asset}`);
      if (sourceBytes.length !== outputBytes.length || sourceBytes.some((byte, index) => byte !== outputBytes[index])) {
        throw new Error(`New Tools artwork was not published unchanged: ${asset}`);
      }
    }
    for (const [alias, target] of Object.entries(source.page_aliases ?? {})) {
      for (const path of [`data-atlas/${alias}/index.html`, `share/${alias}.html`]) {
        const html = await Deno.readTextFile(`${root}/_site/${path}`);
        if (!html.includes(`url=/data-atlas/${target}/`) || !html.includes('name="robots" content="noindex,follow"')) {
          throw new Error(`Missing alias redirect: ${path}`);
        }
        const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
        if (!script) throw new Error(`Missing alias URL-state redirect: ${path}`);
        const location = { search: "?source=bookmark", hash: "#example", destination: "",
          replace(value: string) { this.destination = value; } };
        new Function("location", script)(location);
        if (location.destination !== `/data-atlas/${target}/?source=bookmark#example`) {
          throw new Error(`Alias must retain query and fragment: ${path}`);
        }
      }
    }
    const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
    for (const topic of topics) {
      const share = await Deno.readTextFile(`${root}/_site${topic.share.url_path}index.html`);
      const old = await Deno.readTextFile(`${root}/_site/share/${topic.id}.html`);
      const url = `https://www.data-science.lu${topic.share.url_path}`;
      const image = topic.open_graph.image_url;
      const destination = `/data-atlas/#${topic.id}`;
      if (!share.includes(`<link rel="canonical" href="${url}">`) ||
          !share.includes(`<title>${escape(topic.seo.title)}</title>`) ||
          !share.includes(`<meta name="description" content="${escape(topic.seo.description)}">`) ||
          !share.includes(`<meta name="robots" content="${escape(topic.seo.robots)}">`) ||
          !share.includes(`<meta property="og:title" content="${escape(topic.open_graph.title)}">`) ||
          !share.includes(`<meta property="og:url" content="${url}">`) ||
          !share.includes(`<meta property="og:image" content="${image}">`) ||
          !share.includes(`<meta property="og:image:width" content="${topic.open_graph.image_width}">`) ||
          !share.includes(`<meta property="og:image:height" content="${topic.open_graph.image_height}">`) ||
          !share.includes(`<meta property="og:image:alt" content="${escape(topic.open_graph.image_alt)}">`) ||
          !share.includes(`<meta property="article:author" content="${escape(topic.open_graph.author)}">`) ||
          (topic.open_graph.modified_time && !share.includes(`<meta property="article:modified_time" content="${topic.open_graph.modified_time}">`)) ||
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
      const redirect = `<meta http-equiv="refresh" content="0;url=${destination}">`;
      if (share.includes("location.replace") || !share.includes(redirect) ||
          share.indexOf(`<meta property="og:image" content="${image}">`) > share.indexOf(redirect) ||
          !share.includes(`<h1>${escape(topic.seo.h1)}</h1>`) ||
          !share.includes('id="atlas-topic-share"') ||
          !share.includes('src="/assets/atlas-topic.js"') ||
          (topic.png_path && !share.includes(`src="/assets/data_atlas/${topic.png_path}"`))) {
        throw new Error(`Invalid topic redirect or fallback page for ${topic.id}`);
      }
      if ((share.match(/src="\/assets\/adsense-placement\.js"/g) ?? []).length !== 1 ||
          !share.includes('type="text/plain" cookie-consent="targeting" src="/assets/adsense-placement.js"') ||
          !share.includes('type="text/plain" cookie-consent="targeting" async src="https://pagead2.googlesyndication.com/') ||
          !share.includes('"consent_type":"express"') || !share.includes('id="open_preferences_center"')) {
        throw new Error(`Missing consent-gated advertisement or preferences for ${topic.id}`);
      }
      if (topic.explanation?.summary && !share.includes(escape(topic.explanation.summary))) {
        throw new Error(`Missing topic explanation for ${topic.id}`);
      }
      const structured = JSON.parse(share.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "null");
      const webPage = structured?.["@graph"]?.find((node: { "@type": string }) => node["@type"] === "WebPage");
      const lesson = structured?.["@graph"]?.find((node: { "@type": string[] }) => Array.isArray(node["@type"]) && node["@type"].includes("LearningResource"));
      const breadcrumbs = structured?.["@graph"]?.find((node: { "@type": string }) => node["@type"] === "BreadcrumbList");
      const sourcePage = topic.seo.json_ld["@graph"].find((node: { "@type": string }) => node["@type"] === "WebPage");
      if (JSON.stringify(structured) !== JSON.stringify(topic.seo.json_ld) ||
          webPage?.url !== url || JSON.stringify(webPage.primaryImageOfPage) !== JSON.stringify(sourcePage.primaryImageOfPage) ||
          lesson?.author?.["@id"] !== "https://www.data-science.lu/about.html#person" ||
          lesson?.author?.name !== topic.seo.json_ld["@graph"].find((node: { "@type": string[] }) =>
            Array.isArray(node["@type"]) && node["@type"].includes("LearningResource")).author.name ||
          !lesson?.educationalUse || !lesson?.teaches?.length ||
          lesson?.datePublished !== (topic.editorial.published_on ?? undefined) ||
          (topic.editorial.published_on
            ? !share.includes(`property="article:published_time" content="${topic.editorial.published_on}"`)
            : share.includes('property="article:published_time"')) ||
          lesson?.dateModified !== (topic.editorial.last_major_update_on ?? undefined) ||
          breadcrumbs?.itemListElement?.[0]?.item !== topic.seo.json_ld["@graph"].find(
            (node: { "@type": string }) => node["@type"] === "BreadcrumbList").itemListElement[0].item ||
          !share.includes('name="fediverse:creator" content="@datascience_lu@mastodon.social"') ||
          !share.includes('<nav aria-label="Breadcrumb">') || !share.includes('<html lang="en-GB">')) {
        throw new Error(`Incorrect structured data or breadcrumbs for ${topic.id}`);
      }
      if (JSON.stringify(webPage.hasPart) !== JSON.stringify(sourcePage.hasPart)) {
        throw new Error(`Incorrect structured graphic metadata for ${topic.id}`);
      }
      for (const item of topic.gap?.topics ?? []) {
        if (!share.includes(escape(item.title)) || !share.includes(escape(item.body))) {
          throw new Error(`Missing further-reading content for ${topic.id}`);
        }
      }
    }
    for (const id of ["statistics_overview", "descriptive_statistics_intro", "ab_testing", "stat-further", "python-further", "sql-further", "git-further", "other-tools"]) {
      if (!topics.some((topic: { id: string }) => topic.id === id)) throw new Error(`Missing grouped topic ${id}`);
    }
    const retiredRedirect = await Deno.readTextFile(`${root}/_site/retired-code-snippets-analysis.html`);
    const oldAtlas = await Deno.readTextFile(`${root}/_site/data-atlas.html`);
    const oldAtlasScript = oldAtlas.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    if (!oldAtlasScript) throw new Error("Missing old Atlas redirect");
    const oldAtlasLocation = {
      hash: "#feature_preparation", search: "?source=old", destination: "",
      replace(value: string) { this.destination = value; },
    };
    new Function("location", oldAtlasScript)(oldAtlasLocation);
    if (oldAtlasLocation.destination !== "/data-atlas/?source=old#feature_preparation" ||
        !oldAtlas.includes('rel="canonical" href="https://www.data-science.lu/data-atlas/"')) {
      throw new Error("The old Atlas URL did not preserve its query and fragment");
    }
    const retiredScript = retiredRedirect.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    if (!retiredScript) throw new Error("Missing archived page redirect");
    const archivedLocation = {
      hash: "#operational-and-analytical-queries",
      search: "?source=old",
      destination: "",
      replace(value: string) { this.destination = value; },
    };
    new Function("location", retiredScript)(archivedLocation);
    if (archivedLocation.destination !== "/data-atlas/?source=old#oltp_vs_olap") {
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
    if (statsLocation.destination !== "/data-atlas/#statistics_overview") {
      throw new Error(`Incorrect Statistics chapter redirect: ${statsLocation.destination}`);
    }
    statsLocation.hash = "#descriptive-statistics-and-probability";
    new Function("location", statsScript)(statsLocation);
    if (String(statsLocation.destination) !== "/data-atlas/#descriptive_statistics") {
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
    if (location.destination !== "/data-atlas/?source=old#data_visualization_principles") {
      throw new Error(`Incorrect redirect: ${location.destination}`);
    }
    location.hash = "#python-overview";
    new Function("location", script)(location);
    if (String(location.destination) !== "/data-atlas/?source=old#python-overview") {
      throw new Error(`Incorrect group landing redirect: ${location.destination}`);
    }
    location.hash = "#stat-further";
    new Function("location", script)(location);
    if (String(location.destination) !== "/data-atlas/?source=old#stat-further") {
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
        sitemap.includes("/data-atlas.html") || sitemap.includes("/data-atlas/index.html") ||
        sitemap.includes("/demo.html") || sitemap.includes("2026-12-21T01:00:00Z") ||
        sitemap.split("<loc>https://www.data-science.lu/data-atlas/</loc>").length !== 2) {
      throw new Error(`Incorrect sitemap: ${sitemap}`);
    }
    for (const topic of topics) {
      if (sitemap.split(`<loc>https://www.data-science.lu${topic.share.url_path}</loc>`).length !== 2) {
        throw new Error(`Topic missing or duplicated in sitemap: ${topic.id}`);
      }
      const entry = sitemap.match(new RegExp(`<url><loc>https://www\\.data-science\\.lu${topic.share.url_path}</loc>(.*?)</url>`))?.[1];
      if (entry === undefined) throw new Error(`Missing sitemap entry for ${topic.id}`);
      const images = [...entry.matchAll(/<image:image><image:loc>([^<]+)<\/image:loc><\/image:image>/g)]
        .map((match) => match[1]);
      if (JSON.stringify(images) !== JSON.stringify([topic.pinterest.image_url])) {
        throw new Error(`Incorrect sitemap images for ${topic.id}: ${images.join(", ")}`);
      }
      const modified = topic.editorial.sitemap_lastmod_on === undefined
        ? topic.editorial.last_major_update_on ?? undefined : topic.editorial.sitemap_lastmod_on ?? undefined;
      if ((entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? undefined) !== modified) {
        throw new Error(`Incorrect sitemap modification date for ${topic.id}`);
      }
    }
    let previousToolPosition = -1;
    for (const id of expectedTools) {
      const position = sitemap.indexOf(`<loc>https://www.data-science.lu/data-atlas/${id}/</loc>`);
      if (position <= previousToolPosition) throw new Error(`Tools sitemap order is incorrect at ${id}`);
      previousToolPosition = position;
    }
    const topicsDirectory = await Deno.readTextFile(`${root}/_site/atlas-topics.html`);
    for (const topic of topics) {
      if (topicsDirectory.split(`href="${topic.share.url_path}"`).length !== 2) {
        throw new Error(`Topic missing or duplicated in directory: ${topic.id}`);
      }
    }
    if (!topicsDirectory.includes("<h2>Data Atlas</h2>") ||
        !topicsDirectory.includes(`<h2>${escape(source.chapters[0].name)}</h2>`)) {
      throw new Error("Atlas directory is not categorized");
    }
    for (const prefix of ["", "fr/", "de/"]) {
      if (!sitemap.includes(`<loc>https://www.data-science.lu/${prefix}demos/business_intelligence/</loc>`) ||
          sitemap.includes(`<loc>https://www.data-science.lu/${prefix}demos/luxembourg-population/index.html</loc>`)) {
        throw new Error(`Incorrect population demo sitemap URL: ${prefix}`);
      }
      const demo = await Deno.readTextFile(`${root}/_site/${prefix}demo.html`);
      if (!demo.includes('name="robots" content="noindex,follow"') ||
          !demo.includes('property="og:site_name" content="Data-Science.lu"')) {
        throw new Error(`Invalid demo metadata: ${prefix}`);
      }
      const population = await Deno.readTextFile(`${root}/_site/${prefix}demos/business_intelligence/index.html`);
      const canonical = `https://www.data-science.lu/${prefix}demos/business_intelligence/`;
      if (!population.includes(`<link rel="canonical" href="${canonical}">`) ||
          !population.includes(`<meta property="og:url" content="${canonical}">`) ||
          !population.includes(`"@id":"${canonical}","url":"${canonical}"`) ||
          !["", "fr/", "de/"].every((language) =>
            population.includes(`href="https://www.data-science.lu/${language}demos/business_intelligence/" data-site-hreflang`))) {
        throw new Error(`Incorrect population demo canonical or language metadata: ${prefix}`);
      }
      const pin = populationDemo.pinterest;
      const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      for (const [field, value] of [["title", pin.title], ["description", pin.description], ["image", pin.image_url], ["alt", pin.image_alt]]) {
        if (!population.includes(`<meta name="share:pinterest-${field}" content="${escape(value)}">`)) {
          throw new Error(`Missing ${field} Pinterest metadata in ${prefix}population demo`);
        }
        if (!population.includes(`<meta name="share:threads-tag" content="${escape(populationDemo.sharing.threads_tag)}">`)) {
          throw new Error(`Missing Threads topic in ${prefix}population demo`);
        }
      }
    }
    if (/<loc>[^<]*#[^<]*<\/loc>/.test(sitemap)) throw new Error("Fragment URL listed in sitemap");
    const again = await publish();
    if (!again.success) throw new Error(decoder.decode(again.stderr));
    const republishedSitemap = await Deno.readTextFile(`${root}/_site/sitemap.xml`);
    const search = JSON.parse(await Deno.readTextFile(`${root}/_site/search.json`));
    if (search.length !== topics.length + 6 ||
        search.filter((entry: { href: string; objectID: string }) =>
          entry.href === "data-atlas/" && entry.objectID === "data-atlas/").length !== 1 ||
        search.filter((entry: { href: string }) => entry.href === "data-atlas/data_disciplines/").length !== 1 ||
        ["", "fr/", "de/"].some((prefix) => !search.some((entry: { href: string; objectID: string }) =>
          entry.href === `${prefix}demos/business_intelligence/#compare-js` && entry.objectID === entry.href))) {
      throw new Error("Atlas search entries are missing or duplicated");
    }
    const directoryEntry = search.find((entry: { href: string }) => entry.href === "demos/index.html");
    if (directoryEntry?.title !== source.directory_pages.demos.seo.display_title ||
        !directoryEntry.text.includes("Existing directory text")) {
      throw new Error("Directory search must retain its text and use the authored display title");
    }
    for (const topic of topics) {
      const entry = search.find((item: { href: string }) => item.href === topic.share.url_path.slice(1));
      const title = topic.seo.display_title;
      if (entry?.title !== title || !entry.text.includes(topic.seo.h1)) {
        throw new Error(`Incorrect search title or heading for ${topic.id}`);
      }
      if (republishedSitemap.split(`<loc>https://www.data-science.lu${topic.share.url_path}</loc>`).length !== 2) {
        throw new Error(`Republishing duplicated or removed topic ${topic.id}`);
      }
    }
    const page = await Deno.readTextFile(`${root}/_site/Data preparations/example.html`);
    if (!page.includes('rel="canonical" href="https://www.data-science.lu/Data%20preparations/example.html"')) {
      throw new Error("Missing canonical URL");
    }
    const home = await Deno.readTextFile(`${root}/_site/index.html`);
    const blog = await Deno.readTextFile(`${root}/_site/blog.html`);
    if (!home.includes('href="/demos/business_intelligence/?year=2026#compare-js"')) {
      throw new Error("Demo links must use the directory URL and preserve query and fragment");
    }
    if (!home.includes('name="share:hashtags" content="DataScienceLU DataDisciplines Python"') ||
        !blog.includes('rel="canonical" href="https://www.data-science.lu/blog.html"') ||
        !blog.includes('property="og:url" content="https://www.data-science.lu/blog.html"') ||
        !blog.includes('name="share:url" content="https://www.data-science.lu/blog.html"') ||
        !blog.includes('name="share:hashtags" content="DataScienceLU DataDisciplines Python"') ||
        !blog.includes('property="og:image" content="https://www.data-science.lu/assets/social/home-disciplines.png"') ||
        !blog.includes('property="og:title" content="Blog | Data-Science.lu"') ||
        !blog.includes('property="og:description" content="Atlas history"') ||
        !blog.includes('name="description" content="Atlas history"')) {
      throw new Error("Blog listing does not use its own metadata");
    }
    if (!home.includes('rel="me" href="https://mastodon.social/@datascience_lu"') ||
        !home.includes('hreflang="fr" href="https://www.data-science.lu/fr/index.html"') ||
        !home.includes('hreflang="x-default" href="https://www.data-science.lu/"') ||
        (home.match(/id="site-structured-data"/g) ?? []).length !== 1 ||
        (home.match(/name="fediverse:creator"/g) ?? []).length !== 1) {
      throw new Error("Homepage identity metadata is missing or duplicated");
    }
    const frenchHome = await Deno.readTextFile(`${root}/_site/fr/index.html`);
    if (!frenchHome.includes('hreflang="en" href="https://www.data-science.lu/"') ||
        !frenchHome.includes('property="og:locale" content="fr_FR"') ||
        (frenchHome.match(/hreflang="fr"/g) ?? []).length !== 1) {
      throw new Error("French homepage alternates are missing or duplicated");
    }
    const blogGraph = JSON.parse(blog.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "null");
    const blogItems = blogGraph["@graph"].find((item: { "@type": string }) => item["@type"] === "ItemList");
    const eligible = topics.filter((topic: { editorial: { blog_status: string } }) => topic.editorial.blog_status !== "excluded");
    if (blogItems?.itemListElement?.length !== eligible.length ||
        blogItems.itemListElement.some((item: { item: string }) => !eligible.some((topic: { share: { url: string } }) => item.item === topic.share.url))) {
      throw new Error("Blog structured listing does not match the Atlas catalogue");
    }
    if (!(await Deno.stat(`${root}/_site/data-atlas/png/data_disciplines_pinterest.png`)).isFile ||
        !(await Deno.stat(`${root}/_site/data-atlas/pinterest/data_disciplines_pinterest.png`)).isFile) {
      throw new Error("Available Pinterest image was not published");
    }
    if (!home.includes('Cookie Preferences</a> · <a href="/sharable-pages.html">Sharable pages</a>')) {
      throw new Error("Missing sharing directory link next to cookie preferences");
    }
    const directory = await Deno.readTextFile(`${root}/_site/sharable-pages.html`);
    if (!directory.includes('name="robots" content="noindex,follow"') ||
        !directory.includes('name="share:facebook-app-id" content=""') ||
        (directory.match(/src="\/assets\/atlas-share\.js"/g) ?? []).length !== 1 ||
        !directory.includes("<dt>og:image</dt>") || !directory.includes("<dt>canonical</dt>") ||
        !directory.includes("<dt>JSON-LD</dt>") || !directory.includes("<dt>robots</dt>") ||
        !directory.includes('aria-label="Share" title="Share"><i class="bi bi-share" aria-hidden="true"></i>') ||
        !directory.includes('data-share-hashtag=') || !directory.includes('id="share-filter-category"') ||
        !directory.includes('id="share-filter-language"') || !directory.includes('id="share-filter-hashtag"') ||
        !directory.includes('<figcaption>Pinterest</figcaption>') ||
        !directory.includes('id="share-image-social" checked') ||
        !directory.includes('id="share-image-download"') || !directory.includes('id="share-image-pinterest" checked') ||
        !directory.includes('data-share-image="download" hidden><a href="/assets/data_atlas/png/data_disciplines.png"') ||
        !directory.includes('"pageUrl":"https://www.data-science.lu/demos/self-service-bi/"') ||
        directory.includes('"pageUrl":"https://www.data-science.lu/studies/smart-building/"') ||
        ["/demo.html", "/fr/demo.html", "/de/demo.html"].some((path) =>
          directory.includes(`href="${path}"`) || directory.includes(`"pageUrl":"https://www.data-science.lu${path}"`)) ||
        sitemap.includes("/sharable-pages.html")) {
      throw new Error("Invalid sharing directory");
    }
    const topicsCard = [...directory.matchAll(/<article class="share-directory-card"[^>]*>[\s\S]*?<\/article>/g)]
      .find((match) => match[0].includes('"pageUrl":"https://www.data-science.lu/atlas-topics.html"'))?.[0];
    if (!topicsCard?.includes('<a href="/atlas-topics.html">Open page</a>')) {
      throw new Error("The Atlas topics sharing card must open the topics directory");
    }
    const demoCard = [...directory.matchAll(/<article class="share-directory-card"[^>]*>[\s\S]*?<\/article>/g)]
      .find((match) => match[0].includes('"pageUrl":"https://www.data-science.lu/demos/business_intelligence/"'))?.[0];
    if (!demoCard?.includes(`src="/data-atlas/${populationDemo.open_graph.image_path}"`) ||
        !demoCard.includes(`src="/data-atlas/${populationDemo.pinterest.image_path}"`) ||
        !demoCard.includes(`data-pin-media="${populationDemo.pinterest.image_url}"`) ||
        !demoCard.includes('data-pin-url="https://www.data-science.lu/demos/business_intelligence/"')) {
      throw new Error("The demo sharing card must use its published social and Pinterest images");
    }
    if (!demoCard.includes(`"platforms":${JSON.stringify(populationDemo.sharing.platforms)}`)) {
      throw new Error("The demo sharing card must preserve platform-specific text");
    }
    const rootPin = source.root_pages[0].pinterest;
    const topicHtml = await Deno.readTextFile(`${root}/_site${source.root_pages[0].share.url_path}index.html`);
    const escapedDescription = rootPin.description.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    if (!topicHtml.includes(`name="share:pinterest-title" content="${rootPin.title}"`) ||
        !topicHtml.includes(`data-pin-description="${escapedDescription}"`) ||
        !topicHtml.includes(`data-pin-media="${rootPin.image_url}"`) ||
        !topicHtml.includes(`data-pin-url="${source.root_pages[0].share.url}"`)) {
      throw new Error("Atlas topic images must expose the catalogue Pinterest metadata");
    }
    for (const [file, canonical] of [
      ["index.html", "https://www.data-science.lu/"],
      ["data-atlas/index.html", "https://www.data-science.lu/data-atlas/"],
      ["Data preparations/example.html", "https://www.data-science.lu/Data%20preparations/example.html"],
    ]) {
      const html = await Deno.readTextFile(`${root}/_site/${file}`);
      if (!html.includes(`<link rel="canonical" href="${canonical}">`)) {
        throw new Error(`Incorrect canonical URL in ${file}`);
      }
      for (const tag of [
        '<meta property="og:type" content="website">',
        `<meta property="og:url" content="${canonical}">`,
        '<meta property="og:site_name" content="Data-Science.lu">',
        '<meta property="og:title" content="Test &amp; title | Data-Science.lu">',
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
    await write("atlas/site-social.json", JSON.stringify({ "/data-atlas/index.html": social }));
    const missingSocial = await publish();
    if (missingSocial.success || !decoder.decode(missingSocial.stderr).includes("Missing or invalid site social metadata")) {
      throw new Error("Missing social metadata did not fail the build");
    }
    await write("atlas/site-social.json", JSON.stringify({
      "/index.html": social,
      "/data-atlas/index.html": social,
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
