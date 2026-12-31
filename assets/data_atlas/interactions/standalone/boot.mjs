import { startPage } from "./index.mjs";
const unit = new URL(location.href).searchParams.get("unit");
function notify(error) {
  if (parent !== window)
    parent.postMessage({ type: "atlas-unit", unit, error }, location.origin);
}
try {
  await startPage(unit);
  notify();
} catch (e) {
  document.documentElement.dataset.error = e.message;
  document.body.textContent = "Unable to start the application. " + e.message;
  notify(e.message);
  console.error(e);
}
