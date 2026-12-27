// Parse each embedded table once. The map reuses the saved predictions.
function readTable(id) {
  return JSON.parse(document.getElementById(id).textContent);
}

const modelTables = [readTable('places'), readTable('backtest')];

function readResults() {
  return modelTables;
}
