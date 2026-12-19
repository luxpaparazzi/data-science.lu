import { atlasPages, mergeAtlasDeltas } from "./runtime/atlas-catalog-deltas.js";

Deno.test("catalogue setup and pedagogical code remain authoritative", async () => {
  const source = JSON.parse(await Deno.readTextFile("assets/data_atlas/infographics.json"));
  const outputs = JSON.parse(await Deno.readTextFile("atlas/runtime/atlas-git-output.json"));
  const original = atlasPages(source);
  const merged = atlasPages(mergeAtlasDeltas(source, outputs).catalog);
  for (let i = 0; i < original.length; i++) {
    for (let j = 0; j < (original[i].examples || []).length; j++) {
      const before = original[i].examples[j];
      const after = merged[i].examples[j];
      if (before.language !== "Python") continue;
      if (after.setup !== before.setup || after.code !== before.code ||
          after.site.displayed !== before.code || after.site.sampleSetup || after.site.sharedSetup) {
        throw new Error(`Catalogue code was changed for ${original[i].name}: ${before.title}`);
      }
    }
  }
});

Deno.test("setup popup stays within the viewer and closes when its anchor scrolls away", async () => {
  const source = await Deno.readTextFile("atlas/runtime/atlas-examples.js");
  const body = source.match(/const positionPopup = \(\) => \{([\s\S]*?)\n    \};/)?.[1];
  if (!body) throw new Error("Missing setup popup positioning");
  const position = new Function("activePopup", "popupFrame", "popupEntry", "doc", body);
  const bounds = { top: 680, bottom: 700, right: 375 };
  const active = { summary: { getBoundingClientRect: () => bounds }, details: { open: true } };
  const frame = {
    hidden: false,
    style: { top: "", left: "", width: "", height: "" },
    contentDocument: { querySelector: () => ({ offsetHeight: 24 }) },
  };
  const editor = { editor: { scrollHeight: 200 } };
  const document = { defaultView: { innerWidth: 390, innerHeight: 712 } };
  position(active, frame, editor, document);
  const { top, left, width, height } = Object.fromEntries(
    Object.entries(frame.style).map(([key, value]) => [key, Number.parseFloat(value)]),
  );
  if (top < 10 || top + height > 702 || left < 10 || left + width > 380 || top + height >= bounds.top) {
    throw new Error("Popup should fit above an anchor near the bottom of the viewer");
  }
  bounds.top = -1000;
  bounds.bottom = -980;
  position(active, frame, editor, document);
  if (active.details.open) throw new Error("Popup should close when its anchor is scrolled out of view");
});
