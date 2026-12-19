// Review snapshots contain exact source lines instead of opaque hashes.
function matchesLines(lines, code) {
  return Array.isArray(lines) &&
    lines.every((line) => typeof line === "string" && !line.includes("\n")) &&
    lines.join("\n") === code;
}

export function reviewedExampleMatches(review, { source, setup, displayed, extra }) {
  if (!review || typeof review !== "object" || Array.isArray(review)) return false;
  return matchesLines(review.source, source) &&
    (review.setup === undefined ? setup === "" : matchesLines(review.setup, setup)) &&
    (review.displayed === undefined ? displayed === source : matchesLines(review.displayed, displayed)) &&
    (review.extra === undefined ? extra === "" : matchesLines(review.extra, extra));
}
