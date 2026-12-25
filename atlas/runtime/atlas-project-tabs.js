export function enableProjectTabs(root) {
  function select(tab, focus = false) {
    const project = tab.closest(".stageProject");
    const tabs = [...project.querySelectorAll('[role="tab"][data-project-stage]')];
    for (const item of tabs) {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      const panel = project.querySelector(`#${item.getAttribute("aria-controls")}`);
      if (!panel) throw new Error("Missing project stage panel");
      panel.hidden = !selected;
    }
    if (focus) tab.focus();
  }
  root.addEventListener("click", (event) => {
    const tab = event.target.closest('[role="tab"][data-project-stage]');
    if (tab && root.contains(tab)) select(tab);
  });
  root.addEventListener("keydown", (event) => {
    const tab = event.target.closest('[role="tab"][data-project-stage]');
    if (!tab || event.altKey || event.ctrlKey || event.metaKey) return;
    const tabs = [...tab.parentElement.querySelectorAll('[role="tab"][data-project-stage]')];
    const index = tabs.indexOf(tab);
    const destination = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    select(tabs[destination], true);
  });
}
