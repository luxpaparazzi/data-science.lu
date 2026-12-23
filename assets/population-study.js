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
    const doc = frame.contentDocument;
    const inner = frame.contentWindow;
    if (!doc?.querySelector(".mast") || !inner) return;
    observer?.disconnect();
    removeScrollListener?.();
    const style = doc.createElement("style");
    style.textContent = ".mast > div { display: none; } .mast { justify-content: flex-end; } " +
      "dialog[open] { position: absolute; top: var(--study-dialog-top, 1rem); left: 0; right: 0; " +
      "margin: 0 auto; max-height: var(--study-dialog-height, 80vh); overflow: auto; }";
    doc.head.append(style);
    doc.querySelectorAll(".method a").forEach((link) => {
      const match = link.pathname.match(/\/demos\/(luxembourg-population(?:-ds-ml)?)\/(?:index\.html)?$/);
      if (match) {
        link.href = `/demos/${match[1]}/`;
        link.target = "_top";
      }
    });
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
