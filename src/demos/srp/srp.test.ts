import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import { DRAWS } from "./demo.ts";
import * as srp from "./model.ts";

await trial("srp");

// Figures written out in sentences, each worked out again from the data.
test("srp: the figures in the steps, questions and breaks", () => {
  const { fewest, look } = srp;
  const [slice, deep, unlucky, stuck] = [0, 1, 2, 3].map((which) => look(which as srp.Which));
  assert.deepEqual([5, 10, 15, 20, 30].map((limit) => fewest(slice.kept, limit)), [null, 140, 58, 35, 13]);
  assert.deepEqual([fewest(deep.kept, 10), fewest(unlucky.kept, 10), fewest(stuck.kept, 10)], [131, 189, null]);
  assert.deepEqual([5, 35, 140].map((k) => slice.kept[k - 1].right), [23, 39, 40]);
  assert.deepEqual([slice.right, deep.right, stuck.right, stuck.kept[139].right], [40, 40, 21, 5]);
  assert.equal(140 / 35, 4, "half the error, four times the numbers");
  const place = (scan: number) => slice.scans[scan].place;
  assert.equal(place(slice.closest[0]), place(0));
  assert.notEqual(place(slice.kept[4].closest[0]), place(0), "scan 1 finds the wrong place with 5 numbers");
  assert.equal(place(slice.kept[139].closest[0]), place(0));
});

test("srp: how much the answer depends on the draw", () => {
  const { draw, fewest, look, study } = srp;
  const needed = Array.from({ length: DRAWS.tried }, (_, i) => fewest(study(look(0).scans, draw(i + 1, srp.MOST)).kept, 10) ?? Infinity).sort((a, b) => a - b);
  assert.ok(Math.abs(needed[DRAWS.tried / 2] - DRAWS.middle) <= 5, `the middle is ${needed[DRAWS.tried / 2]}`);
  assert.equal(needed[0.9 * DRAWS.tried - 1], DRAWS.most);
});
