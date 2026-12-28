import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as health from "./model.ts";
import * as published from "./published.ts";

await trial("health");

// Figures written out in sentences, each worked out again from the data.
test("health: the figures in the steps, questions and breaks", () => {
  const { AVERAGE, CARE, MISSED, NT, PEOPLE, SHARE, WA, answers, tooClose } = health;
  const { AIHW, BEFORE, NOW, USED } = published;
  const [VIC, SA, TAS] = [1, 4, 5];
  const [now, before] = [answers(NOW, false), answers(BEFORE, false)];
  const first = (all: health.Answer[][], q: number) => all[q].findIndex((a) => a.comes === 1);
  assert.deepEqual([PEOPLE, SHARE, CARE, MISSED].map((q) => first(now, q)), [0, VIC, NT, VIC]);
  assert.deepEqual(now.map((l) => l[NT].comes), [5, 7, 1, 7, 6], "5th, last, first, last, and joint last on average");
  assert.equal(now[AVERAGE][TAS].comes, 6, "Tasmania shares that last position");
  assert.deepEqual([now[CARE][VIC].comes, now[MISSED][VIC].comes], [7, 1], "Victoria is the mirror image");

  const clear = now[SHARE].flatMap((a, i) => (i === NT || tooClose(a, now[SHARE][NT]) ? [] : [i]));
  assert.deepEqual(clear, [VIC], "only Victoria is clearly above the Northern Territory on distress");
  assert.ok(tooClose(now[SHARE][NT], now[SHARE][WA]), "25.7% and 26.0% can't be told apart");

  assert.equal(first(before, SHARE), SA, "South Australia came first in 2018-19");
  assert.deepEqual([Math.round(NOW.share[WA]), AIHW.wa, 1000 * NOW.high[WA], NOW.blank[WA]], [26, 29, 17700, 9.4]);
  for (const y of [NOW, BEFORE]) assert.deepEqual(answers(y, true)[SHARE].map((a) => a.comes)[NT], 7);
  assert.deepEqual(answers(NOW, true)[SHARE].map((a) => a.comes), now[SHARE].map((a) => a.comes), "leaving out the blanks keeps the order");

  assert.equal(Math.min(...USED), USED[NT]);
  assert.deepEqual([...NOW.teams].sort((a, b) => a - b).slice(0, 2), [NOW.teams[TAS], NOW.teams[NT]], "second lowest after Tasmania");
});
