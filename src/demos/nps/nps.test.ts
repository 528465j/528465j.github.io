import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as nps from "./model.ts";

await trial("nps");

// Figures written out in sentences, each worked out again from the data.
test("nps: the figures in the questions", () => {
  const june = nps.TEAM.map((_, who) => nps.tally(nps.NOW, who));
  const simple = june.reduce((a, t) => a + nps.nps(t)!, 0) / june.length;
  const store = nps.nps(nps.tally(nps.NOW))!;
  assert.deepEqual([simple.toFixed(1), nps.stars(simple)], ["55.5", 4]);
  assert.deepEqual([store.toFixed(1), nps.stars(store)], ["49.4", 3]);
  assert.deepEqual([Math.min(...june.map((t) => t.n)), Math.max(...june.map((t) => t.n))], [4, 27]);
  assert.equal(nps.needed(june[2], 55), 10);
  assert.equal(55 - Math.round(nps.nps(june[2])!), 17);
  assert.ok(200 / (nps.MINIMUM - 1) > 20 && 200 / nps.MINIMUM === 20, "one answer, just under the minimum and at it");
});
