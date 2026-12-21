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
  const page = (url: string, content = "", topic = false) => {
    const graph = [
      { "@type": "WebPage", "@id": url },
      { "@type": "WebSite", "@id": `${origin}/#website` },
      { "@type": "Organization", "@id": `${origin}/#publisher` },
      ...(topic ? [{ "@type": "BreadcrumbList" }, { "@type": ["Article", "LearningResource"] }] : []),
    ];
    const image = `${origin}/image.png`;
    return `<html lang="en"><head><title>Title</title><link rel="canonical" href="${url}">` +
      `<meta name="description" content="Description"><meta property="og:url" content="${url}">` +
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
  const blog = page(`${origin}/blog.html`, '<a href="/data-atlas/example/">Example</a>');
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
      root_pages: [{ id: "example", share: { url: topicUrl, url_path: "/data-atlas/example/" }, editorial: {} }],
      chapters: [],
    }));
    await write("_site/sitemap.xml", `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/blog.html</loc></url><url><loc>${topicUrl}</loc></url></urlset>`);
    const png = new Uint8Array(24);
    png.set([137, 80, 78, 71, 13, 10, 26, 10]);
    new DataView(png.buffer).setUint32(16, 1);
    new DataView(png.buffer).setUint32(20, 1);
    await write("_site/image.png", png);
    await write("_site/index.html", home);
    await write("_site/blog.html", blog);
    await write("_site/data-atlas/example/index.html", page(topicUrl, "", true));
    await write("_site/sharable-pages.html", '<meta name="robots" content="noindex,nofollow">');
    await write("_site/assets/atlas-reader.html", '<meta name="robots" content="noindex,follow">');
    const valid = await run();
    if (!valid.success) throw new Error(valid.error);
    for (const [broken, reason] of [
      [home.replace("</head>", `<link rel="canonical" href="${origin}/"></head>`), "canonical"],
      [home.replace(' alt="Example"', ""), "missing alt"],
      [home.replace("</head>", `<link rel="alternate" hreflang="fr" href="${origin}/missing.html"></head>`), "hreflang"],
      [home.replace('"@context":"https://schema.org"', '"@context":'), "JSON-LD"],
      [home.replace('og:image:width" content="1"', 'og:image:width" content="2"'), "dimensions"],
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
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
