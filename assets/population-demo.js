(() => {
  const frame = document.querySelector(".population-demo-frame");
  if (!frame) return;
  // The host leaves src unset so the parser cannot fetch a default report.
  const source = frame.dataset?.src || frame.src;
  if (!source || frame.dataset?.demoInitialized) return;
  const initial = new URL(source, document.baseURI);
  initial.search = window.location.search;
  initial.hash = window.location.hash;
  if (frame.dataset) frame.dataset.demoInitialized = "true";
  const initialized = new WeakSet();
  const linkedDocuments = new WeakSet();
  let observer;
  let update;

  function connectAtlasLinks(doc) {
    if (linkedDocuments.has(doc)) return;
    linkedDocuments.add(doc);
    const rewrite = (anchor) => {
      const target = new URL(anchor.href);
      if (target.origin !== window.location.origin || target.pathname !== "/assets/data_atlas/index.html" || !target.hash) return;
      const fragment = target.hash.slice(1);
      const topic = fragment.split("--")[0];
      if (!/^[a-z0-9_-]+$/i.test(topic)) return;
      anchor.href = `${window.location.origin}/data-atlas/${topic}/${fragment === topic ? "" : target.hash}`;
    };
    doc.querySelectorAll("a[href], #density-comparison").forEach((node) => {
      if (node.tagName === "A") rewrite(node);
      node.shadowRoot?.querySelectorAll("a[href]").forEach(rewrite);
    });
    const onInteraction = (event) => {
      const anchor = event.composedPath().find((node) => node?.tagName === "A" && node.href);
      if (anchor) rewrite(anchor);
    };
    for (const type of ["pointerdown", "click", "contextmenu"]) doc.addEventListener(type, onInteraction, true);
  }

  function setup() {
    const doc = frame.contentDocument;
    if (!doc?.getElementById("work") || initialized.has(doc)) return;
    initialized.add(doc);
    connectAtlasLinks(doc);
    observer?.disconnect();
    doc.querySelectorAll("a[data-route]").forEach((link) => {
      link.href = link.dataset.route.replace(/\/?$/, "/");
    });
    doc.getElementById("methodPicker")?.addEventListener("change", (event) => {
      const hash = `#${event.target.value}`;
      if (window.location.hash !== hash) {
        window.history.pushState(window.history.state, "", window.location.pathname + window.location.search + hash);
      }
    });
    doc.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const step = event.target.closest("a[data-exercise]");
      if (step && !step.target && !step.hasAttribute("download")) {
        const target = new URL(step.href);
        if (target.origin === frame.contentWindow.location.origin && target.pathname === frame.contentWindow.location.pathname) {
          event.preventDefault();
          window.history.pushState(window.history.state, "", window.location.pathname + target.search + target.hash);
          frame.contentWindow.location.replace(target.href);
          return;
        }
      }
      const link = event.target.closest("#demoRail nav a[href], nav[aria-label='Report method'] a[href], nav[aria-label='Five ways to explore the same data'] a[href]");
      if (!link || !link.hash || link.target || link.hasAttribute("download")) return;
      const method = new URL(link.href);
      const current = frame.contentWindow.location;
      if (method.origin !== current.origin || method.pathname !== current.pathname) return;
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
      if (!notebook || !notebookWindow || initialized.has(notebook)) return;
      initialized.add(notebook);
      connectAtlasLinks(notebook);
      notebook.querySelectorAll("a[href]").forEach((anchor) => {
        const target = new URL(anchor.href);
        const match = target.pathname.match(/\/(demos|studies)\/(luxembourg-population(?:-ds-ml)?)\/index\.html$/);
        if (match && target.origin === frame.contentWindow.location.origin) {
          anchor.href = `/${match[1]}/${match[2]}/${target.search}${target.hash}`;
          anchor.target = "_top";
        }
      });
      if (!notebookWindow.location.pathname.endsWith("/analyse.html")) return;
      const notebookStyle = notebook.createElement("link");
      notebookStyle.rel = "stylesheet";
      notebookStyle.href = "/assets/population-demo-frame.css";
      notebook.head.append(notebookStyle);
      if (!notebook.getElementById("TOC")) return;
      const scrollToHash = () => {
        const target = notebook.getElementById(decodeURIComponent(notebookWindow.location.hash.slice(1)));
        if (target) notebookWindow.scrollTo({ top: notebookWindow.scrollY + target.getBoundingClientRect().top });
      };
      notebook.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const anchor = event.target.closest("#TOC a[href]");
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
      const rail = doc.getElementById("demoRail");
      frame.style.height = `${rail ? Math.floor(availableHeight) : Math.ceil(doc.body.getBoundingClientRect().height)}px`;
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
    if (frame.contentWindow?.location.hash !== window.location.hash ||
        frame.contentWindow?.location.search !== window.location.search) {
      const target = new URL(frame.contentWindow.location.href);
      target.search = window.location.search;
      target.hash = window.location.hash;
      frame.contentWindow.location.replace(target.href);
    }
  };
  window.addEventListener("hashchange", syncFragment);
  window.addEventListener("popstate", syncFragment);
  // Register the listener before starting even a cached navigation.
  if (frame.src !== initial.href) frame.src = initial.href;
  else if (frame.contentDocument?.getElementById("work")) setup();
})();
