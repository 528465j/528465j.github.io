// What must hold for every set of points the models made. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { EVERY, GROUPS, REAL, STARTS, TRUTH, groupOf, judge, made, report, score, shape, stopAt, type Model, type Point, type Shape, type Which } from "./model.ts";

interface Case {
  name: string;
  points: Point[];
}
const RUNS: { name: string; model: Model; start: number; which: Which }[] = [
  ...Array.from({ length: STARTS }, (_, i) => (["wasserstein", "plain"] as const).map((model) => ({ name: `${model === "plain" ? "the plain GAN" : "the Wasserstein GAN"}, start ${i + 1}`, model, start: i + 1, which: 0 as Which }))).flat(),
  { name: "no penalty", model: "wasserstein", start: 1, which: 1 },
  { name: "100 times the penalty", model: "wasserstein", start: 1, which: 2 },
];
const CASES: Case[] = RUNS.flatMap((r) => made(r.model, r.start, r.which).map((points, i) => ({ name: `${r.name}, step ${num(i * EVERY)}`, points })));

/** Turns every point an eighth of the way round, onto the next group. */
const turn = (points: readonly Point[]): Point[] => {
  const c = Math.cos((2 * Math.PI) / GROUPS);
  const s = Math.sin((2 * Math.PI) / GROUPS);
  return points.map(([x, y]) => [c * x - s * y, s * x + c * y]);
};
const TURNED = shape(turn(REAL));

export const checks: CheckSet = {
  title: "Checks on the score",
  over: `all ${CASES.length} sets of points the models made`,
  bug: "Plant a bug: leave the averages out of the score",
  run(bug) {
    const total = (a: Shape, b: Shape): number => score(a, b, !bug).total;
    const list: Check[] = [];
    const add = (name: string, unit: [string, string], bad: string[]): void => void list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${bad[0]}.` : "", unit });
    const each = (name: string, holds: (points: Point[]) => boolean): void => add(name, ["set", "sets"], CASES.flatMap((c) => (holds(c.points) ? [] : [c.name])));
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;

    each("Real against made scores the same as made against real, and a set against itself scores 0", (points) => {
      const a = shape(points);
      return near(total(a, TRUTH), total(TRUTH, a)) && near(total(a, a), 0);
    });
    each("Slide a perfect copy 3 along and it scores exactly 9, because only its average moved", (points) => near(total(shape(points.map(([x, y]) => [x + 3, y])), shape(points)), 9));
    each("Turn the whole picture and no score changes, while every count moves on by one group", (points) => {
      const [was, now] = [judge(points), judge(turn(points))];
      return near(total(shape(turn(points)), TURNED), total(shape(points), TRUTH)) && was.counts.every((n, g) => now.counts[(g + 1) % GROUPS] === n);
    });
    each("Every point is inside one group or none, and each point counts once", (points) => {
      const c = judge(points);
      return c.counts.reduce((a, b) => a + b, 0) + points.filter((p) => groupOf(p) < 0).length === points.length;
    });
    add("The rule stops at the first check that is good enough, and a stricter limit never stops sooner", ["run", "runs"], RUNS.flatMap((r) => {
      const all = report(r.model, r.start, r.which);
      const stops = [50, 60, 70, 80, 90].map((limit) => {
        const good = all.map((c) => c.filled === GROUPS && c.inside * 100 >= limit);
        const at = stopAt(all, limit);
        return at === null ? (good.includes(true) ? NaN : Infinity) : good[at / EVERY] && !good.slice(0, at / EVERY).includes(true) ? at : NaN;
      });
      return stops.every((at, i) => !Number.isNaN(at) && (!i || at >= stops[i - 1])) ? [] : [r.name];
    }));
    return list;
  },
};
