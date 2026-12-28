import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import { demo, most, type State } from "./demo.ts";
import * as rag from "./model.ts";

await trial("rag");

const start = demo.initial as State;
const say = (first: number, last: number): string => rag.WORDS.slice(first, last + 1).join(" ");

// Figures written out in sentences, each worked out again from the saved scores.
test("rag: the figures in the steps, questions and breaks", () => {
  const { hits, shortest } = rag;
  assert.deepEqual([rag.PAGES.length, rag.SIZE, rag.TESTS], [14, 793, 12]);
  assert.equal(shortest(start), 60, "the tape starts at the shortest length that works");
  assert.equal(shortest({ ...start, share: 0 }), 140);
  assert.deepEqual([most(start), most({ ...start, length: 200 })], [180, 600]);
  assert.deepEqual([200, 60, 30].map((length) => hits({ ...start, length })), [12, 12, 11]);
  assert.equal(hits({ ...start, other: 1 }), 10);
  assert.equal(hits({ ...start, other: 1, by: "words" }), 2);
  const old = rag.results({ ...start, old: 1 }).filter((r) => r.kind === "old");
  assert.equal(old.length, 4, "last year's rule comes first for four questions");
});

test("rag: what each example says about its question", () => {
  const { outcome, passages, QUESTIONS, TESTS } = rag;
  // At 30 words the answer stops after “The one”.
  const cut = outcome({ ...start, length: 30 }, start.q);
  const [first, last] = QUESTIONS[start.q].answer!;
  assert.match(say(first, first + cut.found - 1), /The one$/);
  assert.match(say(first + cut.found, last), /^exception is a child under 16, whose parent/);
  const list = passages({ ...start, length: 30 });
  assert.ok(rag.span([first, first + cut.found - 1]).every((w) => cut.read.some((p) => w >= list[p][0] && w <= list[p][1])), "the words that are read are the first ones");
  // Asked in other words, the question shares none with its answer, and two of its words are nowhere in the handbook.
  const asked = rag.terms(QUESTIONS[start.q].other);
  assert.deepEqual(asked.filter((t) => rag.TERMS.slice(first, last + 1).includes(t)), []);
  assert.ok(["husband", "wife"].every((t) => asked.includes(t) && !rag.TERMS.includes(t)));
  // Stamps: no answer, yet a better score than one question that gets its whole answer.
  const stamps = outcome(start, TESTS);
  assert.ok(!rag.WORDS.some((w) => /stamp/i.test(w)));
  assert.equal(rag.results(start).filter((r) => r.kind === "whole" && r.best < stamps.best).length, 1);
  // The old price comes out on top.
  const price = outcome({ ...start, old: 1 }, 3);
  assert.deepEqual([price.kind, price.oldPlace], ["old", 1]);
  assert.match(say(...QUESTIONS[3].old!), /\$25/);
  assert.match(say(...QUESTIONS[3].answer!), /\$40/);
});

test("rag: every score is there, for each way to cut the handbook", () => {
  for (const share of [0, 10, 20] as const)
    for (const length of rag.LENGTHS)
      for (const other of [0, 1] as const)
        for (let q = 0; q < rag.QUESTIONS.length; q++) {
          const scores = rag.scoresFor({ ...start, share, length, other, old: 1 }, q);
          assert.ok(scores.every((x) => x >= 0 && x <= 1), `${length} words, ${share}%`);
        }
});
