// 1. The build stores the JSON inside the page.
// Reading this snapshot needs no network request.
function readSnapshot() {
  const element =
    document.getElementById('snapshot');

  // 2. Parse the text into municipal records.
  // Keep the area codes as strings, including zeros.
  return JSON.parse(element.textContent);
}
