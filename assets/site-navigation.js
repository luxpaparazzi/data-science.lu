(() => {
  const navbar = document.querySelector("#quarto-header nav");
  const brand = navbar?.querySelector("a.navbar-brand");
  if (!navbar || !brand) return;

  const root = new URL(".", brand.href);
  brand.querySelectorAll("img.navbar-logo").forEach((logo) => {
    const picture = document.createElement("picture");
    const portrait = document.createElement("source");
    portrait.media = "(orientation: portrait)";
    portrait.srcset = new URL("assets/data_atlas/data-science-lu-horizontal.svg", root).href;
    logo.before(picture);
    picture.append(portrait, logo);
  });
  const path = location.pathname.slice(root.pathname.length).replace(/^(fr|de)\//, "")
    .replace(/^data-atlas\/index\.html$/, "data-atlas/")
    .replace(/^((?:demos|studies)\/luxembourg-population(?:-ds-ml)?)\/?$/, "$1/index.html") || "index.html";
  const pageLanguage = document.documentElement.lang.slice(0, 2);
  const labels = {
    en: {
      world: "The data atlas", openMenu: "Open the data atlas menu", tools: "Tools", demo: "Demos", studies: "Studies", topics: "All Atlas topics",
      pages: ["Home", "Data Disciplines", "Statistics", "Machine Learning", "Data Science", "Data Engineering", "Business Intelligence", "Data Analysis / Business Analytics", "Data Analytics", "Data Visualization", "Testing", "About the author", "Blog", "Python", "SQL", "Luxembourg Population (BI)", "Luxembourg Population (DS/ML)", "Luxembourg Population"],
    },
    fr: {
      world: "L'atlas des données", openMenu: "Ouvrir le menu de l'atlas des données", tools: "Outils", demo: "Démos", studies: "Études", topics: "Tous les sujets de l'atlas",
      pages: ["Accueil", "Disciplines des données", "Statistiques", "Machine learning", "Science des données", "Data engineering", "Business intelligence", "Analyse de données / business analytics", "Data analytics", "Visualisation des données", "Tests", "À propos de l'auteur", "Blog", "Python", "SQL", "Population luxembourgeoise (BI)", "Luxembourg Population (DS/ML)", "Luxembourg Population"],
    },
    de: {
      world: "Der Datenatlas", openMenu: "Menü des Datenatlas öffnen", tools: "Werkzeuge", demo: "Demos", studies: "Studien", topics: "Alle Atlas-Themen",
      pages: ["Startseite", "Datendisziplinen", "Statistik", "Machine Learning", "Data Science", "Data Engineering", "Business Intelligence", "Datenanalyse / Business Analytics", "Data Analytics", "Datenvisualisierung", "Testing", "Über den Autor", "Blog", "Python", "SQL", "Luxemburger Bevölkerung (BI)", "Luxembourg Population (DS/ML)", "Luxembourg Population"],
    },
  };
  const pages = ["index.html", "data-disciplines.html", "stats-foundations.html", "machine-learning-foundations.html", "data-science-foundations.html", "data-engineering-foundations.html", "business-intelligence-foundations.html", "data-analysis-foundations.html", "data-analytics.html", "data-visualization.html", "experiments.html", "about.html", "blog.html", "python.html", "sql.html", "demos/luxembourg-population/index.html", "demos/luxembourg-population-ds-ml/index.html", "studies/luxembourg-population/index.html"];
  const preferenceKey = "site-language";
  const preferredLanguage = window.localStorage.getItem(preferenceKey);
  const active = pageLanguage !== "en" && labels[pageLanguage] ? pageLanguage :
    labels[preferredLanguage] ? preferredLanguage : "en";
  if (pageLanguage !== "en" && labels[pageLanguage]) {
    window.localStorage.setItem(preferenceKey, pageLanguage);
  }
  navbar.setAttribute("lang", active);
  const localizedPath = (target, page) => {
    const localized = target !== "en" && window.localizedPages[target]?.includes(page);
    const destination = /^(?:demos|studies)\/luxembourg-population(?:-ds-ml)?\/index\.html$/.test(page) ? page.slice(0, -"index.html".length) : page;
    return localized ? `${target}/${destination}` : page === "index.html" ? "" : destination;
  };
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("a[href]").forEach((link) => {
      const target = new URL(link.href);
      if (target.origin === root.origin && (target.pathname === "/fr/" || target.pathname === "/de/")) {
        target.pathname += "index.html";
        link.href = target.href;
      }
    });
  });
  const atlasPath = "data-atlas/";
  const atlasLabels = {
    data_disciplines: ["Data Disciplines", "Disciplines des données", "Datendisziplinen"],
    data_analytics_introduction: ["Data Analytics", "Data analytics", "Data Analytics"],
    data_sources_preparation_exploration: ["Data Sources, Preparation & Exploration", "Sources, préparation et exploration des données", "Datenquellen, Aufbereitung und Exploration"],
    exploratory_data_analysis: ["Exploratory Data Analysis & Preparation", "Analyse exploratoire et préparation des données", "Explorative Datenanalyse und -aufbereitung"],
    analysis_overview: ["Data Analysis & Business Analytics", "Analyse de données / business analytics", "Datenanalyse / Business Analytics"],
    bi_overview: ["Business Intelligence", "Business intelligence", "Business Intelligence"],
    data_modelling_overview: ["Data Modelling", "Modélisation des données", "Datenmodellierung"],
    data_quality_integration_harmonization: ["Data Preparation and Exploration", "Préparation et exploration des données", "Datenaufbereitung und Exploration"],
    data_analysis_introduction: ["Data Analysis / Business Analytics", "Analyse de données / business analytics", "Datenanalyse / Business Analytics"],
    business_intelligence_introduction: ["Business Intelligence", "Business intelligence", "Business Intelligence"],
    data_science_introduction: ["Data Science", "Science des données", "Data Science"],
    statistics_overview: ["Statistics", "Statistiques", "Statistik"],
    descriptive_statistics: ["Statistics", "Statistiques", "Statistik"],
    ai_ml_hierarchy: ["Machine Learning", "Machine learning", "Machine Learning"],
    time_series_analysis: ["Time Series Analysis & Forecasting", "Analyse et prévision des séries temporelles", "Zeitreihenanalyse und -prognose"],
    data_visualization_principles: ["Data Visualization", "Visualisation des données", "Datenvisualisierung"],
    relational_data_modelling: ["Data Modelling", "Modélisation des données", "Datenmodellierung"],
    data_engineering_introduction: ["Data Engineering", "Data engineering", "Data Engineering"],
    "python-overview": ["Python", "Python", "Python"],
    "sql-overview": ["SQL", "SQL", "SQL"],
    "git-overview": ["Git", "Git", "Git"],
    "publishing-overview": ["Data Publishing & CMS Integration", "Publication de données et intégration CMS", "Datenpublikation und CMS-Integration"],
    "other-tools": ["Tool Directory", "Répertoire des outils", "Werkzeugverzeichnis"],
  };
  const atlasMenuLabels = {
    "Introduction & History": ["Introduction & History", "Introduction et histoire", "Einführung und Geschichte"],
    "Shared methods": ["Shared methods", "Méthodes communes", "Gemeinsame Methoden"],
    "Databases": ["Databases", "Bases de données", "Datenbanken"],
    "JS for dataviz": ["JS for dataviz", "JS pour la visualisation", "JS für Datenvisualisierung"],
    "Web Publishing": ["Web Publishing", "Publication web", "Web-Publishing"],
  };
  document.querySelectorAll("a.data-disciplines-overview-link").forEach((link) => {
    link.href = new URL(`${atlasPath}data_disciplines/`, root).href;
  });
  const searchLabel = { en: "Search", fr: "Rechercher", de: "Suchen" }[active];
  const search = document.querySelector("#quarto-search .aa-Autocomplete");
  if (search) search.setAttribute("aria-label", searchLabel);
  const searchButton = document.querySelector("#quarto-search .aa-DetachedSearchButton");
  if (searchButton) searchButton.setAttribute("title", searchLabel);
  const toolsLabel = navbar.querySelector("#nav-menu-tools .menu-text");
  if (toolsLabel) toolsLabel.textContent = labels[active].tools;

  navbar.querySelectorAll(".navbar-nav.me-auto a.nav-link:not(.dropdown-toggle)[href], .navbar-nav.me-auto a.dropdown-item[href]").forEach((link) => {
    const target = new URL(link.href);
    const catalogueMenu = link.closest('[aria-labelledby="nav-menu-the-data-atlas"], [aria-labelledby="nav-menu-tools"], [aria-labelledby="nav-menu-demos"], [aria-labelledby="nav-menu-studies"]');
    const atlasRoot = new URL(atlasPath, root).pathname;
    if (target.pathname.startsWith(atlasRoot)) {
      const id = target.pathname.slice(atlasRoot.length).replace(/\/$/, "") || target.hash.slice(1);
      const text = link.querySelector(".menu-text, .dropdown-text");
      const translations = atlasMenuLabels[text?.textContent?.trim()] || (active === "en" ? null : atlasLabels[id]);
      if (!catalogueMenu && translations && text) text.textContent = translations[["en", "fr", "de"].indexOf(active)];
      return;
    }
    if (target.pathname === new URL("atlas-topics.html", root).pathname) {
      const text = link.querySelector(".menu-text, .dropdown-text");
      if (text) text.textContent = labels[active].topics;
      return;
    }
    const index = pages.findIndex((page) => target.pathname === new URL(page, root).pathname ||
      (/^(?:demos|studies)\/luxembourg-population(?:-ds-ml)?\/index\.html$/.test(page) &&
        [new URL(page.replace(/\/index\.html$/, ""), root).pathname,
          new URL(page.replace(/index\.html$/, ""), root).pathname].includes(target.pathname)));
    if (index < 0) return;
    link.href = new URL(localizedPath(active, pages[index]), root).href;
    const text = link.querySelector(".menu-text, .dropdown-text");
    if (text && !catalogueMenu) {
      text.textContent = labels[active].pages[index];
    }
    link.classList.toggle("active", pages[index] === path);
    if (pages[index] === path) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  brand.href = new URL(localizedPath(active, "index.html"), root).href;
  brand.setAttribute("aria-label", labels[active].pages[0]);

  const enableHoverDropdown = (toggle) => {
    const menu = toggle.parentElement;
    const dropdownMenu = menu.querySelector(".dropdown-menu");
    let openedByHover = false;
    const positionDropdown = () => {
      const bounds = toggle.getBoundingClientRect();
      dropdownMenu.style.setProperty("--navbar-dropdown-top", `${bounds.bottom}px`);
      dropdownMenu.style.setProperty("--navbar-dropdown-left", `${bounds.left}px`);
    };
    toggle.addEventListener("show.bs.dropdown", positionDropdown);
    window.addEventListener("resize", positionDropdown);
    window.addEventListener("scroll", positionDropdown, { passive: true });
    toggle.setAttribute("role", "button");
    toggle.addEventListener("keydown", (event) => {
      if (event.key === " ") {
        event.preventDefault();
        toggle.click();
      }
    });
    menu.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || navbar.querySelector("#navbarCollapse")?.classList.contains("show")) return;
      const previousFocus = document.activeElement;
      openedByHover = toggle.getAttribute("aria-expanded") !== "true";
      window.bootstrap.Dropdown.getOrCreateInstance(toggle).show();
      if (document.activeElement === toggle && previousFocus !== toggle) {
        toggle.blur();
        if (previousFocus !== document.body) previousFocus?.focus({ preventScroll: true });
      }
    });
    menu.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && !menu.contains(document.activeElement)) {
        window.bootstrap.Dropdown.getOrCreateInstance(toggle).hide();
        openedByHover = false;
      }
    });
    menu.addEventListener("focusout", (event) => {
      if (!menu.contains(event.relatedTarget) && !menu.matches(":hover")) {
        window.bootstrap.Dropdown.getOrCreateInstance(toggle).hide();
        openedByHover = false;
      }
    });
    window.addEventListener("click", (event) => {
      if (openedByHover && toggle.contains(event.target) && toggle.getAttribute("aria-expanded") === "true") {
        event.preventDefault();
        event.stopPropagation();
        openedByHover = false;
        toggle.focus({ preventScroll: true });
      }
    }, true);
  };

  const dropdown = navbar.querySelector("#nav-menu-the-data-atlas");
  if (dropdown) {
    dropdown.parentElement.classList.add("data-world-nav");
    const text = dropdown.querySelector(".menu-text");
    if (text) text.classList.add("visually-hidden");
    const firstItem = dropdown.parentElement.querySelector(".dropdown-menu a.dropdown-item[href]");
    if (!firstItem) throw new Error("Atlas menu has no first page");
    const atlasHome = document.createElement("a");
    atlasHome.className = "nav-link atlas-home-link";
    atlasHome.href = firstItem.href;
    atlasHome.textContent = labels[active].world;
    atlasHome.classList.toggle("active", path.startsWith(atlasPath));
    dropdown.before(atlasHome);
    dropdown.setAttribute("aria-label", labels[active].openMenu);
    dropdown.classList.toggle("active", path.startsWith(atlasPath) || pages.slice(1, pages.indexOf("experiments.html")).includes(path));
    enableHoverDropdown(dropdown);
  }
  const toolsDropdown = navbar.querySelector("#nav-menu-tools");
  if (toolsDropdown) {
    toolsDropdown.parentElement.classList.add("tools-nav");
    enableHoverDropdown(toolsDropdown);
  }
  const demoDropdown = navbar.querySelector("#nav-menu-demos, #nav-menu-demo");
  if (demoDropdown) {
    demoDropdown.parentElement.classList.add("demo-nav");
    const text = demoDropdown.querySelector(".menu-text");
    if (text) text.classList.add("visually-hidden");
    const firstItem = demoDropdown.parentElement.querySelector(".dropdown-menu a.dropdown-item[href]");
    if (!firstItem) throw new Error("Demo menu has no first page");
    const demoHome = document.createElement("a");
    demoHome.className = "nav-link demo-home-link";
    demoHome.href = new URL("demos/", root).href;
    demoHome.textContent = labels[active].demo;
    demoHome.classList.toggle("active", path === "demos/index.html");
    if (path === "demos/index.html") demoHome.setAttribute("aria-current", "page");
    demoDropdown.before(demoHome);
    demoDropdown.setAttribute("aria-label", { en: "Open Demos menu", fr: "Ouvrir le menu Démos", de: "Demos-Menü öffnen" }[active]);
    demoDropdown.classList.toggle("active", path === "experiments.html" || path.startsWith("demos/"));
    enableHoverDropdown(demoDropdown);
  }
  const studiesDropdown = navbar.querySelector("#nav-menu-studies");
  if (studiesDropdown) {
    studiesDropdown.parentElement.classList.add("studies-nav");
    const text = studiesDropdown.querySelector(".menu-text");
    if (text) text.classList.add("visually-hidden");
    const firstItem = studiesDropdown.parentElement.querySelector(".dropdown-menu a.dropdown-item[href]");
    if (!firstItem) throw new Error("Studies menu has no first page");
    const studiesHome = document.createElement("a");
    studiesHome.className = "nav-link studies-home-link";
    studiesHome.href = firstItem.href;
    studiesHome.textContent = labels[active].studies;
    studiesHome.classList.toggle("active", path.startsWith("studies/"));
    if (path.startsWith("studies/")) studiesHome.setAttribute("aria-current", "page");
    studiesDropdown.before(studiesHome);
    studiesDropdown.setAttribute("aria-label", { en: "Open Studies menu", fr: "Ouvrir le menu Études", de: "Studien-Menü öffnen" }[active]);
    studiesDropdown.classList.toggle("active", path.startsWith("studies/"));
    enableHoverDropdown(studiesDropdown);
  }

  const languageLinks = { English: "en", Français: "fr", Deutsch: "de" };
  const selector = navbar.querySelector(".navbar-nav.ms-auto");
  selector?.classList.add("language-selector");
  if (selector) selector.hidden = !Object.values(window.localizedPages).some((pages) => pages.includes(path));
  selector?.querySelectorAll("a.nav-link").forEach((link) => {
    const target = languageLinks[link.textContent.trim()];
    if (!target) return;
    link.href = new URL(localizedPath(target, path), root).href;
    link.addEventListener("click", () => window.localStorage.setItem(preferenceKey, target));
    link.setAttribute("hreflang", target);
    link.setAttribute("title", link.textContent.trim());
    link.classList.add("language-link");
    link.querySelector(".menu-text")?.classList.add("visually-hidden");
    if (target === active) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
})();
