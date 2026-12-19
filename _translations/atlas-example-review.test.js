import test from "node:test";
import assert from "node:assert/strict";
import { reviewedExampleMatches } from "./atlas-example-review.js";

const code = { source: "x = 1\nprint(x)", setup: "import math", displayed: "x = 1", extra: "print(x)" };
const review = { source: ["x = 1", "print(x)"], setup: ["import math"], displayed: ["x = 1"], extra: ["print(x)"] };

test("exact reviewed code matches", () => assert.equal(reviewedExampleMatches(review, code), true));
for (const field of Object.keys(code)) {
  test("changed " + field + " is not approved", () => {
    assert.equal(reviewedExampleMatches(review, { ...code, [field]: code[field] + "\n" }), false);
  });
}
test("absent or invalid review fails closed", () => {
  for (const invalid of [undefined, null, "old hash", {}, { ...review, source: [1] }]) {
    assert.equal(reviewedExampleMatches(invalid, code), false);
  }
});
test("omitted fields must have their default values", () => {
  const minimal = { source: ["x = 1"] };
  const defaults = { source: "x = 1", displayed: "x = 1", setup: "", extra: "" };
  assert.equal(reviewedExampleMatches(minimal, defaults), true);
  for (const field of ["displayed", "setup", "extra"]) {
    assert.equal(reviewedExampleMatches(minimal, { ...defaults, [field]: "changed" }), false);
  }
});
