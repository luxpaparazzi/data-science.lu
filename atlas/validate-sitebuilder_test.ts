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

Deno.test("the validator accepts its explicit no-execute option without starting a build", async () => {
  const root = await Deno.makeTempDir({ prefix: "atlas-validator-args-" });
  try {
    await Deno.mkdir(`${root}/assets/data_atlas`, { recursive: true });
    await Deno.writeTextFile(`${root}/assets/data_atlas/SITEBUILDER.md`, "guide");
    for (const args of [[], ["--no-execute"], ["--no-execute", "--reuse"], ["--invalid"]]) {
      const result = await new Deno.Command(Deno.execPath(), {
        args: ["run", "--quiet", "--allow-read", "--allow-env",
          new URL("./validate-site.ts", import.meta.url).href, ...args],
        cwd: root,
        env: { ATLAS_VALIDATE_PROGRESS_SECONDS: "0" },
      }).output();
      const stderr = new TextDecoder().decode(result.stderr);
      const expected = args[0] === "--invalid"
        ? "Usage: quarto run atlas/validate-site.ts [--no-execute] [--reuse]"
        : "ATLAS_VALIDATE_PROGRESS_SECONDS must be a positive number of seconds";
      if (result.success || !stderr.includes(expected)) {
        throw new Error(`Unexpected validator result for ${args}: ${stderr}`);
      }
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
