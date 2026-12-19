(() => {
  if (document.body.classList.contains("data-atlas-page")) return;
  const navbar = document.querySelector("#quarto-header nav");
  const controls = navbar?.querySelector("#navbarCollapse");
  if (!controls) return;
  const item = document.createElement("div");
  item.className = "site-share-item";
  const share = window.initSiteSharing({ doc: document, container: item, language: navbar.lang });
  item.prepend(share.button);
  controls.append(item);
})();
