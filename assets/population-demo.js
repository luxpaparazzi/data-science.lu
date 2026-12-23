(() => {
  const frame = document.querySelector(".population-demo-frame");
  if (!frame) return;
  const initial = new URL(frame.src);
  initial.search = window.location.search;
  initial.hash = window.location.hash;
  if (frame.src !== initial.href) frame.src = initial.href;
  const initialized = new WeakSet();
  let observer;
  let update;

  function setup() {
    const doc = frame.contentDocument;
    if (!doc?.getElementById("work") || initialized.has(doc)) return;
    initialized.add(doc);
    observer?.disconnect();
    doc.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest("nav[aria-label='Five ways to explore the same data'] a[href^='#']");
      if (!link || link.target || link.hasAttribute("download")) return;
      event.preventDefault();
      if (window.location.hash !== link.hash) {
        window.history.pushState(window.history.state, "", window.location.pathname + window.location.search + link.hash);
        frame.contentWindow.location.replace(new URL(link.hash, frame.contentWindow.location.href).href);
      }
    }, true);
    frame.contentWindow.addEventListener("hashchange", () => {
      const hash = frame.contentWindow.location.hash;
      if (window.location.hash !== hash) {
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + hash);
      }
    });
    doc.addEventListener("pointerdown", (event) => {
      if (!event.target.closest("#shareDemo")) window.closeSiteSharing?.();
    });
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape") window.closeSiteSharing?.(true);
    });

    const stylesheet = doc.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/assets/population-demo-frame.css";
    doc.head.append(stylesheet);
    const liveNotebook = doc.createElement("script");
    liveNotebook.src = "/assets/population-live.js";
    doc.head.append(liveNotebook);

    const result = doc.getElementById("result");
    const setupNotebookNavigation = () => {
      const notebook = result.contentDocument;
      const notebookWindow = result.contentWindow;
      if (!notebook?.getElementById("TOC") || !notebookWindow.location.pathname.endsWith("/analyse.html")) return;
      const scrollToHash = () => {
        const target = notebook.getElementById(decodeURIComponent(notebookWindow.location.hash.slice(1)));
        if (target) notebookWindow.scrollTo({ top: notebookWindow.scrollY + target.getBoundingClientRect().top });
      };
      notebook.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const anchor = event.target.closest("#TOC a[href^='#']");
        if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
        const target = notebook.getElementById(decodeURIComponent(anchor.hash.slice(1)));
        if (!target) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        notebookWindow.history.pushState(null, "", anchor.hash);
        scrollToHash();
      }, true);
      notebookWindow.addEventListener("popstate", scrollToHash);
    };
    result.addEventListener("load", setupNotebookNavigation);
    if (result.contentDocument?.readyState === "complete") setupNotebookNavigation();

    if (doc.getElementById("shareDemo")) {
      import("/assets/population-share-demo.js").then(({ currentShareURL }) => {
        frame.contentWindow.openDemoShare = (payload, trigger) => {
          const canonical = document.querySelector('link[rel="canonical"]').href;
          const url = currentShareURL(canonical, frame.contentWindow);
          window.openSiteSharing({ url, platforms: payload.platforms }, trigger);
        };
      }).catch((error) => console.error("Could not initialize demo sharing", error));
    }

    const header = document.querySelector("#quarto-header");
    update = () => {
      const availableHeight = Math.max(1, window.innerHeight - (header?.getBoundingClientRect().height ?? 0));
      doc.documentElement.style.setProperty("--population-viewport-height", `${availableHeight}px`);
      frame.style.height = `${Math.ceil(doc.body.getBoundingClientRect().height)}px`;
    };
    observer = new ResizeObserver(update);
    observer.observe(doc.body);
    if (header) observer.observe(header);
    stylesheet.addEventListener("load", update, { once: true });
    update();
  }

  frame.addEventListener("load", setup);
  window.addEventListener("resize", () => update?.());
  const syncFragment = () => {
    if (frame.contentWindow?.location.hash !== window.location.hash) {
      const target = new URL(frame.contentWindow.location.href);
      target.hash = window.location.hash;
      frame.contentWindow.location.replace(target.href);
    }
  };
  window.addEventListener("hashchange", syncFragment);
  window.addEventListener("popstate", syncFragment);
  if (frame.contentDocument?.getElementById("work")) setup();
})();
