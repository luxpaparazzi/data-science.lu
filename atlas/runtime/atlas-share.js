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
  const labels = {
    en: {
      share: "Share", shareImage: "Share image and link", shareLink: "Share link",
      copy: "Copy link", copied: "Link copied.", png: "Open PNG", svg: "Open SVG",
      preparing: "Preparing image…",
      loadError: "Could not load the image; use the download link and copy the topic link.",
      copyError: "Could not copy the link. Select and copy it below.",
      shareError: "Sharing failed. Copy the link instead.",
      missing: "Could not find this Atlas topic.",
      caption: "Caption", hashtags: "Hashtags",
      copyPost: "Copy full post", postCopied: "Post copied.",
      textCopyError: "Could not copy. Select and copy the text below.",
      fallback: "Text to copy", preview: "Share image preview",
      previewError: "Could not load the share image preview.",
      mastodonTooLong: "Mastodon post exceeds 500 characters. Shorten the caption or hashtags.",
      xTooLong: "X post exceeds 280 characters. Shorten the caption or hashtags.",
      blueskyTooLong: "Bluesky post exceeds 300 characters. Shorten the caption or hashtags.",
      details: "Sharing details", pinterestPreview: "Pinterest image",
      pinterestFallback: "Pinterest image (social image fallback)", pinterestMissing: "No Pinterest image is available.",
      variants: "Platform-specific variants", title: "Title", description: "Description",
      media: "Image URL", subject: "Subject", body: "Body", tag: "Tag", postText: "Text",
      copyTitle: "Copy title", copyDescription: "Copy description", copyAlt: "Copy alt text", textCopied: "Text copied.",
      platform: "Platform", prepared: "Prepared post", suggestedTopic: "Suggested Threads topic",
      shortened: "The Bluesky caption was shortened to retain the complete link.",
      linkTooLong: "The complete link does not fit in a Bluesky post. Copy it instead.",
      copyAtlas: "Copy entire Data Atlas link", topicLink: "Current Atlas topic link",
      copyOpen: "Copy text and open", pasteCopied: "Text copied. Paste it into the publication.",
      popupBlocked: "Text copied, but the sharing window was blocked. Open it using the platform link.",
      redditText: "Reddit text post", redditBody: "Copy Reddit body",
      openImage: "Open share image to attach",
      manualHelp: "LinkedIn and Facebook share the link only: use Copy text and open, then paste. Reddit link posts do not include a body; use the text post or copy its title and body. Link previews depend on each platform; attach the image manually if needed. Select the suggested Threads topic if necessary.",
    },
    fr: {
      share: "Partager", shareImage: "Partager l’image et le lien", shareLink: "Partager le lien",
      copy: "Copier le lien", copied: "Lien copié.", png: "Ouvrir le PNG", svg: "Ouvrir le SVG",
      preparing: "Préparation de l’image…",
      loadError: "Impossible de charger l’image ; utilisez le lien de téléchargement et copiez le lien du sujet.",
      copyError: "Impossible de copier le lien. Sélectionnez-le ci-dessous.",
      shareError: "Échec du partage. Copiez le lien.",
      missing: "Sujet de l’atlas introuvable.",
      caption: "Texte", hashtags: "Hashtags",
      copyPost: "Copier la publication", postCopied: "Publication copiée.",
      textCopyError: "Copie impossible. Sélectionnez le texte ci-dessous.",
      fallback: "Texte à copier", preview: "Aperçu de l’image à partager",
      previewError: "Impossible de charger l’aperçu de l’image à partager.",
      mastodonTooLong: "La publication Mastodon dépasse 500 caractères. Raccourcissez le texte ou les hashtags.",
      xTooLong: "La publication X dépasse 280 caractères. Raccourcissez le texte ou les hashtags.",
      blueskyTooLong: "La publication Bluesky dépasse 300 caractères. Raccourcissez le texte ou les hashtags.",
      details: "Détails du partage", pinterestPreview: "Image Pinterest",
      pinterestFallback: "Image Pinterest (image sociale par défaut)", pinterestMissing: "Aucune image Pinterest disponible.",
      variants: "Variantes par plateforme", title: "Titre", description: "Description",
      media: "URL de l’image", subject: "Objet", body: "Corps", tag: "Mot-clé", postText: "Texte",
      copyTitle: "Copier le titre", copyDescription: "Copier la description",
      copyAlt: "Copier le texte alternatif", textCopied: "Texte copié.",
      platform: "Plateforme", prepared: "Publication préparée", suggestedTopic: "Sujet Threads suggéré",
      shortened: "Le texte Bluesky a été raccourci pour conserver le lien complet.",
      linkTooLong: "Le lien complet ne tient pas dans une publication Bluesky. Copiez-le.",
      copyAtlas: "Copier le lien de tout l’Atlas", topicLink: "Lien du sujet actuel de l’Atlas",
      copyOpen: "Copier le texte et ouvrir", pasteCopied: "Texte copié. Collez-le dans la publication.",
      popupBlocked: "Texte copié, mais la fenêtre a été bloquée. Ouvrez-la avec le lien de la plateforme.",
      redditText: "Publication texte Reddit", redditBody: "Copier le corps Reddit",
      openImage: "Ouvrir l’image à joindre",
      manualHelp: "LinkedIn et Facebook partagent uniquement le lien : utilisez Copier le texte et ouvrir, puis collez le texte. Les liens Reddit n’incluent pas de corps ; utilisez une publication texte ou copiez le titre et le corps. Les aperçus dépendent des plateformes ; joignez l’image si nécessaire. Sur Threads, sélectionnez le sujet suggéré si besoin.",
    },
    de: {
      share: "Teilen", shareImage: "Bild und Link teilen", shareLink: "Link teilen",
      copy: "Link kopieren", copied: "Link kopiert.", png: "PNG öffnen", svg: "SVG öffnen",
      preparing: "Bild wird vorbereitet…",
      loadError: "Das Bild konnte nicht geladen werden; nutzen Sie den Download und kopieren Sie den Themenlink.",
      copyError: "Der Link konnte nicht kopiert werden. Markieren und kopieren Sie ihn unten.",
      shareError: "Teilen fehlgeschlagen. Kopieren Sie den Link.",
      missing: "Das Atlas-Thema wurde nicht gefunden.",
      caption: "Beitragstext", hashtags: "Hashtags",
      copyPost: "Beitrag kopieren", postCopied: "Beitrag kopiert.",
      textCopyError: "Kopieren fehlgeschlagen. Markieren Sie den Text unten.",
      fallback: "Zu kopierender Text", preview: "Vorschau des Bildes zum Teilen",
      previewError: "Die Bildvorschau konnte nicht geladen werden.",
      mastodonTooLong: "Der Mastodon-Beitrag überschreitet 500 Zeichen. Kürzen Sie Text oder Hashtags.",
      xTooLong: "Der X-Beitrag überschreitet 280 Zeichen. Kürzen Sie Text oder Hashtags.",
      blueskyTooLong: "Der Bluesky-Beitrag überschreitet 300 Zeichen. Kürzen Sie Text oder Hashtags.",
      details: "Teilen-Details", pinterestPreview: "Pinterest-Bild",
      pinterestFallback: "Pinterest-Bild (Social-Media-Bild als Ersatz)", pinterestMissing: "Kein Pinterest-Bild verfügbar.",
      variants: "Plattformspezifische Varianten", title: "Titel", description: "Beschreibung",
      media: "Bild-URL", subject: "Betreff", body: "Nachricht", tag: "Tag", postText: "Text",
      copyTitle: "Titel kopieren", copyDescription: "Beschreibung kopieren",
      copyAlt: "Alternativtext kopieren", textCopied: "Text kopiert.",
      platform: "Plattform", prepared: "Vorbereiteter Beitrag", suggestedTopic: "Vorgeschlagenes Threads-Thema",
      shortened: "Der Bluesky-Text wurde gekürzt, damit der vollständige Link erhalten bleibt.",
      linkTooLong: "Der vollständige Link passt nicht in einen Bluesky-Beitrag. Kopieren Sie ihn.",
      copyAtlas: "Link zum gesamten Datenatlas kopieren", topicLink: "Link zum aktuellen Atlas-Thema",
      copyOpen: "Text kopieren und öffnen", pasteCopied: "Text kopiert. Fügen Sie ihn in den Beitrag ein.",
      popupBlocked: "Text kopiert, aber das Fenster wurde blockiert. Öffnen Sie es über den Plattform-Link.",
      redditText: "Reddit-Textbeitrag", redditBody: "Reddit-Text kopieren",
      openImage: "Bild zum Anhängen öffnen",
      manualHelp: "LinkedIn und Facebook teilen nur den Link: Nutzen Sie Text kopieren und öffnen und fügen Sie den Text ein. Reddit-Linkbeiträge enthalten keinen Beitragstext; nutzen Sie einen Textbeitrag oder kopieren Sie Titel und Text. Linkvorschauen hängen von der Plattform ab; hängen Sie das Bild bei Bedarf an. Wählen Sie bei Threads gegebenenfalls das vorgeschlagene Thema.",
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
  actions.append(native, copyPost);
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
  const copyOpen = {};
  for (const name of ["LinkedIn", "Facebook"]) {
    const control = doc.createElement("button");
    control.type = "button";
    control.textContent = `${text.copyOpen} ${name}`;
    copyOpen[name] = control;
    actions.append(control);
  }
  const redditText = doc.createElement("a");
  redditText.textContent = text.redditText;
  redditText.className = "atlas-share-download";
  redditText.target = "_blank";
  redditText.rel = "noopener noreferrer";
  const redditTitle = doc.createElement("button");
  redditTitle.type = "button";
  redditTitle.textContent = `${text.copyTitle} (Reddit)`;
  const redditBody = doc.createElement("button");
  redditBody.type = "button";
  redditBody.textContent = text.redditBody;
  const manualHelp = doc.createElement("p");
  manualHelp.textContent = text.manualHelp;
  const openImage = doc.createElement("a");
  openImage.textContent = text.openImage;
  openImage.className = "atlas-share-download";
  openImage.target = "_blank";
  openImage.rel = "noopener noreferrer";
  actions.append(redditText, redditTitle, redditBody, openImage, manualHelp);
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
  const details = doc.createElement("details");
  details.className = "atlas-share-details";
  const detailsSummary = doc.createElement("summary");
  detailsSummary.textContent = text.details;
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
  const editor = doc.createElement("div");
  editor.className = "atlas-share-editor";
  const platformLabel = doc.createElement("label");
  platformLabel.textContent = text.platform;
  const platformSelect = doc.createElement("select");
  platformLabel.append(platformSelect);
  const publicationLabel = doc.createElement("label");
  publicationLabel.textContent = text.prepared;
  const publication = doc.createElement("textarea");
  publication.readOnly = true;
  publication.rows = 4;
  publicationLabel.append(publication);
  const counts = doc.createElement("p");
  counts.setAttribute("aria-live", "polite");
  const suggestedTopic = doc.createElement("p");
  const atlasLink = doc.createElement("button");
  atlasLink.type = "button";
  atlasLink.textContent = text.copyAtlas;
  const variantsHeading = doc.createElement("h3");
  variantsHeading.textContent = text.variants;
  details.append(detailsSummary, linkLabel, atlasLink, preview, pinPreview, pinMissing,
    platformLabel, publicationLabel, counts, suggestedTopic, variantsHeading, editor);
  popup.append(social, actions, fallback, status, details);
  container.append(popup);

  let shareData;
  let page;
  let drafts;
  let activePlatform = "linkedin";
  let activeButton = button;
  const platformNames = {
    linkedin: "LinkedIn", facebook: "Facebook", reddit: "Reddit", x: "X", bluesky: "Bluesky",
    pinterest: "Pinterest", mastodon: "Mastodon", threads: "Threads", whatsapp: "WhatsApp",
    telegram: "Telegram", email: "Email", native: "Native",
  };
  for (const [value, name] of Object.entries(platformNames)) {
    const option = doc.createElement("option");
    option.value = value;
    option.textContent = name;
    platformSelect.append(option);
  }
  platformSelect.addEventListener("change", () => {
    activePlatform = platformSelect.value;
    updatePlatforms();
  });
  const formatTags = (tags = []) => tags.map((tag) => `#${tag.replace(/^#+/, "")}`).join(" ");
  const fieldFor = (name) => ({
    linkedin: "caption", facebook: "caption", reddit: "body", pinterest: "description", email: "body",
  })[name] || "text";
  const compose = (draft, field) => [draft[field], formatTags(draft.hashtags)].filter(Boolean).join("\n\n");
  const fieldLabels = {
    caption: text.caption, hashtags: text.hashtags, title: text.title, description: text.description,
    media: text.media, subject: text.subject, body: text.body, tag: text.tag, text: text.postText,
  };
  const renderEditor = () => {
    editor.replaceChildren();
    for (const [name, title] of Object.entries(platformNames)) {
      const fieldset = doc.createElement("fieldset");
      fieldset.dataset.platform = name;
      const legend = doc.createElement("legend");
      legend.textContent = title;
      fieldset.append(legend);
      for (const [field, value] of Object.entries(drafts[name])) {
        const label = doc.createElement("label");
        label.textContent = fieldLabels[field] || field;
        const multiline = ["caption", "description", "text", "body"].includes(field);
        const input = doc.createElement(multiline ? "textarea" : "input");
        if (multiline) input.rows = 3;
        input.value = Array.isArray(value) ? formatTags(value) : value;
        input.addEventListener("input", () => {
          drafts[name][field] = Array.isArray(value)
            ? input.value.split(/\s+/).filter(Boolean)
            : input.value;
          activePlatform = name;
          updatePlatforms();
        });
        label.append(input);
        fieldset.append(label);
      }
      if (name === "pinterest") {
        const controls = doc.createElement("div");
        controls.className = "atlas-share-actions";
        for (const [label, value] of [
          [text.copyTitle, () => drafts.pinterest.title],
          [text.copyDescription, () => drafts.pinterest.description],
          [text.copyAlt, () => page.pinterestAlt || page.previewAlt || ""],
        ]) {
          const control = doc.createElement("button");
          control.type = "button";
          control.textContent = label;
          control.disabled = !value();
          control.addEventListener("click", () => copyText(value(), text.textCopied));
          controls.append(control);
        }
        fieldset.append(controls);
      }
      editor.append(fieldset);
    }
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
    const draft = drafts[activePlatform];
    platformSelect.value = activePlatform;
    for (const fieldset of editor.children) fieldset.hidden = fieldset.dataset.platform !== activePlatform;
    copyPost.textContent = `${text.copyPost} (${platformNames[activePlatform]})`;
    const withUrl = (value) => [value, url].filter(Boolean).join("\n\n");
    const bluesky = blueskyPost(compose(drafts.bluesky, "text"), url);
    const destinations = {
      LinkedIn: ["https://www.linkedin.com/sharing/share-offsite/", { url }],
      Facebook: ["https://www.facebook.com/sharer/sharer.php", { u: url }],
      Reddit: ["https://www.reddit.com/submit", { type: "LINK", url, title: drafts.reddit.title }],
      X: ["https://x.com/intent/tweet", { url, text: compose(drafts.x, "text") }],
      Bluesky: ["https://bsky.app/intent/compose", { text: bluesky.text }],
      Pinterest: ["https://www.pinterest.com/pin/create/button/", {
        url, media: drafts.pinterest.media, title: drafts.pinterest.title, description: drafts.pinterest.description,
      }],
      Threads: ["https://www.threads.com/intent/post", { text: drafts.threads.text, url, tag: drafts.threads.tag }],
      WhatsApp: ["https://api.whatsapp.com/send", { text: withUrl(drafts.whatsapp.text) }],
      Telegram: ["https://t.me/share/url", { url, text: drafts.telegram.text }],
    };
    for (const [name, [base, params]] of Object.entries(destinations)) {
      const destination = new URL(base);
      for (const [key, value] of Object.entries(params)) if (value) destination.searchParams.set(key, value);
      links[name].href = destination.href;
    }
    const redditPost = new URL("https://www.reddit.com/submit");
    redditPost.searchParams.set("type", "TEXT");
    redditPost.searchParams.set("title", drafts.reddit.title);
    redditPost.searchParams.set("text", withUrl(compose(drafts.reddit, "body")));
    redditText.href = redditPost.href;
    const mastodon = withUrl(compose(drafts.mastodon, "text"));
    links.Mastodon.href = `https://share.joinmastodon.org/#text=${encodeURIComponent(mastodon)}`;
    const emailEncode = (value) => encodeURIComponent(value.replace(/\r\n|\r|\n/g, "\r\n"));
    links.Email.href = `mailto:?subject=${emailEncode(drafts.email.subject)}&body=${emailEncode(withUrl(drafts.email.body))}`;
    shareData = { title: drafts.native.title, text: drafts.native.text, url };
    const pinMedia = drafts.pinterest.media.trim();
    for (const image of [previewImage, pinImage]) {
      if (pinMedia) {
        image.setAttribute("data-pin-description", drafts.pinterest.description);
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
      pinImage.src = source;
      pinImage.alt = page.pinterestAlt || page.previewAlt || text.pinterestPreview;
      pinCaption.textContent = !page.pinterestImage && pinMedia === page.previewImage
        ? text.pinterestFallback : text.pinterestPreview;
    } else {
      pinImage.removeAttribute("src");
      pinLink.removeAttribute("href");
    }
    const xLength = window.parseShareTweet(withUrl(compose(drafts.x, "text"))).weightedLength;
    const blueskyLength = graphemes(bluesky.text).length;
    const mastodonLength = [...mastodon].length;
    const warnings = [];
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
    const captionText = compose(draft, fieldFor(activePlatform));
    const message = ["linkedin", "facebook"].includes(activePlatform) ? captionText
      : activePlatform === "bluesky" ? bluesky.text : withUrl(captionText);
    publication.value = message;
    counts.textContent = ({
      x: `${xLength} / 280`, bluesky: `${blueskyLength} / 300`, mastodon: `${mastodonLength} / 500`,
    })[activePlatform] || "";
    suggestedTopic.textContent = activePlatform === "threads" && drafts.threads.tag
      ? `${text.suggestedTopic}: ${drafts.threads.tag}` : "";
    return { captionText, message, redditBody: withUrl(compose(drafts.reddit, "body")) };
  };
  const close = (restoreFocus = false) => {
    if (popup.hidden) return;
    popup.hidden = true;
    activeButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) activeButton.focus();
  };
  const siteDrafts = (data) => {
    const caption = data.caption || data.title;
    const tags = data.hashtags || [];
    const post = caption;
    return {
      linkedin: { caption, hashtags: tags }, facebook: { caption, hashtags: tags },
      reddit: { title: data.title, body: caption, hashtags: tags }, x: { text: caption, hashtags: tags },
      bluesky: { text: caption, hashtags: tags }, mastodon: { text: caption, hashtags: tags },
      pinterest: { title: data.pinterestTitle || data.title, description: data.pinterestDescription || caption,
        media: data.pinterestImage || data.previewImage || "" },
      threads: { text: post, tag: data.threadsTag || "" }, whatsapp: { text: post }, telegram: { text: post },
      email: { subject: data.title, body: post }, native: { title: data.title, text: post },
    };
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
    details.open = false;
    details.hidden = !page;
    pinPreview.hidden = !page?.pinterestImage;
    pinImage.removeAttribute("src");
    pinLink.removeAttribute("href");
    previewImage.removeAttribute("src");
    previewLink.removeAttribute("href");
    link.value = "";
    copy.disabled = !page;
    copyPost.disabled = !page;
    if (!page) {
      status.textContent = text.missing;
      return;
    }
    atlasLink.hidden = !page.atlasTopic;
    linkLabel.firstChild && (linkLabel.firstChild.textContent = page.atlasTopic ? text.topicLink : text.shareLink);
    const defaults = siteDrafts(page);
    drafts = Object.fromEntries(Object.entries(defaults).map(([name, values]) =>
      [name, { ...values, ...page.platforms?.[name] }]));
    drafts = structuredClone(drafts);
    if (page.pinterestTitle) drafts.pinterest.title = page.pinterestTitle;
    if (page.pinterestDescription) drafts.pinterest.description = page.pinterestDescription;
    if (page.pinterestImage) drafts.pinterest.media = page.pinterestImage;
    activePlatform = "linkedin";
    renderEditor();
    if (page.previewImage) {
      previewLink.href = page.previewSource || page.previewImage;
      openImage.href = previewLink.href;
      previewImage.alt = page.previewAlt || text.preview;
      previewImage.src = previewLink.href;
    } else {
      openImage.removeAttribute("href");
    }
    openImage.hidden = !page.previewImage;
    updatePlatforms();
    if (!links.Pinterest.hidden && drafts.pinterest.media.trim() && pinterestConsentAllowed(doc) &&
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
        typeof window.PinUtils?.pinOne !== "function" || !drafts.pinterest.media.trim()) return;
    try {
      window.PinUtils.pinOne({
        url: page.url, media: drafts.pinterest.media.trim(), description: drafts.pinterest.description, v: event,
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
  const copyText = async (value, success) => {
    try {
      await window.navigator.clipboard.writeText(value);
      fallback.hidden = true;
      status.textContent = success;
      return true;
    } catch (error) {
      console.error("Could not copy the Atlas share text", error);
      fallback.value = value;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      status.textContent = text.textCopyError;
      return false;
    }
  };
  for (const [name, control] of Object.entries(copyOpen)) {
    control.addEventListener("click", async () => {
      const target = window.open("about:blank", "_blank");
      if (target) target.opener = null;
      const copied = await copyText(compose(drafts[name.toLowerCase()], "caption"), text.pasteCopied);
      if (!copied) {
        target?.close();
      } else if (target) {
        target.location.href = links[name].href;
      } else {
        status.textContent = text.popupBlocked;
      }
    });
  }
  redditTitle.addEventListener("click", () => copyText(drafts.reddit.title, text.textCopied));
  redditBody.addEventListener("click", () => copyText(updatePlatforms().redditBody, text.textCopied));
  copyPost.addEventListener("click", () => copyText(updatePlatforms().message, text.postCopied));
  atlasLink.addEventListener("click", () => copyText("https://www.data-science.lu/data-atlas/", text.copied));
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
  return { button, close, addTrigger, open };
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
