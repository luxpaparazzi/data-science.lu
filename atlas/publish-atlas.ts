import { atlasDisplayTitle, catalogTopics, editorialDates, type Editorial } from "./catalog-topics.ts";
import { retiredPlots } from "./retired-plots.js";
import { publicAtlasCatalog } from "./public-atlas-catalog.js";
import { CATALOGUE_PATH, readCatalogue } from "./catalogue.js";

// Publish legacy URLs as client-side redirects while preserving the original QMD sources.
const atlas = "/data-atlas/";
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
    target: "statistics_overview",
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

const catalog = await readCatalogue();
const publicCatalog = publicAtlasCatalog(catalog);
const privateDemoPages = (catalog.demo_pages ?? []).filter((item: { publication_status?: string }) =>
  item.publication_status === "private_evaluation");
const privateRoute = (pathname: string) => privateDemoPages.some((page: { public_path: string }) => {
  const path = pathname.replace(/^\/(?:fr|de)\//, "/");
  return path === page.public_path.slice(0, -1) || path === page.public_path ||
    path === `${page.public_path}index.html`;
});
type Topic = {
  id: string;
  name: string;
  png_path?: string;
  share_path?: string;
  path?: string;
  width?: number;
  height?: number;
  portrait?: { path: string; width: number; height: number };
  heading?: { title: string; subtitles: string[] };
  related?: string[];
  intro?: string;
  exercise_title?: string;
  exercise?: string;
  project_title?: string;
  explanation?: { summary: string; paragraphs: string[] };
  experiment?: { kind: string; title: string };
  gap?: { topics: { title: string; body: string; builds_on?: string;
    readings?: { name: string; url: string; provider: string }[] }[] };
  tools?: { intro: string; items: { tool_id: string; application: string }[] };
  c?: { id: string; name: string };
  blog_category: string;
  seo: { title: string; display_title?: string; h1: string; primary_topic: string; description: string; keywords: string[]; canonical_url: string;
    language: string; robots: string; json_ld: { "@graph": {
      "@type": string | string[];
      itemListElement?: { name: string; item: string; position: number }[];
    }[] } };
  open_graph: {
    title: string; description: string; type: string; site_name: string; locale: string;
    section: string; image_path: string; image_type: string; image_width: number; image_height: number; image_alt: string;
    url: string; image_url: string; article_tags: string[]; author: string; published_time?: string; modified_time?: string;
  };
  pinterest: { title: string; description: string; image_path: string; image_url: string;
    image_width: number; image_height: number; image_alt: string };
  share: { url_path: string; url: string; text: string; hashtags: string[]; preferred_hashtags: string[]; platforms: Record<string, unknown> & {
    pinterest: { media: string }; linkedin: { caption: string; hashtags: string[] };
  } };
  editorial: Editorial & { blog_status: "new" | "updated" | "excluded" };
  twitter: { card: string; title: string; description: string; image: string; image_alt: string };
};
type DirectoryOverview = {
  public_path: string;
  seo: { title: string; description: string; canonical_url: string };
};
const topics: Topic[] = catalogTopics<Topic>(catalog).map(({ topic, chapter }) =>
  chapter ? { ...topic, c: chapter } : topic
);
const ids = topics.map((topic) => topic.id);
if (new Set(ids).size !== ids.length) throw new Error("Duplicate Atlas topic ID");
const byId = new Map(topics.map((topic) => [topic.id, topic]));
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

const oldAtlas = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
  `<meta name="viewport" content="width=device-width,initial-scale=1">` +
  `<meta name="robots" content="noindex,follow"><link rel="canonical" href="${site}${atlas}">` +
  `<meta http-equiv="refresh" content="1;url=${atlas}">` +
  `<title>Moved to The Data Atlas</title>` +
  `<script>location.replace(${JSON.stringify(atlas)}+location.search+location.hash);</script></head>` +
  `<body><p>The Data Atlas has moved to <a href="${atlas}">its new address</a>.</p></body></html>`;
await Deno.writeTextFile("_site/data-atlas.html", oldAtlas);

const demosIndex = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
  `<meta name="robots" content="noindex,follow"><link rel="canonical" href="${site}/demos/">` +
  `<meta http-equiv="refresh" content="1;url=/demos/"><title>Demos</title>` +
  `<script>location.replace("/demos/"+location.search+location.hash);</script></head>` +
  `<body><p><a href="/demos/">Demos</a></p></body></html>`;
await Deno.mkdir("_site/assets/data_atlas/demos", { recursive: true });
await Deno.writeTextFile("_site/assets/data_atlas/demos/index.html", demosIndex);

const legacyDemoRoutes = [
  ["luxembourg-population", "luxembourg_population", true],
  ["luxembourg-population-ds-ml", "luxembourg_population_ds_ml", false],
] as const;
const resolvedLegacyDemoRoutes = legacyDemoRoutes.map(([legacy, id, localized]) => {
  const record = (catalog.demo_pages ?? []).find((page: { id: string }) => page.id === id);
  if (!record?.public_path || !/^\/demos\/[a-z0-9_-]+\/$/.test(record.public_path)) {
    throw new Error(`Missing or invalid demo route for ${id}`);
  }
  return { legacy, localized, publicPath: record.public_path as string };
});
for (const { legacy, localized, publicPath } of resolvedLegacyDemoRoutes) {
  for (const prefix of ["", "fr/", "de/"]) {
    const destination = localized ? `/${prefix}${publicPath.slice(1)}` : publicPath;
    const html = `<!doctype html><html lang="${prefix ? prefix.slice(0, -1) : "en"}"><head>` +
      `<meta charset="utf-8"><meta name="robots" content="noindex,follow">` +
      `<link rel="canonical" href="${site}${destination}"><meta http-equiv="refresh" content="1;url=${destination}">` +
      `<title>Luxembourg Population</title><script>location.replace(${JSON.stringify(destination)}+location.search+location.hash);</script>` +
      `</head><body><p><a href="${destination}">Luxembourg Population</a></p></body></html>`;
    await Deno.mkdir(`_site/${prefix}demos/${legacy}`, { recursive: true });
    await Deno.writeTextFile(`_site/${prefix}demos/${legacy}/index.html`, html);
    if (localized) {
      await Deno.mkdir(`_site/${prefix}demo`, { recursive: true });
      await Deno.writeTextFile(`_site/${prefix}demo/${legacy}.html`, html);
      await Deno.writeTextFile(`_site/${prefix}demos/${legacy}.html`, html);
    }
  }
}

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const profile: string = catalog.sharing.mastodon_profile;
const creator: string = catalog.sharing.fediverse_creator;
if (!profile || !creator) throw new Error("Missing Atlas Fediverse attribution");
const publisherId = `${site}/#publisher`;
const websiteId = `${site}/#website`;
const personId = `${site}/about.html#person`;
// /assets/ is disallowed in robots.txt, so structured data references a crawlable copy of the logo.
const publisherLogoPath = "/data-atlas/data-science-lu-horizontal.svg";
await Deno.mkdir("_site/data-atlas", { recursive: true });
await Deno.copyFile("_site/assets/data_atlas/data-science-lu-horizontal.svg", `_site${publisherLogoPath}`);
const publisher = {
  "@type": "Organization", "@id": publisherId, name: "Data-Science.lu", url: `${site}/`,
  logo: { "@type": "ImageObject", url: `${site}${publisherLogoPath}`, width: 1272, height: 270 },
  sameAs: [profile], slogan: "The data world, visually explained.",
};
const website = {
  "@type": "WebSite", "@id": websiteId, name: "Data-Science.lu", url: `${site}/`,
  publisher: { "@id": publisherId },
};
const person = { "@type": "Person", "@id": personId, name: "André Pletschette", url: `${site}/about.html` };
const decodeHtml = (value: string) => value.replace(/&(?:amp|lt|gt|quot|apos|#39|#\d+|#x[\da-f]+);/gi, (entity) => {
  const named: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };
  if (entity.toLowerCase() in named) return named[entity.toLowerCase()];
  const code = entity.slice(2, -1);
  return String.fromCodePoint(code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : parseInt(code, 10));
});
const metadataRows = (html: string) => {
  const head = html.split("</head>")[0];
  const rows: [string, string][] = [];
  const language = head.match(/<html\b[^>]*\blang=["']([^"']+)["']/i);
  if (language) rows.push(["language", decodeHtml(language[1])]);
  const title = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (title) rows.push(["title", decodeHtml(title[1])]);
  for (const match of head.matchAll(/<(meta|link)\b[^>]*>/gi)) {
    const attrs = new Map([...match[0].matchAll(/([\w:.-]+)\s*=\s*(["'])(.*?)\2/g)]
      .map((attr) => [attr[1].toLowerCase(), decodeHtml(attr[3])]));
    const key = attrs.get("property") ?? attrs.get("name") ?? attrs.get("http-equiv");
    if (key) {
      rows.push([key, attrs.get("content") ?? ""]);
    } else if (attrs.has("charset")) {
      rows.push(["charset", attrs.get("charset")!]);
    } else if (attrs.get("rel") === "canonical" && attrs.has("href")) {
      rows.push(["canonical", attrs.get("href")!]);
    }
  }
  for (const match of head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    rows.push(["JSON-LD", JSON.stringify(JSON.parse(match[1]), null, 2)]);
  }
  return rows;
};
type DirectoryShare = { title: string; url: string; previewImage: string; previewSource: string;
  previewAlt: string; caption: string; hashtags?: string[]; label?: string; pageUrl?: string;
  downloadSource?: string; downloadAlt?: string;
  atlasTopic?: boolean; threadsTag?: string; pinterestTitle?: string; pinterestDescription?: string;
  pinterestImage?: string; pinterestSource?: string; pinterestAlt?: string; platforms?: Record<string, unknown>;
  kind: "Data Atlas" | "Other"; language: string; category: string; filterHashtags?: string[]; debug?: unknown };
const directoryCard = (data: DirectoryShare, html: string) => {
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  const hashtags = data.filterHashtags ?? data.hashtags ?? [];
  const rows = metadataRows(html).map(([key, value]) =>
    `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd>`).join("");
  const pinAttributes = data.pinterestImage
    ? ` data-pin-description="${escapeHtml(data.pinterestDescription ?? data.caption)}" data-pin-media="${escapeHtml(data.pinterestImage)}" data-pin-url="${escapeHtml(data.url)}"`
    : "";
  return `<article class="share-directory-card" data-kind="${escapeHtml(data.kind)}" data-language="${escapeHtml(data.language)}" data-category="${escapeHtml(data.category)}"><h3>${escapeHtml(data.label ?? data.title)}</h3>` +
    `<div class="share-directory-images"><figure data-share-image="social"><a href="${escapeHtml(data.previewSource)}"><img loading="lazy" src="${escapeHtml(data.previewSource)}" alt="${escapeHtml(data.previewAlt)}"${pinAttributes}></a><figcaption>Social preview</figcaption></figure>` +
    (data.downloadSource ? `<figure data-share-image="download" hidden><a href="${escapeHtml(data.downloadSource)}"><img loading="lazy" src="${escapeHtml(data.downloadSource)}" alt="${escapeHtml(data.downloadAlt ?? data.previewAlt)}"${pinAttributes}></a><figcaption>Download PNG</figcaption></figure>` : "") +
    (data.pinterestImage ? `<figure data-share-image="pinterest"><a href="${escapeHtml(new URL(data.pinterestImage).pathname)}"><img loading="lazy" src="${escapeHtml(new URL(data.pinterestImage).pathname)}" alt="${escapeHtml(data.pinterestAlt ?? data.previewAlt)}"${pinAttributes}></a><figcaption>Pinterest</figcaption></figure>` : "") +
    `</div>` +
    `<p><a href="${escapeHtml(new URL(data.pageUrl ?? data.url).pathname)}">Open page</a> ` +
    `<span class="share-directory-control"><button type="button" aria-label="Share" title="Share"><i class="bi bi-share" aria-hidden="true"></i></button>` +
    `<script type="application/json">${json}</script></span></p>` +
    (hashtags.length ? `<div class="share-directory-hashtags">${hashtags.map((tag) => `<button type="button" data-share-hashtag="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join(" ")}</div>` : "") +
    `<details><summary>Metadata and sharing text</summary><dl>${rows}` +
    `<dt>Share caption</dt><dd>${escapeHtml(data.caption)}</dd>` +
    `</dl></details></article>`;
};
const topicCards: string[] = [];
const homeHtml = await Deno.readTextFile("_site/index.html");
const consentSetup = homeHtml.match(
  /<script\b[^>]*>\s*document\.addEventListener\('DOMContentLoaded', function \(\) \{\s*cookieconsent\.run\([\s\S]*?<\/script>/,
)?.[0];
if (!consentSetup) throw new Error("Missing Quarto cookie consent configuration");
const adsenseLoader = await Deno.readTextFile("_translations/adsense.html");
const adsensePlacement = await Deno.readTextFile("_translations/adsense-placement.html");
const shareHead = await Deno.readTextFile("_translations/share-head.html");
const consentHead = `<script src="/site_libs/cookie-consent/cookie-consent.js"></script>
<link rel="stylesheet" href="/site_libs/cookie-consent/cookie-consent.css">
${consentSetup}
${adsenseLoader}`;
const consentFooter = `<footer><a href="#" id="open_preferences_center">Cookie Preferences</a></footer>
${adsensePlacement}`;
const platformFields: Record<string, string[]> = {
  linkedin: ["caption", "hashtags"], facebook: ["caption", "hashtags"], reddit: ["title"],
  x: ["text", "hashtags"], bluesky: ["text", "hashtags"], threads: ["text", "tag"],
  mastodon: ["text", "hashtags"], pinterest: ["title", "description", "media"],
  whatsapp: ["text"], telegram: ["text"], email: ["subject", "body"], native: ["title", "text"],
};
await Deno.mkdir("_site/share", { recursive: true });
for (const topic of topics) {
  if (!/^[a-z0-9_-]+$/.test(topic.id) || !topic.name) {
    throw new Error(`Invalid Atlas topic: ${topic.id}`);
  }
  const { seo, open_graph: og, share } = topic;
  for (const [platform, fields] of Object.entries(platformFields)) {
    const data = share?.platforms?.[platform] as Record<string, unknown> | undefined;
    if (!data || fields.some((field) => field !== "hashtags" && field !== "tag" &&
      (typeof data[field] !== "string" || !(data[field] as string).trim()))) {
      throw new Error(`Invalid ${platform} sharing fields for ${topic.id}`);
    }
  }
  if (!seo?.title || !seo.h1 || !seo.primary_topic || !seo.description || !Array.isArray(seo.keywords) ||
      !og?.title || !og.description || !og.type || !og.site_name || !og.locale || !og.section ||
      !og.image_alt || og.image_type !== "image/png" || share?.url_path !== `/data-atlas/${topic.id}/` ||
      !share.text ||
      seo.language !== "en-GB" || !seo.robots || !Array.isArray(seo.json_ld?.["@graph"]) ||
      !Array.isArray(og.article_tags)) {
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
  if (seo.canonical_url !== shareUrl || share.url !== shareUrl || og.url !== shareUrl ||
      og.image_url !== `${site}/data-atlas/${imagePath}`) {
    throw new Error(`Inconsistent canonical or image URL for ${topic.id}`);
  }
  const imageUrl = og.image_url;
  const pin = topic.pinterest;
  if (!pin || !/^png\/[a-z0-9_-]+\.png$/.test(pin.image_path) ||
      !pin.title?.trim() || !pin.description?.trim() || !pin.image_alt ||
      pin.image_url !== `${site}/data-atlas/${pin.image_path}` || share.platforms?.pinterest?.media !== pin.image_url) {
    throw new Error(`Invalid Pinterest metadata for ${topic.id}`);
  }
  const pinterestData = await Deno.readFile(`_site/assets/data_atlas/${pin.image_path}`);
  const pinDimensions = new DataView(pinterestData.buffer, pinterestData.byteOffset, pinterestData.byteLength);
  if (pinterestData.length < 24 || !pngSignature.every((byte, index) => pinterestData[index] === byte) ||
      pinDimensions.getUint32(16) !== pin.image_width || pinDimensions.getUint32(20) !== pin.image_height) {
    throw new Error(`Invalid Pinterest PNG for ${topic.id}: ${pin.image_path}`);
  }
  await Deno.mkdir("_site/data-atlas/pinterest", { recursive: true });
  await Deno.copyFile(`_site/assets/data_atlas/${pin.image_path}`, `_site/data-atlas/pinterest/${topic.id}_pinterest.png`);
  for (const path of [imagePath, pin.image_path, topic.path, topic.portrait?.path].filter((value): value is string => Boolean(value))) {
    if (path.startsWith("/") || path.split("/").includes("..")) throw new Error(`Invalid Atlas asset path for ${topic.id}`);
    await Deno.stat(`_site/assets/data_atlas/${path}`);
    const target = `_site/data-atlas/${path}`;
    await Deno.mkdir(target.substring(0, target.lastIndexOf("/")), { recursive: true });
    await Deno.copyFile(`_site/assets/data_atlas/${path}`, target);
  }
  const jsonLd = structuredClone(seo.json_ld);
  const graph: Record<string, unknown>[] = jsonLd["@graph"];
  const webPage = graph.find((item) => item["@type"] === "WebPage");
  const lesson = graph.find((item) => Array.isArray(item["@type"]) && item["@type"].includes("LearningResource"));
  if (!webPage || !lesson) throw new Error(`Missing structured page or lesson for ${topic.id}`);
  for (const [index, image] of (Array.isArray(webPage.hasPart) ? webPage.hasPart : []).entries()) {
    const dimensions = image.contentUrl === `${site}/data-atlas/${topic.path}` ? topic :
      image.contentUrl === `${site}/data-atlas/${topic.portrait?.path}` ? topic.portrait : undefined;
    if (dimensions && (image.width !== dimensions.width || image.height !== dimensions.height)) {
      console.warn(`${topic.id} seo.json_ld.@graph.WebPage.hasPart[${index}]: ` +
        `${image.width}x${image.height} differs from graphic record ${dimensions.width}x${dimensions.height}`);
    }
  }
  const dates = editorialDates(topic.editorial, topic.id);
  const author = lesson.author as { "@id"?: string; name?: string; url?: string } | undefined;
  if (lesson.datePublished !== dates.published || lesson.dateModified !== dates.modified ||
      og.published_time !== dates.published || og.modified_time !== dates.modified || author?.["@id"] !== personId || !author.name ||
      author.url !== og.author || !lesson.educationalUse || !Array.isArray(lesson.teaches) || !lesson.teaches.length) {
    throw new Error(`Inconsistent author or modification date for ${topic.id}`);
  }
  if (topic.twitter?.image !== imageUrl || !topic.twitter.card || !topic.twitter.title ||
      !topic.twitter.description || !topic.twitter.image_alt) {
    throw new Error(`Invalid Twitter metadata for ${topic.id}`);
  }
  const crumbs = jsonLd["@graph"].find((item) => item["@type"] === "BreadcrumbList")?.itemListElement;
  if (!crumbs?.length || crumbs[crumbs.length - 1].item !== shareUrl) {
    throw new Error(`Invalid breadcrumbs for ${topic.id}`);
  }
  const breadcrumbs = crumbs.map((crumb, index) => {
    const url = new URL(crumb.item === `${site}/data-atlas.html` ? `${site}${atlas}` : crumb.item);
    if (url.origin !== site || !crumb.name || crumb.position !== index + 1) {
      throw new Error(`Invalid breadcrumb for ${topic.id}`);
    }
    return index === crumbs.length - 1
      ? `<li aria-current="page">${escapeHtml(crumb.name)}</li>`
      : `<li><a href="${escapeHtml(url.pathname)}">${escapeHtml(crumb.name)}</a></li>`;
  }).join("");
  const tag = (key: string, value: string | number, attr = "property") =>
    `<meta ${attr}="${key}" content="${escapeHtml(String(value))}">`;
  // Schema 57 records may carry their article text only in the connected revision.
  const connectedText = (topic.explanation ? [] : [...(topic.connected?.paragraphs ?? []), topic.connected?.bridge])
    .filter((text): text is string => Boolean(text))
    .map((text) => text.replace(/<[^>]*>/g, " ").replace(/\[[\w-]+\|([^\]]+)\]/g, "$1").replace(/\s+/g, " ").trim());
  const paragraphs = [
    ...(topic.heading?.subtitles ?? []), topic.intro,
    topic.explanation?.summary, ...(topic.explanation?.paragraphs ?? []), ...connectedText,
  ].filter((text): text is string => Boolean(text));
  if (!paragraphs.length) paragraphs.push(seo.description);
  const graphic = topic.png_path
    ? `<figure><img src="/assets/data_atlas/${escapeHtml(topic.png_path)}" alt="${escapeHtml(og.image_alt)}" data-pin-description="${escapeHtml(pin.description)}" data-pin-media="${escapeHtml(pin.image_url)}" data-pin-url="${escapeHtml(shareUrl)}"></figure>`
    : "";
  if (topic.png_path) {
    if (!/^png\/[a-z0-9_-]+\.png$/.test(topic.png_path)) throw new Error(`Invalid graphic path for ${topic.id}`);
    await Deno.stat(`_site/assets/data_atlas/${topic.png_path}`);
  }
  const further = (topic.gap?.topics ?? []).map((item) => {
    const prerequisite = item.builds_on && byId.get(item.builds_on);
    if (item.builds_on && !prerequisite) throw new Error(`Unknown prerequisite ${item.builds_on} for ${topic.id}`);
    const readings = (item.readings ?? []).map((reading) => {
      const url = new URL(reading.url);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error(`Invalid reading URL for ${topic.id}`);
      return `<li><a href="${escapeHtml(url.href)}">${escapeHtml(reading.name)}</a> — ${escapeHtml(reading.provider)}</li>`;
    });
    return `<section><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.body)}</p>` +
      (prerequisite ? `<p>Builds on <a href="${escapeHtml(prerequisite.share.url_path)}">${escapeHtml(prerequisite.name)}</a>.</p>` : "") +
      (readings.length ? `<ul>${readings.join("")}</ul>` : "") + `</section>`;
  }).join("\n");
  const related = (topic.related ?? []).map((id) => {
    const target = byId.get(id);
    if (!target) throw new Error(`Unknown related topic ${id} for ${topic.id}`);
    return `<li><a href="${escapeHtml(target.share.url_path)}">${escapeHtml(target.name)}</a></li>`;
  });
  const topicData = JSON.stringify({
    id: topic.id, png_path: topic.png_path, share_path: topic.share_path,
    seo: topic.seo, open_graph: topic.open_graph, twitter: topic.twitter, pinterest: topic.pinterest, share: topic.share,
  }).replaceAll("<", "\\u003c");
  const metadata = [
    tag("og:url", shareUrl), tag("og:type", og.type), tag("og:site_name", og.site_name),
    tag("og:locale", og.locale), tag("og:title", og.title), tag("og:description", og.description),
    tag("og:image", imageUrl), tag("og:image:secure_url", imageUrl), tag("og:image:type", og.image_type),
    tag("og:image:width", width), tag("og:image:height", height), tag("og:image:alt", og.image_alt),
    tag("article:author", og.author), tag("article:section", og.section),
    ...og.article_tags.map((keyword) => tag("article:tag", keyword)),
    ...(og.published_time ? [tag("article:published_time", og.published_time)] : []),
    ...(og.modified_time ? [tag("article:modified_time", og.modified_time)] : []),
    tag("twitter:card", topic.twitter.card, "name"), tag("twitter:title", topic.twitter.title, "name"),
    tag("twitter:description", topic.twitter.description, "name"), tag("twitter:image", topic.twitter.image, "name"),
    tag("twitter:image:alt", topic.twitter.image_alt, "name"),
    tag("share:pinterest-title", pin.title, "name"), tag("share:pinterest-description", pin.description, "name"),
    tag("share:pinterest-image", pin.image_url, "name"), tag("share:pinterest-alt", pin.image_alt, "name"),
  ].map((line) => `    ${line}`).join("\n");
  const html = `<!doctype html>
<html lang="${escapeHtml(seo.language)}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escapeHtml(seo.title)}</title>
    ${tag("description", seo.description, "name")}
    ${tag("robots", seo.robots, "name")}
    <link rel="canonical" href="${escapeHtml(shareUrl)}">
    <link rel="me" href="${profile}">
    ${tag("fediverse:creator", creator, "name")}
    <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="/site_libs/bootstrap/bootstrap-icons.css">
    ${shareHead}
    <link rel="stylesheet" href="/assets/atlas-topic.css">
    ${consentHead}
${metadata}
    <script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll("<", "\\u003c")}</script>
    <meta http-equiv="refresh" content="0;url=${escapeHtml(destination)}">
  </head>
  <body>
    <header class="atlas-topic-header">
      <a href="/">Data-Science.lu</a>
      <a href="${atlas}">The Data Atlas</a>
      <div id="atlas-topic-share"></div>
    </header>
    <main>
      <nav aria-label="Breadcrumb"><ol class="atlas-topic-breadcrumbs">${breadcrumbs}</ol></nav>
      <h1>${escapeHtml(seo.h1)}</h1>
      ${paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join("\n      ")}
      ${graphic}
      ${further}
      ${related.length ? `<section><h2>Related topics</h2><ul>${related.join("")}</ul></section>` : ""}
      <nav><a href="${destination}">Explore ${escapeHtml(og.title)} in the interactive Data Atlas</a></nav>
    </main>
    <script type="application/json" id="atlas-topic-data">${topicData}</script>
    <script src="/assets/atlas-topic.js" defer></script>
    ${consentFooter}
  </body>
</html>
`;
  await Deno.mkdir(`_site${share.url_path}`, { recursive: true });
  await Deno.writeTextFile(`_site${share.url_path}index.html`, html);
  topicCards.push(directoryCard({
    title: og.title, url: shareUrl, previewImage: imageUrl, previewSource: `/data-atlas/${imagePath}`,
    previewAlt: og.image_alt, caption: share.text,
    downloadSource: topic.png_path ? `/assets/data_atlas/${topic.png_path}` : undefined,
    downloadAlt: `${topic.heading?.title ?? topic.name} infographic`,
    hashtags: share.preferred_hashtags, atlasTopic: true, pinterestImage: pin.image_url,
    pinterestSource: `/data-atlas/${pin.image_path}`, pinterestAlt: pin.image_alt,
    pinterestTitle: pin.title, pinterestDescription: pin.description,
    platforms: share.platforms, filterHashtags: share.hashtags,
    debug: { seo: topic.seo, open_graph: topic.open_graph, twitter: topic.twitter, pinterest: topic.pinterest, share },
    kind: "Data Atlas", language: "en", category: topic.blog_category,
  }, html));
  const old = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="robots" content="noindex,follow"><link rel="canonical" href="${escapeHtml(shareUrl)}">` +
    `<meta http-equiv="refresh" content="0;url=${escapeHtml(share.url_path)}">` +
    `<title>Moved to the Data Atlas</title></head><body>` +
    `<a href="${escapeHtml(share.url_path)}">Explore ${escapeHtml(og.title)}</a></body></html>`;
  await Deno.writeTextFile(`_site/share/${topic.id}.html`, old);
}

for (const [alias, target] of Object.entries(catalog.page_aliases ?? {})) {
  if (!/^[a-z0-9_-]+$/.test(alias) || typeof target !== "string" ||
      !ids.includes(target) || ids.includes(alias)) {
    throw new Error(`Invalid Atlas page alias: ${alias}`);
  }
  const destination = `${atlas}${target}/`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="robots" content="noindex,follow"><link rel="canonical" href="${site}${destination}">` +
    `<script>location.replace(${JSON.stringify(destination)}+location.search+location.hash)</script>` +
    `<noscript><meta http-equiv="refresh" content="0;url=${destination}"></noscript><title>Moved to the Data Atlas</title>` +
    `</head><body><a href="${destination}">Explore the Data Atlas</a></body></html>`;
  await Deno.mkdir(`_site${atlas}${alias}`, { recursive: true });
  await Deno.writeTextFile(`_site${atlas}${alias}/index.html`, html);
  await Deno.writeTextFile(`_site/share/${alias}.html`, html);
}
const topicGroups = new Map<string, Topic[]>();
for (const topic of topics) {
  const group = topic.c?.name ?? "Data Atlas";
  if (!topicGroups.has(group)) topicGroups.set(group, []);
  topicGroups.get(group)!.push(topic);
}
const topicsFile = "_site/atlas-topics.html";
let topicsHtml = await Deno.readTextFile(topicsFile);
const topicsMarker = /<!-- atlas-topics:start -->[\s\S]*?<!-- atlas-topics:end -->/;
if (!topicsMarker.test(topicsHtml)) throw new Error("Missing Atlas topic directory marker");
const topicDirectory = [...topicGroups].map(([group, entries]) =>
  `<section><h2>${escapeHtml(group)}</h2><ul>${entries.map((topic) =>
    `<li><a href="${escapeHtml(topic.share.url_path)}">${escapeHtml(topic.seo.h1)}</a></li>`).join("")}</ul></section>`
).join("\n");
topicsHtml = topicsHtml.replace(topicsMarker, `<!-- atlas-topics:start -->\n${topicDirectory}\n<!-- atlas-topics:end -->`);
await Deno.writeTextFile(topicsFile, topicsHtml);
const searchPath = "_site/search.json";
const searchDocs: { objectID: string; href: string; title: string; section: string; text: string }[] =
  JSON.parse(await Deno.readTextFile(searchPath));
const atlasUrls = new Set(topics.map((topic) => topic.share.url_path.slice(1)));
const canonicalSearchPath = (path: string) => {
  const match = path.match(/^(?:(fr|de)\/)?demos\/([^/]+)\/(?:index\.html)?(?=$|[?#])/);
  const route = resolvedLegacyDemoRoutes.find((item) => item.legacy === match?.[2]);
  if (match && route) {
    const prefix = route.localized && match[1] ? `${match[1]}/` : "";
    return `${prefix}${route.publicPath.slice(1)}${path.slice(match[0].length)}`;
  }
  return path.replace(/^data-atlas\/index\.html(?=$|#)/, "data-atlas/");
};
type DirectorySearchEntry = {
  id: string;
  name?: string;
  directory_description?: string;
  public_path: string;
  seo: { display_title: string; description: string };
};
const directorySearchEntries: DirectorySearchEntry[] = [
  ...Object.values(publicCatalog.directory_pages ?? {}),
  ...(publicCatalog.demo_pages ?? []),
  ...(publicCatalog.study_pages ?? []),
];
const otherDocs = searchDocs.filter((doc) =>
  !atlasUrls.has(doc.href) && !privateRoute(new URL(doc.href, `${site}/`).pathname)).map((doc) => {
  const href = canonicalSearchPath(doc.href);
  const url = new URL(href, `${site}/`);
  const route = url.pathname.replace(/^\/(?:fr|de)\//, "/").replace(/index\.html$/, "");
  const entry = !url.hash && directorySearchEntries.find((page) => page.public_path === route);
  return {
    ...doc,
    href,
    objectID: canonicalSearchPath(doc.objectID),
    ...(entry ? {
      title: atlasDisplayTitle(entry.seo.display_title, entry.id),
      text: [doc.text, entry.name, entry.directory_description, entry.seo.description].filter(Boolean).join("\n"),
    } : {}),
  };
});
const atlasDocs = topics.map((topic) => ({
  objectID: topic.share.url_path.slice(1),
  href: topic.share.url_path.slice(1),
  title: atlasDisplayTitle(topic.seo.display_title, topic.id),
  section: topic.seo.primary_topic,
  text: [topic.name, topic.seo.h1, topic.seo.keywords.join(" · "), topic.blog_category, topic.seo.description,
    topic.explanation?.summary, ...(topic.explanation?.paragraphs ?? [])].filter(Boolean).join("\n"),
}));
await Deno.writeTextFile(searchPath, JSON.stringify([...otherDocs, ...atlasDocs], null, 2) + "\n");

// Publish the site-owned runtime at its existing URLs, separately from its build sources.
await Deno.mkdir("_site/assets", { recursive: true });
await Deno.mkdir("_site/assets/data_atlas", { recursive: true });
await Deno.writeTextFile(`_site/${CATALOGUE_PATH}`, JSON.stringify(publicCatalog) + "\n");
const publicCatalogText = JSON.stringify(publicCatalog);
for (const page of privateDemoPages) {
  const match = /^demos\/([a-z0-9_-]+)\/index\.html$/i.exec(page.source_path);
  const route = /^\/demos\/([a-z0-9_-]+)\/$/i.exec(page.public_path);
  if (!match || (catalog.demo_pages ?? []).some((item: { source_path?: string; publication_status?: string }) =>
    item.publication_status !== "private_evaluation" && item.source_path?.startsWith(`demos/${match[1]}/`)) ||
    !route || (catalog.demo_pages ?? []).some((item: { public_path?: string; publication_status?: string }) =>
      item.publication_status !== "private_evaluation" && item.public_path === page.public_path)) {
    throw new Error(`Cannot safely exclude private demo assets: ${page.id}`);
  }
  for (const path of [`_site/assets/data_atlas/demos/${match[1]}`,
    ...["", "fr/", "de/"].map((prefix) => `_site/${prefix}demos/${route[1]}`)]) {
    try {
      await Deno.remove(path, { recursive: true });
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
  }
  for (const imagePath of new Set<string>([page.open_graph?.image_path, page.pinterest?.image_path].filter(
    (path: unknown): path is string => typeof path === "string" && Boolean(path),
  ))) {
    if (!/^png\/[a-z0-9_-]+\.png$/i.test(imagePath)) {
      throw new Error(`Invalid private demo image path: ${page.id} ${imagePath}`);
    }
    if (publicCatalogText.includes(imagePath)) continue;
    const artworkPath = imagePath.replace(/^png\//, "sharing-artwork/").replace(/\.png$/i, ".svg");
    for (const path of [imagePath, ...(publicCatalogText.includes(artworkPath) ? [] : [artworkPath])]) {
      for (const root of ["_site/assets/data_atlas", "_site/data-atlas"]) {
        try {
          await Deno.remove(`${root}/${path}`);
        } catch (error) {
          if (!(error instanceof Deno.errors.NotFound)) throw error;
        }
      }
    }
  }
}
for await (const entry of Deno.readDir("atlas/runtime")) {
  if (!entry.isFile) throw new Error(`Unexpected Atlas runtime entry: ${entry.name}`);
  await Deno.copyFile(`atlas/runtime/${entry.name}`, `_site/assets/${entry.name}`);
}
for (const name of ["split-view.js", "split-view.css", "example-groups.js", "atlas-explorers.js", "atlas-explorers.css"]) {
  await Deno.copyFile(`atlas/runtime/${name}`, `_site/assets/data_atlas/${name}`);
}
const suppliedCss = await Deno.readTextFile("assets/data_atlas/atlas-reader.css");
const implementationStart = suppliedCss.indexOf("#content .implementationUnit{");
const furtherStart = suppliedCss.indexOf("/* Further Reading.", implementationStart);
const wearableStart = suppliedCss.indexOf("/* Wearables:", furtherStart);
if (implementationStart < 0 || furtherStart < 0 || wearableStart < 0) {
  throw new Error("Missing supplied implementation stylesheet sections");
}
const implementationCss = (suppliedCss.slice(implementationStart, furtherStart) +
  suppliedCss.slice(wearableStart))
  .replaceAll("[data-subject=", "[data-atlas-topic=")
  .replace(/,\s*#content \.snippet:not\(\.du-editor\) pre code span(?=\s*\{)/g, "");
const implementationOverrides = await Deno.readTextFile("atlas/runtime/atlas-implementation-overrides.css");
await Deno.writeTextFile("_site/assets/atlas-implementation.css", `${implementationCss}\n${implementationOverrides}`);

async function publishFiles(source: string, target: string, excludedEntries = new Set<string>()) {
  await Deno.mkdir(target, { recursive: true });
  for await (const entry of Deno.readDir(source)) {
    if (excludedEntries.has(entry.name)) continue;
    const input = `${source}/${entry.name}`;
    const output = `${target}/${entry.name}`;
    if (entry.isDirectory) await publishFiles(input, output);
    else if (entry.isFile) await Deno.copyFile(input, output);
    else throw new Error(`Unexpected resource entry: ${input}`);
  }
}
await publishFiles("assets/data_atlas/sample_data", "_site/sample_data");
for (const path of retiredPlots) {
  for (const root of ["_site/sample_data", "_site/assets/data_atlas/sample_data"]) {
    try {
      await Deno.remove(`${root}/${path}`);
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
  }
}
await publishFiles(
  "assets/data_atlas/Demo-Luxembourg-Population",
  "_site/assets/data_atlas/Demo-Luxembourg-Population",
  new Set(["templates"]),
);
try {
  await Deno.remove("_site/assets/data_atlas/Demo-Luxembourg-Population/templates", { recursive: true });
} catch (error) {
  if (!(error instanceof Deno.errors.NotFound)) throw error;
}
const populationSourceCss = "_site/assets/data_atlas/Demo-Luxembourg-Population/source/source.css";
await Deno.writeTextFile(populationSourceCss,
  `@import url("/assets/population-demo-source.css");\n${await Deno.readTextFile(populationSourceCss)}`);
const selfServiceDemo = (catalog.demo_pages ?? []).find((page: { id: string }) => page.id === "self_service_bi_demo");
if (!selfServiceDemo || selfServiceDemo.source_path !== "demos/self-service-bi/index.html" ||
    selfServiceDemo.public_path !== "/demos/self-service-bi/") {
  throw new Error("Missing or invalid Self-Service BI demo paths");
}
const retiredSmartBuildingDestination = `/data-atlas/${catalog.page_aliases?.integrating_sensor_data ?? "integrating_sensor_data"}/`;
const legacyReaderRoutes = Object.fromEntries([
  ...topics.map((topic) => [topic.id, topic.share.url_path]),
  ...Object.entries(catalog.page_aliases ?? {}).map(([alias, target]) =>
    [alias, byId.get(target as string)!.share.url_path]),
]);
await Deno.writeTextFile(`_site${suppliedReader}`,
  `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
  `<meta name="robots" content="noindex,nofollow"><link rel="canonical" href="${site}${atlas}">` +
  `<script>const routes=${JSON.stringify(legacyReaderRoutes)};let fragment;` +
  `try{fragment=decodeURIComponent(location.hash.slice(1)).split("--")[0]}catch(error){` +
  `if(!(error instanceof URIError))throw error;fragment=""}` +
  `const target=Object.prototype.hasOwnProperty.call(routes,fragment)?routes[fragment]:${JSON.stringify(atlas)};` +
  `location.replace(target+location.search+location.hash)</script>` +
  `<noscript><meta http-equiv="refresh" content="0;url=${atlas}"></noscript>` +
  `<title>Moved to the Data Atlas</title></head><body>` +
  `<a href="${atlas}">Explore the Data Atlas</a></body></html>`);
await Deno.mkdir("_site/studies/smart-building", { recursive: true });
await Deno.writeTextFile("_site/studies/smart-building/index.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
  `<meta name="robots" content="noindex,follow"><link rel="canonical" href="${site}${retiredSmartBuildingDestination}">` +
  `<script>location.replace(${JSON.stringify(retiredSmartBuildingDestination)}+location.search+location.hash)</script>` +
  `<noscript><meta http-equiv="refresh" content="0;url=${retiredSmartBuildingDestination}"></noscript>` +
  `<title>Moved to the Data Atlas</title></head><body>` +
  `<a href="${retiredSmartBuildingDestination}">Explore Integrating Sensor Data</a></body></html>`);
async function noindexAssetHtml(directory: string): Promise<void> {
  for await (const entry of Deno.readDir(directory)) {
    const file = `${directory}/${entry.name}`;
    if (directory === "_site/assets/data_atlas" && entry.name === "metadata") continue;
    if (entry.isDirectory) {
      await noindexAssetHtml(file);
    } else if (entry.isFile && entry.name.toLowerCase().endsWith(".html")) {
      let html = await Deno.readTextFile(file);
      html = html.replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi, "");
      if (/<head\b[^>]*>/i.test(html)) {
        html = html.replace(/<head\b[^>]*>/i, (head) =>
          `${head}<meta name="robots" content="noindex,nofollow">`);
      } else if (/<html\b[^>]*>/i.test(html)) {
        html = html.replace(/<html\b[^>]*>/i, (htmlTag) =>
          `${htmlTag}<head><meta name="robots" content="noindex,nofollow"></head>`);
      } else {
        html = `<head><meta name="robots" content="noindex,nofollow"></head>\n${html}`;
      }
      await Deno.writeTextFile(file, html);
    }
  }
}
await noindexAssetHtml("_site/assets/data_atlas");
await Deno.copyFile(
  "assets/data_atlas/Demo-Luxembourg-Population/share-demo.mjs",
  "_site/assets/population-share-demo.js",
);
for (const path of ["vendor/duckdb-mvp.wasm", "source/reshape.sql"]) {
  try {
    await Deno.remove(`_site/assets/data_atlas/Demo-Luxembourg-Population/${path}`);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
}
for (const directory of ["templates", "website-changes", "quality-checks", "release-history", "review", "metadata"]) {
  try {
    await Deno.remove(`_site/assets/data_atlas/${directory}`, { recursive: true });
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
}
// Interaction fragments are composed at build time; reference scripts, offline runtimes and
// inventories serve the supplier's review only. Controllers, configs, inputs, examples,
// styles, images and licences remain public for the client.
const interactionsRoot = "_site/assets/data_atlas/interactions";
const interactionEntries: Deno.DirEntry[] = [];
try {
  for await (const entry of Deno.readDir(interactionsRoot)) interactionEntries.push(entry);
} catch (error) {
  if (!(error instanceof Deno.errors.NotFound)) throw error;
}
for (const unit of interactionEntries) {
  const path = `${interactionsRoot}/${unit.name}`;
  if (unit.isFile ? ["README.md", "index.mjs", "placements.csv", "placements.json"].includes(unit.name)
    : unit.name === "runtime") {
    await Deno.remove(path, { recursive: true });
    continue;
  }
  if (!unit.isDirectory) continue;
  // standalone/index.mjs is the public v324 entry point; only its documentation, reference
  // results and the legacy lookup and migration inventories stay private.
  const privateEntries = {
    standalone: ["README.md", "expected.json"],
    legacy: ["README.md", "bindings.json", "standalone.json"],
  }[unit.name] ?? [];
  for (const name of ["fragments", "reference", ...privateEntries]) {
    try {
      await Deno.remove(`${path}/${name}`, { recursive: true });
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
  }
}
for (const path of [
  "AGENTS.md", "SITEBUILDER.md", "atlas-manifest.json", "changes-content.md", "changes-technical.md",
  "changes-git-messages.md", "version.txt", "editorial_checks.py", "metadata_release.py", "render_share.py",
  "verify-examples.py", "blog.html", "blog.css", "blog.js",
  "atlas.js", "atlas-offline.js", "atlas-reader.css", "atlas-reader.js", "snippet-editor.js",
  "compare.html", "compare.css", "compare.js",
  "plot-gallery/build_interactive.py", "plot-gallery/build_thumbnails.py",
]) {
  try {
    await Deno.remove(`_site/assets/data_atlas/${path}`);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
}
for await (const entry of Deno.readDir("_site/assets/data_atlas")) {
  if (entry.isFile && /^Data_Atlas_v[0-9]+_Changes\.pdf$/i.test(entry.name)) {
    await Deno.remove(`_site/assets/data_atlas/${entry.name}`);
  }
}

const populationDemo = (catalog.demo_pages ?? []).find((page: { id: string }) => page.id === "luxembourg_population");
if (!populationDemo) throw new Error("Missing Luxembourg population demo");
const directoryRecords = [...(publicCatalog.demo_pages ?? []), ...(publicCatalog.study_pages ?? [])];
for (const page of directoryRecords) {
  if (!page?.seo?.title || !page.seo.description || !Array.isArray(page.seo.keywords) ||
      !page.open_graph || !page.twitter || !page.pinterest?.title?.trim() ||
      !page.pinterest?.description?.trim() || !page.sharing?.text) {
    throw new Error("Missing population sharing metadata");
  }
  for (const image of [page.open_graph, page.pinterest]) {
    if (!/^png\/[a-z0-9_]+\.png$/.test(image.image_path) ||
        image.image_url !== `${site}/data-atlas/${image.image_path}` || !image.image_alt?.trim()) {
      throw new Error("Invalid population sharing image metadata");
    }
    const bytes = await Deno.readFile(`assets/data_atlas/${image.image_path}`);
    const dimensions = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = image.width ?? image.image_width;
    const height = image.height ?? image.image_height;
    if (bytes.length < 24 || ![137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value) ||
        dimensions.getUint32(16) !== width || dimensions.getUint32(20) !== height) {
      throw new Error(`Invalid population sharing image: ${image.image_path}`);
    }
    await Deno.mkdir("_site/data-atlas/png", { recursive: true });
    await Deno.copyFile(`assets/data_atlas/${image.image_path}`, `_site/data-atlas/${image.image_path}`);
  }
}

// The site reader and legacy redirect are published separately.
await Deno.stat(`_site${reader}`);
await Deno.stat(`_site${suppliedReader}`);

// Include canonical topic pages, but not redirects or fragment URLs.
const sitemapFile = "_site/sitemap.xml";
let sitemap = await Deno.readTextFile(sitemapFile);
if (!/\sxmlns:image=/.test(sitemap)) {
  sitemap = sitemap.replace(/<urlset\b/, '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
}
const retired = new Set([
  ...Object.keys(pages).map((path) => `/${path}`),
  "/fr/data-disciplines.html", "/de/data-disciplines.html",
  ...resolvedLegacyDemoRoutes.flatMap(({ legacy }) => ["", "fr/", "de/"].flatMap((prefix) => [
    `/${prefix}demos/${legacy}/`, `/${prefix}demos/${legacy}/index.html`,
    `/${prefix}demos/${legacy}.html`, `/${prefix}demo/${legacy}.html`,
  ])),
]);
const demos = ["/demo.html", "/fr/demo.html", "/de/demo.html"];
sitemap = sitemap.replace(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g, (entry, value) => {
  const url = new URL(value);
  if (retired.has(url.pathname) || privateRoute(url.pathname) || [reader, suppliedReader, "/data-atlas.html"].includes(url.pathname) ||
      (url.pathname !== atlas && url.pathname.startsWith("/data-atlas/")) || url.pathname.startsWith("/share/") ||
      (url.pathname === atlas && url.hash) ||
      url.pathname === "/sharable-pages.html" || demos.includes(url.pathname) ||
      url.pathname.startsWith("/retired-code-snippets")) return "";
  if (url.href === `${site}/index.html`) url.pathname = "/";
  const untranslatedPath = url.pathname.replace(/^\/(?:fr|de)\//, "/");
  const localePrefix = url.pathname.match(/^\/(?:fr|de)(?=\/)/)?.[0] ?? "";
  const directoryRecord = directoryRecords.find((page) => `${page.public_path}index.html` === untranslatedPath);
  const directoryOverview = Object.values<DirectoryOverview>(catalog.directory_pages ?? {}).find((page) =>
    `${page.public_path}index.html` === untranslatedPath);
  if (directoryRecord) {
    url.pathname = `${localePrefix}${directoryRecord.public_path}`;
  } else if (directoryOverview) {
    url.pathname = `${localePrefix}${directoryOverview.public_path}`;
  }
  return entry.replace(value, url.href.replaceAll("&", "&amp;")).replace(/\s*<lastmod>[^<]*<\/lastmod>/gi, "");
});
if (!sitemap.includes(`<loc>${site}${atlas}</loc>`)) {
  sitemap = sitemap.replace("</urlset>", `  <url><loc>${site}${atlas}</loc></url>\n</urlset>`);
}
for (const page of directoryRecords) {
  await Deno.stat(`_site${page.public_path}index.html`);
  if (!sitemap.includes(`<loc>${site}${page.public_path}</loc>`)) {
    sitemap = sitemap.replace("</urlset>", `  <url><loc>${site}${page.public_path}</loc></url>\n</urlset>`);
  }
}
sitemap = sitemap.replace("</urlset>", `${topics.map((topic) => {
  const modified = editorialDates(topic.editorial, topic.id).sitemapModified;
  return `  <url><loc>${escapeHtml(topic.seo.canonical_url)}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ""}` +
    `<image:image><image:loc>${escapeHtml(topic.pinterest.image_url)}</image:loc></image:image></url>`;
}).join("\n")}\n</urlset>`);
await Deno.writeTextFile(sitemapFile, sitemap);

type SiteSocial = { title: string; description: string; image: string; image_alt: string;
  hashtags?: string[]; share_source?: string };
const siteSocial: Record<string, SiteSocial> = JSON.parse(await Deno.readTextFile("atlas/site-social.json"));
const siteCards: string[] = [];
const sitemapPaths = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((match) => decodeURIComponent(new URL(match[1].replaceAll("&amp;", "&")).pathname)));
const siteUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replaceAll("&amp;", "&"));
for (const urlString of [...siteUrls, ...demos.map((path) => `${site}${path}`)]) {
  const url = new URL(urlString);
  const populationPath = url.pathname.replace(/^\/(?:fr|de)(?=\/)/, "");
  const populationPage = directoryRecords.find((page) => page.public_path === populationPath);
  const isPopulation = Boolean(populationPage);
  const overview = Object.values<DirectoryOverview>(catalog.directory_pages ?? {}).find((page) =>
    page.public_path === populationPath);
  const isDirectoryOverview = Boolean(overview);
  if (url.pathname !== "/" && url.pathname !== atlas && !url.pathname.endsWith(".html") &&
      !isPopulation && !isDirectoryOverview) continue;
  const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" :
    url.pathname === atlas ? `${atlas}index.html` :
      isPopulation || isDirectoryOverview ? `${url.pathname.replace(/\/?$/, "/")}index.html` : url.pathname);
  const social = siteSocial[pathname] ?? (populationPage ? {
    title: populationPage.seo.title, description: populationPage.seo.description,
    image: "home-share.png", image_alt: populationPage.open_graph.image_alt,
  } : overview ? siteSocial[`${overview.public_path}index.html`] : undefined);
  if (!social || [social.title, social.description, social.image_alt].some(
    (value) => typeof value !== "string" || !value.trim(),
  ) || typeof social.image !== "string" || !/^[a-z0-9-]+\.png$/.test(social.image)) {
    throw new Error(`Missing or invalid site social metadata for ${pathname}`);
  }
  const shared: SiteSocial = isPopulation ? {
    title: populationPage.seo.title, description: populationPage.seo.description,
    image: populationPage.open_graph.image_path, image_alt: populationPage.open_graph.image_alt,
    hashtags: populationPage.sharing.preferred_hashtags,
  } : social.share_source ? siteSocial[social.share_source] : social;
  if (!shared || shared.share_source) throw new Error(`Invalid sharing source for ${pathname}`);
  const image = await Deno.readFile(isPopulation ? `_site/data-atlas/${shared.image}` : `_site/assets/social/${shared.image}`);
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
  const isEnglishOverview = isDirectoryOverview && !/^\/(?:fr|de)\//.test(url.pathname);
  const canonical = isPopulation ? url.href : overview && isEnglishOverview ? overview.seo.canonical_url :
    pathname === "/index.html" ? `${site}/` :
      pathname === `${atlas}index.html` ? `${site}${atlas}` : canonicalHref ?? url.href.replaceAll("&", "&amp;");
  if (canonicalTag && (isPopulation || isEnglishOverview || pathname === "/index.html" ||
      pathname === `${atlas}index.html`)) {
    html = html.replace(canonicalTag, `<link rel="canonical" href="${canonical}">`);
  } else if (!canonicalTag) {
    html = html.replace("</head>", `<link rel="canonical" href="${canonical}">\n</head>`);
  }
  const isBlog = /\/blog\.html$/.test(pathname);
  const shareUrl = social.share_source
    ? new URL(social.share_source === "/index.html" ? "/" : social.share_source, site).href
    : isBlog ? decodeHtml(canonical) : undefined;
  const imageUrl = isPopulation ? populationPage.open_graph.image_url : `${site}/assets/social/${shared.image}`;
  const tag = (key: string, value: string | number, attr = "property") =>
    `<meta ${attr}="${key}" content="${escapeHtml(String(value))}">`;
  const pageUrl = decodeHtml(canonical);
  html = html.replace(/<a\b[^>]*>/gi, (anchor) => anchor.replace(
    /(\bhref\s*=\s*)(["'])(.*?)\2/i,
    (attribute, prefix: string, quote: string, href: string) => {
      const target = new URL(decodeHtml(href), pageUrl);
      if (target.origin !== site) return attribute;
      if (target.pathname === "/index.html") target.pathname = "/";
      else if (target.pathname === "/fr/" || target.pathname === "/de/") target.pathname += "index.html";
      else if (/^\/(?:fr\/|de\/)?demos\/[^/]+\/(?:index\.html)?$/.test(target.pathname)) {
        target.pathname = `/${canonicalSearchPath(target.pathname.slice(1))}`;
        const locale = target.pathname.match(/^\/(?:fr|de)(?=\/)/)?.[0] ?? "";
        const untranslated = target.pathname.slice(locale.length);
        const record = directoryRecords.find((page) => `${page.public_path}index.html` === untranslated);
        if (record) target.pathname = `${locale}${record.public_path}`;
      } else if (/^\/(?:fr\/|de\/)?studies\/luxembourg-population(?:\/index\.html|\/?)$/.test(target.pathname)) {
        target.pathname = target.pathname.replace(/(?:\/index\.html|\/?)$/, "/");
      }
      else return attribute;
      return `${prefix}${quote}${escapeHtml(target.pathname + target.search + target.hash)}${quote}`;
    },
  ));
  const language = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i)?.[1] ?? "en";
  const currentTitle = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  const currentDescription = html.match(/<meta\b(?=[^>]*\bname=["']description["'])[^>]*\bcontent=["']([^"']*)["']/i)?.[1];
  const localizedOverview = isDirectoryOverview && language.split("-")[0] !== "en";
  const title = overview
    ? localizedOverview ? decodeHtml(currentTitle || overview.seo.title) : overview.seo.title
    : isPopulation || shared.title.includes("Data-Science.lu") ? shared.title : `${shared.title} | Data-Science.lu`;
  const socialTitle = overview
    ? social.title.includes("Data-Science.lu") ? social.title : `${social.title} | Data-Science.lu`
    : title;
  const pageDescription = overview
    ? localizedOverview ? decodeHtml(currentDescription || overview.seo.description) : overview.seo.description
    : isPopulation ? shared.description : social.description;
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  if (/^\/(?:fr\/|de\/)?index\.html$/.test(pathname)) {
    html = html.replace(/<header id="title-block-header"[\s\S]*?<\/header>\s*/i, "");
  }
  if (/\/Analysis\/salary_evolution_notebook\.html$/.test(pathname)) {
    const descriptions: Record<string, string[]> = {
      en: [
        "Line chart of the unweighted median of available salary observations by survey year and measure.",
        "Box plots of available salary observations by survey year and measure; outlier markers are hidden.",
        "Observed salary medians by year, with linear and training-median predictions for the held-out survey.",
      ],
      fr: [
        "Courbes des médianes non pondérées des observations salariales disponibles, par année d’enquête et mesure.",
        "Boîtes à moustaches des observations salariales disponibles, par année d’enquête et mesure ; les marqueurs des valeurs extrêmes sont masqués.",
        "Médianes salariales observées par année et prévisions linéaire et médiane d’entraînement pour l’enquête réservée au test.",
      ],
      de: [
        "Liniendiagramm der ungewichteten Mediane verfügbarer Gehaltsbeobachtungen nach Erhebungsjahr und Messgröße.",
        "Boxplots verfügbarer Gehaltsbeobachtungen nach Erhebungsjahr und Messgröße; Ausreißermarkierungen sind ausgeblendet.",
        "Beobachtete Gehaltsmediane nach Jahr sowie lineare und Trainingsmedian-Vorhersagen für die zurückgehaltene Erhebung.",
      ],
    };
    const alts = descriptions[language.split("-")[0]] ?? descriptions.en;
    for (const [index, cell] of [9, 10, 14].entries()) {
      const image = new RegExp(`<img\\b(?=[^>]*\\bsrc=["'][^"']*/cell-${cell}-output-1\\.png["'])[^>]*>`, "i");
      if (!image.test(html)) throw new Error(`Missing salary chart ${cell} in ${pathname}`);
      html = html.replace(image, (tag) => /\balt\s*=/i.test(tag) ? tag : tag.replace(/>$/, ` alt="${escapeHtml(alts[index])}">`));
    }
  }
  const isAbout = /\/about\.html$/.test(pathname);
  const isCollection = /\/(?:blog|experiments)\.html$/.test(pathname) || pathname === `${atlas}index.html` ||
    isDirectoryOverview;
  const isNotebook = /\/(?:Analysis|Data preparations)\/[^/]+_notebook\.html$/.test(pathname);
  const isDemo = demos.includes(pathname);
  if (isDemo) {
    html = html.replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>\s*/gi, "");
  }
  const page: Record<string, unknown> = {
    "@type": isAbout ? "AboutPage" : isCollection ? "CollectionPage" : "WebPage",
    "@id": pageUrl, url: pageUrl, name: title, description: pageDescription,
    inLanguage: language, isPartOf: { "@id": websiteId }, publisher: { "@id": publisherId },
  };
  const graph: Record<string, unknown>[] = [page, publisher, website];
  if (isAbout) {
    page.mainEntity = { "@id": personId };
    graph.push(person);
  } else if (isBlog) {
    const listId = `${pageUrl}#topics`;
    page.mainEntity = { "@id": listId };
    const ordered = topics.filter((topic) => ["new", "updated"].includes(topic.editorial.blog_status)).sort((a, b) =>
      (b.editorial.last_major_update_on ?? b.editorial.created_on)
        .localeCompare(a.editorial.last_major_update_on ?? a.editorial.created_on));
    graph.push({
      "@type": "ItemList", "@id": listId,
      itemListElement: ordered.map((topic, index) => ({
        "@type": "ListItem", position: index + 1, name: topic.seo.h1, item: topic.share.url,
      })),
    });
  } else if (isNotebook) {
    const articleId = `${pageUrl}#article`;
    page.mainEntity = { "@id": articleId };
    graph.push({
      "@type": ["Article", "LearningResource"], "@id": articleId, headline: title,
      description: social.description, inLanguage: language, image: imageUrl,
      mainEntityOfPage: { "@id": pageUrl }, publisher: { "@id": publisherId },
    });
  }
  html = html.replace(/<script\b(?=[^>]*\bid=["']site-structured-data["'])[^>]*>[\s\S]*?<\/script>\s*/gi, "");
  html = html.replace(
    /<meta\b(?=[^>]*\b(?:property|name)=["'](?:description|og:(?:type|url|locale|site_name|title|description|image(?::(?:type|width|height|alt))?)|twitter:(?:card|title|description|image(?::alt)?)|share:(?:hashtags|url|caption|platforms|threads-tag|pinterest-title|pinterest-description|pinterest-image|pinterest-alt))["'])[^>]*>\s*/gi,
    "",
  );
  if (isPopulation) html = html.replace(/<meta\b(?=[^>]*\bname=["']keywords["'])[^>]*>\s*/gi, "");
  html = html.replace(/<link\b(?=[^>]*\bdata-site-hreflang(?:\s|=|>))[^>]*>\s*/gi, "");
  const basePath = overview ? overview.public_path :
    (isPopulation ? url.pathname : pathname).replace(/^\/(?:fr|de)\//, "/");
  const alternates = [
    { lang: "en", path: basePath === "/index.html" ? "/" : basePath },
    { lang: "fr", path: `/fr${basePath}` },
    { lang: "de", path: `/de${basePath}` },
  ].filter((item) => sitemapPaths.has(item.path));
  const alternateTags = alternates.length > 1 && alternates[0].lang === "en"
    ? [...alternates, { lang: "x-default", path: alternates[0].path }].map((item) =>
      `<link rel="alternate" hreflang="${item.lang}" href="${escapeHtml(new URL(item.path, site).href)}" data-site-hreflang>`)
    : [];
  const locale = ({ en: "en_GB", fr: "fr_FR", de: "de_DE" } as Record<string, string>)[language.split("-")[0]];
  const socialTags = [
    tag("description", pageDescription, "name"),
    ...(isPopulation ? [tag("keywords", populationPage.seo.keywords.join(", "), "name")] : []),
    tag("og:type", isNotebook || url.pathname.startsWith("/studies/") ? "article" : "website"), `<meta property="og:url" content="${canonical}">`,
    tag("og:site_name", "Data-Science.lu"), ...(locale ? [tag("og:locale", locale)] : []), tag("og:title", socialTitle),
    tag("og:description", shared.description), tag("og:image", imageUrl),
    tag("og:image:type", "image/png"), tag("og:image:width", width), tag("og:image:height", height),
    tag("og:image:alt", shared.image_alt), tag("twitter:card", "summary_large_image", "name"),
    tag("twitter:title", isPopulation ? populationPage.twitter.title : socialTitle, "name"), tag("twitter:description", isPopulation ? populationPage.twitter.description : shared.description, "name"),
    tag("twitter:image", isPopulation
      ? populationPage.twitter.image ?? `${site}/data-atlas/${populationPage.twitter.image_path}`
      : imageUrl, "name"),
    tag("twitter:image:alt", isPopulation ? populationPage.twitter.image_alt : shared.image_alt, "name"),
    ...(shared.hashtags ? [tag("share:hashtags", shared.hashtags.join(" "), "name")] : []),
    ...(isPopulation ? [
      tag("share:caption", populationPage.sharing.text, "name"),
      tag("share:platforms", JSON.stringify(populationPage.sharing.platforms), "name"),
      ...(populationPage.sharing.threads_tag ? [tag("share:threads-tag", populationPage.sharing.threads_tag, "name")] : []),
      tag("share:pinterest-title", populationPage.pinterest.title, "name"),
      tag("share:pinterest-description", populationPage.pinterest.description, "name"),
      tag("share:pinterest-image", populationPage.pinterest.image_url, "name"),
      tag("share:pinterest-alt", populationPage.pinterest.image_alt, "name"),
    ] : []),
    ...(shareUrl ? [tag("share:url", shareUrl, "name")] : []),
    ...(isDemo ? [tag("robots", "noindex,follow", "name")] : []),
    ...alternateTags,
    ...(!/<link\b(?=[^>]*\brel=["']me["'])[^>]*>/i.test(html) ? [`<link rel="me" href="${profile}">`] : []),
    ...(!/<meta\b(?=[^>]*\bname=["']fediverse:creator["'])[^>]*>/i.test(html)
      ? [tag("fediverse:creator", creator, "name")] : []),
    `<script id="site-structured-data" type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org", "@graph": graph,
    }).replaceAll("<", "\\u003c")}</script>`,
  ].join("\n");
  html = html.replace("</head>", `${socialTags}\n</head>`);
  const directoryLabel = pathname.startsWith("/fr/") ? "Pages à partager" :
    pathname.startsWith("/de/") ? "Teilbare Seiten" : "Sharable pages";
  if (!html.includes('href="/sharable-pages.html"')) {
    html = html.replace(/(<div class="cookie-consent-footer">[\s\S]*?)(<\/div>)/,
      `$1 · <a href="/sharable-pages.html">${directoryLabel}</a>$2`);
  }
  await Deno.writeTextFile(file, html);
  if (!isDemo) {
    siteCards.push(directoryCard({
      title, label: isPopulation ? shared.title : social.title, url: shareUrl ?? canonical.replaceAll("&amp;", "&"),
      pageUrl: canonical.replaceAll("&amp;", "&"), previewImage: imageUrl,
      previewSource: isPopulation ? `/data-atlas/${shared.image}` : `/assets/social/${shared.image}`,
      previewAlt: shared.image_alt, caption: isPopulation ? populationPage.sharing.text : shared.description,
      ...(isPopulation ? {
        pinterestImage: populationPage.pinterest.image_url,
        pinterestSource: `/data-atlas/${populationPage.pinterest.image_path}`,
        pinterestAlt: populationPage.pinterest.image_alt,
        pinterestTitle: populationPage.pinterest.title,
        pinterestDescription: populationPage.pinterest.description,
        threadsTag: populationPage.sharing.threads_tag,
        platforms: populationPage.sharing.platforms,
      } : {}),
      hashtags: shared.hashtags, kind: pathname === "/data-atlas/index.html" || pathname === "/atlas-topics.html" ? "Data Atlas" : "Other",
      language: language.split("-")[0], category: "Site pages",
    }, html));
  }
}
await Deno.writeTextFile("_site/sharable-pages.html", `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,follow"><meta property="og:site_name" content="Data-Science.lu"><title>Sharable pages | Data-Science.lu</title>
<link rel="me" href="${profile}"><meta name="fediverse:creator" content="${creator}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site_libs/bootstrap/bootstrap-icons.css">
${shareHead}<link rel="stylesheet" href="/assets/atlas-topic.css">
<link rel="stylesheet" href="/assets/atlas-share-directory.css">
${consentHead}</head>
<body><header class="atlas-topic-header"><a href="/">Data-Science.lu</a><a href="${atlas}">The Data Atlas</a></header>
<main><h1>Sharable pages</h1><p>Browse the social images, metadata and sharing links for site pages and Atlas topics.</p>
<div class="share-directory-filters" role="search" aria-label="Filter sharable pages">
<label>Type <select id="share-filter-kind"><option value="">All types</option><option>Data Atlas</option><option>Other</option></select></label>
<label>Language <select id="share-filter-language"><option value="">All languages</option><option value="en">English</option><option value="fr">French</option><option value="de">German</option></select></label>
<label>Category <select id="share-filter-category"><option value="">All categories</option></select></label>
<label>Hashtag <select id="share-filter-hashtag"><option value="">All hashtags</option></select></label>
<button type="button" id="share-filter-clear">Clear filters</button></div><p id="share-filter-count" role="status" aria-live="polite"></p>
<fieldset class="share-directory-image-options"><legend>Show images</legend>
<label><input type="checkbox" id="share-image-social" checked> Social preview</label>
<label><input type="checkbox" id="share-image-download"> Download PNG</label>
<label><input type="checkbox" id="share-image-pinterest" checked> Pinterest</label></fieldset>
<h2>Site pages</h2><div class="share-directory-list">${siteCards.join("\n")}</div>
<h2>Atlas topics</h2><div class="share-directory-list">${topicCards.join("\n")}</div></main>
<script src="/assets/atlas-share-directory.js" defer></script>
${consentFooter}
</body></html>`);
