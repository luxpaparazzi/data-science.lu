// The file reader and website generator can use the same catalogue order.
// Keep the original data-code index when a disclosure changes the visual order.
globalThis.groupAtlasExamples = function groupAtlasExamples(catalog, page) {
  const project = catalog.applied_project;
  const steps = project.stages.flatMap(stage => stage.examples);
  const position = new Map(steps.map((step, index) => [step.example, index]));
  const entries = (page.examples || []).map((e, k) => ({
    e,
    k,
    projectStep: position.has(e.id)
      || (e.demo_role === 'walkthrough' && e.demo_name === project.title),
  }));
  const sections = catalog.sections.filter(section => section.technology);
  const groups = [...catalog.example_groups];
  for (const section of sections) {
    if (!groups.some(group => group.section === section.id)) {
      groups.push({section: section.id, project: null, label: section.label});
    }
  }

  const result = [];
  const seen = new Set();
  for (const {section, project, label} of groups) {
    const list = entries.filter(row =>
      row.e.section === section && (project === null || row.projectStep === project)
    );
    if (!list.length) continue;
    const technology = sections.find(item => item.id === section)?.technology;
    if (!technology) throw new Error('Unknown technology for ' + section);
    const order = row => position.get(row.e.id) ?? steps.length;
    list.sort((a, b) => order(a) - order(b));
    for (const row of list) {
      if (seen.has(row.k)) throw new Error('Duplicate example in ' + page.id);
      seen.add(row.k);
    }
    result.push({section, project, label, technology, list});
  }
  if (seen.size !== entries.length) throw new Error('Missing example in ' + page.id);
  return result;
};
