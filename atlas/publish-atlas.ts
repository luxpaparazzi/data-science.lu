// Publish legacy URLs as client-side redirects while preserving the original QMD sources.
const atlas = "/data-atlas.html";
const reader = "/assets/atlas-reader.html";
const suppliedReader = "/assets/data_atlas/index.html";
const site = "https://www.data-science.lu";
type LegacyPage = { target: string; anchors: Record<string, string> };
const pages: Record<string, LegacyPage> = {
  "data-disciplines.html": {
    target: "data_disciplines",
    anchors: {
      "infographic-data-disciplines": "data_disciplines",
      "relationships-between-the-data-disciplines": "data_disciplines",
      "discipline-descriptions": "data_disciplines",
      "related-specializations": "data_disciplines",
    },
  },
  "data-analytics.html": {
    target: "data_analytics_introduction",
    anchors: {
      "data-disciplines-and-their-relationships": "data_disciplines",
      "types-of-analytics": "data_analytics_introduction",
      "infographic-data-analytics": "data_analytics_introduction",
    },
  },
  "data-analysis-foundations.html": {
    target: "data_analysis_introduction",
    anchors: {
      "infographic-data-analysis": "data_analysis_introduction",
      "from-business-question-to-analytical-insight": "business_question_to_decision",
      "comparative-analysis-and-benchmarking": "comparative_analysis_benchmarking",
      "time-series-and-trend-analysis": "trend_time_series_analysis",
      "segmentation-and-cohort-analysis": "segmentation_cohort_analysis",
      "diagnostic-analysis-and-business-drivers": "diagnostic_analysis_business_drivers",
      "analytical-interpretation-and-decision-support": "decision_analysis_business_cases",
      "types-of-analytics": "data_analytics_introduction",
      "dimensions-measures-and-aggregation": "dimensions_measures_calculation_context",
      "data-visualization-and-analytical-communication": "data_visualization_principles",
    },
  },
  "business-intelligence-foundations.html": {
    target: "business_intelligence_introduction",
    anchors: {
      "infographic-business-intelligence": "business_intelligence_introduction",
      "business-intelligence-architecture": "business_intelligence_introduction",
      "dimensional-and-semantic-data-modelling": "dimensional_semantic_data_modelling",
      "infographic-dimensional-semantic-modelling": "dimensional_semantic_data_modelling",
      "relationships-cardinality-and-filter-propagation": "relationships_cardinality",
      "infographic-relationships-cardinality": "relationships_cardinality",
      "business-measures-and-calculation-context": "dimensions_measures_calculation_context",
      "infographic-dimensions-measures-context": "dimensions_measures_calculation_context",
      "additivity-and-measure-aggregation": "measure_additivity",
      "infographic-measure-additivity": "measure_additivity",
      "kpis-targets-and-performance-measurement": "kpis_performance_measurement",
      "data-visualization-principles": "data_visualization_principles",
      "reports-dashboards-and-analytical-exploration": "reports_dashboards_analytical_exploration",
      "analytical-delivery-and-performance": "analytical_architecture_performance",
      "bi-governance-and-security": "bi_governance_security",
    },
  },
  "data-engineering-foundations.html": {
    target: "data_engineering_introduction",
    anchors: {
      "infographic-data-engineering": "data_engineering_introduction",
      "data-engineering-architecture-and-data-flow": "data_engineering_architecture",
      "data-structures-formats-and-serialization": "data_structures_storage_formats",
      "operational-and-analytical-data-systems": "oltp_vs_olap",
      "data-integration-and-transformation": "data_quality_integration_harmonization",
      "etl-elt-and-data-pipelines": "etl_elt_data_pipelines",
      "data-warehouses-data-lakes-and-lakehouses": "warehouses_lakes_lakehouses",
      "batch-streaming-and-incremental-processing": "batch_streaming_incremental_processing",
      "data-quality-and-validation": "data_quality_integration_harmonization",
      "historical-data-and-change-management": "historical_data_change_management",
      "pipeline-orchestration-and-reliability": "pipeline_orchestration_reliability",
      "data-governance-metadata-and-lineage": "data_governance_metadata_lineage",
    },
  },
  "data-science-foundations.html": {
    target: "data_science_introduction",
    anchors: {
      "infographic-data-science": "data_science_introduction",
      "the-data-science-lifecycle": "scientific_investigation",
      "problem-formulation-and-analytical-objectives": "scientific_problem_formulation",
      "exploratory-data-analysis-and-data-understanding": "exploratory_data_analysis",
      "feature-engineering-and-domain-knowledge": "feature_engineering",
      "experimental-design-and-scientific-validation": "experimental_design",
      "predictive-and-decision-oriented-solutions": "ds_machine_learning",
      "infographic-data-science-machine-learning": "ds_machine_learning",
      "model-interpretation-and-scientific-communication": "scientific_evaluation_interpretation",
      "reproducibility-and-data-science-operationalization": "machine_learning_pipelines_data_leakage",
    },
  },
  "data-visualization.html": {
    target: "data_visualization_principles",
    anchors: {
      "choosing-and-designing-a-visualization": "data_visualization_principles",
      "interpreting-and-communicating-results": "visual_communication_storytelling",
    },
  },
  "stats-foundations.html": {
    target: "descriptive_statistics",
    anchors: {
      "descriptive-statistics-and-probability": "descriptive_statistics",
      "standardization": "descriptive_statistics",
      "sampling-and-statistical-inference": "sampling_distributions_standard_error",
      "infographic-sampling-distributions": "sampling_distributions_standard_error",
      "infographic-standard-error": "sampling_distributions_standard_error",
      "population-sampling-distributions-and-standard-error": "sampling_distributions_standard_error",
      "infographic-bootstrapping": "bootstrapping_confidence_intervals",
      "bootstrapping-and-confidence-intervals": "bootstrapping_confidence_intervals",
      "statistical-relationships-and-modelling": "covariance_correlation",
    },
  },
  "machine-learning-foundations.html": {
    target: "ai_ml_hierarchy",
    anchors: {
      "machine-learning-paradigms-and-tasks": "ai_ml_hierarchy",
      "features-targets-and-model-training": "ml_features_training",
      "infographic-features-training": "ml_features_training",
      "feature-preparation-and-transformation": "feature_preparation",
      "training-validation-and-testing": "training_validation_testing",
      "regression-and-classification-algorithms": "logistic_regression",
      "distance-measures-and-knn": "distance_measures_knn",
      "decision-trees-and-ensemble-learning": "decision_trees_ensemble",
      "clustering-and-dimensionality-reduction": "clustering",
      "dimensionality-reduction-and-pca": "dimensionality_reduction",
      "model-evaluation-and-performance-metrics": "model_evaluation",
      "classification-thresholds-and-roc-curves": "classification_thresholds_roc",
      "generalization-overfitting-and-model-optimization": "generalization_optimization",
      "machine-learning-engineering": "machine_learning_pipelines_data_leakage",
    },
  },
  "python.html": {
    target: "python_basics",
    anchors: {
      "advanced-python": "python_advanced",
      "pandas-and-sampling": "pandas_sampling",
      "matplotlib-and-seaborn": "matplotlib_seaborn",
      "infographic-matplotlib-seaborn": "matplotlib_seaborn",
    },
  },
  "sql.html": { target: "sql_basics", anchors: { "advanced-sql": "sql_advanced" } },
  "retired-code-snippets.html": { target: "data_disciplines", anchors: {} },
  "retired-code-snippets-analysis.html": {
    target: "data_analytics_introduction",
    anchors: {
      "descriptive-and-diagnostic-analysis": "data_analytics_introduction",
      "prediction-and-a-constrained-decision": "logistic_regression",
      "comparing-visual-encodings": "data_visualization_principles",
      "a-validated-in-memory-etl-example": "etl_elt_data_pipelines",
      "operational-and-analytical-queries": "oltp_vs_olap",
    },
  },
  "retired-code-snippets-python.html": {
    target: "pandas_sampling",
    anchors: {
      "load-and-inspect-a-csv": "pandas_sampling",
      "transform-and-aggregate": "pandas_advanced",
      "pythons-random-module": "sampling_methods",
      "numpys-legacy-random-api": "sampling_methods",
      "simulate-distributions": "sampling_distributions_standard_error",
      "numpys-recommended-generator": "sampling_methods",
    },
  },
  "retired-code-snippets-sql.html": { target: "sql_basics", anchors: {} },
};

const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
type Topic = {
  id: string;
  name: string;
  png_path?: string;
  share_path?: string;
  intro?: string;
  exercise_title?: string;
  exercise?: string;
  project_title?: string;
  explanation?: { summary: string; paragraphs: string[] };
  gap?: { topics: { title: string; body: string }[] };
  seo: { title: string; description: string; keywords: string[] };
  open_graph: {
    title: string; description: string; type: string; site_name: string; locale: string;
    section: string; image_path: string; image_type: string; image_width: number; image_height: number; image_alt: string;
  };
  share: { url_path: string; text: string; hashtags: string[] };
};
const topics: Topic[] = [
  ...catalog.root_pages,
  ...catalog.chapters.flatMap((chapter: {
    name: string;
    landing_page?: Topic;
    further?: Topic;
    other_tools?: Topic;
    infographics?: Topic[];
    groups?: { name: string; landing_page?: Topic; infographics: Topic[]; further?: Topic }[];
  }) => {
    if (!chapter.infographics && !chapter.groups) throw new Error("Atlas chapter has no infographic collection");
    const contents = chapter.groups
      ? chapter.groups.flatMap((group) => [
        group.landing_page, ...group.infographics, group.further,
      ])
      : chapter.infographics ?? [];
    return [chapter.landing_page, ...contents, chapter.other_tools ?? chapter.further].filter(Boolean);
  }),
];
const ids = topics.map((topic) => topic.id);
if (new Set(ids).size !== ids.length) throw new Error("Duplicate Atlas topic ID");
for (const [path, page] of Object.entries(pages)) {
  for (const target of [page.target, ...Object.values(page.anchors)]) {
    if (!ids.includes(target)) throw new Error(`Unknown atlas target ${target} for ${path}`);
  }
}

for (const [path, page] of Object.entries(pages)) {
  const paths = path === "data-disciplines.html" ? [path, `fr/${path}`, `de/${path}`] : [path];
  for (const output of paths) {
    const file = `_site/${output}`;
    if (!path.startsWith("retired-code-snippets")) {
      try {
        await Deno.stat(file);
      } catch (error) {
        if (error instanceof Deno.errors.NotFound) continue;
        throw error;
      }
    }
    const fallback = `${atlas}#${page.target}`;
    const script = `const aliases=${JSON.stringify(page.anchors)},ids=${JSON.stringify(ids)};` +
      `const old=location.hash.slice(1),normalized=old.replace(/^infographic-/,"").replaceAll("-","_");` +
      `const id=aliases[old]||(ids.includes(old)?old:ids.includes(normalized)?normalized:${JSON.stringify(page.target)});` +
      `location.replace(${JSON.stringify(atlas)}+location.search+"#"+id);`;
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<meta name="robots" content="noindex,follow"><link rel="canonical" href="${site}${atlas}">` +
      `<meta http-equiv="refresh" content="1;url=${fallback}">` +
      `<title>Moved to The Data Atlas</title><script>${script}</script></head>` +
      `<body><p>This page has moved to <a href="${fallback}">The Data Atlas</a>.</p></body></html>`;
    await Deno.writeTextFile(file, html);
  }
}

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
await Deno.mkdir("_site/share", { recursive: true });
for (const [index, topic] of topics.entries()) {
  if (!/^[a-z0-9_-]+$/.test(topic.id) || !topic.name) {
    throw new Error(`Invalid Atlas topic: ${topic.id}`);
  }
  const { seo, open_graph: og, share } = topic;
  if (!seo?.title || !seo.description || !Array.isArray(seo.keywords) ||
      !og?.title || !og.description || !og.type || !og.site_name || !og.locale || !og.section ||
      !og.image_alt || og.image_type !== "image/png" || share?.url_path !== `/data-atlas/${topic.id}/` ||
      !share.text || !Array.isArray(share.hashtags) || !share.hashtags.length) {
    throw new Error(`Missing or invalid sharing metadata for ${topic.id}`);
  }
  const imagePath = og.image_path;
  if (!/^png\/[a-z0-9_-]+\.png$/.test(imagePath)) {
    throw new Error(`Invalid Atlas image path for ${topic.id}: ${imagePath}`);
  }
  const image = await Deno.readFile(`_site/assets/data_atlas/${imagePath}`);
  const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (image.length < 24 || !pngSignature.every((byte, index) => image[index] === byte)) {
    throw new Error(`Invalid PNG for ${topic.id}: ${imagePath}`);
  }
  const dimensions = new DataView(image.buffer, image.byteOffset, image.byteLength);
  const width = dimensions.getUint32(16);
  const height = dimensions.getUint32(20);
  if (width !== og.image_width || height !== og.image_height) {
    throw new Error(`Incorrect PNG dimensions for ${topic.id}: ${width} x ${height}`);
  }
  const destination = `${atlas}#${topic.id}`;
  const shareUrl = new URL(share.url_path, site).href;
  const imageUrl = new URL(imagePath, `${site}/assets/data_atlas/infographics.json`).href;
  const tag = (key: string, value: string | number, attr = "property") =>
    `<meta ${attr}="${key}" content="${escapeHtml(String(value))}">`;
  const graphic = topic.png_path
    ? `<figure><img src="/assets/data_atlas/${escapeHtml(topic.png_path)}" alt="${escapeHtml(og.image_alt)}"></figure>`
    : "";
  const explanation = topic.explanation
    ? [topic.explanation.summary, ...topic.explanation.paragraphs]
    : [topic.intro ?? seo.description];
  const text = explanation.map((paragraph) => `      <p>${escapeHtml(paragraph)}</p>`).join("\n");
  const exercise = topic.exercise
    ? `\n      <h2>${escapeHtml(topic.exercise_title ?? topic.project_title ?? "Explore")}</h2>\n      <p>${escapeHtml(topic.exercise)}</p>`
    : "";
  const further = (topic.gap?.topics ?? []).map((item) =>
    `\n      <section>\n        <h2>${escapeHtml(item.title)}</h2>\n        <p>${escapeHtml(item.body)}</p>\n      </section>`).join("");
  const adjacent = [topics[index - 1], topics[index + 1]].filter(Boolean).map((other) =>
    `<a href="${escapeHtml(other.share.url_path)}">${escapeHtml(other.open_graph.title)}</a>`).join(" ");
  const embedded = JSON.stringify({
    id: topic.id, share: topic.share, open_graph: topic.open_graph,
    png_path: topic.png_path, share_path: topic.share_path,
  }, null, 2).replaceAll("<", "\\u003c");
  const metadata = [
    tag("og:url", shareUrl), tag("og:type", og.type), tag("og:site_name", og.site_name),
    tag("og:locale", og.locale), tag("og:title", og.title), tag("og:description", og.description),
    tag("og:image", imageUrl), tag("og:image:type", og.image_type),
    tag("og:image:width", width), tag("og:image:height", height), tag("og:image:alt", og.image_alt),
    tag("article:section", og.section), ...seo.keywords.map((keyword) => tag("article:tag", keyword)),
    tag("twitter:card", "summary_large_image", "name"), tag("twitter:title", og.title, "name"),
    tag("twitter:description", og.description, "name"), tag("twitter:image", imageUrl, "name"),
    tag("twitter:image:alt", og.image_alt, "name"),
  ].map((line) => `    ${line}`).join("\n");
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escapeHtml(seo.title)}</title>
    ${tag("description", seo.description, "name")}
    <link rel="canonical" href="${escapeHtml(shareUrl)}">
    <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
${metadata}
    <link rel="stylesheet" href="/site_libs/bootstrap/bootstrap-icons.css">
    <link rel="stylesheet" href="/assets/atlas-share.css">
    <link rel="stylesheet" href="/assets/atlas-topic.css">
  </head>
  <body>
    <header class="atlas-topic-header">
      <a href="/">The data world, visually explained.</a>
      <a href="/data-atlas.html">Data Atlas</a>
      <div id="atlas-topic-share"></div>
    </header>
    <main>
      <h1>${escapeHtml(og.title)}</h1>${graphic ? `\n      ${graphic}` : ""}
${text}${exercise}${further}
      <p><a href="${destination}">Explore this topic in the Data Atlas</a></p>
      <nav aria-label="Adjacent Atlas topics">${adjacent}</nav>
    </main>
    <script type="application/json" id="atlas-topic-data">
${embedded}
    </script>
    <script src="/assets/atlas-share.js"></script>
    <script src="/assets/atlas-topic.js"></script>
  </body>
</html>
`;
  await Deno.mkdir(`_site${share.url_path}`, { recursive: true });
  await Deno.writeTextFile(`_site${share.url_path}index.html`, html);
  const old = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="robots" content="noindex,follow"><link rel="canonical" href="${escapeHtml(shareUrl)}">` +
    `<meta http-equiv="refresh" content="0;url=${escapeHtml(share.url_path)}">` +
    `<title>Moved to the Data Atlas</title></head><body>` +
    `<a href="${escapeHtml(share.url_path)}">Explore ${escapeHtml(og.title)}</a></body></html>`;
  await Deno.writeTextFile(`_site/share/${topic.id}.html`, old);
}

// Publish the site-owned runtime at its existing URLs, separately from its build sources.
await Deno.mkdir("_site/assets", { recursive: true });
for await (const entry of Deno.readDir("atlas/runtime")) {
  if (!entry.isFile) throw new Error(`Unexpected Atlas runtime entry: ${entry.name}`);
  await Deno.copyFile(`atlas/runtime/${entry.name}`, `_site/assets/${entry.name}`);
}

await Deno.mkdir("_site/sample_data", { recursive: true });
for await (const entry of Deno.readDir("assets/data_atlas/sample_data")) {
  if (!entry.isFile) throw new Error(`Unexpected sample data entry: ${entry.name}`);
  await Deno.copyFile(`assets/data_atlas/sample_data/${entry.name}`, `_site/sample_data/${entry.name}`);
}

// The supplied standalone reader and all of its assets are copied without modification.
await Deno.stat(`_site${reader}`);
await Deno.stat(`_site${suppliedReader}`);

// Keep the integrated atlas in the sitemap rather than listing its embedded reader.
const sitemapFile = "_site/sitemap.xml";
let sitemap = await Deno.readTextFile(sitemapFile);
const retired = new Set([
  ...Object.keys(pages).map((path) => `/${path}`),
  "/fr/data-disciplines.html", "/de/data-disciplines.html",
]);
sitemap = sitemap.replace(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g, (entry, url) =>
  retired.has(new URL(url).pathname) || [reader, suppliedReader].includes(new URL(url).pathname) || new URL(url).pathname.startsWith("/retired-code-snippets")
    ? ""
    : entry.replace(url, new URL(url).href.replaceAll("&", "&amp;")));
if (!sitemap.includes(`${site}${atlas}`)) {
  sitemap = sitemap.replace("</urlset>", `  <url><loc>${site}${atlas}</loc></url>\n</urlset>`);
}
for (const topic of topics) {
  const url = `${site}${topic.share.url_path}`;
  if (!sitemap.includes(`<loc>${url}</loc>`)) {
    sitemap = sitemap.replace("</urlset>", `  <url><loc>${url}</loc></url>\n</urlset>`);
  }
}
await Deno.writeTextFile(sitemapFile, sitemap);

type SiteSocial = { title: string; description: string; image: string; image_alt: string };
const siteSocial: Record<string, SiteSocial> = JSON.parse(await Deno.readTextFile("atlas/site-social.json"));
for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const url = new URL(match[1].replaceAll("&amp;", "&"));
  if (!url.pathname.endsWith(".html")) continue;
  const pathname = decodeURIComponent(url.pathname);
  const social = siteSocial[pathname];
  if (!social || [social.title, social.description, social.image_alt].some(
    (value) => typeof value !== "string" || !value.trim(),
  ) || typeof social.image !== "string" || !/^[a-z0-9-]+\.png$/.test(social.image)) {
    throw new Error(`Missing or invalid site social metadata for ${pathname}`);
  }
  const image = await Deno.readFile(`_site/assets/social/${social.image}`);
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (image.length < 24 || !signature.every((byte, index) => image[index] === byte)) {
    throw new Error(`Invalid site social PNG for ${pathname}: ${social.image}`);
  }
  const dimensions = new DataView(image.buffer, image.byteOffset, image.byteLength);
  const width = dimensions.getUint32(16);
  const height = dimensions.getUint32(20);
  if (width !== 1200 || height !== 630) {
    throw new Error(`Incorrect site social PNG dimensions for ${pathname}: ${width} x ${height}`);
  }
  const file = `_site${pathname}`;
  let html = await Deno.readTextFile(file);
  if (!html.includes("</head>")) throw new Error(`Missing HTML head in ${pathname}`);
  const canonicalTag = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i)?.[0];
  const canonicalHref = canonicalTag?.match(/\bhref=["']([^"']+)["']/i)?.[1];
  if (canonicalTag && !canonicalHref) throw new Error(`Invalid canonical URL in ${pathname}`);
  const canonical = canonicalHref ?? url.href.replaceAll("&", "&amp;");
  if (!canonicalTag) {
    html = html.replace("</head>", `<link rel="canonical" href="${canonical}">\n</head>`);
  }
  const imageUrl = `${site}/assets/social/${social.image}`;
  const tag = (key: string, value: string | number, attr = "property") =>
    `<meta ${attr}="${key}" content="${escapeHtml(String(value))}">`;
  html = html.replace(
    /<meta\b(?=[^>]*\b(?:property|name)=["'](?:og:(?:type|url|site_name|title|description|image(?::(?:type|width|height|alt))?)|twitter:(?:card|title|description|image(?::alt)?))["'])[^>]*>\s*/gi,
    "",
  );
  const socialTags = [
    tag("og:type", "website"), `<meta property="og:url" content="${canonical}">`,
    tag("og:site_name", "data-science.lu"), tag("og:title", social.title),
    tag("og:description", social.description), tag("og:image", imageUrl),
    tag("og:image:type", "image/png"), tag("og:image:width", width), tag("og:image:height", height),
    tag("og:image:alt", social.image_alt), tag("twitter:card", "summary_large_image", "name"),
    tag("twitter:title", social.title, "name"), tag("twitter:description", social.description, "name"),
    tag("twitter:image", imageUrl, "name"), tag("twitter:image:alt", social.image_alt, "name"),
  ].join("\n");
  html = html.replace("</head>", `${socialTags}\n</head>`);
  await Deno.writeTextFile(file, html);
}
