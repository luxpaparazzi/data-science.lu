const initSharing = ({ doc, container, getShare, imageLinks, language, onOpen }) => {
  const labels = {
    en: {
      share: "Share", shareImage: "Share image and link", shareLink: "Share link",
      copy: "Copy link", copied: "Link copied.", png: "Download PNG", svg: "Download SVG",
      preparing: "Preparing image…",
      loadError: "Could not load the image; use the download link and copy the topic link.",
      copyError: "Could not copy the link. Select and copy it below.",
      shareError: "Sharing failed. Copy the link instead.",
      missing: "Could not find this Atlas topic.",
    },
    fr: {
      share: "Partager", shareImage: "Partager l’image et le lien", shareLink: "Partager le lien",
      copy: "Copier le lien", copied: "Lien copié.", png: "Télécharger le PNG", svg: "Télécharger le SVG",
      preparing: "Préparation de l’image…",
      loadError: "Impossible de charger l’image ; utilisez le lien de téléchargement et copiez le lien du sujet.",
      copyError: "Impossible de copier le lien. Sélectionnez-le ci-dessous.",
      shareError: "Échec du partage. Copiez le lien.",
      missing: "Sujet de l’atlas introuvable.",
    },
    de: {
      share: "Teilen", shareImage: "Bild und Link teilen", shareLink: "Link teilen",
      copy: "Link kopieren", copied: "Link kopiert.", png: "PNG herunterladen", svg: "SVG herunterladen",
      preparing: "Bild wird vorbereitet…",
      loadError: "Das Bild konnte nicht geladen werden; nutzen Sie den Download und kopieren Sie den Themenlink.",
      copyError: "Der Link konnte nicht kopiert werden. Markieren und kopieren Sie ihn unten.",
      shareError: "Teilen fehlgeschlagen. Kopieren Sie den Link.",
      missing: "Das Atlas-Thema wurde nicht gefunden.",
    },
  };
  const text = labels[language] || labels.en;
  const button = doc.createElement("button");
  button.id = "atlas-share-toggle";
  button.type = "button";
  button.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"></path></svg>';
  button.setAttribute("aria-label", text.share);
  button.setAttribute("title", text.share);
  button.setAttribute("aria-controls", "atlas-share-panel");
  button.setAttribute("aria-expanded", "false");

  const popup = doc.createElement("div");
  popup.id = "atlas-share-panel";
  popup.className = "atlas-share-popup";
  popup.hidden = true;
  const native = doc.createElement("button");
  native.type = "button";
  native.className = "atlas-share-native";
  const icon = (name) => `<i class="bi bi-${name}" aria-hidden="true"></i>`;
  const copy = doc.createElement("button");
  copy.type = "button";
  copy.innerHTML = `${icon("link-45deg")}${text.copy}`;
  const link = doc.createElement("input");
  link.type = "text";
  link.readOnly = true;
  link.setAttribute("aria-label", text.shareLink);
  const social = doc.createElement("div");
  social.className = "atlas-share-social";
  const links = {};
  const services = {
    LinkedIn: "linkedin", Facebook: "facebook", Reddit: "reddit", X: "twitter-x",
    Bluesky: "bluesky", Pinterest: "pinterest", Mastodon: "mastodon", Threads: "threads",
    WhatsApp: "whatsapp", Telegram: "telegram", Email: "envelope",
  };
  for (const [name, symbol] of Object.entries(services)) {
    const anchor = doc.createElement("a");
    anchor.innerHTML = `${icon(symbol)}${name}`;
    if (name !== "Email") {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    links[name] = anchor;
    social.append(anchor);
  }
  const actions = doc.createElement("div");
  actions.className = "atlas-share-actions";
  actions.append(native, copy);
  if (imageLinks) {
    for (const [format, anchor] of [["png", imageLinks.png], ["svg", imageLinks.svg]]) {
      anchor.classList.add("atlas-share-download");
      anchor.innerHTML = `${icon("download")}${format.toUpperCase()}`;
      anchor.setAttribute("aria-label", text[format]);
      anchor.setAttribute("title", text[format]);
      actions.append(anchor);
    }
  }
  const status = doc.createElement("p");
  status.setAttribute("role", "status");
  popup.append(social, actions, link, status);
  container.append(popup);

  let shareData;
  let revision = 0;
  const close = (restoreFocus = false) => {
    if (popup.hidden) return;
    revision++;
    popup.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus();
  };
  const open = async () => {
    onOpen();
    const request = ++revision;
    popup.hidden = false;
    button.setAttribute("aria-expanded", "true");
    status.textContent = "";
    const page = getShare();
    shareData = undefined;
    native.hidden = true;
    social.hidden = true;
    link.value = "";
    copy.disabled = !page;
    if (!page) {
      status.textContent = text.missing;
      return;
    }
    const url = new URL(page.url);
    link.value = url.href;
    const message = `${page.title}\n${url.href}`;
    const destinations = {
      LinkedIn: ["https://www.linkedin.com/sharing/share-offsite/", { url: url.href }],
      Facebook: ["https://www.facebook.com/sharer/sharer.php", { u: url.href }],
      Reddit: ["https://www.reddit.com/submit", { url: url.href, title: page.title }],
      X: ["https://twitter.com/intent/tweet", { url: url.href, text: page.title }],
      Bluesky: ["https://bsky.app/intent/compose", { text: message }],
      Pinterest: ["https://www.pinterest.com/pin/create/button/", { url: url.href, ...(page.previewImage ? { media: page.previewImage } : {}), description: page.title }],
      Threads: ["https://www.threads.com/intent/post", { text: message }],
      WhatsApp: ["https://wa.me/", { text: message }],
      Telegram: ["https://t.me/share/url", { url: url.href, text: page.title }],
    };
    for (const [name, [base, params]] of Object.entries(destinations)) {
      const destination = new URL(base);
      for (const [key, value] of Object.entries(params)) destination.searchParams.set(key, value);
      links[name].href = destination.href;
    }
    links.Mastodon.href = `https://share.joinmastodon.org/#text=${encodeURIComponent(message)}`;
    links.Email.href = `mailto:?subject=${encodeURIComponent(page.title)}&body=${encodeURIComponent(message)}`;
    social.hidden = false;
    shareData = { title: page.title, text: page.title, url: url.href };
    if (typeof window.navigator.share === "function") {
      native.innerHTML = `${icon("share")}<span>${text.shareLink}</span>`;
      native.title = text.shareLink;
      native.hidden = false;
    }
    if (!page.file) {
      return;
    }
    if (typeof window.navigator.share !== "function" ||
        typeof window.navigator.canShare !== "function" || typeof window.File !== "function") {
      return;
    }
    status.textContent = text.preparing;
    try {
      const response = await window.fetch(page.file.url);
      if (!response.ok) throw new Error(`Image: HTTP ${response.status}`);
      const file = new window.File([await response.blob()], page.file.name, { type: "image/png" });
      if (request !== revision) return;
      const data = { ...shareData, files: [file] };
      if (!window.navigator.canShare(data)) {
        status.textContent = "";
        return;
      }
      shareData = data;
      native.innerHTML = `${icon("share")}<span>${text.shareImage}</span>`;
      native.title = text.shareImage;
      status.textContent = "";
    } catch (error) {
      if (request !== revision) return;
      console.error("Could not prepare the Atlas share image", error);
      status.textContent = text.loadError;
    }
  };
  button.addEventListener("click", () => {
    if (popup.hidden) void open();
    else close(true);
  });
  native.addEventListener("click", async () => {
    try {
      await window.navigator.share(shareData);
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error("Could not share the Atlas topic", error);
      status.textContent = text.shareError;
    }
  });
  copy.addEventListener("click", async () => {
    try {
      await window.navigator.clipboard.writeText(link.value);
      status.textContent = text.copied;
    } catch (error) {
      console.error("Could not copy the Atlas topic link", error);
      link.focus();
      link.select();
      status.textContent = text.copyError;
    }
  });
  doc.addEventListener("pointerdown", (event) => {
    if (!popup.hidden && !popup.contains(event.target) && !button.contains(event.target)) close();
  });
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !popup.hidden) {
      close(true);
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  return { button, close };
};

window.initAtlasSharing = ({ doc, container, child, reader, imageLinks, language, onOpen }) => initSharing({
  doc, container: container || doc.getElementById("crumb").parentElement, imageLinks, language, onOpen,
  getShare: () => {
    const topic = child.atlasPages.find((page) => page.id === child.location.hash.slice(1));
    if (!topic) return undefined;
    return {
      title: topic.name,
      url: `https://www.data-science.lu/share/${encodeURIComponent(topic.id)}.html`,
      previewImage: new URL(`assets/data_atlas/${topic.png_path || "png/data_disciplines.png"}`, "https://www.data-science.lu/").href,
      file: topic.png_path ? {
        url: new URL(`data_atlas/${topic.png_path}`, reader),
        name: topic.png_path.split("/").pop(),
      } : undefined,
    };
  },
});

window.initSiteSharing = ({ doc, container, language }) => initSharing({
  doc, container, language, onOpen() {},
  getShare: () => {
    const canonical = doc.querySelector('link[rel="canonical"]')?.href;
    const url = new URL(canonical || window.location.pathname, "https://www.data-science.lu/");
    url.hash = window.location.hash;
    const image = doc.querySelector('meta[property="og:image"]')?.content;
    const previewImage = image && /\.(png|jpe?g|gif|webp)$/i.test(new URL(image, url).pathname)
      ? new URL(image, url).href : undefined;
    return {
      title: doc.querySelector('meta[property="og:title"]')?.content || doc.title,
      url: url.href,
      previewImage,
    };
  },
});
