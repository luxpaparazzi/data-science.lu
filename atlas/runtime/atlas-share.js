let pinterestScriptRequested = false;

const pinterestConsentAllowed = (doc) => {
  const cookie = (doc.cookie || "").split("; ").find((item) => item.startsWith("cookie_consent_level="));
  if (!cookie) return false;
  try {
    return JSON.parse(decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1))).targeting === true;
  } catch (error) {
    console.error("Could not read Pinterest consent", error);
    return false;
  }
};

const initSharing = ({ doc, container, getShare, imageLinks, language, onOpen, idSuffix = "" }) => {
  const facebookAppId = doc.querySelector('meta[name="share:facebook-app-id"]')?.content.trim() || "";
  const invalidFacebookAppId = !!facebookAppId && !/^\d+$/.test(facebookAppId);
  if (invalidFacebookAppId) console.error("The Facebook App ID must contain only digits.");
  const labels = {
    en: {
      share: "Share", shareImage: "Share image and link", shareLink: "Share link",
      copy: "Copy link", copied: "Link copied.", png: "PNG", svg: "SVG",
      preparing: "Preparing image…",
      loadError: "Could not load the image; use the download link and copy the topic link.",
      copyError: "Could not copy the link. Select and copy it below.",
      shareError: "Sharing failed. Copy the link instead.",
      facebookConfigError: "Facebook sharing is unavailable: the App ID is invalid.",
      missing: "Could not find this Atlas topic.",
      caption: "Caption", hashtags: "Hashtags",
      preview: "Share image preview",
      previewError: "Could not load the share image preview.",
      mastodonTooLong: "Mastodon post exceeds 500 characters. Shorten the caption or hashtags.",
      xTooLong: "X post exceeds 280 characters. Shorten the caption or hashtags.",
      blueskyTooLong: "Bluesky post exceeds 300 characters. Shorten the caption or hashtags.",
      details: "Sharing details", pinterestPreview: "Pinterest image", pinterestSource: "Open Pinterest image",
      pinterestFallback: "Pinterest image (social image fallback)", pinterestMissing: "No Pinterest image is available.",
      shortened: "The Bluesky caption was shortened to retain the complete link.",
      linkTooLong: "The complete link does not fit in a Bluesky post. Copy it instead.",
      topicLink: "Current Atlas topic link",
    },
    fr: {
      share: "Partager", shareImage: "Partager l’image et le lien", shareLink: "Partager le lien",
      copy: "Copier le lien", copied: "Lien copié.", png: "PNG", svg: "SVG",
      preparing: "Préparation de l’image…",
      loadError: "Impossible de charger l’image ; utilisez le lien de téléchargement et copiez le lien du sujet.",
      copyError: "Impossible de copier le lien. Sélectionnez-le ci-dessous.",
      shareError: "Échec du partage. Copiez le lien.",
      facebookConfigError: "Partage Facebook indisponible : l’identifiant d’application est incorrect.",
      missing: "Sujet de l’atlas introuvable.",
      caption: "Texte", hashtags: "Hashtags",
      preview: "Aperçu de l’image à partager",
      previewError: "Impossible de charger l’aperçu de l’image à partager.",
      mastodonTooLong: "La publication Mastodon dépasse 500 caractères. Raccourcissez le texte ou les hashtags.",
      xTooLong: "La publication X dépasse 280 caractères. Raccourcissez le texte ou les hashtags.",
      blueskyTooLong: "La publication Bluesky dépasse 300 caractères. Raccourcissez le texte ou les hashtags.",
      details: "Détails du partage", pinterestPreview: "Image Pinterest", pinterestSource: "Ouvrir l’image Pinterest",
      pinterestFallback: "Image Pinterest (image sociale par défaut)", pinterestMissing: "Aucune image Pinterest disponible.",
      shortened: "Le texte Bluesky a été raccourci pour conserver le lien complet.",
      linkTooLong: "Le lien complet ne tient pas dans une publication Bluesky. Copiez-le.",
      topicLink: "Lien du sujet actuel de l’Atlas",
    },
    de: {
      share: "Teilen", shareImage: "Bild und Link teilen", shareLink: "Link teilen",
      copy: "Link kopieren", copied: "Link kopiert.", png: "PNG", svg: "SVG",
      preparing: "Bild wird vorbereitet…",
      loadError: "Das Bild konnte nicht geladen werden; nutzen Sie den Download und kopieren Sie den Themenlink.",
      copyError: "Der Link konnte nicht kopiert werden. Markieren und kopieren Sie ihn unten.",
      shareError: "Teilen fehlgeschlagen. Kopieren Sie den Link.",
      facebookConfigError: "Facebook-Teilen nicht verfügbar: Die App-ID ist ungültig.",
      missing: "Das Atlas-Thema wurde nicht gefunden.",
      caption: "Beitragstext", hashtags: "Hashtags",
      preview: "Vorschau des Bildes zum Teilen",
      previewError: "Die Bildvorschau konnte nicht geladen werden.",
      mastodonTooLong: "Der Mastodon-Beitrag überschreitet 500 Zeichen. Kürzen Sie Text oder Hashtags.",
      xTooLong: "Der X-Beitrag überschreitet 280 Zeichen. Kürzen Sie Text oder Hashtags.",
      blueskyTooLong: "Der Bluesky-Beitrag überschreitet 300 Zeichen. Kürzen Sie Text oder Hashtags.",
      details: "Teilen-Details", pinterestPreview: "Pinterest-Bild", pinterestSource: "Pinterest-Bild öffnen",
      pinterestFallback: "Pinterest-Bild (Social-Media-Bild als Ersatz)", pinterestMissing: "Kein Pinterest-Bild verfügbar.",
      shortened: "Der Bluesky-Text wurde gekürzt, damit der vollständige Link erhalten bleibt.",
      linkTooLong: "Der vollständige Link passt nicht in einen Bluesky-Beitrag. Kopieren Sie ihn.",
      topicLink: "Link zum aktuellen Atlas-Thema",
    },
  };
  const text = labels[language?.toLowerCase().split("-")[0]] || labels.en;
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
  const linkLabel = doc.createElement("label");
  linkLabel.textContent = text.shareLink;
  linkLabel.append(link);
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
    if (name === "Pinterest") anchor.setAttribute("data-pin-do", "none");
    if (name !== "Email") {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    links[name] = anchor;
    social.append(anchor);
  }
  social.append(copy);
  const actions = doc.createElement("div");
  actions.className = "atlas-share-actions";
  actions.append(native);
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
  const details = container.querySelector?.("[data-atlas-share-details]") || doc.createElement("details");
  details.className = "atlas-share-details";
  const detailsSummary = details.querySelector?.(":scope > summary") || doc.createElement("summary");
  detailsSummary.textContent = text.details;
  const pinSourceLink = details.querySelector?.("[data-atlas-pinterest-source]") || doc.createElement("a");
  pinSourceLink.textContent = text.pinterestSource;
  pinSourceLink.setAttribute("data-atlas-pinterest-source", "");
  pinSourceLink.setAttribute("data-no-prefetch", "");
  pinSourceLink.hidden = true;
  const pinPreview = doc.createElement("figure");
  pinPreview.className = "atlas-share-preview";
  const pinLink = doc.createElement("a");
  pinLink.target = "_blank";
  pinLink.rel = "noopener noreferrer";
  const pinImage = doc.createElement("img");
  pinImage.addEventListener("error", () => { status.textContent = text.previewError; });
  pinLink.append(pinImage);
  const pinCaption = doc.createElement("figcaption");
  pinPreview.append(pinLink, pinCaption);
  const pinMissing = doc.createElement("p");
  pinMissing.textContent = text.pinterestMissing;
  const captionLabel = doc.createElement("label");
  captionLabel.textContent = text.caption;
  const caption = doc.createElement("textarea");
  caption.rows = 3;
  captionLabel.append(caption);
  const tagsLabel = doc.createElement("label");
  tagsLabel.textContent = text.hashtags;
  const tags = doc.createElement("input");
  tagsLabel.append(tags);
  details.append(detailsSummary, captionLabel, tagsLabel, linkLabel, preview, pinSourceLink, pinPreview, pinMissing);
  popup.append(social, actions, status, details);
  container.append(popup);

  let shareData;
  let page;
  let activeButton = button;
  let captionEdited = false;
  let tagsEdited = false;
  const parseTags = (value) => {
    const seen = new Set();
    return value.split(/\s+/).map((tag) => tag.replace(/^#+/, "")).filter((tag) => {
      const key = tag.toLocaleLowerCase();
      if (!tag || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  const graphemes = (value) => typeof Intl.Segmenter === "function"
    ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)].map((item) => item.segment)
    : Array.from(value);
  const byteLength = (value) => new TextEncoder().encode(value).length;
  const blueskyPost = (caption, url) => {
    const fits = (value) => graphemes(value).length <= 300 && byteLength(value) <= 3000;
    const full = [caption, url].filter(Boolean).join("\n\n");
    if (fits(full)) return { text: full, shortened: false, unavailable: false };
    if (!fits(url)) return { text: full, shortened: false, unavailable: true, reason: "link" };
    const segments = [];
    let position = 0;
    for (const match of caption.matchAll(/(^|\s)#[^\s]+/gu)) {
      segments.push({ tag: false, text: caption.slice(position, match.index) });
      segments.push({ tag: true, text: match[0].trimStart() });
      position = match.index + match[0].length;
    }
    segments.push({ tag: false, text: caption.slice(position) });
    const shorten = (limit) => {
      let result = "";
      for (const segment of segments) {
        if (segment.tag) {
          if (result && !/\s$/u.test(result)) result += " ";
          result += segment.text;
        } else {
          const parts = graphemes(segment.text);
          result += parts.slice(0, limit).join("");
          limit = Math.max(0, limit - parts.length);
        }
      }
      return result.trimEnd();
    };
    const candidate = (limit) => {
      const shortened = shorten(limit);
      return shortened ? `${shortened} …\n\n${url}` : url;
    };
    if (!fits(candidate(0))) return { text: full, shortened: false, unavailable: true, reason: "caption" };
    let low = 0, high = Math.min(graphemes(caption).length, 300);
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (fits(candidate(middle))) low = middle;
      else high = middle - 1;
    }
    return { text: candidate(low), shortened: true, unavailable: false };
  };
  const updatePlatforms = () => {
    const url = page.url;
    link.value = url;
    const tagList = parseTags(tags.value);
    const compose = (value, hashtags) => [
      value.split(url).join("").trim(),
      hashtags.map((tag) => `#${tag}`).join(" "),
    ].filter(Boolean).join("\n\n");
    const message = compose(caption.value, tagList);
    const linkedin = page.platforms?.linkedin;
    const linkedinCaption = captionEdited ? caption.value : linkedin?.caption ?? caption.value;
    const linkedinTags = tagsEdited || !Array.isArray(linkedin?.hashtags)
      ? tagList : parseTags(linkedin.hashtags.join(" "));
    const linkedinMessage = compose(linkedinCaption, linkedinTags);
    const withUrl = (value) => [value, url].filter(Boolean).join("\n\n");
    const bluesky = blueskyPost(message, url);
    const pinMedia = page.pinterestImage || (!page.atlasTopic ? page.previewImage : "") || "";
    const preferredThreadTag = page.threadsTag || page.platforms?.threads?.tag || "";
    const threadTag = tagList.find((tag) => tag.toLocaleLowerCase() === preferredThreadTag.replace(/^#+/, "").toLocaleLowerCase()) || tagList[0];
    const destinations = {
      LinkedIn: ["https://www.linkedin.com/shareArticle", {
        mini: "true", source: "Data-Science.lu", text: linkedinMessage, url,
      }],
      Facebook: facebookAppId
        ? ["https://www.facebook.com/dialog/feed", {
          app_id: facebookAppId, display: "page", link: url, hashtag: "#DataScienceLU",
          redirect_uri: "https://www.data-science.lu/",
        }]
        : ["https://www.facebook.com/sharer/sharer.php", { u: url, hashtag: message }],
      Reddit: ["https://www.reddit.com/submit", { type: "LINK", url, title: page.platforms?.reddit?.title || page.title }],
      X: ["https://x.com/intent/tweet", { url, text: message }],
      Bluesky: ["https://bsky.app/intent/compose", { text: bluesky.text }],
      Pinterest: ["https://www.pinterest.com/pin/create/button/", {
        url, media: pinMedia, title: page.pinterestTitle || page.platforms?.pinterest?.title || page.title, description: caption.value,
      }],
      Threads: ["https://www.threads.com/intent/post", { text: message, url, tag: threadTag }],
      WhatsApp: ["https://api.whatsapp.com/send", { text: withUrl(message) }],
      Telegram: ["https://t.me/share/url", { url, text: message }],
    };
    for (const [name, [base, params]] of Object.entries(destinations)) {
      const destination = new URL(base);
      for (const [key, value] of Object.entries(params)) if (value) destination.searchParams.set(key, value);
      links[name].href = destination.href;
    }
    const mastodon = withUrl(message);
    links.Mastodon.href = `https://share.joinmastodon.org/#text=${encodeURIComponent(mastodon)}`;
    const emailEncode = (value) => encodeURIComponent(value.replace(/\r\n|\r|\n/g, "\r\n"));
    links.Email.href = `mailto:?subject=${emailEncode(page.platforms?.email?.subject || page.title)}&body=${emailEncode(withUrl(message))}`;
    shareData = { title: page.platforms?.native?.title || page.title, text: message, url };
    for (const image of [previewImage, pinImage]) {
      if (pinMedia) {
        image.setAttribute("data-pin-description", caption.value);
        image.setAttribute("data-pin-media", pinMedia);
        image.setAttribute("data-pin-url", url);
      } else {
        for (const attribute of ["data-pin-description", "data-pin-media", "data-pin-url"]) image.removeAttribute(attribute);
      }
    }
    pinPreview.hidden = !pinMedia;
    pinMissing.hidden = !!pinMedia;
    if (pinMedia) {
      const source = pinMedia === page.pinterestImage
        ? page.pinterestSource || pinMedia
        : pinMedia === page.previewImage ? page.previewSource || pinMedia : pinMedia;
      pinLink.href = source;
      pinSourceLink.hidden = !page.atlasTopic || !page.pinterestImage;
      if (!pinSourceLink.hidden) pinSourceLink.href = source;
      if (details.open) pinImage.src = source;
      pinImage.alt = page.pinterestAlt || page.previewAlt || text.pinterestPreview;
      pinCaption.textContent = !page.pinterestImage && pinMedia === page.previewImage
        ? text.pinterestFallback : text.pinterestPreview;
    } else {
      pinImage.removeAttribute("src");
      pinLink.removeAttribute("href");
      pinSourceLink.hidden = true;
      pinSourceLink.removeAttribute("href");
    }
    const xLength = window.parseShareTweet(withUrl(message)).weightedLength;
    const mastodonLength = [...mastodon].length;
    const warnings = [];
    if (invalidFacebookAppId) {
      links.Facebook.removeAttribute("href");
      links.Facebook.setAttribute("aria-disabled", "true");
      links.Facebook.title = text.facebookConfigError;
      warnings.push(text.facebookConfigError);
    }
    for (const [name, tooLong, warning] of [
      ["X", xLength > 280, text.xTooLong],
      ["Bluesky", bluesky.unavailable, bluesky.reason === "link" ? text.linkTooLong : text.blueskyTooLong],
      ["Mastodon", mastodonLength > 500, text.mastodonTooLong],
    ]) {
      if (tooLong) {
        links[name].removeAttribute("href");
        links[name].setAttribute("aria-disabled", "true");
        links[name].title = warning;
        warnings.push(warning);
      } else {
        links[name].removeAttribute("aria-disabled");
        links[name].removeAttribute("title");
      }
    }
    if (bluesky.shortened) warnings.push(text.shortened);
    status.textContent = warnings.join(" ");
  };
  caption.addEventListener("input", () => { captionEdited = true; updatePlatforms(); });
  tags.addEventListener("input", () => { tagsEdited = true; updatePlatforms(); });
  details.addEventListener("toggle", () => {
    if (details.open && page && !popup.hidden) updatePlatforms();
  });
  const close = (restoreFocus = false) => {
    if (popup.hidden) return;
    popup.hidden = true;
    activeButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) activeButton.focus();
  };
  const refresh = () => {
    const current = getShare();
    if (current?.atlasTopic && current.pinterestImage) {
      pinSourceLink.href = current.pinterestSource || current.pinterestImage;
      pinSourceLink.hidden = false;
    } else {
      pinSourceLink.hidden = true;
      pinSourceLink.removeAttribute("href");
    }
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
    preview.hidden = !page?.previewImage;
    details.open = false;
    details.hidden = !page;
    pinPreview.hidden = !page?.pinterestImage;
    pinImage.removeAttribute("src");
    pinLink.removeAttribute("href");
    previewImage.removeAttribute("src");
    previewLink.removeAttribute("href");
    link.value = "";
    copy.disabled = !page;
    if (!page) {
      status.textContent = text.missing;
      return;
    }
    linkLabel.firstChild && (linkLabel.firstChild.textContent = page.atlasTopic ? text.topicLink : text.shareLink);
    caption.value = page.caption ?? page.title;
    tags.value = (page.hashtags || []).map((tag) => `#${tag.replace(/^#+/, "")}`).join(" ");
    captionEdited = false;
    tagsEdited = false;
    if (page.previewImage) {
      previewLink.href = page.previewSource || page.previewImage;
      previewImage.alt = page.previewAlt || text.preview;
      previewImage.src = previewLink.href;
    }
    updatePlatforms();
    if (!links.Pinterest.hidden && (page.pinterestImage || page.previewImage) && pinterestConsentAllowed(doc) &&
        !pinterestScriptRequested && typeof window.PinUtils?.pinOne !== "function") {
      pinterestScriptRequested = true;
      const script = doc.createElement("script");
      script.async = true;
      script.src = "https://assets.pinterest.com/js/pinit.js";
      script.addEventListener("error", (error) => {
        pinterestScriptRequested = false;
        script.remove();
        console.error("Could not load Pinterest's Save script; using the sharing link", error);
      });
      doc.body.append(script);
    }
    social.hidden = false;
    if (typeof window.navigator.share === "function") {
      native.innerHTML = `${icon("share")}<span>${text.shareLink}</span>`;
      native.title = text.shareLink;
      native.hidden = false;
    }
  };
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
  links.Pinterest.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !pinterestConsentAllowed(doc) ||
        typeof window.PinUtils?.pinOne !== "function" || !(page.pinterestImage || (!page.atlasTopic && page.previewImage))) return;
    try {
      window.PinUtils.pinOne({
        url: page.url, media: page.pinterestImage || page.previewImage, description: caption.value, v: event,
      });
      event.preventDefault();
    } catch (error) {
      console.error("Could not open Pinterest's Save dialog; using the sharing link", error);
    }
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
      details.open = true;
      link.focus();
      link.select();
      status.textContent = text.copyError;
    }
  });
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
  refresh();
  return { button, close, addTrigger, open, refresh };
};

window.initDirectorySharing = ({ doc, container, getShare, idSuffix }) =>
  initSharing({ doc, container, getShare, idSuffix, language: "en", onOpen() {} });

window.initAtlasSharing = ({ doc, container, child, reader, imageLinks, language, onOpen, getTopic, idSuffix }) => initSharing({
  doc, container: container || doc.getElementById("crumb").parentElement, imageLinks, language, onOpen, idSuffix,
  getShare: () => {
    const topic = getTopic ? getTopic() : child.atlasPages.find((page) => page.id === child.location.hash.slice(1));
    if (!/^[a-z0-9_-]+$/.test(topic?.id || "") ||
        topic?.share?.url_path !== `/data-atlas/${topic?.id}/` || !topic.open_graph?.title ||
        !topic.open_graph.image_path || !topic.share.url || !topic.share.platforms) return undefined;
    const imagePath = `data-atlas/${topic.open_graph.image_path}`;
    const url = new URL(topic.share.url);
    if (window.location?.pathname === url.pathname) {
      url.search = window.location.search;
      url.hash = window.location.hash;
    }
    return {
      title: topic.open_graph.title,
      url: url.href,
      previewImage: new URL(imagePath, "https://www.data-science.lu/").href,
      previewSource: new URL(`../${imagePath}`, reader).href,
      previewAlt: topic.open_graph.image_alt,
      atlasTopic: true,
      caption: topic.share.text,
      hashtags: topic.share.preferred_hashtags,
      pinterestTitle: topic.pinterest?.title,
      pinterestDescription: topic.pinterest?.description,
      pinterestImage: topic.pinterest?.image_url,
      pinterestSource: topic.pinterest?.image_url && new URL(new URL(topic.pinterest.image_url).pathname, reader).href,
      pinterestAlt: topic.pinterest?.image_alt,
      debug: { seo: topic.seo, open_graph: topic.open_graph, twitter: topic.twitter, pinterest: topic.pinterest, share: topic.share },
      platforms: topic.share.platforms,
    };
  },
});

window.initSiteSharing = ({ doc, container, language, getOverrides }) => initSharing({
  doc, container, language, onOpen() {},
  getShare: () => {
    const shareUrl = doc.querySelector('meta[name="share:url"]')?.content;
    const canonical = doc.querySelector('link[rel="canonical"]')?.href;
    const url = new URL(shareUrl || canonical || window.location.pathname, "https://www.data-science.lu/");
    if (!shareUrl) {
      url.search = window.location.search || "";
      url.hash = window.location.hash;
    }
    const image = doc.querySelector('meta[property="og:image"]')?.content;
    const previewImage = image && /\.(png|jpe?g|gif|webp)$/i.test(new URL(image, url).pathname)
      ? new URL(image, url).href : undefined;
    const imageUrl = previewImage && new URL(previewImage);
    const previewSource = imageUrl?.origin === "https://www.data-science.lu"
      ? new URL(imageUrl.pathname + imageUrl.search, window.location.origin).href : previewImage;
    const pinterestImage = doc.querySelector('meta[name="share:pinterest-image"]')?.content;
    const pinterestUrl = pinterestImage && new URL(pinterestImage, url);
    return {
      title: doc.querySelector('meta[property="og:title"]')?.content || doc.title,
      url: url.href,
      previewImage,
      previewSource,
      previewAlt: doc.querySelector('meta[property="og:image:alt"]')?.content,
      caption: doc.querySelector('meta[name="share:caption"]')?.content ||
        doc.querySelector('meta[property="og:description"]')?.content,
      threadsTag: doc.querySelector('meta[name="share:threads-tag"]')?.content,
      hashtags: doc.querySelector('meta[name="share:hashtags"]')?.content.split(/\s+/).filter(Boolean),
      platforms: JSON.parse(doc.querySelector('meta[name="share:platforms"]')?.content || "null") || undefined,
      pinterestTitle: doc.querySelector('meta[name="share:pinterest-title"]')?.content,
      pinterestDescription: doc.querySelector('meta[name="share:pinterest-description"]')?.content,
      pinterestImage,
      pinterestSource: pinterestUrl?.origin === "https://www.data-science.lu"
        ? new URL(pinterestUrl.pathname + pinterestUrl.search, window.location.origin).href : pinterestImage,
      pinterestAlt: doc.querySelector('meta[name="share:pinterest-alt"]')?.content,
      ...getOverrides?.(),
    };
  },
});
