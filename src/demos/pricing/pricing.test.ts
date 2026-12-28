import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as pricing from "./model.ts";

await trial("pricing");

// Figures written out in sentences, each worked out again from the data.
test("pricing: the figures in the steps and questions", () => {
  const CLASSES = 2;
  const [, HALF, , UP_FRONT, EIGHT] = [0, 1, 2, 3, 4];
  const best = (stay: number, today = 14) => pricing.deal(CLASSES, stay, today).best;
  const saves = (offer: number, stay: number) => pricing.deal(CLASSES, stay, 14).saves[offer]!;
  assert.deepEqual([best(3), best(12), best(24)], [HALF, UP_FRONT, EIGHT]);
  assert.deepEqual([saves(HALF, 24), saves(EIGHT, 14), saves(EIGHT, 15)], [118.5, 112, 120], "$8 off passes half price in month 15");
  for (let stay = 2; stay <= 11; stay++) assert.equal(best(stay), HALF);
  assert.ok(saves(UP_FRONT, 6) + saves(UP_FRONT, 12) < 0, "half leaving after six months costs more than it saves");
  assert.notEqual(best(12, 19), UP_FRONT, "an offer that has ended is not picked");
  assert.ok(pricing.OFFERS.every((o) => o.ends < 93) && !pricing.planFor(4));
});
