import { atlasDisplayTitle, catalogTopics, editorialDates } from "./catalog-topics.ts";
import { CATALOGUE_PATH } from "./catalogue.js";

const generator = new URL("./build-blog.ts", import.meta.url);

Deno.test("Atlas display titles preserve authored text and reject missing values", () => {
  if (atlasDisplayTitle("Weather | The Data Atlas", "weather") !== "Weather | The Data Atlas") {
    throw new Error("The authored display title must remain unchanged");
  }
  try {
    atlasDisplayTitle(undefined, "weather");
    throw new Error("A missing display title must fail");
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("weather seo.display_title")) throw error;
  }
});

Deno.test("editorial dates use only documented publication and major updates", () => {
  const editorial = { created_on: "2025-01-02", creation_basis: "first_recorded",
    change_type: "updated", last_major_update_on: "2026-03-04" };
  const check = (actual: unknown, expected: unknown) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`Unexpected dates: ${JSON.stringify(actual)}`);
  };
  check(editorialDates(editorial, "example"), { modified: "2026-03-04", sitemapModified: "2026-03-04" });
  check(editorialDates({ ...editorial, published_on: "2025-01-05", sitemap_lastmod_on: "2026-02-01" }, "example"),
    { published: "2025-01-05", modified: "2026-03-04", sitemapModified: "2026-02-01" });
  check(editorialDates({ ...editorial, sitemap_lastmod_on: null }, "example"), { modified: "2026-03-04" });
  check(editorialDates({ ...editorial, change_type: "new", last_major_update_on: null }, "example"), {});
});

Deno.test("catalogue traversal keeps grouped topics before chapter follow-ups", () => {
  const page = (id: string) => ({ id, share: {}, editorial: {} });
  const result = catalogTopics<{ id: string }>({
    root_pages: [page("root")],
    chapters: [{
      id: "chapter", name: "Chapter",
      ...{ landing_page: page("landing"), further: page("further"),
        groups: [{ landing_page: page("group"), nested: { infographics: [page("lesson")] } }] },
    }],
  });
  const ids = result.map(({ topic }) => topic.id);
  if (JSON.stringify(ids) !== JSON.stringify(["root", "landing", "group", "lesson", "further"])) {
    throw new Error(`Incorrect traversal order: ${ids.join(", ")}`);
  }
});

Deno.test("blog cards render catalogue hashtags as filters", async () => {
  const template = await Deno.readTextFile("_translations/blog-listing.ejs.md");
  if (!template.includes('class="blog-hashtags"') ||
      !template.includes('data-blog-filter="hashtag"') ||
      !template.includes("item['atlas-hashtags']")) {
    throw new Error("The blog listing must render and filter catalogue hashtags");
  }
});

Deno.test("Atlas blog entries use selected statuses and editorial excerpts", async () => {
  const root = await Deno.makeTempDir();
  const write = async (path: string, value: string) => {
    const full = `${root}/${path}`;
    await Deno.mkdir(full.slice(0, full.lastIndexOf("/")), { recursive: true });
    await Deno.writeTextFile(full, value);
  };
  const topic = (id: string, updated: string | null) => ({
    id,
    blog_category: "Statistics",
    open_graph: { image_url: `https://www.data-science.lu/data-atlas/png/${id}.png`, image_path: `png/${id}.png`, image_alt: `Image ${id}` },
    pinterest: { image_url: `https://www.data-science.lu/data-atlas/png/${id}_pinterest.png`,
      image_path: `png/${id}_pinterest.png`, image_alt: `Pinterest ${id}` },
    seo: { title: `Title ${id} | The Data Atlas`, display_title: `Display ${id} | Authored`, h1: `Heading ${id}`, primary_topic: "Data", keywords: ["Data", "Analysis", "Data"] },
    share: { url: `https://www.data-science.lu/data-atlas/${id}/`, url_path: `/data-atlas/${id}/`, hashtags: ["DataScienceLU", "Data"] },
    editorial: {
      created_on: "2025-01-02", creation_basis: "first_recorded", last_major_update_on: updated,
      change_type: updated ? "updated" : "new", blog_status: updated ? "updated" : "new",
      change_summary: ["First change.", "More detail."], blog_excerpt: `Excerpt ${id}.`, date_label: updated ? "Updated" : "New",
    },
  });
  try {
    const differentStatus = topic("relabelled", null);
    differentStatus.editorial.blog_status = "updated";
    await write(CATALOGUE_PATH, JSON.stringify({
      blog_policy: { include_statuses: ["new", "updated"], card: {
        fields: ["blog_category", "sitemap_lastmod", "seo.display_title", "editorial.blog_excerpt"],
        max_keywords: 0, max_hashtags: 0, show_image: false, show_status: false,
      } },
      root_pages: [topic("new", null), { id: "excluded", share: {}, editorial: { blog_status: "excluded" } }],
      chapters: [{ groups: [{ infographics: [{
        ...topic("updated", "2026-03-04"),
        editorial: { ...topic("updated", "2026-03-04").editorial, sitemap_lastmod_on: "2025-02-01" },
      }, differentStatus] }] }],
    }));
    for (const id of ["new", "updated", "relabelled"]) {
      await write(`assets/data_atlas/png/${id}.png`, "image");
      await write(`assets/data_atlas/png/${id}_pinterest.png`, "pinterest image");
    }
    for (const language of ["en", "fr", "de"]) {
      await write(`_translations/blog-${language}.yml`, JSON.stringify({
        listing: { contents: ["/article.qmd", { path: "/curated/", title: "Curated" }] },
      }));
    }
    const run = async () => {
      const result = await new Deno.Command(Deno.execPath(), {
        args: ["run", "--allow-read", "--allow-write", generator.pathname.replace(/^\/([A-Za-z]:)/, "$1")],
        cwd: root, stdout: "piped", stderr: "piped",
      }).output();
      if (!result.success) throw new Error(new TextDecoder().decode(result.stderr));
    };
    await run();
    await run();
    for (const language of ["en", "fr", "de"]) {
      const contents = JSON.parse(await Deno.readTextFile(`${root}/_translations/blog-${language}.yml`)).listing.contents;
      if (contents.length !== 5 || contents[0] !== "/article.qmd" || contents[1].title !== "Curated") {
        throw new Error(`Articles lost or entries duplicated for ${language}`);
      }
      for (const [index, id, date] of [
        [2, "updated", "2026-03-04"],
        [3, "new", "2025-01-02"],
        [4, "relabelled", "2025-01-02"],
      ] as const) {
        const entry = contents[index];
        if (entry.title !== `Display ${id} | Authored` || entry.date !== date ||
            entry["atlas-date-label"] !== (id === "updated" ? "Updated" : "New") ||
            entry.path !== `/data-atlas/${id}/` ||
            entry["atlas-image"] !== `/data-atlas/png/${id}_pinterest.png` ||
            entry["atlas-image-alt"] !== `Pinterest ${id}` || "atlas-change-type" in entry ||
            entry.description !== `Excerpt ${id}.` ||
            JSON.stringify(entry.categories) !== JSON.stringify(["Statistics"]) ||
            JSON.stringify(entry["atlas-keywords"]) !== JSON.stringify(["Data", "Analysis"]) ||
            JSON.stringify(entry["atlas-hashtags"]) !== JSON.stringify(["DataScienceLU", "Data"])) {
          throw new Error(`Incorrect ${language} blog entry for ${id}`);
        }
      }
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
