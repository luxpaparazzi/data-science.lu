// The dashboard and its density panel both need the predictions.
// Start each decode once and give both readers the same pending result.
async function decodeTable(id) {
  const encoded = document.getElementById(id).textContent;
  const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
  return window.readRows({ file: bytes.buffer });
}

const modelTables = Promise.all([decodeTable('places'), decodeTable('backtest')]);

function readResults() {
  return modelTables;
}
