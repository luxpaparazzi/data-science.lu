(() => {
  const topic = JSON.parse(document.getElementById("atlas-topic-data").textContent);
  const container = document.getElementById("atlas-topic-share");
  const imageLinks = { png: document.createElement("a"), svg: document.createElement("a") };
  for (const [format, path] of [["png", topic.png_path], ["svg", topic.share_path]]) {
    const link = imageLinks[format];
    link.hidden = !path;
    if (path) {
      link.href = new URL(`/assets/data_atlas/${path}`, location.origin).href;
      link.download = path.split("/").pop();
    }
  }
  const share = window.initAtlasSharing({
    doc: document,
    container,
    child: { atlasPages: [topic], location: { hash: `#${topic.id}` } },
    reader: new URL("/assets/atlas-reader.html", location.href),
    imageLinks,
    language: "en",
    onOpen() {},
  });
  container.prepend(share.button);
})();
