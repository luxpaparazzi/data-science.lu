// Decode two independent files using the bundled Hyparquet reader.
async function readResults() {
  async function decode(id) {
    const encoded = document.getElementById(id).textContent;
    const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
    return window.readRows({file:bytes.buffer});
  }
  return Promise.all([decode('places'), decode('backtest')]);
}
