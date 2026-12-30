const url = new URL("https://datasets-server.huggingface.co/rows");
url.search = new URLSearchParams({
  dataset: "stanfordnlp/imdb",
  config: "plain_text",
  split: "train",
  offset: 0,
  length: 1
});

const response = await fetch(url);
if (!response.ok) throw new Error(String(response.status));

const { rows } = await response.json();
const { text, label } = rows[0].row;
const sentiments = ["negative", "positive"];
console.log(`Review · ${text.slice(0, 28)}…`);
console.log(`Stored label · ${label} (${sentiments[label]})`);
