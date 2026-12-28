import assert from "node:assert/strict";
import { test } from "node:test";
import { random } from "../lib/random.ts";
import { trial } from "../lib/trial.ts";
import * as segments from "./model.ts";

await trial("segments");

// Figures written out in sentences, each worked out again from the data.
test("segments: the figures in the steps, questions and breaks", () => {
  const { CUSTOMERS, SETS, byChance, fitted, groups, nameOf, scale, segment, stopAt, worked } = segments;
  const share = (fits: segments.Fit[], k: number) => Math.round(100 * fits[k - 1].explained);
  const own = fitted(0, true);
  assert.deepEqual([CUSTOMERS.length, stopAt(own), share(own, 5), share(byChance(0), 5)], [2000, 5, 89, 80]);
  for (let line = 2; line <= 7; line++) assert.equal(stopAt(own, line / 100), 5, `a line at ${line} points`);
  assert.equal(new Set(groups(0, true, 5).map(nameOf)).size, 5, "five groups, five names");
  assert.equal(new Set(groups(0, true, 6).map(nameOf)).size, 5, "six groups, five names");

  // Each half of the customers, grouped on its own, then everyone placed by both.
  for (let seed = 1; seed <= 20; seed++) {
    const r = random(seed);
    const side = CUSTOMERS.map(() => r() < 0.5);
    const [a, b] = [true, false].map((which) => {
      const work = scale(CUSTOMERS.filter((_, i) => side[i] === which));
      const fits = segment(work);
      assert.equal(stopAt(fits), 5, `half ${which} of split ${seed} stops at five`);
      return CUSTOMERS.map((c) => {
        const [x, y] = [(c.age - work.middle[0]) / work.unit[0], (c.income - work.middle[1]) / work.unit[1]];
        const far = fits[4].centres.map(([p, q]) => (x - p) ** 2 + (y - q) ** 2);
        return far.indexOf(Math.min(...far));
      });
    });
    assert.ok(a.filter((g, i) => g === b[i]).length >= 0.97 * CUSTOMERS.length, `split ${seed} puts at least 97% in the same group`);
  }

  assert.equal(SETS[1].filter((c, i) => c.income === 10 * CUSTOMERS[i].income).length, 10, "ten typing mistakes");
  assert.equal(Math.min(...groups(1, true, 5).map((g) => g.n)), 9);
  assert.equal(share(fitted(0, false), 5), 95);
  assert.deepEqual([stopAt(fitted(2, true)), share(fitted(2, true), 4), share(byChance(2), 4)], [4, 75, 75]);
  assert.deepEqual([Math.round(worked(0, true).unit[0]), Math.round(worked(0, true).unit[1] / 1000)], [17, 39]);
});
