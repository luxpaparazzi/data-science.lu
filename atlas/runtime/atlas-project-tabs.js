let currentStage = 0;

export function showProjectStage(project, index) {
  const select = project.querySelector("select[data-project-stage]");
  if (!select || !Number.isInteger(index) || index < 0 || index >= select.options.length) {
    throw new Error("Invalid project stage");
  }
  currentStage = index;
  select.value = String(index);
  for (const panel of project.querySelectorAll(".projectStage")) {
    panel.hidden = Number(panel.dataset.stage) !== index;
  }
  project.querySelector("[data-project-previous]").disabled = index === 0;
  project.querySelector("[data-project-next]").disabled = index === select.options.length - 1;
}

export function initializeProjectStages(root) {
  for (const project of root.querySelectorAll(".stageProject")) showProjectStage(project, currentStage);
}

export function enableProjectTabs(root) {
  function select(project, index) {
    showProjectStage(project, index);
    const url = new URL(location.href);
    url.hash = `stagePanel${index}`;
    history.pushState(history.state, "", url);
  }
  root.addEventListener("change", (event) => {
    const control = event.target.closest("select[data-project-stage]");
    if (control && root.contains(control)) select(control.closest(".stageProject"), Number(control.value));
  });
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-project-previous], [data-project-next]");
    if (!button || !root.contains(button)) return;
    const project = button.closest(".stageProject");
    const index = Number(project.querySelector("select[data-project-stage]").value);
    select(project, index + (button.hasAttribute("data-project-next") ? 1 : -1));
  });
}
