import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as cloud from "./model.ts";

await trial("cloud");

// Figures written out in sentences, each worked out again from the data.
test("cloud: the figures in the questions and on the project page", () => {
  const { totals } = cloud.score(cloud.ONCE);
  assert.deepEqual(totals, [12, 6, 9]);
  const scale = cloud.CRITERIA.findIndex((c) => c.short === "Scale");
  const count = (n: number) => cloud.score(cloud.ONCE.map((w, i) => (i === scale ? n : w)));
  assert.deepEqual([count(4).lead, count(5).lead], [[0, 2], [2]]);
  const best = (p: number) => cloud.CRITERIA.filter((c) => c.ratings[p][0] === "best").length;
  assert.equal(best(0), 5);
  assert.equal(cloud.CRITERIA.length, 7);
});
