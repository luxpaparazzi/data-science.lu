export async function waitForPreview(origin, {
  timeoutMs = 30000, intervalMs = 500, fetchImpl = fetch, log = console.warn,
} = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  let reported = false;
  while (Date.now() < deadline) {
    try {
      for (const path of ["/", "/data-atlas/python-overview/"]) {
        const remaining = Math.max(1, deadline - Date.now());
        const response = await fetchImpl(`${origin}${path}`, {
          cache: "no-store", signal: AbortSignal.timeout(Math.min(2000, remaining)),
        });
        await response.body?.cancel();
        if (response.status !== 200) throw new Error(`${origin}${path} returned HTTP ${response.status}`);
      }
      return;
    } catch (error) {
      lastError = error;
      if (!reported) {
        log(`Waiting for preview at ${origin}: ${error.message}`);
        reported = true;
      }
    }
    const remaining = deadline - Date.now();
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, Math.min(intervalMs, remaining)));
  }
  throw new Error(`Static preview at ${origin} was not ready within ${timeoutMs / 1000}s; check the launcher diagnostics and served routes.`, { cause: lastError });
}

const connectionError = /^(?:net::ERR_(?:CONNECTION_(?:FAILED|CLOSED|RESET|REFUSED|TIMED_OUT)|TIMED_OUT|ADDRESS_UNREACHABLE)|NS_ERROR_(?:NET_RESET|CONNECTION_REFUSED|NET_TIMEOUT))$/;

export function isTransientPreviewFailure({ error, requests, pageErrors, consoleErrors, origin }) {
  const workerStartupAssertion = error?.code === "ERR_ASSERTION" &&
    /Python runtime failed: worker could not start/.test(error.message ?? "");
  if ((error?.code === "ERR_ASSERTION" && !workerStartupAssertion) || pageErrors.length) return false;
  const failed = requests.some((request) =>
    request.url.startsWith(`${origin}/`) && connectionError.test(request.error));
  return failed && consoleErrors.every((message) =>
    /Failed to load resource: (?:net::ERR_(?:CONNECTION_(?:FAILED|CLOSED|RESET|REFUSED|TIMED_OUT)|TIMED_OUT|ADDRESS_UNREACHABLE)|NS_ERROR_(?:NET_RESET|CONNECTION_REFUSED|NET_TIMEOUT))/.test(message));
}

export class TransientPreviewError extends Error {}

export async function retryPreviewConnection(run, log = console.warn) {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof TransientPreviewError)) throw error;
    log(`${error.message}\nRetrying this browser test once after the preview connection failure.`);
    return await run();
  }
}
