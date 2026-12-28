import assert from "node:assert/strict";
import { test } from "node:test";
import { bell, random } from "../lib/random.ts";
import { trial } from "../lib/trial.ts";
import { COPY } from "./demo.ts";
import * as gan from "./model.ts";

await trial("wgan");

const starts = Array.from({ length: gan.STARTS }, (_, i) => i + 1);
const ours = starts.map((start) => gan.report("wasserstein", start, 0));
const plain = starts.map((start) => gan.report("plain", start, 0));

// Figures written out in sentences, each worked out again from the saved points.
test("wgan: the figures in the steps, questions and breaks", () => {
  assert.deepEqual([50, 60, 70, 80, 90].map((limit) => gan.stopAt(ours[0], limit)), [750, 750, 1000, 1250, 2500]);
  const [one] = plain;
  assert.ok([1, 2, 3, 4, 5, 6].every((i) => one[i].filled >= 1 && one[i].filled <= 2), "one or two groups, one after another");
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map((i) => one[i].counts.indexOf(Math.max(...one[i].counts)))).size >= 4, "it jumps from group to group");
  const none = gan.report("wasserstein", 1, 1);
  assert.ok(none.at(-1)!.total > none[0].total, "without the penalty it ends worse than it started");
  assert.ok(Math.max(...none.map((c) => c.filled)) < gan.GROUPS);
  assert.ok(Math.max(...gan.report("wasserstein", 1, 2).map((c) => c.filled)) < gan.GROUPS / 2, "too much penalty");
  const copy = gan.judge(gan.HALF);
  assert.deepEqual([copy.total.toFixed(1), copy.filled, copy.inside], ["0.0", 4, 1]);
});

test("wgan: every start fills all eight groups with the penalty, and one in eight without a Wasserstein critic", () => {
  assert.ok(ours.every((checks) => checks.slice(2).every((c) => c.filled === gan.GROUPS)), "from step 500 on");
  assert.ok(ours.every((checks) => gan.stopAt(checks, 80) !== null), "all eight starts work");
  assert.equal(plain.filter((checks) => checks.at(-1)!.filled === gan.GROUPS).length, 1);
});

test("wgan: what a perfect copy scores with few points and with many", () => {
  const r = random(11);
  const copy = (n: number): number =>
    gan.score(gan.shape(Array.from({ length: n }, () => {
      const [x, y] = gan.MIDDLES[Math.floor(r() * gan.GROUPS)];
      return [x + 0.6 * bell(r), y + 0.6 * bell(r)] as const;
    })), gan.TRUTH).total;
  const middle = (n: number): number => Array.from({ length: 2001 }, () => copy(n)).sort((a, b) => a - b)[1000];
  assert.equal(Math.round(middle(gan.FEW)), COPY);
  assert.ok(Math.min(...ours[0].slice(1).map((c) => c.total)) <= middle(gan.SHOWN), "the lowest score is as good as new real points");
});
