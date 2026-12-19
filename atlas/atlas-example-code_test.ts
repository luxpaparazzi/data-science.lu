import { displayCode } from "./runtime/atlas-example-code.js";

Deno.test("time-series plot follows the number of edited sales values", async () => {
  const catalogue = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const topic = catalogue.chapters.flatMap((chapter: { infographics?: { name: string; examples?: { title: string; code: string }[] }[] }) =>
    chapter.infographics ?? []).find((page: { name: string }) => page.name === "Time Series");
  const title = "Monthly sales with a trailing three-month mean";
  const source = topic.examples.find((example: { title: string }) => example.title === title).code;
  const code = displayCode(topic.name, title, source);
  if (!code.includes("range(1,len(sales)+1)") || !code.includes("range(3,len(sales)+1)") ||
      !code.includes("if len(sales) < 3:")) {
    throw new Error("The time-series plot must adapt to the sales list and validate the rolling window");
  }
});
