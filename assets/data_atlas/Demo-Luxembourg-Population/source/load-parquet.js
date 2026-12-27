// The page stores the Parquet bytes as Base64 text for offline use.
async function readSnapshot() {
  const snapshot = document.getElementById('snapshot');
  const binary = atob(snapshot.textContent);
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));

  // Hyparquet decodes all 100 records once. Filters reuse those records.
  return window.readRows({ file: bytes.buffer });
}
