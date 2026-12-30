import { CATALOGUE_PATH } from "./catalogue.js";
const fixer = new URL("./fix-blog-feed.ts", import.meta.url);

Deno.test("Atlas RSS links are corrected without changing ordinary items", async () => {
  const root = await Deno.makeTempDir();
  const site = "https://www.data-science.lu";
  const ordinary = `<item><link>${site}/article.html</link><guid>${site}/article.html</guid></item>`;
  const image = `${site}/data-atlas/png/data_cleaning_social.png`;
  const atlas = `<item><link>${site}/</link><guid>${site}/</guid><media:content url="${image}" /></item>`;
  const pinterest = `${site}/data-atlas/png/data_cleaning_pinterest.png`;
  const atlasPinterest = `<item><link>${site}/</link><guid>${site}/</guid><media:content url="${pinterest}" /></item>`;
  try {
    await Deno.mkdir(`${root}/_site`);
    await Deno.mkdir(`${root}/assets/data_atlas`, { recursive: true });
    await Deno.writeTextFile(`${root}/${CATALOGUE_PATH}`, JSON.stringify({
      root_pages: [{ id: "data_cleaning", editorial: {}, open_graph: { image_url: image },
        pinterest: { image_url: pinterest }, share: { url: `${site}/data-atlas/data_cleaning/` } }],
      chapters: [],
    }));
    await Deno.writeTextFile(`${root}/_site/blog.xml`, `<rss>${ordinary}${atlas}${atlasPinterest}</rss>`);
    const run = async () => {
      const result = await new Deno.Command(Deno.execPath(), {
        args: ["run", "--allow-read", "--allow-write", fixer.pathname.replace(/^\/([A-Za-z]:)/, "$1")],
        cwd: root, stdout: "piped", stderr: "piped",
      }).output();
      if (!result.success) throw new Error(new TextDecoder().decode(result.stderr));
    };
    await run();
    await run();
    const result = await Deno.readTextFile(`${root}/_site/blog.xml`);
    const target = `${site}/data-atlas/data_cleaning/`;
    if (!result.includes(ordinary) ||
        result.split(`<link>${target}</link><guid>${target}</guid>`).length !== 3) {
      throw new Error("Incorrect feed links");
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
