import { createStaticAtlasRenderer } from "./atlas-static-render.js";
import {
  atlasBreadcrumb,
  normalizeAtlasSearch,
  renderAtlasDirectoryLink,
  renderAtlasNavigation,
} from "./atlas-navigation.js";
import { atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";
import { toolItems } from "./runtime/atlas-tools.js";
import { referenceLanguagesFor } from "./runtime/atlas-reference-links.js";
import { atlasDisplayTitle } from "./catalog-topics.ts";
import { publicAtlasCatalog } from "./public-atlas-catalog.js";
import { CATALOGUE_PATH, CATALOGUE_PUBLIC_URL } from "./catalogue.js";
import { composeInteractions, loadInteractionFragments } from "./atlas-interactions-compose.js";

export function exampleTechnologies(
  sections: { id: string; technology?: string | null }[],
  pages: { examples?: { section: string }[] }[],
) {
  const sectionTechnologies = new Map(
    sections.map((section) => [section.id, section.technology]),
  );
  return [
    ...new Set(pages.flatMap((page) =>
      (page.examples ?? [])
        .map((example) => sectionTechnologies.get(example.section))
        .filter((technology): technology is string => Boolean(technology))
    )),
  ];
}

type GalleryPage = {
  id: string;
  plot_gallery?: { role?: string };
  examples?: { id: string; section?: string }[];
  blog_category?: string;
  heading?: unknown;
  share?: unknown;
};

export function galleryIndexPages(pages: GalleryPage[]) {
  return pages
    .filter((page) =>
      page.plot_gallery?.role === "gallery" || page.examples?.some((example) => example.section === "plot"))
    .map((page) => ({
      id: page.id,
      plot_gallery: page.plot_gallery,
      examples: (page.examples ?? []).filter((example) => example.section === "plot"),
      blog_category: page.blog_category,
      heading: page.heading,
      share: page.share,
    }));
}

export async function buildAtlasPages(output: string, production = false) {
  // Keep prototype output outside the repository and use the same catalogue
  // merging/rendering path for prototype and production pages.
  if (!output || !/^(?:[a-z]:[\\/]|\/)/i.test(output)) {
    throw new Error(
      "Provide an absolute output directory outside the repository",
    );
  }
  const root = new URL(
    `file:///${output.replaceAll("\\", "/").replace(/\/?$/, "/")}`,
  );
  const repository = new URL("../", import.meta.url);
  const siteRoot = production
    ? new URL("../../", root)
    : new URL("../_site/", import.meta.url);
  const comparable = (url: URL) =>
    Deno.build.os === "windows" ? url.href.toLowerCase() : url.href;
  if (!production && comparable(root).startsWith(comparable(repository))) {
    throw new Error("The prototype must be built outside the repository");
  }
  const source = JSON.parse(
    await Deno.readTextFile(new URL(`../${CATALOGUE_PATH}`, import.meta.url)),
  );
  const deltas = JSON.parse(
    await Deno.readTextFile(
      new URL("./runtime/atlas-git-output.json", import.meta.url),
    ),
  );
  const { catalog: merged, unmatched } = mergeAtlasDeltas(source, deltas);
  if (unmatched.length) throw new Error("Atlas example deltas need review");
  // Supplied interaction fragments are merged into section bodies before rendering, so static
  // pages and client topic data share one composed catalogue.
  const atlasRoot = new URL("../assets/data_atlas/", import.meta.url);
  const fragments = await loadInteractionFragments(
    merged,
    (path: string) => Deno.readTextFile(new URL(path, atlasRoot)),
  );
  const { catalog, report: interactionReport } = composeInteractions(merged, fragments);
  if (interactionReport.errors.length || interactionReport.unresolvedLinks.length) {
    throw new Error(
      `Atlas interactions need review:\n${[...interactionReport.errors, ...interactionReport.unresolvedLinks].join("\n")}`,
    );
  }
  const publicPages = new Map(atlasPages(publicAtlasCatalog(source)).map(
    (page: { id: string }) => [page.id, page],
  ));
  catalog.url = production
    ? CATALOGUE_PUBLIC_URL
    : `http://127.0.0.1:18766/${CATALOGUE_PATH}`;
  const renderer = createStaticAtlasRenderer(catalog);
  const pythonResults = JSON.parse(
    await Deno.readTextFile(
      new URL("./runtime/atlas-example-results.json", import.meta.url),
    ),
  );
  const sqlResults = JSON.parse(
    await Deno.readTextFile(
      new URL("./runtime/atlas-sql-results.json", import.meta.url),
    ),
  ).examples;
  const topics = (production ? renderer.pages : renderer.pages.slice(0, 5)).map(
    (topic: {
      id: string;
      name: string;
      path?: string;
      width?: number;
      height?: number;
      hotspots?: unknown[];
      section_hotspots?: unknown[];
      wide?: unknown[];
      portrait?: unknown;
      png_path?: string;
      share_path?: string;
      image_alt?: string;
      lesson_context?: unknown;
      diagram_topic?: unknown;
      concept_figure?: unknown;
      worked_example?: unknown;
      example_boxes?: unknown[];
      supporting_case?: unknown;
      temperature_series?: number[];
      transport_comparison?: string[][];
      compatibility_matrix?: unknown;
      clinic_actions?: unknown;
      open_graph: unknown;
      twitter: unknown;
      pinterest: unknown;
      share: unknown;
      seo: { title: string };
    }) => ({
      id: topic.id,
      name: topic.name,
      path: topic.path,
      width: topic.width,
      height: topic.height,
      hotspots: topic.hotspots,
      section_hotspots: topic.section_hotspots,
      wide: topic.wide,
      portrait: topic.portrait,
      png_path: topic.png_path,
      image_alt: topic.image_alt,
      lesson_context: topic.lesson_context,
      diagram_topic: topic.diagram_topic,
      concept_figure: topic.concept_figure,
      worked_example: topic.worked_example,
      example_boxes: topic.example_boxes ?? [],
      supporting_case: topic.supporting_case,
      temperature_series: topic.temperature_series,
      transport_comparison: topic.transport_comparison,
      compatibility_matrix: topic.compatibility_matrix,
      clinic_actions: topic.clinic_actions,
      share_path: topic.share_path,
      open_graph: topic.open_graph,
      twitter: topic.twitter,
      pinterest: topic.pinterest,
      share: topic.share,
      seo: topic.seo,
      reference_languages: referenceLanguagesFor(catalog.reference_languages, { ...topic, c: undefined, g: undefined }),
      documentTitle: topic.seo.title,
    }),
  );
  const names = Object.fromEntries(
    renderer.pages.map((
      topic: { id: string; name: string },
    ) => [topic.id, topic.name]),
  );
  const siteHtml = await Deno.readTextFile(
    new URL("data-atlas/index.html", siteRoot),
  );
  const siteHeader = siteHtml.match(
    /<header id="quarto-header"[\s\S]*?<\/header>/,
  )?.[0];
  const siteHead = siteHtml.match(/<head>([\s\S]*?)<\/head>/)?.[1];
  const bootstrap = siteHtml.match(/<link\b[^>]*id="quarto-bootstrap"[^>]*>/)
    ?.[0];
  const localized = siteHtml.match(
    /<script>window\.localizedPages = [\s\S]*?<\/script>/,
  )?.[0];
  const siteNavigation = siteHtml.match(
    /<script src="(?:\.\.\/|\/)assets\/site-navigation\.js"><\/script>/,
  )?.[0];
  if (!siteHead || !siteHeader || !bootstrap || !localized || !siteNavigation) {
    throw new Error("Render the site before building the Atlas prototype");
  }
  const sitePaths = (html: string) =>
    html.replaceAll('href="../', 'href="/').replaceAll('src="../', 'src="/')
      .replace(
        '<meta name="quarto:offset" content="../">',
        '<meta name="quarto:offset" content="/">',
      );
  const baseHead = sitePaths(siteHead)
    .replace(/<link rel="stylesheet" href="\/assets\/(?:atlas-pages\/atlas-(?:prototype|page)-reader|atlas-page)\.css(?:\?[^"]*)?">\s*/g, "")
    .replace(/<script>const alias=\([\s\S]*?;if\(alias\)location\.replace\([\s\S]*?\);<\/script>\s*/g, "");
  const sharedHead = baseHead
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
    .replace(
      /<meta\b(?=[^>]*(?:name="(?:description|robots|twitter:[^"]+|fediverse:creator)"|property="(?:og:|article:)[^"]+"))[^>]*>\s*/gi,
      "",
    )
    .replace(/<link\b(?=[^>]*rel="(?:canonical|me)")[^>]*>\s*/gi, "")
    .replace(
      /<script\b(?=[^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>\s*/gi,
      "",
    );
  const assetBase = production ? "/assets/atlas-pages/" : "/__atlas-prototype/";
  const topicBase = production ? "/data-atlas/" : "/__atlas-prototype/";
  const readerCss = (await Deno.readTextFile(
    new URL("./runtime/atlas-reader.css", import.meta.url),
  ))
    .replace(
      /^@import url\("atlas-(?:tools|experiments|benchmark)\.css"\);\s*/gm,
      "",
    );
  const toolsCss = await Deno.readTextFile(
    new URL("./runtime/atlas-tools.css", import.meta.url),
  );
  const experimentsCss = await Deno.readTextFile(
    new URL("./runtime/atlas-experiments.css", import.meta.url),
  );
  const benchmarkCss = await Deno.readTextFile(
    new URL("./runtime/atlas-benchmark.css", import.meta.url),
  );
  const duckCss = await Deno.readTextFile(
    new URL("../assets/data_atlas/duckdb/reader.css", import.meta.url),
  );
  const integrationCss = (await Deno.readTextFile(
    new URL("./runtime/atlas-integration.css", import.meta.url),
  ))
    .replace(/^ *@import url\("atlas-share\.css"\);\s*/m, "");
  const presentationCss = await Deno.readTextFile(
    new URL("./runtime/atlas-presentation.css", import.meta.url),
  );
  const escape = (value: string) =>
    value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const navigation = {
    tools_navigation: catalog.tools_navigation ?? [],
    project_order: catalog.project_order ?? [],
    supplementary_routes: catalog.supplementary_routes ?? {},
    anchor_redirects: catalog.anchor_redirects ?? {},
    further_aliases: catalog.further_aliases ?? {},
    chapters: catalog.chapters.map((
      chapter: {
        id: string;
        name: string;
        landing: string;
        navigation_group?: string;
        navigation_group_overview?: string;
        include_landing_in_list?: boolean;
        show_groups?: boolean;
        lesson_groups?: {
          id: string;
          name: string;
          lessons: string[];
          further_topics?: string[];
        }[];
        groups?: {
          landing: string;
          name: string;
          include_landing_in_list?: boolean;
        }[];
      },
    ) => ({
      id: chapter.id,
      name: chapter.name,
      landing: chapter.landing,
      navigation_group: chapter.navigation_group,
      navigation_group_overview: chapter.navigation_group_overview,
      include_landing_in_list: chapter.include_landing_in_list,
      show_groups: chapter.show_groups,
      lesson_groups: chapter.lesson_groups ?? [],
      groups: chapter.groups?.map((group) => ({
        landing: group.landing,
        name: group.name,
        include_landing_in_list: group.include_landing_in_list,
      })) ?? [],
    })),
    pages: renderer.pages.map((
      page: {
        id: string;
        name: string;
        seo: { display_title: string };
        menu_title?: string;
        c?: { id: string };
        g?: { landing: string };
        gap?: { topics?: { id: string; title: string }[] };
        study_topics?: { id: string; title: string; menu_title?: string }[];
        section_topic_aliases?: string[];
        duckdb_sections?: { anchor?: string; menu_title?: string; title?: string }[];
        implementation_sections?: { anchor?: string; menu_title?: string; title?: string }[];
        plot_gallery?: { role: string; anchor: string; title: string };
      },
    ) => ({
      id: page.id,
      name: page.name,
      display_title: atlasDisplayTitle(page.seo.display_title, page.id),
      menu_title: page.menu_title,
      chapter: page.c?.id,
      group: page.g?.landing,
      gap: Boolean(page.gap),
      fragments: [...(page.study_topics ?? []), ...(page.gap?.topics ?? [])],
      section_topic_aliases: page.section_topic_aliases ?? [],
      sections: [...(page.duckdb_sections ?? []), ...(page.implementation_sections ?? [])]
        .filter((section) => section.anchor && section.menu_title)
        .map((section) => ({ anchor: section.anchor, title: section.menu_title, heading: section.title })),
      plot_gallery: page.plot_gallery,
    })),
  };
  type SearchTopic = {
    id: string;
    name: string;
    c?: { name: string };
    g?: { name: string };
    reading?: unknown;
    readings?: unknown;
    courses?: unknown;
    videos?: unknown;
    wiki?: unknown;
    books?: unknown;
    youtube?: unknown;
    datacamp?: unknown;
    linkedin_learning?: unknown;
    gap?: unknown;
    intro?: unknown;
    explanation?: unknown;
    seo?: unknown;
    notes?: unknown;
    study_topics?: unknown;
    menu_title?: unknown;
    heading?: unknown;
    search_aliases?: unknown;
    purposes?: unknown;
    workflow_example?: unknown;
    supporting_case?: unknown;
    workflow_rows?: unknown;
    reference_table?: unknown;
    diagram_terms?: unknown;
    worked_example?: unknown;
    connected?: { paragraphs?: string[]; bridge?: string; search_aliases?: unknown };
    examples?: { title?: string }[];
  };
  const stripMarkup = (html?: string) =>
    html?.replace(/<[^>]*>/g, " ").replace(/\[[\w-]+\|([^\]]+)\]/g, "$1");
  // Sidebar labels from tools_navigation (for example "Smart Home & IoT") must find their destinations.
  const toolsNavigationLabels = new Map<string, string[]>();
  for (const cluster of (catalog.tools_navigation ?? []) as { label: string; landing: string; children: { id: string; label: string }[] }[]) {
    for (const child of cluster.children) {
      toolsNavigationLabels.set(child.id, child.id === cluster.landing ? [child.label, cluster.label] : [child.label]);
    }
  }
  const search = Object.fromEntries(
    renderer.pages.map((
      page: SearchTopic,
    ) => [
      page.id,
      normalizeAtlasSearch(JSON.stringify([
        page.name,
        page.id === catalog.tool_directory.subject
          ? catalog.tool_catalogue
          : null,
        toolItems(catalog, page),
        page.reading,
        page.readings,
        page.courses,
        page.videos,
        page.wiki,
        page.books,
        page.youtube,
        page.datacamp,
        page.linkedin_learning,
        page.c?.name,
        page.g?.name,
        page.gap,
        page.intro,
        page.explanation,
        page.connected?.paragraphs?.map(stripMarkup),
        stripMarkup(page.connected?.bridge),
        page.connected?.search_aliases,
        page.seo,
        page.notes,
        page.study_topics,
        page.menu_title,
        toolsNavigationLabels.get(page.id),
        page.heading,
        page.search_aliases,
        page.purposes,
        page.workflow_example,
        page.supporting_case,
        page.workflow_rows,
        page.reference_table,
        page.diagram_terms,
        page.worked_example,
        page.examples?.map((example) => example.title),
      ])),
    ]),
  );
  const prototypeIds = new Set(
    production ? [] : topics.map((topic: { id: string }) => topic.id),
  );
  const technologies = exampleTechnologies(catalog.sections, renderer.pages);
  const displayOptions = [
    ...new Set([...technologies, "Tools", "External resources"]),
  ];
  await Deno.mkdir(new URL("data/", root), { recursive: true });
  const pageSource = await Deno.readTextFile(
    new URL("./atlas-page.js", import.meta.url),
  );
  const versionSources = await Promise.all([
    "./atlas-navigation.js",
    "./runtime/atlas-pageviews.js",
    "./runtime/atlas-art.js",
    "./runtime/atlas-tools.js",
    "./runtime/atlas-experiments.js",
    "./runtime/atlas-example-caption.js",
    "./runtime/atlas-project-tabs.js",
    "./runtime/atlas-examples.js",
    "./runtime/atlas-example-styles.css",
    "./runtime/example-groups.js",
    "./runtime/atlas-gallery.js",
    "./runtime/atlas-render-parts.js",
    "./runtime/atlas-reference-links.js",
    "./runtime/atlas-page.css",
    "./runtime/atlas-interactions.js",
    "./runtime/atlas-interactions.css",
    "./runtime/atlas-roc-worker.js",
  ].map((file) => Deno.readTextFile(new URL(file, import.meta.url))));
  const versionBytes = new TextEncoder().encode(JSON.stringify([
    source,
    deltas,
    pythonResults,
    sqlResults,
    pageSource,
    versionSources,
    readerCss,
    toolsCss,
    experimentsCss,
    benchmarkCss,
    duckCss,
    integrationCss,
    presentationCss,
  ]));
  const versionDigest = await crypto.subtle.digest("SHA-256", versionBytes);
  const assetVersion = [...new Uint8Array(versionDigest)].map((byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("").slice(0, 16);
  const dataMarker = "/*ATLAS_SHARED_DATA*/ null";
  if (!pageSource.includes(dataMarker)) {
    throw new Error("Missing Atlas shared data marker");
  }
  const sharedData = {
    config: {
      assetBase,
      topicBase,
      assetVersion,
      aliases: catalog.page_aliases ?? {},
      browserLoadPolicy: catalog.browser_load_policy,
      exampleGroups: catalog.example_groups,
    },
    topics: topics.map(({ id, name }: { id: string; name: string }) => ({ id, name })),
    galleryPages: galleryIndexPages(renderer.pages),
    navigation,
    names,
  };
  await Deno.writeTextFile(
    new URL("atlas-page.js", root),
    pageSource.replace(dataMarker, () => JSON.stringify(sharedData))
      .replace(
        /from (["'])(\/assets\/atlas-[^"']+\.js|\.\/atlas-(?:navigation|pageviews)\.js)\1/g,
        (_match, quote, file) =>
          `from ${quote}${file}?v=${assetVersion}${quote}`,
      ),
  );
  await Deno.copyFile(
    new URL("./atlas-navigation.js", import.meta.url),
    new URL("atlas-navigation.js", root),
  );
  await Deno.copyFile(
    new URL("./runtime/atlas-pageviews.js", import.meta.url),
    new URL("atlas-pageviews.js", root),
  );
  await Deno.writeTextFile(
    new URL("search.json", root),
    JSON.stringify(search),
  );
  await Deno.writeTextFile(
    new URL("atlas-page-reader.css", root),
    `.atlas-view {\n${toolsCss}\n${experimentsCss}\n${benchmarkCss}\n${duckCss}\n${readerCss}\n${integrationCss}\n${presentationCss}\n}\n`,
  );
  for (const [index, topic] of topics.entries()) {
    const publicTopic = publicPages.get(topic.id);
    if (!publicTopic) throw new Error(`Missing public catalogue topic ${topic.id}`);
    const examples = renderer.pages[index].examples ?? [];
    const results = (source: Record<string, unknown>) =>
      Object.fromEntries(
        examples
          .map((example: { site: { resultKey: string } }) => example.site.resultKey)
          .filter((key: string) => Object.hasOwn(source, key)).map((
            key: string,
          ) => [key, source[key]]),
      );
    const fragment = renderer.render(topic.id)
      .replaceAll(
        "https://www.data-science.lu/assets/data_atlas/",
        "/assets/data_atlas/",
      );
    const published = await Deno.readTextFile(
      new URL(`data-atlas/${topic.id}/index.html`, siteRoot),
    );
    const publishedHead = published.match(/<head>([\s\S]*?)<\/head>/i)?.[1];
    if (!publishedHead) {
      throw new Error(`Missing published metadata for ${topic.id}`);
    }
    const metadata = [
      ...publishedHead.matchAll(
        /<meta (?:name="(?:description|robots|twitter:[^"]+|share:pinterest-[^"]+|fediverse:creator)"|property="(?:og:|article:)[^"]+")[^>]*>/g,
      ),
      ...publishedHead.matchAll(/<link rel="(?:canonical|me)"[^>]*>/g),
      ...publishedHead.matchAll(
        /<script type="application\/ld\+json">[\s\S]*?<\/script>/g,
      ),
    ].map((match) => match[0]).filter((tag) =>
      production || !tag.startsWith('<meta name="robots"')
    ).join("\n");
    if (
      !metadata.includes('rel="canonical"') ||
      !metadata.includes('property="og:title"') ||
      !metadata.includes('type="application/ld+json"')
    ) {
      throw new Error(`Incomplete published metadata for ${topic.id}`);
    }
    await Deno.writeTextFile(
      new URL(`data/${topic.id}.json`, root),
      JSON.stringify({
        topic: { ...topic, ...publicTopic, documentTitle: topic.documentTitle, reference_languages: topic.reference_languages },
        metadata,
        fragment,
        examples,
        experiment: renderer.pages[index].experiment,
        python: results(pythonResults),
        sql: results(sqlResults),
      }),
    );
    if (!production) {
      await Deno.mkdir(new URL(`${topic.id}/`, root), { recursive: true });
    }
    const head = production
      ? `${sharedHead}\n<title>${escape(topic.documentTitle)}</title>\n${metadata}`
      : `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${
        escape(topic.documentTitle)
      }</title>
${metadata}\n${sitePaths(bootstrap)}\n<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/assets/atlas-share.css">`;
    const pageAliases = catalog.page_aliases || {};
    const aliasScript = Object.keys(pageAliases).length
      ? `<script>const alias=(${
        JSON.stringify(pageAliases)
      } )[decodeURIComponent(location.hash.slice(1))];if(alias)location.replace("${topicBase}"+alias+"/"+location.search+location.hash);</script>`
      : "";
    // Only this topic's catalogue anchor_redirects; the topic itself and its other fragments stay in place.
    const anchorMoves = Object.fromEntries(
      Object.entries((catalog.anchor_redirects ?? {}) as Record<string, string>)
        .filter(([source]) => source.startsWith(`${topic.id}/#`))
        .map(([source, destination]) => {
          const match = /^([^/#]+)\/(#.+)?$/.exec(destination);
          if (!match || !renderer.pages.some((page: { id: string }) => page.id === match[1])) {
            throw new Error(`Invalid anchor redirect ${source} -> ${destination}`);
          }
          return [source.slice(topic.id.length + 1), [match[1], match[2] ?? ""]];
        }),
    );
    const anchorScript = Object.keys(anchorMoves).length
      ? `<script>try{const move=(${
        JSON.stringify(anchorMoves)
      })[decodeURIComponent(location.hash)];if(move)location.replace("${topicBase}"+move[0]+"/"+location.search+move[1])}catch(error){}</script>`
      : "";
    const html = `<!doctype html>
<html lang="${production ? "en-GB" : "en"}"><head>${head}
  ${aliasScript}${anchorScript}
<link rel="stylesheet" href="${assetBase}atlas-page-reader.css?v=${assetVersion}">
<link rel="stylesheet" href="/assets/atlas-page.css?v=${assetVersion}">
<link rel="stylesheet" href="/assets/atlas-example-styles.css?v=${assetVersion}" data-atlas-example-styles>
<link rel="stylesheet" href="/assets/atlas-interactions.css?v=${assetVersion}">
</head><body class="nav-fixed data-atlas-page quarto-light">
${sitePaths(siteHeader)}
${
      production
        ? '<div id="quarto-search-results"></div>'
        : '<div class="prototype-notice">Internal Atlas prototype — incomplete, not for publication</div>'
    }
<div class="atlas-view">
<main><aside id="panel"><div class="atlas-sidebar-header"><h1><a href="${topicBase}${escape(topics[0].id)}/">The Data Atlas</a></h1>
<button id="toggle" type="button" aria-label="Expand or collapse all topics" title="Expand or collapse all topics"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 9 5-5 5 5M7 15l5 5 5-5"></path></svg></button>
<button type="button" class="atlas-close" aria-label="Close navigation">×</button></div><div id="prefs" role="group" aria-labelledby="atlas-display-label"><span id="atlas-display-label" class="atlas-display-label">Display</span>
<div id="choices">${
      displayOptions.map((option) =>
        `<label><input type="checkbox" value="${escape(option)}"${
          option === "External resources"
            ? ' aria-label="Resources"'
            : ""
        }> ${
          escape(option === "External resources"
            ? "Resources"
            : option === "JavaScript"
              ? "JS"
              : option)
        }</label>`
      ).join("")
    }</div></div>
<nav id="tree" aria-label="Atlas topics">${
      renderAtlasNavigation(navigation, topic.id, prototypeIds)
    }</nav>${renderAtlasDirectoryLink(catalog.atlas_version)}</aside>
<article><header><button class="prototype-restore" type="button" aria-label="Show navigation" title="Show navigation">
<img src="/assets/data_atlas/data-science-lu-horizontal.svg" alt=""></button>
<button id="menu" type="button" aria-controls="panel" aria-expanded="false" aria-label="Atlas topics">☰</button><div id="crumb">${
      atlasBreadcrumb(navigation, topic.id).map((
        item: { id: string; name: string },
      ) =>
        `<a href="${
          prototypeIds.has(item.id)
            ? `/__atlas-prototype/${escape(item.id)}/`
            : `/data-atlas/${escape(item.id)}/`
        }">${escape(item.name)}</a>`
      ).join(" / ")
    }</div><div class="bar">
<button id="prev" type="button" aria-label="Previous topic">←</button>
<button id="next" type="button" aria-label="Next topic">→</button><span id="position"></span>
<div id="prototype-share"><details class="atlas-share-details" data-atlas-share-details hidden><summary>Sharing details</summary><a data-atlas-pinterest-source data-no-prefetch href="${
      escape(new URL(topic.pinterest.image_url).pathname)
    }">Pinterest image</a></details></div>
<button id="prototype-search-toggle" type="button" aria-expanded="false" aria-controls="prototype-search-panel" aria-label="Search the Atlas">⌕</button>
<div id="prototype-search-panel" role="search" hidden><label for="prototype-search">Search the Atlas</label>
<input id="prototype-search" type="search"><p id="prototype-search-status" role="status"></p></div></div></header>
<div id="content" tabindex="0"><button id="load-before" type="button">Load previous topic</button>${fragment}
<button id="load-after" type="button">Load next topic</button></div></article></main></div>
<button id="atlas-bars-toggle" class="atlas-bars-toggle" type="button" aria-expanded="true" aria-controls="quarto-header" aria-label="Hide navigation" title="Hide navigation">⛶</button>
<script type="application/json" id="atlas-initial-topic">${
      JSON.stringify({ topic, metadata }).replaceAll("<", "\\u003c")
    }</script>
${
      production
        ? ""
        : '<script src="/site_libs/bootstrap/bootstrap.min.js"></script>'
    }
${localized}
${sitePaths(siteNavigation)}
${
      production
        ? ""
        : '<script>document.querySelector("#quarto-header .language-selector").hidden = false;</script>'
    }
${production ? "" : '<script src="/assets/atlas-share.js" defer></script>'}
<link rel="stylesheet" href="/assets/atlas-implementation.css">
<script src="/assets/data_atlas/atlas-explorers.js" defer></script>
<script src="/assets/data_atlas/example-groups.js?v=${assetVersion}" defer></script>
<script src="/assets/data_atlas/split-view.js" defer></script>
<script src="/assets/atlas-examples.js?v=${assetVersion}" defer></script>
${
      production
        ? '<div class="cookie-consent-footer" hidden><a href="#" id="open_preferences_center">Cookie Preferences</a></div><script type="text/plain" cookie-consent="targeting" src="/assets/adsense-placement.js"></script>'
        : ""
    }
<script type="module" src="${assetBase}atlas-page.js?v=${assetVersion}"></script></body></html>`;
    const page = production
      ? new URL(`data-atlas/${topic.id}/index.html`, siteRoot)
      : new URL(`${topic.id}/index.html`, root);
    await Deno.mkdir(new URL(".", page), { recursive: true });
    await Deno.writeTextFile(page, html);
    if (production && index === 0) {
      const rootHtml = html.replace(head, baseHead);
      if (rootHtml === html) {
        throw new Error("Could not restore the Atlas introduction metadata");
      }
      await Deno.writeTextFile(
        new URL("data-atlas/index.html", siteRoot),
        rootHtml,
      );
    }
  }
  console.log(
    `Built ${topics.length} ${
      production ? "Atlas pages" : "unpublished prototype topics"
    } in ${root.pathname}`,
  );
}

if (import.meta.main) await buildAtlasPages(Deno.args[0]);
