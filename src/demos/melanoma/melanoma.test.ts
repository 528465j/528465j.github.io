import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as melanoma from "./model.ts";

await trial("melanoma");

// Figures written out in sentences, each worked out again from the data.
test("melanoma: the figures in the steps, questions and breaks", () => {
  const { SETS, accuracy, auc, cheapest, precision, tally } = melanoma;
  const [sample, rarer, camera, guess] = SETS;
  const at = (list: readonly melanoma.Scored[], cut: number) => Object.values(tally(list, cut));
  assert.deepEqual([at(sample, 100), at(sample, 50), at(sample, 33), at(sample, 17)], [[0, 40, 0, 960], [24, 16, 24, 936], [35, 5, 95, 865], [39, 1, 288, 672]]);
  assert.equal(accuracy(tally(sample, 50)), accuracy(tally(sample, 100)), "halfway is as accurate as flagging nobody");
  for (let miss = 8; miss <= 48; miss++) assert.equal(cheapest(sample, miss), 33, `a miss worth ${miss} checks`);
  assert.notEqual(cheapest(sample, 7), 33);
  assert.deepEqual([cheapest(sample, 49), cheapest(sample, 50)], [17, 17]);
  assert.deepEqual([at(rarer, 33), at(camera, 33), at(guess, 33)], [[9, 1, 96, 894], [24, 16, 19, 941], [6, 34, 124, 836]]);
  assert.deepEqual([auc(sample), auc(guess)].map((x) => x.toFixed(2)), ["0.94", "0.50"]);
  assert.deepEqual([sample, rarer].map((x) => Math.round(100 * precision(tally(x, 33))!)), [27, 9]);
  assert.ok(SETS.every((list) => list.length === 1000));
});
