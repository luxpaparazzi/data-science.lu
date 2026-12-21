import { createAtlasPageviews } from "./runtime/atlas-pageviews.js";

Deno.test("Atlas virtual page views follow consent and count topic changes once", () => {
  const calls: unknown[][] = [];
  const doc = { cookie: "cookie_consent_level=%7B%22tracking%22%3Afalse%7D" };
  const win = { location: { origin: "https://www.data-science.lu" }, gtag: (...args: unknown[]) => calls.push(args) };
  const record = createAtlasPageviews({ doc, win, initialPath: "/data-atlas/a/" });
  record("/data-atlas/a/", "A");
  record("/data-atlas/b/", "B");
  if (calls.length) throw new Error("Analytics must not run without consent");
  doc.cookie = `other=x; cookie_consent_level=${encodeURIComponent(JSON.stringify({ tracking: true }))}`;
  record("/data-atlas/b/", "B");
  record("/data-atlas/c/", "C");
  record("/data-atlas/c/", "C");
  record("/data-atlas/b/", "B");
  doc.cookie = `cookie_consent_level=${encodeURIComponent(JSON.stringify({ tracking: false }))}`;
  record("/data-atlas/a/", "A");
  if (calls.length !== 2 || JSON.stringify(calls[0]) !== JSON.stringify([
    "event", "page_view", {
      page_title: "C", page_location: "https://www.data-science.lu/data-atlas/c/", page_path: "/data-atlas/c/",
    },
  ]) || (calls[1][2] as { page_path: string }).page_path !== "/data-atlas/b/") {
    throw new Error(`Incorrect Atlas virtual page views: ${JSON.stringify(calls)}`);
  }
});
