import { validateSitebuilderGuide } from "./validate-sitebuilder.ts";

Deno.test("the supplied Atlas has one authoritative sitebuilder guide", async () => {
  await validateSitebuilderGuide("assets/data_atlas");
});

Deno.test("the Atlas rejects missing and nested sitebuilder guides", async () => {
  const root = await Deno.makeTempDir({ prefix: "atlas-sitebuilder-" });
  async function expectFailure(expected: string) {
    try {
      await validateSitebuilderGuide(root);
    } catch (error) {
      if (error instanceof Error && error.message.includes(expected)) return;
      throw error;
    }
    throw new Error(`Expected guide validation to fail with ${expected}`);
  }
  try {
    await expectFailure("(none)");
    await Deno.writeTextFile(`${root}/SITEBUILDER.md`, "guide");
    await validateSitebuilderGuide(root);
    await Deno.mkdir(`${root}/.hidden/demo`, { recursive: true });
    await Deno.writeTextFile(`${root}/.hidden/demo/SITEBUILDER.md`, "obsolete");
    await expectFailure(".hidden/demo/SITEBUILDER.md");
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
