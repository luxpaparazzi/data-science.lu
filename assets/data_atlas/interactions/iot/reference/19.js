(() => {
  const root = document.getElementById("ha-meter");
  const choice = root.querySelector("select");
  const panels = root.querySelectorAll("[data-meter-case]");
  function updateMeter() {
    const wasOpen = root.querySelector(
      "[data-meter-case]:not([hidden]) details.fold",
    )?.open;
    for (const panel of panels) {
      panel.hidden = panel.dataset.meterCase !== choice.value;
      if (!panel.hidden) {
        const example = panel.querySelector("details.fold");
        if (example) example.open = !!wasOpen;
        root.querySelector(".ha-status").textContent =
          panel.querySelector(".ha-total").textContent;
      }
    }
  }
  choice.addEventListener("change", updateMeter);
  root.querySelector("#ha-meter-reset").addEventListener("click", () => {
    choice.value = "complete";
    root.querySelectorAll("details").forEach((item) => (item.open = false));
    updateMeter();
  });
})();
