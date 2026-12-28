const validator = new URL("./validate-seo.ts", import.meta.url);
const origin = "https://www.data-science.lu";

Deno.test("SEO validation rejects broken metadata and undiscoverable topics", async () => {
  const root = await Deno.makeTempDir();
  const write = async (path: string, value: string | Uint8Array) => {
    const file = `${root}/${path}`;
    await Deno.mkdir(file.slice(0, file.lastIndexOf("/")), { recursive: true });
    if (typeof value === "string") await Deno.writeTextFile(file, value);
    else await Deno.writeFile(file, value);
  };
  const page = (url: string, content = "", topic = false, svg = false) => {
    const graph = [
      { "@type": "WebPage", "@id": url,
        ...(svg ? { primaryImageOfPage: { "@type": "ImageObject", url: `${origin}/image.svg`, width: 400, height: 766 } } : {}) },
      { "@type": "WebSite", "@id": `${origin}/#website` },
      { "@type": "Organization", "@id": `${origin}/#publisher` },
      ...(topic ? [{ "@type": "BreadcrumbList" }, {
        "@type": ["Article", "LearningResource"], author: { "@id": `${origin}/about.html#person` },
      }] : []),
    ];
    const image = `${origin}/image.png`;
    return `<html lang="en"><head><title>Title</title><link rel="canonical" href="${url}">` +
      `<meta name="description" content="Description"><meta property="og:url" content="${url}">` +
      `<meta property="og:site_name" content="Data-Science.lu">` +
      `<meta property="og:title" content="Title"><meta property="og:description" content="Description">` +
      `<meta property="og:image" content="${image}"><meta property="og:image:alt" content="Image">` +
      `<meta property="og:image:width" content="1"><meta property="og:image:height" content="1">` +
      `<meta name="twitter:title" content="Title"><meta name="twitter:description" content="Description">` +
      `<meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="Image">` +
      (topic ? "" : '<meta property="og:locale" content="en_GB">') +
      (url.endsWith("/blog.html") ? `<meta name="share:url" content="${url}"><meta name="share:hashtags" content="DataScienceLU TheDataAtlas">` : "") +
      `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>` +
      `</head><body>${content}</body></html>`;
  };
  const topicUrl = `${origin}/data-atlas/example/`;
  const home = page(`${origin}/`, '<img src="/image.png" alt="Example">');
  const blog = page(`${origin}/blog.html`, '<article class="quarto-post blog-post"><a href="/data-atlas/example/">Example</a></article><a href="/atlas-topics.html">Topics</a>');
  const run = async () => {
    const command = new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-read", validator.pathname.replace(/^\/([A-Za-z]:)/, "$1")],
      cwd: root, stdout: "piped", stderr: "piped",
    });
    const result = await command.output();
    return { success: result.success, error: new TextDecoder().decode(result.stderr) };
  };
  try {
    await write("assets/data_atlas/infographics.json", JSON.stringify({
      root_pages: [{ id: "example", share: { url: topicUrl, url_path: "/data-atlas/example/" },
        editorial: { created_on: "2025-01-01", creation_basis: "release_history", change_type: "new", blog_status: "new", last_major_update_on: null } }],
      chapters: [],
    }));
    await write("_site/sitemap.xml", `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/blog.html</loc></url><url><loc>${origin}/atlas-topics.html</loc></url><url><loc>${topicUrl}</loc></url></urlset>`);
    const png = new Uint8Array(24);
    png.set([137, 80, 78, 71, 13, 10, 26, 10]);
    new DataView(png.buffer).setUint32(16, 1);
    new DataView(png.buffer).setUint32(20, 1);
    await write("_site/image.png", png);
    await write("_site/index.html", home);
    await write("_site/blog.html", blog);
    await write("_site/atlas-topics.html", page(`${origin}/atlas-topics.html`, '<a href="/data-atlas/example/">Navigation</a><!-- atlas-topics:start --><a href="/data-atlas/example/">Example</a><!-- atlas-topics:end -->'));
    await write("_site/data-atlas/example/index.html", page(topicUrl, "", true));
    await write("_site/sharable-pages.html", '<meta name="robots" content="noindex,follow">');
    for (const prefix of ["", "fr/", "de/"]) await write(`_site/${prefix}demo.html`, '<meta name="robots" content="noindex,follow">');
    await write("_site/assets/atlas-reader.html", '<meta name="robots" content="noindex,follow">');
    await write("_site/robots.txt", "User-agent: *\nAllow: /\n" +
      "Allow: /assets/social/\n" +
      "Disallow: /assets/\n" +
      "Disallow: /jupyterlite/\n");
    const valid = await run();
    if (!valid.success) throw new Error(valid.error);
    await write("_site/blog.html", blog.replace('<a href="/atlas-topics.html">Topics</a>', ""));
    const unlinkedDirectory = await run();
    if (unlinkedDirectory.success || !unlinkedDirectory.error.includes("Missing Atlas directory link from an indexed page")) {
      throw new Error(`Failed to detect unlinked Atlas directory: ${unlinkedDirectory.error}`);
    }
    await write("_site/blog.html", blog);
    await write("_site/probe/index.html", "<html></html>");
    await write("_site/old-probe.html",
      '<meta http-equiv="refresh" content="1;url=/probe"><script>location.replace("/probe/")</script>');
    const badRefresh = await run();
    if (badRefresh.success || !badRefresh.error.includes("Directory redirect missing trailing slash")) {
      throw new Error(`Failed to detect unslashed refresh redirect: ${badRefresh.error}`);
    }
    await write("_site/old-probe.html",
      '<meta http-equiv="refresh" content="1;url=/probe/"><script>location.replace("/probe"+location.search+location.hash)</script>');
    const badScript = await run();
    if (badScript.success || !badScript.error.includes("Directory redirect missing trailing slash")) {
      throw new Error(`Failed to detect unslashed JavaScript redirect: ${badScript.error}`);
    }
    await write("_site/old-probe.html",
      '<meta http-equiv="refresh" content="1;url=/probe/"><script>location.replace("/probe/"+location.search+location.hash)</script>');
    const safeRedirect = await run();
    if (!safeRedirect.success) throw new Error(`Safe directory redirect rejected: ${safeRedirect.error}`);
    await write("_site/sitemap.xml", `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/blog.html</loc></url><url><loc>${origin}/atlas-topics.html</loc></url><url><loc>${topicUrl}</loc></url><url><loc>${origin}/probe</loc></url></urlset>`);
    const badSitemap = await run();
    if (badSitemap.success || !badSitemap.error.includes("Directory URL missing trailing slash in sitemap")) {
      throw new Error(`Failed to detect unslashed sitemap URL: ${badSitemap.error}`);
    }
    await write("_site/sitemap.xml", `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/blog.html</loc></url><url><loc>${origin}/atlas-topics.html</loc></url><url><loc>${topicUrl}</loc></url></urlset>`);
    await write("_site/index.html", page(`${origin}/`, '<img src="/image.png" alt="Value > threshold">'));
    const comparisonAlt = await run();
    if (!comparisonAlt.success) throw new Error(`Comparison in image alt rejected: ${comparisonAlt.error}`);
    await write("_site/image.svg", '<svg width="400" height="766" viewBox="0 0 800 1532"></svg>');
    await write("_site/index.html", page(`${origin}/`, '<img src="/image.png" alt="Example">', false, true));
    const scaledSvg = await run();
    if (!scaledSvg.success) throw new Error(`Scaled SVG viewport rejected: ${scaledSvg.error}`);
    await write("_site/image.svg", '<svg width="500" height="766" viewBox="0 0 800 1532"></svg>');
    const wrongSvg = await run();
    if (wrongSvg.success || !wrongSvg.error.includes("Incorrect SVG dimensions")) {
      throw new Error(`Incorrect SVG viewport was not detected: ${wrongSvg.error}`);
    }
    for (const [broken, reason] of [
      [home.replace("</head>", `<link rel="canonical" href="${origin}/"></head>`), "canonical"],
      [home.replace(' alt="Example"', ""), "missing alt"],
      [home.replace("</head>", `<link rel="alternate" hreflang="fr" href="${origin}/missing.html"></head>`), "hreflang"],
      [home.replace('"@context":"https://schema.org"', '"@context":'), "JSON-LD"],
      [home.replace('og:image:width" content="1"', 'og:image:width" content="2"'), "dimensions"],
      [home.replace('og:site_name" content="Data-Science.lu"', 'og:site_name" content="wrong"'), "site name"],
    ]) {
      await write("_site/index.html", broken);
      const result = await run();
      if (result.success || !result.error.includes(reason)) throw new Error(`Failed to detect ${reason}: ${result.error}`);
    }
    await write("_site/index.html", home);
    await write("_site/blog.html", blog.replace('href="/data-atlas/example/"', 'href="/"'));
    const missingTopic = await run();
    if (missingTopic.success || !missingTopic.error.includes("Undiscoverable Atlas topic")) {
      throw new Error(`Failed to detect missing topic link: ${missingTopic.error}`);
    }
    const excludedCatalog = JSON.parse(await Deno.readTextFile(`${root}/assets/data_atlas/infographics.json`));
    excludedCatalog.root_pages[0].editorial.blog_status = "excluded";
    await write("assets/data_atlas/infographics.json", JSON.stringify(excludedCatalog));
    const excludedWithoutBlogEntry = await run();
    if (!excludedWithoutBlogEntry.success) throw new Error(excludedWithoutBlogEntry.error);
    await write("_site/blog.html", blog);
    const excludedInBlog = await run();
    if (excludedInBlog.success || !excludedInBlog.error.includes("Excluded Atlas topic in blog")) {
      throw new Error(`Failed to detect excluded blog entry: ${excludedInBlog.error}`);
    }
    excludedCatalog.root_pages[0].editorial.blog_status = "new";
    await write("assets/data_atlas/infographics.json", JSON.stringify(excludedCatalog));
    await write("_site/blog.html", blog);
    await write("_site/atlas-topics.html", page(`${origin}/atlas-topics.html`, "<!-- atlas-topics:start --> <!-- atlas-topics:end -->"));
    const missingDirectoryTopic = await run();
    if (missingDirectoryTopic.success || !missingDirectoryTopic.error.includes("Invalid directory link")) {
      throw new Error(`Failed to detect missing directory topic: ${missingDirectoryTopic.error}`);
    }
    await write("_site/atlas-topics.html", page(`${origin}/atlas-topics.html`, '<!-- atlas-topics:start --><a href="/data-atlas/example/">Example</a><!-- atlas-topics:end -->'));
    const topicPage = page(topicUrl, "", true);
    for (const broken of [
      topicPage.replace(`${origin}/about.html#person`, `${origin}/wrong`),
      topicPage.replace('"author":', '"datePublished":"2025-01-01","author":'),
    ]) {
      await write("_site/data-atlas/example/index.html", broken);
      const result = await run();
      if (result.success || !result.error.includes("authorship or dates")) {
        throw new Error(`Failed to detect invalid article metadata: ${result.error}`);
      }
    }
    await write("_site/data-atlas/example/index.html", topicPage);
    await write("_site/sitemap.xml", `<urlset><url><loc>${origin}/</loc><lastmod>2026-01-01</lastmod></url><url><loc>${origin}/blog.html</loc></url><url><loc>${origin}/atlas-topics.html</loc></url><url><loc>${topicUrl}</loc></url></urlset>`);
    const unverifiedDate = await run();
    if (unverifiedDate.success || !unverifiedDate.error.includes("Unverified sitemap date")) {
      throw new Error(`Failed to detect unverified sitemap date: ${unverifiedDate.error}`);
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
