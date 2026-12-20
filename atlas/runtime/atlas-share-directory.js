document.querySelectorAll(".share-directory-control").forEach((container, index) => {
  const placeholder = container.querySelector("button");
  placeholder.addEventListener("click", () => {
    const data = JSON.parse(container.querySelector("script").textContent);
    const control = window.initDirectorySharing({
      doc: document, container, getShare: () => data, idSuffix: `-${index}`,
    });
    placeholder.replaceWith(control.button);
    control.button.focus();
    control.button.click();
  }, { once: true });
});
