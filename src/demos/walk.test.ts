import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { SIZES, shown } from "./lib/trial.ts";
import { DEMOS } from "./registry.ts";
import { opening, shortLink, showing, walk } from "./walk.ts";

test("every demo has a test file of its own", () => {
  for (const { id } of DEMOS) assert.ok(existsSync(new URL(`${id}/${id}.test.ts`, import.meta.url)), id);
});

test("an interview link keeps the order it was given, and drops what it doesn't know", () => {
  assert.deepEqual(showing("cloud,ga4,nothing,cloud"), ["cloud", "ga4"]);
  assert.deepEqual(showing(null), []);
  assert.equal(opening(["cloud", "ga4"]), "/projects/cloud-platform-evaluation/?present&show=cloud,ga4");
  assert.equal(opening(["cloud", "ga4"], 1), "/projects/ga4-power-bi-pipeline/?present&show=cloud,ga4");
  assert.equal(opening(["cloud", "ga4"], 2), "");
  assert.equal(shortLink(["ga4"]), "/present/?show=ga4");
  for (let n = 1; n <= DEMOS.length; n++) assert.doesNotMatch(shown(walk.view({ ...walk.initial, n }, SIZES[0])), /undefined|NaN/);
});
