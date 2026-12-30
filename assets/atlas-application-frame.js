const frame = document.querySelector(".atlas-application-frame");
if (frame) {
  const routes = JSON.parse(frame.dataset.routes);
  const source = new URL(frame.dataset.source, location.origin);
  source.search = location.search;
  source.hash = location.hash;
  let observer;

  function rewriteLink(anchor, doc) {
    const target = new URL(anchor.getAttribute("href"), doc.baseURI);
    if (target.origin !== location.origin && target.origin !== "https://www.data-science.lu") return;
    const route = routes.find((entry) => target.pathname === `/assets/data_atlas/${entry.source_path}`);
    if (route) {
      target.pathname = route.public_path;
    } else if (target.pathname === "/assets/data_atlas/demos/index.html") {
      target.pathname = "/demos/";
    } else if (target.pathname === "/assets/data_atlas/studies/index.html") {
      target.pathname = "/studies/";
    } else if (target.pathname === "/assets/data_atlas/index.html" && target.hash) {
      const fragment = target.hash.slice(1);
      const topic = fragment.split("--")[0];
      if (!/^[a-z0-9_-]+$/i.test(topic)) return;
      target.pathname = `/data-atlas/${topic}/`;
      if (fragment === topic) target.hash = "";
    } else if (!target.pathname.startsWith("/data-atlas/") &&
               !target.pathname.startsWith("/demos/") &&
               !target.pathname.startsWith("/studies/")) {
      return;
    }
    target.protocol = location.protocol;
    target.host = location.host;
    anchor.href = target.href;
    if (!anchor.hasAttribute("target") && !anchor.hasAttribute("download")) anchor.target = "_top";
  }

  frame.addEventListener("load", () => {
    const doc = frame.contentDocument;
    const inner = frame.contentWindow;
    if (!doc?.body || !inner) throw new Error("Cannot initialize the Atlas application frame");
    doc.body.classList.add("atlas-application-embedded");
    const stylesheet = doc.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/assets/atlas-application-frame.css";
    doc.head.append(stylesheet);
    const updateLinks = () => doc.querySelectorAll("a[href]").forEach((anchor) => rewriteLink(anchor, doc));
    updateLinks();
    doc.addEventListener("click", (event) => {
      const anchor = event.target.closest("a[href]");
      if (anchor) rewriteLink(anchor, doc);
    }, true);

    observer?.disconnect();
    const resize = () => { frame.style.height = `${Math.ceil(doc.body.getBoundingClientRect().height)}px`; };
    observer = new ResizeObserver(resize);
    observer.observe(doc.body);
    stylesheet.addEventListener("load", resize, { once: true });
    resize();

    const sync = (method) => {
      const original = inner.history[method].bind(inner.history);
      inner.history[method] = (...args) => {
        original(...args);
        history[method](history.state, "", location.pathname + inner.location.search + inner.location.hash);
      };
    };
    sync("pushState");
    sync("replaceState");
    inner.addEventListener("hashchange", () => {
      history.replaceState(history.state, "", location.pathname + inner.location.search + inner.location.hash);
    });
  });
  window.addEventListener("popstate", () => {
    const target = new URL(source);
    target.search = location.search;
    target.hash = location.hash;
    frame.contentWindow.location.replace(target.href);
  });
  frame.src = source.href;
}
