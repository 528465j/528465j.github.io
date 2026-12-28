import assert from "node:assert/strict";
import { test } from "node:test";
import { trial } from "../lib/trial.ts";
import * as vergence from "./model.ts";

await trial("vergence");

// Figures written out in sentences, each worked out again from the data.
test("vergence: the figures in the steps and on the project page", () => {
  const { asis, journal, garble, both } = vergence.RUNS;
  assert.equal(asis.found.length, 9);
  assert.equal(vergence.PLANTED.length, 5);
  assert.equal(journal.found.length, 13);
  assert.equal(garble.found.length, 11);
  assert.deepEqual(both.found.map((f) => [f.check, f.value]), asis.found.map((f) => [f.check, f.value]), "a mistake in both ledgers changes nothing that is found");
});
