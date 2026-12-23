// Download a versioned gzip payload. The host serves .bin as ordinary binary data.
export async function engineURL(update) {
  const vendor = new URL('./vendor/', import.meta.url);
  const manifest = await fetch(new URL('engine.json', vendor), { cache: 'no-cache' });
  if (!manifest.ok) throw Error('Missing engine metadata');
  const spec = await manifest.json();
  if (typeof DecompressionStream !== 'function')
    throw Error('This browser cannot unpack DuckDB. Use the JavaScript dashboard.');
  const url = new URL(spec.path, vendor);
  const size = spec.size;
  let cache, hit;
  try {
    cache = await caches.open('atlas-population-duckdb-v1');
    hit = await cache.match(url);
  } catch {} // Browser storage may be disabled. Normal HTTP caching still applies.
  update({ phase: hit ? 'Reading saved engine' : 'Connecting', done: 0, size });
  const response = hit || (await fetch(url));
  if (!response.ok || !response.body) throw Error('Engine unavailable');
  const reader = response.body.getReader(),
    chunks = [];
  const started = performance.now();
  let done = 0,
    last = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    chunks.push(part.value);
    done += part.value.byteLength;
    const now = performance.now(),
      elapsed = (now - started) / 1000;
    if (now - last > 100 || done === size) {
      const seconds =
        !hit && elapsed >= 0.5 && done < size
          ? Math.ceil((elapsed * (size - done)) / done)
          : null;
      update({
        phase: hit ? 'Reading saved engine' : 'Downloading engine',
        done,
        size,
        seconds,
      });
      last = now;
    }
  }
  if (done !== size) {
    if (hit) await cache.delete(url);
    throw Error('Incomplete file');
  }
  const blob = new Blob(chunks);
  update({ phase: 'Decompressing SQL engine', done, size });
  let wasm;
  try {
    const bytes = await new Response(
      blob.stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer();
    if (bytes.byteLength !== spec.unpacked) throw Error('Unexpected engine size');
    wasm = new Blob([bytes], { type: 'application/wasm' });
  } catch (err) {
    if (hit) await cache.delete(url);
    throw err;
  }
  if (cache && !hit) {
    try {
      await cache.put(url, new Response(blob));
      for (const key of await cache.keys())
        if (key.url.startsWith(vendor.href) && key.url !== url.href)
          await cache.delete(key);
    } catch {} // Storage quota must not prevent a working session.
  }
  return { url: URL.createObjectURL(wasm), saved: !!hit };
}
