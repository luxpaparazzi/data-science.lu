import { catalogTopics } from "./catalog-topics.ts";

const site = "https://www.data-science.lu";
const catalog = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
const urls = new Map<string, string>();
for (const { topic } of catalogTopics<{ id: string; open_graph: { image_url: string }; share: { url: string } }>(catalog)) {
  if (urls.has(topic.open_graph.image_url)) throw new Error(`Duplicate Atlas social image: ${topic.open_graph.image_url}`);
  urls.set(topic.open_graph.image_url, topic.share.url);
}
const path = "_site/blog.xml";
let feed = await Deno.readTextFile(path);
feed = feed.replace(/<item>[\s\S]*?<\/item>/g, (item) => {
  const image = item.match(/<media:content\s+url="([^"]+)"/)?.[1];
  const target = image && urls.get(image);
  if (!target) return item;
  for (const tag of ["link", "guid"]) {
    const match = item.match(new RegExp(`<${tag}>([^<]*)</${tag}>`));
    if (!match || ![`${site}/`, target].includes(match[1])) {
      throw new Error(`Unexpected ${tag} for Atlas feed item ${target}`);
    }
    item = item.replace(match[0], `<${tag}>${target}</${tag}>`);
  }
  return item;
});
await Deno.writeTextFile(path, feed);
