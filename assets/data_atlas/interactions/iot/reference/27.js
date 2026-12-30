// Shared split control for a pair of existing panes. Never clone or reload a frame.
(() => {
  const installed = new WeakSet();
  function attach(body, left, right, host) {
    if (!body || installed.has(body) || !left || !right) return;
    installed.add(body);
    const root = body.getRootNode();
    if (!root.querySelector("link[data-split-css]")) {
      const sheet = document.createElement("link");
      sheet.dataset.splitCss = "";
      sheet.rel = "stylesheet";
      sheet.href = "../split-view.css";
      (root.head || root).append(sheet);
    }
    const shell = host || document.createElement("div");
    if (!host) {
      body.before(shell);
      shell.append(body);
    }
    shell.classList.add("atlasSplit");
    body.classList.add("splitBody");
    const bar = document.createElement("div");
    bar.className = "splitControls";
    const grip = document.createElement("div");
    grip.className = "splitGrip";
    grip.tabIndex = 0;
    grip.setAttribute("role", "separator");
    grip.setAttribute("aria-label", "Resize code and results");
    grip.setAttribute("aria-valuemin", "12");
    grip.setAttribute("aria-valuemax", "88");
    right.before(grip);
    left.classList.add("paneSide", "paneCode");
    right.classList.add("paneSide", "paneOutput");
    shell.prepend(bar);
    let ratio = 50,
      drag = false,
      vertical = false;
    function resize(value) {
      ratio = Math.min(88, Math.max(12, Math.round(value)));
      body.style.setProperty("--share", ratio + "fr");
      body.style.setProperty("--rest", 100 - ratio + "fr");
      grip.setAttribute("aria-valuenow", ratio);
      grip.setAttribute("aria-valuetext", ratio + "% code");
    }
    resize(50);
    new ResizeObserver(() => {
      vertical = shell.clientWidth < 700;
      shell.toggleAttribute("data-vertical", vertical);
      grip.setAttribute(
        "aria-orientation",
        vertical ? "horizontal" : "vertical",
      );
    }).observe(shell);
    grip.onpointerdown = (e) => {
      if (e.button !== 0) return;
      drag = true;
      grip.setPointerCapture(e.pointerId);
      grip.focus({ preventScroll: true });
    };
    grip.onpointermove = (e) => {
      if (!drag) return;
      const b = body.getBoundingClientRect();
      resize(
        100 *
          (vertical
            ? (e.clientY - b.top) / b.height
            : (e.clientX - b.left) / b.width),
      );
    };
    grip.onlostpointercapture =
      grip.onpointercancel =
      grip.onpointerup =
        () => {
          drag = false;
        };
    grip.ondblclick = () => resize(50);
    grip.onkeydown = (e) => {
      const step = {
        ArrowLeft: -3,
        ArrowUp: -3,
        ArrowRight: 3,
        ArrowDown: 3,
        Home: -100,
        End: 100,
      }[e.key];
      if (step) {
        e.stopPropagation();
        e.preventDefault();
        resize(ratio + step);
      }
    };
    function button(label, act) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.onclick = act;
      bar.append(b);
      return b;
    }
    function toggle(pane) {
      if (shell.dataset.only) delete shell.dataset.only;
      else shell.dataset.only = pane === "code" ? "result" : "code";
      code.textContent =
        shell.dataset.only === "result" ? "Show code" : "Hide code";
      result.textContent =
        shell.dataset.only === "code" ? "Show results" : "Hide results";
      if (shell.dataset.only === "code") code.textContent = "Show both";
      if (shell.dataset.only === "result") result.textContent = "Show both";
      window.dispatchEvent(new Event("resize"));
    }
    const code = button("Hide code", () => toggle("code")),
      result = button("Hide results", () => toggle("result"));
    const full = button("Full screen", async () => {
      if (shell.hasAttribute("data-full")) {
        if (root.fullscreenElement === shell) await document.exitFullscreen();
        end();
        return;
      }
      shell.dataset.full = "";
      full.textContent = "Exit full screen";
      try {
        await shell.requestFullscreen();
      } catch {
        if (shell.showPopover) {
          shell.popover = "manual";
          shell.showPopover();
        }
      }
      full.focus({ preventScroll: true });
    });
    function end() {
      if (shell.matches(":popover-open")) shell.hidePopover();
      shell.removeAttribute("popover");
      delete shell.dataset.full;
      full.textContent = "Full screen";
      full.focus({ preventScroll: true });
    }
    shell.addEventListener("fullscreenchange", () => {
      if (!root.fullscreenElement && shell.hasAttribute("data-full")) end();
    });
    shell.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && shell.hasAttribute("data-full")) {
        e.stopPropagation();
        if (root.fullscreenElement === shell)
          document.exitFullscreen().catch(end);
        else end();
      }
    });
  }
  function scan(root) {
    if (root === document) {
      const sqlite = document.getElementById("results");
      if (
        sqlite &&
        document.getElementById("sql") &&
        document.querySelector(".sourceEdit") &&
        !sqlite.closest(".atlasSplit")
      ) {
        const pair = document.createElement("div"),
          code = document.createElement("div");
        const start = document.querySelector(".sourceEdit");
        start.before(pair);
        pair.append(code);
        while (pair.nextElementSibling && pair.nextElementSibling !== sqlite)
          code.append(pair.nextElementSibling);
        pair.append(sqlite);
        attach(pair, code, sqlite);
      }
      const py = document.querySelector("[data-split-pair]");
      if (py && py.nextElementSibling?.matches(".controls"))
        py.firstElementChild.append(py.nextElementSibling);
      const comparison = document.getElementById("jout")?.closest(".cols");
      if (comparison && !comparison.closest(".atlasSplit")) {
        const right = document.createElement("div"),
          code = document.createElement("div");
        for (const el of comparison.querySelectorAll("output")) {
          const head = document.createElement("strong");
          head.textContent = el.id === "jout" ? "JavaScript" : "MicroPython";
          right.append(head, el);
        }
        while (comparison.firstChild) code.append(comparison.firstChild);
        if (comparison.nextElementSibling?.matches(".controls"))
          code.append(comparison.nextElementSibling);
        comparison.append(code, right);
        attach(comparison, code, right);
      }
    }
    for (const cell of root.querySelectorAll(".cell")) {
      const output = cell.querySelector(":scope > output");
      if (!output || installed.has(cell)) continue;
      const left = document.createElement("div");
      while (cell.firstChild && cell.firstChild !== output)
        left.append(cell.firstChild);
      cell.prepend(left);
      attach(cell, left, output);
    }
    for (const el of root.querySelectorAll(
      ".matchResult,.innerdemo,[data-split-pair]",
    )) {
      if (
        el.matches(".innerdemo") &&
        el.children.length === 3 &&
        el.lastElementChild.matches(".renderer")
      )
        el.children[1].append(el.lastElementChild);
      if (!installed.has(el) && el.children.length === 2)
        attach(el, el.firstElementChild, el.lastElementChild);
    }
  }
  window.atlasSplit = { attach, scan };
  addEventListener("DOMContentLoaded", () => scan(document));
})();
