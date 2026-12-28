import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import { read } from "./chart.ts";
import * as m from "./model.ts";

await trial("agents");

const lines = (people: number | null, result: m.Result, exact: 0 | 1 = 0): number[] => read(people, exact).filter((l) => l.result === result).map((l) => l.claim.line);

// Figures written out in sentences, each worked out again from the records.
test("agents: the figures in the steps, questions and breaks", () => {
  assert.deepEqual([lines(m.WRITTEN, "stays"), lines(m.WRITTEN, "fixed"), lines(m.WRITTEN, "cut")], [[1, 2, 4, 5, 6, 7], [3], [8]]);
  assert.deepEqual([m.BEST.year, m.BEST.volunteers], ["2023-24", 52]);
  assert.deepEqual([lines(38, "stays"), lines(38, "fixed")], [[4, 7], [1, 2, 3, 5, 6]], "four more lines at 38");
  assert.deepEqual([lines(null, "stays"), lines(null, "cut")], [[7], [1, 2, 3, 4, 5, 6, 8]]);
  assert.deepEqual([lines(m.WRITTEN, "stays", 1), lines(m.WRITTEN, "fixed", 1)], [[1, 2, 5, 7], [3, 4, 6]]);
  assert.deepEqual(m.claimsFor(0).slice(0, 6).map(m.room), [[41, 72], [46, 46], [53, 72], [36, 59], [41, 52], [43, 46]]);
  assert.deepEqual(m.room(m.claimsFor(1)[3]), [48, 48], "about two people, with no rounding");
});

test("agents: every fix reads as a sentence", () => {
  const said = (people: number): string[] => read(people, 0).map((l) => l.before + (l.fix || l.words) + l.after);
  assert.deepEqual(said(38).slice(0, 6), ["38 people volunteered.", "That is 5% fewer than last year.", "It was our third-biggest year.", "We had about two people for each bed.", "Each gave about 50 hours.", "55% of them were new."]);
  assert.equal(said(40)[1], "That is no more than last year.");
  assert.equal(said(30)[2], "It was our smallest year yet.");
  assert.equal(said(52)[2], "It was our equal biggest year.");
  assert.equal(said(30)[3], "We had about one person for each bed.");
  assert.equal(said(66)[3], "We had about three people for each bed.");
});
