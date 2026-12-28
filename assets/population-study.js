(() => {
  const frame = document.querySelector(".population-study-frame");
  if (!frame) return;
  const initial = new URL(frame.src);
  initial.search = location.search;
  initial.hash = location.hash;
  if (frame.src !== initial.href) frame.src = initial.href;
  let observer;
  let removeScrollListener;

  frame.addEventListener("load", () => {
    document.documentElement.classList.remove("population-study-modal-open");
    const doc = frame.contentDocument;
    const inner = frame.contentWindow;
    if (!doc?.querySelector(".mast") || !inner) return;
    observer?.disconnect();
    removeScrollListener?.();
    const style = doc.createElement("style");
    style.textContent = ".mast { display: none; } " +
      "dialog[open] { position: absolute; top: var(--study-dialog-top, 1rem); left: 0; right: 0; " +
      "margin: 0 auto; max-height: var(--study-dialog-height, 80vh); overflow: auto; box-sizing: border-box; } " +
      "#sourceDialog[open] { display: flex; flex-direction: column; " +
      "height: var(--study-dialog-height, 80vh); overflow: hidden; } " +
      "#sourceReferences { max-height: calc(var(--study-dialog-height, 80vh) * .3); overflow: auto; } " +
      "#sourceDialog pre { flex: 1 1 0; min-height: 0; max-width: 100%; box-sizing: border-box; overflow: auto; } " +
      "#studyCode .hljs-keyword, #studyCode .hljs-literal { color: #8bdcff; } " +
      "#studyCode .hljs-string, #studyCode .hljs-regexp { color: #f1df8d; } " +
      "#studyCode .hljs-number { color: #d3b2ff; } " +
      "#studyCode .hljs-comment { color: #b7c8c0; } " +
      "#studyCode .hljs-title, #studyCode .hljs-built_in { color: #c3ec9a; }";
    doc.head.append(style);
    const sourceDialog = doc.getElementById("sourceDialog");
    doc.getElementById("showSource")?.addEventListener("click", () => {
      document.documentElement.classList.add("population-study-modal-open");
      const code = doc.getElementById("studyCode");
      if (code && !code.dataset.highlighted) {
        if (typeof window.highlightStudySource === "function") {
          window.highlightStudySource(code);
          code.dataset.highlighted = "true";
        } else console.error("Study source syntax highlighting is unavailable");
      }
    });
    sourceDialog?.addEventListener("close", () => {
      document.documentElement.classList.remove("population-study-modal-open");
    });
    doc.querySelectorAll(".method a").forEach((link) => {
      const match = link.pathname.match(/\/demos\/([a-z0-9_-]+)\/(?:index\.html)?$/);
      if (match) {
        link.href = `/demos/${match[1]}/${link.search}${link.hash}`;
        link.target = "_top";
      }
    });
    doc.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-share]");
      if (!button || typeof window.openSiteSharing !== "function") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const url = new URL(document.querySelector('link[rel="canonical"]').href);
      url.search = location.search;
      url.hash = location.hash;
      if (button.dataset.share === "place") {
        url.searchParams.set("place", doc.querySelector("#place").value);
        const measure = doc.querySelector('#metrics [aria-pressed="true"]').dataset.mode;
        if (measure === "rate") url.searchParams.delete("measure");
        else url.searchParams.set("measure", measure);
        url.hash = "local";
      }
      window.openSiteSharing({ url: url.href }, button);
    }, true);
    const positionDialog = () => {
      const header = document.querySelector("#quarto-header");
      const headerHeight = header?.getBoundingClientRect().height ?? 0;
      const top = Math.max(12, -frame.getBoundingClientRect().top + headerHeight + 12);
      doc.documentElement.style.setProperty("--study-dialog-top", `${Math.round(top)}px`);
      doc.documentElement.style.setProperty("--study-dialog-height", `${Math.max(100, window.innerHeight - headerHeight - 24)}px`);
    };
    const resize = () => {
      frame.style.height = `${Math.ceil(doc.body.getBoundingClientRect().height)}px`;
      positionDialog();
    };
    observer = new ResizeObserver(resize);
    observer.observe(doc.body);
    window.addEventListener("scroll", positionDialog, { passive: true });
    window.addEventListener("resize", positionDialog);
    removeScrollListener = () => {
      window.removeEventListener("scroll", positionDialog);
      window.removeEventListener("resize", positionDialog);
    };
    resize();

    const replace = inner.history.replaceState.bind(inner.history);
    inner.history.replaceState = (...args) => {
      replace(...args);
      history.replaceState(history.state, "", location.pathname + inner.location.search + inner.location.hash);
    };
  });
  window.addEventListener("popstate", () => {
    const target = new URL(frame.src);
    target.search = location.search;
    target.hash = location.hash;
    frame.src = target.href;
  });
})();
