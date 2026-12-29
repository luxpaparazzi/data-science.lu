const languages = [["de", "German"], ["lb", "Luxembourgish"], ["fr", "French"]];
const escape = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function referenceLanguagesFor(map, value) {
  const text = JSON.stringify(value).replaceAll("&amp;", "&");
  return Object.fromEntries(Object.entries(map || {}).filter(([url]) => text.includes(url)));
}

function alternatives(map, url) {
  return languages.flatMap(([language, name]) => {
    const destination = map?.[url]?.[language];
    if (!destination) return [];
    const parsed = new URL(destination);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error(`Invalid ${language} reference URL: ${destination}`);
    return [{ language, name, destination }];
  });
}

export function appendReferenceAlternatives(anchor, map, url = anchor.getAttribute("href")) {
  let after = anchor;
  for (const { language, name, destination } of alternatives(map, url)) {
    const link = anchor.ownerDocument.createElement("a");
    link.href = destination;
    link.hreflang = language;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `${name} version of ${anchor.textContent.trim() || "the linked document"}`);
    link.textContent = `[${language.toUpperCase()}]`;
    after.after(" ", link);
    after = link;
  }
}

export function renderReferenceAlternatives(html, map) {
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (original, attributes, content) => {
    const match = attributes.match(/\bhref\s*=\s*(["'])(.*?)\1/i);
    if (!match || /\bdownload(?:\s|=|$)/i.test(attributes)) return original;
    const url = match[2].replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'");
    const label = content.replace(/<[^>]*>/g, "").replaceAll("&amp;", "&")
      .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').trim() || "the linked document";
    return original + alternatives(map, url).filter(({ language }) =>
      !new RegExp(`\\bdata-reference-language\\s*=\\s*(["'])${language}\\1`, "i").test(attributes)
    ).map(({ language, name, destination }) =>
      ` <a href="${escape(destination)}" hreflang="${language}" target="_blank" rel="noopener noreferrer" aria-label="${escape(`${name} version of ${label}`)}">[${language.toUpperCase()}]</a>`
    ).join("");
  });
}
