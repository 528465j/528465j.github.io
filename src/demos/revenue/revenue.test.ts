import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import { demo, read, two, type State } from "./demo.ts";
import * as m from "./model.ts";

await trial("revenue");

const start = demo.initial as State;
const amounts = (s: Partial<State>): Record<string, number> => Object.fromEntries(read({ ...start, ...s }).list.map((b) => [b.key, b.amount]));
const weeks = Array.from({ length: m.WEEKS }, (_, i) => i);

// Figures written out in sentences, each worked out again from the daily takings.
test("revenue: the figures in the steps, questions and breaks", () => {
  assert.deepEqual([m.iso(0), m.iso(start.week), m.iso(m.RISE), m.iso(m.WEEKS - 1, 6)], ["2025-06-30", "2026-04-06", "2026-03-02", "2026-06-28"]);
  const now = read(start);
  assert.deepEqual([now.was.takings, now.now.takings, now.change, now.was.visitors, now.now.visitors], [31_022, 45_605, 14_583, 1354, 2040]);
  assert.deepEqual(amounts({}), { visitors: 15_717, tickets: -3_221, prices: 0, snacks: 2_087 });
  assert.equal(read({ ...start, back: 1 }).change, -3_014);
  assert.deepEqual(amounts({ back: 1 }), { visitors: -4_733, tickets: 81, prices: 1_754, snacks: -116 });
  assert.deepEqual(amounts({ back: 1, order: 1 }), { visitors: -4_917, tickets: 123, prices: 1_896, snacks: -116 });
  assert.deepEqual(amounts({ average: 1 }), { visitors: 15_717, average: -3_221, snacks: 2_087 });
  assert.equal(m.iso(start.week - m.WEEKS), "2025-04-07", "52 weeks earlier is a Monday too");
  assert.equal(m.total(start.week).takings - m.total(start.week, m.SATURDAY).takings, 12_969, "what a missing Saturday hides");
});

test("revenue: every week's takings change, and the sentence names the biggest reason", () => {
  for (const back of [0, 1] as const)
    for (const week of weeks) {
      const r = read({ ...start, week, back });
      const [first, second] = two(r);
      assert.notEqual(r.change, 0);
      assert.ok(first.key !== second.key && first.amount * r.change > 0, `week ${week}: the first reason goes the way of the change`);
      assert.equal(r.list.reduce((n, b) => n + b.amount, 0), r.change);
    }
});

test("revenue: Saturday is the busiest day, and only the adult price ever changes", () => {
  const day = (d: number): number => m.DATA.filter((x) => x.day === d).reduce((n, x) => n + x.sold.reduce((a, b) => a + b, 0), 0);
  assert.equal(Math.max(...[0, 1, 2, 3, 4, 5, 6].map(day)), day(m.SATURDAY));
  assert.deepEqual([m.price(m.RISE - 1, 0), m.price(m.RISE, 0)], [18, 20]);
  assert.ok(weeks.every((w) => m.price(w, 1) === 12 && m.price(w, 2) === 14));
});
