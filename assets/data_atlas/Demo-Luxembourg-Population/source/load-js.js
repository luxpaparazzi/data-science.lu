// The page embeds the records as JSON, so the report also works offline.
function readSnapshot() {
  const snapshot = document.getElementById('snapshot');
  return JSON.parse(snapshot.textContent);
}
