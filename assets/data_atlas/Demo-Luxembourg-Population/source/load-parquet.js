// 1. Read the Parquet file embedded in this page.
// Base64 lets binary data travel inside offline HTML.
async function readSnapshot() {
  const element =
    document.getElementById('snapshot');
  const binary = atob(element.textContent);

  // 2. Restore the original bytes.
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }

  // 3. Hyparquet decodes all 100 rows once.
  // Subsequent filters use the same JavaScript
  // functions as the JSON example.
  return window.readRows({ file: bytes.buffer });
}
