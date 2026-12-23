// Both files are embedded at publication. No fetch is needed offline.
function readResults() {
  const local = JSON.parse(document.getElementById('places').textContent);
  const predictions = JSON.parse(document.getElementById('backtest').textContent);
  return [local, predictions];
}
