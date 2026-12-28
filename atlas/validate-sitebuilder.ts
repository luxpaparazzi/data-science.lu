export async function validateSitebuilderGuide(atlasRoot: string): Promise<void> {
  const guides: { path: string; isFile: boolean }[] = [];

  async function visit(relativePath: string): Promise<void> {
    const directory = relativePath ? `${atlasRoot}/${relativePath}` : atlasRoot;
    for await (const entry of Deno.readDir(directory)) {
      const path = relativePath ? `${relativePath}/${entry.name}` : entry.name;
      if (entry.name.toLowerCase() === "sitebuilder.md") {
        guides.push({ path, isFile: entry.isFile });
      } else if (entry.isDirectory) {
        await visit(path);
      }
    }
  }

  await visit("");
  if (guides.length !== 1 || guides[0].path !== "SITEBUILDER.md" || !guides[0].isFile) {
    throw new Error(`Expected only assets/data_atlas/SITEBUILDER.md; found: ${guides.map((guide) => guide.path).join(", ") || "(none)"}`);
  }
}
