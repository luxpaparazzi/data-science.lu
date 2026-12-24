export const retiredPlots = [
  "population_plots/lu-feature-preparation-3.svg",
  "population_plots/lu-data-cleaning-2.svg",
  "population_plots/lu-measure-additivity-3.svg",
  "population_plots/lu-training-validation-testing-2.svg",
];

export function isCurrentSampleFile(path) {
  return !retiredPlots.includes(path);
}
