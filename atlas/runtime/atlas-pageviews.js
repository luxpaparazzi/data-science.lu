function trackingAllowed(cookie) {
  const consent = cookie.split(/;\s*/).find((item) => item.startsWith("cookie_consent_level="));
  if (!consent) return false;
  try {
    return JSON.parse(decodeURIComponent(consent.slice(consent.indexOf("=") + 1))).tracking === true;
  } catch (error) {
    console.error("Could not read Atlas analytics consent", error);
    return false;
  }
}

export function createAtlasPageviews({ doc, win, initialPath }) {
  let current = initialPath;
  let warned = false;
  return (path, title) => {
    if (path === current) return;
    current = path;
    if (!trackingAllowed(doc.cookie)) return;
    if (typeof win.gtag !== "function") {
      if (!warned) console.warn("Atlas page views are unavailable because analytics is not loaded");
      warned = true;
      return;
    }
    warned = false;
    win.gtag("event", "page_view", {
      page_title: title,
      page_location: new URL(path, win.location.origin).href,
      page_path: path,
    });
  };
}
