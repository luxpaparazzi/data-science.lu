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

    if (doc.getElementById("shareDemo")) {
      import("/assets/population-share-demo.js").then(({ currentShareURL }) => {
        frame.contentWindow.openDemoShare = (_payload, trigger) => {
          const canonical = document.querySelector('link[rel="canonical"]').href;
          const url = currentShareURL(canonical, frame.contentWindow);
          window.openSiteSharing({ url }, trigger);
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
  if (frame.contentDocument?.getElementById("work")) setup();
})();
