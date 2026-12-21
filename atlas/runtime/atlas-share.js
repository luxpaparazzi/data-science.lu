const pinterestTopics = new Set(/*ATLAS_PINTEREST_TOPICS*/ []);

const initSharing = ({ doc, container, getShare, imageLinks, language, onOpen, idSuffix = "" }) => {
  const labels = {
    en: {
      share: "Share", shareImage: "Share image and link", shareLink: "Share link",
      copy: "Copy link", copied: "Link copied.", png: "Open PNG", svg: "Open SVG",
      preparing: "Preparing image…",
      loadError: "Could not load the image; use the download link and copy the topic link.",
      copyError: "Could not copy the link. Select and copy it below.",
      shareError: "Sharing failed. Copy the link instead.",
      missing: "Could not find this Atlas topic.",
      caption: "Caption", hashtags: "Hashtags", copyCaption: "Copy caption", copyTitle: "Copy title",
      copyPost: "Copy full post", captionCopied: "Caption copied. Paste it into your post.",
      titleCopied: "Title copied. Paste it into your post.", postCopied: "Post copied.",
      textCopyError: "Could not copy. Select and copy the text below.",
      fallback: "Text to copy", preview: "Share image preview",
      previewError: "Could not load the share image preview.",
      mastodonTooLong: "Mastodon post exceeds 500 characters. Shorten the caption or hashtags.",
    },
    fr: {
      share: "Partager", shareImage: "Partager l’image et le lien", shareLink: "Partager le lien",
      copy: "Copier le lien", copied: "Lien copié.", png: "Ouvrir le PNG", svg: "Ouvrir le SVG",
      preparing: "Préparation de l’image…",
      loadError: "Impossible de charger l’image ; utilisez le lien de téléchargement et copiez le lien du sujet.",
      copyError: "Impossible de copier le lien. Sélectionnez-le ci-dessous.",
      shareError: "Échec du partage. Copiez le lien.",
      missing: "Sujet de l’atlas introuvable.",
      caption: "Texte", hashtags: "Hashtags", copyCaption: "Copier le texte", copyTitle: "Copier le titre",
      copyPost: "Copier la publication", captionCopied: "Texte copié. Collez-le dans votre publication.",
      titleCopied: "Titre copié. Collez-le dans votre publication.", postCopied: "Publication copiée.",
      textCopyError: "Copie impossible. Sélectionnez le texte ci-dessous.",
      fallback: "Texte à copier", preview: "Aperçu de l’image à partager",
      previewError: "Impossible de charger l’aperçu de l’image à partager.",
      mastodonTooLong: "La publication Mastodon dépasse 500 caractères. Raccourcissez le texte ou les hashtags.",
    },
    de: {
      share: "Teilen", shareImage: "Bild und Link teilen", shareLink: "Link teilen",
      copy: "Link kopieren", copied: "Link kopiert.", png: "PNG öffnen", svg: "SVG öffnen",
      preparing: "Bild wird vorbereitet…",
      loadError: "Das Bild konnte nicht geladen werden; nutzen Sie den Download und kopieren Sie den Themenlink.",
      copyError: "Der Link konnte nicht kopiert werden. Markieren und kopieren Sie ihn unten.",
      shareError: "Teilen fehlgeschlagen. Kopieren Sie den Link.",
      missing: "Das Atlas-Thema wurde nicht gefunden.",
      caption: "Beitragstext", hashtags: "Hashtags", copyCaption: "Text kopieren", copyTitle: "Titel kopieren",
      copyPost: "Beitrag kopieren", captionCopied: "Text kopiert. Fügen Sie ihn in Ihren Beitrag ein.",
      titleCopied: "Titel kopiert. Fügen Sie ihn in Ihren Beitrag ein.", postCopied: "Beitrag kopiert.",
      textCopyError: "Kopieren fehlgeschlagen. Markieren Sie den Text unten.",
      fallback: "Zu kopierender Text", preview: "Vorschau des Bildes zum Teilen",
      previewError: "Die Bildvorschau konnte nicht geladen werden.",
      mastodonTooLong: "Der Mastodon-Beitrag überschreitet 500 Zeichen. Kürzen Sie Text oder Hashtags.",
    },
  };
  const text = labels[language] || labels.en;
  const button = doc.createElement("button");
  button.id = `atlas-share-toggle${idSuffix}`;
  button.type = "button";
  button.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"></path></svg>';
  button.setAttribute("aria-label", text.share);
  button.setAttribute("title", text.share);
  button.setAttribute("aria-controls", `atlas-share-panel${idSuffix}`);
  button.setAttribute("aria-expanded", "false");

  const popup = doc.createElement("div");
  popup.id = `atlas-share-panel${idSuffix}`;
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
  const editor = doc.createElement("div");
  editor.className = "atlas-share-editor";
  const caption = doc.createElement("textarea");
  caption.rows = 3;
  caption.setAttribute("aria-label", text.caption);
  const hashtags = doc.createElement("input");
  hashtags.type = "text";
  hashtags.setAttribute("aria-label", text.hashtags);
  const captionLabel = doc.createElement("label");
  captionLabel.textContent = text.caption;
  captionLabel.append(caption);
  const hashtagsLabel = doc.createElement("label");
  hashtagsLabel.textContent = text.hashtags;
  hashtagsLabel.append(hashtags);
  editor.append(captionLabel, hashtagsLabel);
  const copyCaption = doc.createElement("button");
  copyCaption.type = "button";
  copyCaption.textContent = text.copyCaption;
  const copyTitle = doc.createElement("button");
  copyTitle.type = "button";
  copyTitle.textContent = text.copyTitle;
  const copyPost = doc.createElement("button");
  copyPost.type = "button";
  copyPost.textContent = text.copyPost;
  const fallback = doc.createElement("textarea");
  fallback.readOnly = true;
  fallback.rows = 3;
  fallback.hidden = true;
  fallback.setAttribute("aria-label", text.fallback);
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
    if (name === "Facebook") social.append(copyCaption);
    if (name === "Reddit") social.append(copyTitle);
  }
  const actions = doc.createElement("div");
  actions.className = "atlas-share-actions";
  actions.append(native, copy, copyPost);
  if (imageLinks) {
    for (const [format, anchor] of [["png", imageLinks.png], ["svg", imageLinks.svg]]) {
      anchor.removeAttribute("download");
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.classList.add("atlas-share-download");
      anchor.innerHTML = `${icon("box-arrow-up-right")}${format.toUpperCase()}`;
      anchor.setAttribute("aria-label", text[format]);
      anchor.setAttribute("title", text[format]);
      actions.append(anchor);
    }
  }
  const status = doc.createElement("p");
  status.setAttribute("role", "status");
  const preview = doc.createElement("figure");
  preview.className = "atlas-share-preview";
  preview.hidden = true;
  const previewLink = doc.createElement("a");
  previewLink.target = "_blank";
  previewLink.rel = "noopener noreferrer";
  const previewImage = doc.createElement("img");
  previewImage.addEventListener("error", () => { status.textContent = text.previewError; });
  previewLink.append(previewImage);
  const previewCaption = doc.createElement("figcaption");
  previewCaption.textContent = text.preview;
  preview.append(previewLink, previewCaption);
  popup.append(social, actions, link, editor, fallback, status, preview);
  container.append(popup);

  let shareData;
  let page;
  let activeButton = button;
  const close = (restoreFocus = false) => {
    if (popup.hidden) return;
    popup.hidden = true;
    activeButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) activeButton.focus();
  };
  const update = () => {
    const url = new URL(page.url);
    link.value = url.href;
    const tagText = [...new Set(hashtags.value.split(/\s+/).map((tag) => tag.replace(/^#+/, "")).filter(Boolean))]
      .map((tag) => `#${tag}`).join(" ");
    const captionText = [caption.value.trim(), tagText].filter(Boolean).join("\n\n");
    const message = [captionText, url.href].filter(Boolean).join("\n\n");
    const destinations = {
      LinkedIn: ["https://www.linkedin.com/feed/", { shareActive: "true", text: message }],
      Facebook: ["https://www.facebook.com/sharer/sharer.php", { u: url.href }],
      Reddit: ["https://www.reddit.com/submit", {
        url: url.href, title: page.title, text: captionText,
      }],
      X: ["https://twitter.com/intent/tweet", { url: url.href, text: captionText }],
      Bluesky: ["https://bsky.app/intent/compose", { text: message }],
      Pinterest: ["https://www.pinterest.com/pin/create/button/", {
        url: url.href, ...((page.pinterestImage || page.previewImage) ? { media: page.pinterestImage || page.previewImage } : {}),
        description: page.atlasTopic ? caption.value.trim() : captionText,
      }],
      Threads: ["https://www.threads.com/intent/post", { text: captionText, url: url.href }],
      WhatsApp: ["https://api.whatsapp.com/send", { text: message }],
      Telegram: ["https://t.me/share/url", { url: url.href, text: captionText }],
    };
    for (const [name, [base, params]] of Object.entries(destinations)) {
      const destination = new URL(base);
      for (const [key, value] of Object.entries(params)) destination.searchParams.set(key, value);
      links[name].href = destination.href;
    }
    if ([...message].length > 500) {
      links.Mastodon.removeAttribute("href");
      links.Mastodon.setAttribute("aria-disabled", "true");
      links.Mastodon.title = text.mastodonTooLong;
      status.textContent = text.mastodonTooLong;
    } else {
      links.Mastodon.href = `https://share.joinmastodon.org/#text=${encodeURIComponent(message)}`;
      links.Mastodon.removeAttribute("aria-disabled");
      links.Mastodon.removeAttribute("title");
      if (status.textContent === text.mastodonTooLong) status.textContent = "";
    }
    links.Email.href = `mailto:?subject=${encodeURIComponent(page.title)}&body=${encodeURIComponent(message)}`;
    shareData = { title: page.title, text: captionText, url: url.href };
    return { captionText, message };
  };
  const open = (source) => {
    activeButton = source;
    onOpen(source);
    popup.hidden = false;
    activeButton.setAttribute("aria-expanded", "true");
    status.textContent = "";
    page = getShare();
    links.Pinterest.hidden = !!page?.atlasTopic && !page.pinterestImage;
    shareData = undefined;
    native.hidden = true;
    social.hidden = true;
    actions.hidden = !page;
    link.hidden = !page;
    editor.hidden = !page;
    fallback.hidden = true;
    preview.hidden = !page?.previewImage;
    previewImage.removeAttribute("src");
    previewLink.removeAttribute("href");
    link.value = "";
    copy.disabled = !page;
    copyCaption.disabled = !page;
    copyTitle.disabled = !page;
    copyPost.disabled = !page;
    if (!page) {
      status.textContent = text.missing;
      return;
    }
    caption.value = page.caption || page.title;
    hashtags.value = (page.hashtags?.length ? page.hashtags : ["DataScienceLU", "TheDataAtlas", "DataAnalytics"])
      .map((tag) => `#${tag.replace(/^#+/, "")}`).join(" ");
    if (page.previewImage) {
      previewLink.href = page.previewSource || page.previewImage;
      previewImage.alt = page.previewAlt || text.preview;
      previewImage.src = previewLink.href;
    }
    update();
    social.hidden = false;
    if (typeof window.navigator.share === "function") {
      native.innerHTML = `${icon("share")}<span>${text.shareLink}</span>`;
      native.title = text.shareLink;
      native.hidden = false;
    }
  };
  caption.addEventListener("input", update);
  hashtags.addEventListener("input", update);
  const addTrigger = (trigger) => {
    trigger.setAttribute("aria-controls", popup.id);
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", () => {
      if (!popup.hidden && activeButton === trigger) close(true);
      else {
        close();
        open(trigger);
      }
    });
  };
  addTrigger(button);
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
  const copyText = async (value, success) => {
    try {
      await window.navigator.clipboard.writeText(value);
      fallback.hidden = true;
      status.textContent = success;
    } catch (error) {
      console.error("Could not copy the Atlas share text", error);
      fallback.value = value;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      status.textContent = text.textCopyError;
    }
  };
  copyCaption.addEventListener("click", () => copyText(update().captionText, text.captionCopied));
  copyTitle.addEventListener("click", () => copyText(page.title, text.titleCopied));
  copyPost.addEventListener("click", () => copyText(update().message, text.postCopied));
  doc.addEventListener("pointerdown", (event) => {
    if (!popup.hidden && !popup.contains(event.target) && !activeButton.contains(event.target)) close();
  });
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !popup.hidden) {
      close(true);
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  return { button, close, addTrigger };
};

window.initDirectorySharing = ({ doc, container, getShare, idSuffix }) =>
  initSharing({ doc, container, getShare, idSuffix, language: "en", onOpen() {} });

window.initAtlasSharing = ({ doc, container, child, reader, imageLinks, language, onOpen, getTopic, idSuffix }) => initSharing({
  doc, container: container || doc.getElementById("crumb").parentElement, imageLinks, language, onOpen, idSuffix,
  getShare: () => {
    const topic = getTopic ? getTopic() : child.atlasPages.find((page) => page.id === child.location.hash.slice(1));
    if (!/^[a-z0-9_-]+$/.test(topic?.id || "") ||
        topic?.share?.url_path !== `/data-atlas/${topic?.id}/` || !topic.open_graph?.title ||
        !topic.open_graph.image_path || !topic.share.text || !Array.isArray(topic.share.hashtags)) return undefined;
    const imagePath = `data-atlas/${topic.open_graph.image_path}`;
    return {
      title: topic.open_graph.title,
      url: new URL(topic.share.url_path, "https://www.data-science.lu/").href,
      previewImage: new URL(imagePath, "https://www.data-science.lu/").href,
      previewSource: new URL(`../${imagePath}`, reader).href,
      previewAlt: topic.open_graph.image_alt,
      atlasTopic: true,
      pinterestImage: pinterestTopics.has(topic.id)
        ? new URL(`data-atlas/pinterest/${topic.id}_pinterest.png`, "https://www.data-science.lu/").href
        : undefined,
      caption: topic.share.text,
      hashtags: topic.share.hashtags,
    };
  },
});

window.initSiteSharing = ({ doc, container, language }) => initSharing({
  doc, container, language, onOpen() {},
  getShare: () => {
    const shareUrl = doc.querySelector('meta[name="share:url"]')?.content;
    const canonical = doc.querySelector('link[rel="canonical"]')?.href;
    const url = new URL(shareUrl || canonical || window.location.pathname, "https://www.data-science.lu/");
    if (!shareUrl) url.hash = window.location.hash;
    const image = doc.querySelector('meta[property="og:image"]')?.content;
    const previewImage = image && /\.(png|jpe?g|gif|webp)$/i.test(new URL(image, url).pathname)
      ? new URL(image, url).href : undefined;
    const imageUrl = previewImage && new URL(previewImage);
    const previewSource = imageUrl?.origin === "https://www.data-science.lu"
      ? new URL(imageUrl.pathname + imageUrl.search, window.location.origin).href : previewImage;
    return {
      title: doc.querySelector('meta[property="og:title"]')?.content || doc.title,
      url: url.href,
      previewImage,
      previewSource,
      previewAlt: doc.querySelector('meta[property="og:image:alt"]')?.content,
      caption: doc.querySelector('meta[property="og:description"]')?.content,
      hashtags: doc.querySelector('meta[name="share:hashtags"]')?.content.split(/\s+/).filter(Boolean),
    };
  },
});
