import assert from "node:assert/strict";
import { test } from "node:test";
import { DONE } from "../lib/run.ts";
import { trial } from "../lib/trial.ts";
import { demo, type State } from "./demo.ts";
import * as vergence from "./model.ts";
import { SCENES, type Paper } from "./run.ts";
import { ACCOUNTS, CHECKED, COLD, FILES, LINES, NAMES, NUDGE, PAPERS, WAITING, WARM, type FileName } from "./trace.ts";

/** Every beat of every stage, with everything that can be tried in it, and the ledgers with each row open. */
function* played(): Generator<[string, State]> {
  const everyone = WAITING.map((w) => w.from);
  const tries: Partial<State>[][] = [
    [{}, { nudge: true }],
    (Object.keys(COLD) as FileName[]).flatMap((file) => [false, true].flatMap((bare) => ["", ...COLD[file].columns.map((c) => c.from)].map((name) => ({ file, bare, name })))),
    [{ ok: [] }, ...everyone.map((_, i) => ({ ok: everyone.slice(0, i + 1) }))],
    [{}, { garble: true }],
    ["", ...CHECKED.map((c) => c.id)].map((check) => ({ check })),
    (Object.keys(PAPERS) as Paper[]).map((paper) => ({ paper })),
    [{ who: "a" }, { who: "b" }],
  ];
  for (const [i, x] of SCENES.entries())
    for (const beat of [...x.beats.keys(), DONE])
      for (const change of tries[i]) yield [`${x.stop}, beat ${beat}, ${JSON.stringify(change)}`, { ...demo.initial, scene: i + 1, beat, ...change }];
  yield ["the page as it is built", { ...demo.initial, whole: true }];
  for (const run of Object.keys(vergence.RUNS) as vergence.RunName[])
    for (const open of ["", ...vergence.PLANTED.map((c) => c.id), run])
      for (const line of [vergence.LOW, vergence.LINE, 50_000, vergence.HIGH]) for (const chip of ["n", "over", "line"]) yield [`${run}, ${open} open, the line at ${line}`, { ...demo.initial, part: "ledgers", run, open, line, chip }];
}

await trial("vergence", played);

// Figures written out in sentences, each worked out again from the data.
test("vergence: the figures in the steps and on the page", () => {
  const { asis, journal, garble, both } = vergence.RUNS;
  assert.equal(asis.found.length, 9);
  assert.equal(vergence.PLANTED.length, 5);
  assert.equal(journal.found.length, 13);
  assert.equal(garble.found.length, 11);
  assert.deepEqual(both.found.map((f) => [f.check, f.value]), asis.found.map((f) => [f.check, f.value]), "a mistake in both ledgers changes nothing that is found");
  assert.deepEqual([NAMES.all, NAMES.ruled, NAMES.waiting, NAMES.calls], [19, 13, 6, 2]);
  assert.deepEqual([WARM.gl.calls + WARM.tb.calls, WARM.gl.waiting + WARM.tb.waiting], [0, 0], "the second run asks nobody");
  assert.deepEqual(SCENES.map((x) => x.tally), ["2 files", "19 names", "6 approved", "59 rows", "9 gaps", "4 files", "0 questions"]);
  const seconds = SCENES.reduce((n, x) => n + x.beats.reduce((a, b) => a + b, 0), 0) / 1000;
  assert.ok(seconds > 60 && seconds < 80, `the whole run takes ${seconds} seconds, and the page says a little over a minute`);
  assert.equal([...FILES.gl.sha256].filter((c, i) => c !== NUDGE.sha256[i]).length, 58);
});

const drawn = (change: Partial<State>): string => demo.view({ ...demo.initial, ...change }, { w: 820, h: 430, text: 14.5, track: 1396, present: false }).parts!.run;

test("vergence: no picture loses a row, or shows one twice", () => {
  const rows = [...LINES.map((l) => `r${l.i}`), ...ACCOUNTS.map((_, i) => `t${i}`)].sort();
  assert.equal(rows.length, vergence.RUNS.asis.received);
  const cases: Partial<State>[] = [
    ...SCENES[3].beats.flatMap((_, beat) => [false, true].map((garble) => ({ scene: 4, beat, garble }))),
    ...SCENES[4].beats.map((_, beat) => ({ scene: 5, beat })),
    ...CHECKED.map((c) => ({ scene: 5, beat: DONE, check: c.id })),
  ];
  for (const c of cases) assert.deepEqual([...drawn(c).matchAll(/data-fly="([rt]\d+)"/g)].map((m) => m[1]).sort(), rows, JSON.stringify(c));
});

test("vergence: each difference is in the picture of its own check, and in the register", () => {
  const { found } = vergence.RUNS.asis;
  const tags = (html: string): number[] => [...html.matchAll(/data-fly="g(\d+)"/g)].map((m) => +m[1]).sort((a, b) => a - b);
  for (const c of CHECKED) {
    const html = drawn({ scene: 5, beat: DONE, check: c.id });
    const own = found.flatMap((x, i) => (x.check === c.id ? [i] : []));
    assert.deepEqual(tags(html.slice(html.indexOf('data-k="pic-'))), own, c.id);
    // The ones of the other checks wait under their names, so each is on the screen once
    assert.deepEqual(tags(html), [...found.keys()], c.id);
  }
  assert.deepEqual(tags(drawn({ scene: 6, beat: DONE })), [...found.keys()]);
});

test("vergence: wherever a model is shown proposing, the page says that it is a stand-in", () => {
  for (const beat of [0, DONE]) for (const file of Object.keys(COLD) as FileName[]) assert.match(drawn({ scene: 2, beat, file }), /a stand-in that returns fixed proposals/);
});
