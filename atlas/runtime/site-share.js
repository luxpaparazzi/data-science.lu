(() => {
  if (document.body.classList.contains("data-atlas-page")) return;
  const navbar = document.querySelector("#quarto-header nav");
  const controls = navbar?.querySelector("#navbarCollapse");
  if (!controls) return;
  const item = document.createElement("div");
  item.className = "site-share-item";
  let overrides;
  const share = window.initSiteSharing({
    doc: document, container: item, language: navbar.lang || document.documentElement.lang,
    getOverrides: () => { const current = overrides; overrides = undefined; return current; },
  });
  item.prepend(share.button);
  controls.append(item);
  const isDemo = document.body.classList.contains("population-demo-page");
  if (isDemo || document.body.classList.contains("population-study-page")) {
    if (isDemo) share.button.hidden = true;
    window.openSiteSharing = (data, trigger) => {
      overrides = data;
      share.close();
      share.open(trigger);
    };
    window.closeSiteSharing = (restoreFocus = false) => share.close(restoreFocus);
  }

  const banner = document.querySelector(".home-share");
  if (banner) {
    const labels = {
      en: "Show the Share button in the top bar",
      fr: "Afficher le bouton de partage dans la barre supérieure",
      de: "Teilen-Schaltfläche in der oberen Leiste zeigen",
    };
    const guide = document.createElement("button");
    const language = document.documentElement.lang.split("-")[0];
    guide.type = "button";
    guide.className = "home-share-guide";
    guide.innerHTML = share.button.innerHTML;
    guide.setAttribute("aria-label", labels[language] || labels.en);
    guide.setAttribute("title", labels[language] || labels.en);
    banner.querySelector("h3").after(guide);
    banner.classList.add("has-share-guide");

    let highlightTimer;
    guide.addEventListener("click", () => {
      window.clearTimeout(highlightTimer);
      share.button.scrollIntoView({ behavior: "auto", block: "nearest", inline: "nearest" });
      share.button.focus({ preventScroll: true });
      share.button.classList.add("site-share-highlight");
      highlightTimer = window.setTimeout(() => share.button.classList.remove("site-share-highlight"), 2000);
    });
  }
})();
