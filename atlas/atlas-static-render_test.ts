import { createStaticAtlasRenderer } from "./atlas-static-render.js";
import { mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";

Deno.test("static Atlas topics use the reader renderer and permanent links", async () => {
  const source = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const deltas = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const { catalog, unmatched } = mergeAtlasDeltas(source, deltas);
  if (unmatched.length) throw new Error("Unmatched Atlas example deltas");
  catalog.url = "https://www.data-science.lu/assets/data_atlas/infographics.json";
  const renderer = createStaticAtlasRenderer(catalog);
  const ids = new Set(renderer.pages.map((topic: { id: string }) => topic.id));
  for (const topic of renderer.pages) {
    const html = renderer.render(topic.id);
    if (!html.startsWith("<section ") || !html.includes(`data-atlas-topic="${topic.id}"`) ||
        !html.includes('<h1>') || (html.match(/data-atlas-topic=/g) ?? []).length !== 1) {
      throw new Error(`Missing static topic content for ${topic.id}`);
    }
    if (topic.path && (!html.includes(`data="https://www.data-science.lu/assets/data_atlas/${topic.path}"`) ||
        !html.includes("<figure>"))) {
      throw new Error(`The static graphic must load without JavaScript: ${topic.id}`);
    }
    for (const path of [topic.path, topic.portrait?.path, topic.share_path, topic.png_path].filter(Boolean)) {
      if (path.startsWith("/") || path.split("/").includes("..")) {
        throw new Error(`Invalid graphic path in ${topic.id}: ${path}`);
      }
      await Deno.stat(`assets/data_atlas/${path}`);
    }
    for (const hotspot of topic.hotspots ?? []) {
      if (!html.includes(`href="/data-atlas/${hotspot.target}/"`)) {
        throw new Error(`Missing graphic link from ${topic.id} to ${hotspot.target}`);
      }
    }
    for (const match of html.matchAll(/href="\/data-atlas\/([^"]+)"/g)) {
      if (!match[1].endsWith("/") || !ids.has(match[1].slice(0, -1))) {
        throw new Error(`Invalid static topic link in ${topic.id}: ${match[1]}`);
      }
    }
    for (const example of topic.examples ?? []) {
      if (!html.includes(`data-code="${topic.examples.indexOf(example)}"`)) {
        throw new Error(`Missing example in ${topic.id}: ${example.title}`);
      }
    }
    if (/href="#[a-z0-9_-]+"/i.test(html)) {
      throw new Error(`A topic link is not a permanent URL: ${topic.id}`);
    }
  }
  let failed = false;
  try {
    renderer.render("missing-topic");
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("Unknown Atlas topic")) throw error;
    failed = true;
  }
  if (!failed) throw new Error("Unknown topics must not produce an empty static page");
});
