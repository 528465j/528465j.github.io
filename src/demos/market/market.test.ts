import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import { demo, type State } from "./demo.ts";
import * as m from "./model.ts";

await trial("market");

const start = demo.initial as State;
const ask: m.Ask = { day: start.day, days: start.days, typo: 0 };

// Figures written out in sentences, each worked out again from the sales.
test("market: the figures in the steps, questions and breaks", () => {
  assert.equal(m.date(start.day), "14 March");
  assert.deepEqual([m.iso(start.day), m.iso(m.TODAY)], ["2026-03-14", "2026-06-30"]);
  assert.deepEqual(m.report(ask), { sales: 9, middle: 632_000, average: 5_711_000 / 9 });
  assert.deepEqual([m.report(ask, m.TODAY).sales, m.report(ask, m.TODAY).middle], [15, 651_000]);
  assert.equal(m.sold(ask).length - m.known(ask).length, 6, "six sales weren't on record yet");
  const typed = m.report({ ...ask, typo: 1 });
  assert.equal(m.known({ ...ask, typo: 1 }).find((s) => s.id === m.SLIP)!.price, 6_160_000);
  assert.equal(typed.middle! - 632_000, 15_000);
  assert.ok(typed.average! / m.report(ask).average! > 1.9, "the average would nearly double");
  assert.deepEqual(m.report({ ...ask, days: 30 }), { sales: 1, middle: null, average: null });
});

test("market: looking back 90 days gives a price on every date, and both lines meet today", () => {
  assert.ok(m.DAYS.every((day) => m.report({ ...ask, day }).middle !== null));
  assert.deepEqual(m.report({ ...ask, day: m.TODAY }), m.report({ ...ask, day: m.TODAY }, m.TODAY));
  assert.ok(m.SALES.every((s) => s.recorded > s.sold), "no sale is on record before it happens");
});
