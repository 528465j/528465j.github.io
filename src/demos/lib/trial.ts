// What every demo must pass. Each demo's own test file calls this first.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { CheckSet } from "./checks.ts";
import { tapeHtml } from "./tape.ts";
import type { BaseState, Demo, Size, View } from "./types.ts";

export const SIZES: Size[] = [
  { w: 820, h: 430, text: 14.5, track: 1396, present: false },
  { w: 330, h: 360, text: 13, track: 358, present: false },
  { w: 900, h: 300, text: 18.5, track: 1396, present: true },
];
const words = (html: string | undefined): string => (html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
export const shown = (v: View): string => [v.say, v.work, v.sheet, v.key, v.title, ...(v.text ?? []), v.opts, v.table, v.tape && tapeHtml(v.tape), ...Object.values(v.parts ?? {})].join("\n");

type Named<S = BaseState & Record<string, unknown>> = [string, S];
/** Every state a visitor can press their way into, and every place the tape can be pulled from each of them. */
function* states(demo: Demo): Generator<Named> {
  const from: [string, object][] = [
    ["start", {}],
    ...demo.steps.map((s, i): [string, object] => [`step ${i + 1}`, { ...s.set, step: i + 1 }]),
    ...demo.breaks.map((b): [string, object] => [b.label, b.set]),
    ...demo.questions.map((q, i): [string, object] => [q.q, { ...q.set, ask: i + 1 }]),
  ];
  for (const [name, set] of from) {
    const state = { ...demo.initial, ...set };
    yield [name, state];
    if (state.step) continue;
    for (const h of demo.view(state, SIZES[0]).tape?.handles ?? [])
      for (let v = h.min; v <= h.max; v += h.step ?? 1) yield [`${name}, ${h.key} at ${v}`, { ...state, ...demo.pull(state, h.key, v) }];
  }
}

/** A demo that plays, or has more to press than its steps and questions, brings the rest of its states along. */
export async function trial(id: string, more: () => Iterable<Named<any>> = () => []): Promise<void> {
  const { demo }: { demo: Demo } = await import(`../${id}/demo.ts`);
  const { checks }: { checks: CheckSet } = await import(`../${id}/checks.ts`);

  test(`${id}: every check on the page passes, and the planted bug is caught`, () => {
    for (const c of checks.run(false)) assert.equal(c.bad, 0, `${c.name}: ${c.first}`);
    assert.ok(checks.run(true).some((c) => c.bad), "the bug went unnoticed");
  });

  test(`${id}: no state shows a broken number, word or tape`, () => {
    let n = 0;
    for (const [name, state] of [...states(demo), ...more()])
      for (const size of SIZES) {
        const v = demo.view(state, size);
        const step = state.step ? demo.steps[state.step - 1].text(state) : "";
        assert.doesNotMatch(shown(v) + step, /undefined|NaN|Infinity|\[object|[\u2013\u2014]/, `${name} at ${size.track}px`);
        if (demo.parts) for (const p of demo.parts) assert.ok(words(v.parts?.[p.id]).length > 40, `${name}: ${p.id} is empty`);
        else assert.ok(words(v.say).length > 10, `${name}: no sentence`);
        for (const h of v.tape?.handles ?? []) assert.ok(h.at >= 0 && h.at <= 1, `${name}: ${h.key} is off the tape`);
        n++;
      }
    assert.ok(n > 60, `only ${n} states were tried`);
  });

  test(`${id}: Present mode has its steps, its questions and a name for its data`, () => {
    if (demo.parts) {
      // The steps go through the parts in the order they stand on the page, and miss none.
      const order = demo.steps.map((s) => demo.parts!.findIndex((p) => p.id === s.set.part));
      assert.deepEqual(order, [...order].sort((a, b) => a - b));
      assert.deepEqual([...new Set(order)], [...demo.parts.keys()]);
      assert.ok(demo.questions.length >= 4 && demo.questions.length <= 9, "each question needs a number key");
    } else {
      assert.equal(demo.steps.length, 5);
      assert.equal(demo.questions.length, 4);
    }
    assert.ok(demo.data.length > 20);
  });
}
