(() => {
  const client = "ca-pub-4116693928974703";
  const slot = "9884477180";
  const labels = { en: "Advertisement", fr: "Publicité", de: "Werbung" };
  const label = labels[document.documentElement.lang.slice(0, 2)] || labels.en;
  const createPlacement = (doc) => {
    const container = doc.createElement("div");
    container.className = "adsense-placement";
    container.setAttribute("role", "complementary");
    container.setAttribute("aria-label", label);
    const ad = doc.createElement("ins");
    ad.className = "adsbygoogle";
    ad.style.display = "block";
    ad.setAttribute("data-ad-client", client);
    ad.setAttribute("data-ad-slot", slot);
    ad.setAttribute("data-ad-format", "auto");
    ad.setAttribute("data-full-width-responsive", "true");
    container.append(ad);
    return container;
  };
  const request = (target) => {
    target.adsbygoogle = target.adsbygoogle || [];
    target.adsbygoogle.push({});
  };
  const targetingAllowed = () => {
    const cookie = document.cookie.split("; ").find((item) => item.startsWith("cookie_consent_level="));
    if (!cookie) return false;
    try {
      return JSON.parse(decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1))).targeting === true;
    } catch (error) {
      console.error("Could not read advertising consent", error);
      return false;
    }
  };
  if (!targetingAllowed()) {
    location.reload();
    return;
  }
  document.addEventListener("cc_userChangedConsent", () => {
    queueMicrotask(() => {
      if (!targetingAllowed()) location.reload();
    });
  });

  const frame = document.getElementById("atlas-reader");
  const directContent = document.querySelector(".atlas-view #content");
  if (!frame && directContent) {
    const observed = new WeakSet();
    const requested = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || requested.has(entry.target)) continue;
        requested.add(entry.target);
        observer.unobserve(entry.target);
        entry.target.append(createPlacement(document));
        request(window);
      }
    }, { root: directContent, rootMargin: "200px" });
    const observeSections = () => {
      directContent.querySelectorAll('section[data-atlas-chapter-end="true"]').forEach((section) => {
        if (observed.has(section)) return;
        observed.add(section);
        const boundary = document.createElement("div");
        boundary.className = "atlas-chapter-ad";
        section.append(boundary);
        observer.observe(boundary);
      });
    };
    new MutationObserver(observeSections).observe(directContent, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["data-atlas-chapter-end"],
    });
    observeSections();
    return;
  }
  if (!frame) {
    const place = () => {
      if (!targetingAllowed()) return;
      const home = document.body.classList.contains("home-landing");
      // AdSense can reserve a blank iframe without reporting an unfilled slot on loopback.
      if (home && ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)) return;
      const placement = createPlacement(document);
      const footer = document.querySelector("body > footer.footer");
      if (footer) footer.before(placement);
      else document.body.append(placement);
      if (home) {
        const updateHomeAdSpace = () => {
          const style = getComputedStyle(placement);
          const space = style.display === "none" ? 0 : placement.getBoundingClientRect().height +
            parseFloat(style.marginBlockStart) + parseFloat(style.marginBlockEnd);
          document.body.style.setProperty("--home-ad-space", `${space}px`);
        };
        updateHomeAdSpace();
        new ResizeObserver(updateHomeAdSpace).observe(placement, { box: "border-box" });
      }
      request(window);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", place, { once: true });
    } else place();
    return;
  }

  const attach = async () => {
    const child = frame.contentWindow;
    if (!child?.atlasReady) {
      console.error("Cannot add Atlas advertisements: the reader is not ready");
      return;
    }
    try {
      await child.atlasReady;
    } catch (error) {
      console.error("Cannot add Atlas advertisements", error);
      return;
    }
    const doc = child.document;
    const content = doc.getElementById("content");
    const sections = Array.from(content.children).filter((element) => element.tagName === "SECTION");
    const pages = child.atlasPages;
    if (!pages || pages.length !== sections.length) {
      console.error("Cannot add Atlas advertisements: the chapter list does not match the reader");
      return;
    }
    const stylesheet = doc.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/assets/adsense-placement.css";
    doc.head.append(stylesheet);
    let loaded = false;
    let failed = false;
    const requested = new WeakSet();
    const observer = new child.IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || failed || requested.has(entry.target)) continue;
        requested.add(entry.target);
        observer.unobserve(entry.target);
        const placement = createPlacement(doc);
        entry.target.append(placement);
        if (!loaded) {
          loaded = true;
          const script = doc.createElement("script");
          script.async = true;
          script.crossOrigin = "anonymous";
          script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
          script.addEventListener("error", () => {
            failed = true;
            observer.disconnect();
            doc.querySelectorAll(".atlas-chapter-ad").forEach((item) => item.remove());
            console.error("Could not load Atlas advertisements");
          });
          doc.head.append(script);
        }
        request(child);
      }
    }, { root: content, rootMargin: "200px" });
    for (let i = 0; i < pages.length - 1; i++) {
      if (!pages[i].c || !pages[i + 1].c || pages[i].c.id === pages[i + 1].c.id) continue;
      const boundary = doc.createElement("div");
      boundary.className = "atlas-chapter-ad";
      sections[i].after(boundary);
      observer.observe(boundary);
    }
  };
  if (frame.contentWindow?.atlasReady) attach();
  else frame.addEventListener("load", attach, { once: true });
})();
