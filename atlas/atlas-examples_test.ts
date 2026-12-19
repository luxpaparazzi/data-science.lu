import { sampleSetup } from "./runtime/atlas-example-data.js";

Deno.test("illustrative setups target current Python examples", async () => {
  type Topic = { name: string; examples?: { title: string; language: string }[] };
  type Group = { landing_page: Topic; infographics: Topic[] };
  type Chapter = { landing_page: Topic; further?: Topic; infographics?: Topic[]; groups?: Group[] };
  const catalog: { root_pages: Topic[]; chapters: Chapter[] } =
    JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const topics = [
    ...catalog.root_pages,
    ...catalog.chapters.flatMap((chapter) => [
      chapter.landing_page,
      ...(chapter.groups
        ? chapter.groups.flatMap((group) => [group.landing_page, ...group.infographics])
        : chapter.infographics ?? []),
      ...(chapter.further ? [chapter.further] : []),
    ]),
  ];
  for (const topic of topics) {
    for (const example of topic.examples ?? []) {
      if (example.language !== "Python") continue;
      const setup = sampleSetup(topic.name, example.title);
      if (setup && !setup.includes("Illustrative")) {
        throw new Error(`Missing illustrative label for ${topic.name}: ${example.title}`);
      }
    }
  }
  for (const [topic, title] of [
    ["Data Cleaning", "Duplicate removal and median imputation for age"],
    ["Feature Preparation and Transformation", "Numeric preprocessing and one-hot encoding by column"],
    ["Sampling Methods", "Simple random and stratified sampling — select 12 of 48 patients"],
  ]) {
    if (!sampleSetup(topic, title)) throw new Error(`Missing sample data for ${topic}: ${title}`);
  }
});
