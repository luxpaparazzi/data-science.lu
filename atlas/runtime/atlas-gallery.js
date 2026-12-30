import { contextualAtlasPages } from "/assets/atlas-catalog-deltas.js";

let resources;
let catalogue;

function loadResources() {
  if (!resources) {
    resources = Promise.all([
      fetch("/assets/atlas-plot-template.html").then(async (response) => {
        if (!response.ok) throw new Error(`Gallery template: HTTP ${response.status}`);
        const container = document.createElement("div");
        container.innerHTML = await response.text();
        const template = container.querySelector("template#atlas-plot-template");
        if (!template) throw new Error("Missing plot gallery template");
        if (!document.getElementById(template.id)) document.body.append(template);
      }),
      new Promise((resolve, reject) => {
        if (window.mountAtlasPlotGallery) return resolve();
        const script = document.createElement("script");
        script.src = "/assets/data_atlas/plot-gallery/gallery.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load plot gallery script"));
        document.head.append(script);
      }),
    ]).catch((error) => { resources = undefined; throw error; });
  }
  return resources;
}

function loadPages() {
  if (!catalogue) {
    catalogue = fetch("/assets/data_atlas/atlas-content.json").then(async (response) => {
      if (!response.ok) throw new Error(`Gallery catalogue: HTTP ${response.status}`);
      return contextualAtlasPages(await response.json());
    }).catch((error) => { catalogue = undefined; throw error; });
  }
  return catalogue;
}

export async function installAtlasGallery(host, pages) {
  if (host.gallery) return host.gallery;
  await loadResources();
  const all = pages || await loadPages();
  return window.mountAtlasPlotGallery(host, all, {
    asset: (path) => path.startsWith("sample_data/") ? `/${path}` : `/assets/data_atlas/${path}`,
    exampleURL: (example) => `${new URL(example.url, location.href).pathname}#${encodeURIComponent(example.anchor)}`,
  });
}

export function initializeAtlasGallery(host, pages, key) {
  if (!host) return;
  installAtlasGallery(host, pages).then((gallery) => {
    if (key) gallery.reveal(key);
  }).catch((error) => {
    console.error("Could not initialize the Atlas plot gallery", error);
    const notice = document.createElement("p");
    notice.setAttribute("role", "alert");
    notice.textContent = "The plot gallery could not be loaded. Reload the page to retry.";
    host.append(notice);
  });
}
