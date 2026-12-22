document.querySelectorAll(".share-directory-control").forEach(
  (container, index) => {
    const placeholder = container.querySelector("button");
    placeholder.addEventListener("click", () => {
      const data = JSON.parse(container.querySelector("script").textContent);
      const control = window.initDirectorySharing({
        doc: document,
        container,
        getShare: () => data,
        idSuffix: `-${index}`,
      });
      placeholder.replaceWith(control.button);
      control.button.focus();
      control.button.click();
    }, { once: true });
  },
);

const cards = [...document.querySelectorAll(".share-directory-card")];
const kind = document.getElementById("share-filter-kind");
const language = document.getElementById("share-filter-language");
const category = document.getElementById("share-filter-category");
const hashtag = document.getElementById("share-filter-hashtag");
const count = document.getElementById("share-filter-count");
const filters = [kind, language, category, hashtag];
const keys = ["type", "language", "category", "hashtag"];
for (const type of ["social", "download", "pinterest"]) {
  const control = document.getElementById(`share-image-${type}`);
  const figures = document.querySelectorAll(`[data-share-image="${type}"]`);
  const update = () => figures.forEach((figure) => { figure.hidden = !control.checked; });
  control.addEventListener("change", update);
  update();
}
for (
  const [select, values] of [
    [category, cards.map((card) => card.dataset.category)],
    [
      hashtag,
      cards.flatMap((card) =>
        [...card.querySelectorAll("[data-share-hashtag]")].map((tag) =>
          tag.dataset.shareHashtag
        )
      ),
    ],
  ]
) {
  for (const value of [...new Set(values)].sort((a, b) => a.localeCompare(b))) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = select === hashtag ? `#${value}` : value;
    select.append(option);
  }
}
const apply = () => {
  let visible = 0;
  for (const card of cards) {
    const tags = [...card.querySelectorAll("[data-share-hashtag]")].map((tag) =>
      tag.dataset.shareHashtag
    );
    card.hidden = Boolean(
      (kind.value && card.dataset.kind !== kind.value) ||
        (language.value && card.dataset.language !== language.value) ||
        (category.value && card.dataset.category !== category.value) ||
        (hashtag.value && !tags.includes(hashtag.value)),
    );
    if (!card.hidden) visible++;
  }
  for (const list of document.querySelectorAll(".share-directory-list")) {
    list.hidden = ![...list.children].some((card) => !card.hidden);
    list.previousElementSibling.hidden = list.hidden;
  }
  count.textContent = `${visible} of ${cards.length} pages`;
};
const readFilters = () => {
  const params = new URLSearchParams(location.hash.slice(1));
  filters.forEach((filter, index) => {
    const value = params.get(keys[index]) || "";
    filter.value = [...filter.options].some((option) => option.value === value)
      ? value
      : "";
  });
  apply();
};
const saveFilters = () => {
  const params = new URLSearchParams();
  filters.forEach((filter, index) => {
    if (filter.value) params.set(keys[index], filter.value);
  });
  const hash = params.toString();
  history.pushState(
    null,
    "",
    location.pathname + location.search + (hash ? `#${hash}` : ""),
  );
  apply();
};
filters.forEach((filter) => filter.addEventListener("change", saveFilters));
document.getElementById("share-filter-clear").addEventListener("click", () => {
  filters.forEach((filter) => {
    filter.value = "";
  });
  saveFilters();
});
document.querySelectorAll("[data-share-hashtag]").forEach((button) =>
  button.addEventListener("click", () => {
    hashtag.value = button.dataset.shareHashtag;
    saveFilters();
    hashtag.focus();
  })
);
window.addEventListener("popstate", readFilters);
window.addEventListener("hashchange", readFilters);
readFilters();
