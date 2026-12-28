import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as ga4 from "./model.ts";

await trial("ga4");

// Figures written out in sentences, each worked out again from the data.
test("ga4: the figures in the questions", () => {
  const all = ga4.rate(0, 91);
  const week = ga4.rate(68, 74);
  assert.deepEqual([Math.round(all.floor), week.floor], [46, 10]);
  assert.ok(all.pages.some((p) => p.s === 6 && p.er === 1), "a page with six sessions at 100%");
  assert.ok(all.pages.some((p) => p.s === 5) && all.pages.some((p) => p.s > 2000), "five sessions against thousands");
});
