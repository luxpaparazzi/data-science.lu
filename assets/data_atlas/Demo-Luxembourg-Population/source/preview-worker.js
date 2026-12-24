// The frame has its own opaque origin. Run each draft in a disposable worker.
window.onmessage = (event) => {
  if (event.source !== parent) return;
  const script = new Blob([event.data.program], { type: 'text/javascript' });
  const url = URL.createObjectURL(script);
  const worker = new Worker(url);
  function finish(result) {
    worker.terminate();
    URL.revokeObjectURL(url);
    parent.postMessage(result, '*');
  }
  worker.onmessage = (message) => finish(message.data);
  worker.onerror = (error) => finish({ error: error.message });
  worker.postMessage(event.data.inputs);
};
