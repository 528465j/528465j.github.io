// What must hold for every comparison. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { WEEKS, date, reasons, total, whole, type Reasons, type Week } from "./model.ts";

interface Case {
  week: number;
  back: number;
  pricesFirst: 0 | 1;
}
const CASES: Case[] = Array.from({ length: WEEKS }, (_, week) => week).flatMap((week) => [1, WEEKS].flatMap((back) => ([0, 1] as const).map((pricesFirst) => ({ week, back, pricesFirst }))));
const named = (c: Case): string => `the week of ${date(c.week)} against ${c.back === 1 ? "the week before" : "last year"}, ${c.pricesFirst ? "prices" : "visitors"} first`;

/** The planted bug: it values the extra visitors at what one spent this week, which already holds the other reasons. */
const split = (now: Week, was: Week, c: Case, bug: boolean): Reasons => ({ ...reasons(now, was, c.pricesFirst), ...(bug ? { visitors: ((now.visitors - was.visitors) * now.takings) / now.visitors } : {}) });
const sum = (r: Reasons): number => r.visitors + r.tickets + r.prices + r.snacks;
const near = (x: number, y: number): boolean => Math.abs(x - y) < 0.005;
/** All of the change sits with one reason, and none with the others. */
const only = (r: Reasons, key: keyof Reasons, change: number): boolean => (Object.keys(r) as (keyof Reasons)[]).every((k) => near(r[k], k === key ? change : 0));

const twice = (w: Week): Week => ({ ...w, sold: w.sold.map((n) => 2 * n), snacks: 2 * w.snacks, visitors: 2 * w.visitors, takings: 2 * w.takings });
const dearer = (w: Week): Week => ({ ...w, price: w.price.map((p, t) => p + (t ? 0 : 2)), takings: w.takings + 2 * w.sold[0] });

export const checks: CheckSet = {
  title: "Checks on the reasons",
  over: `${CASES.length} comparisons: every week against the week before and the same week last year, counting visitors first and prices first`,
  bug: "Plant a bug: value the extra visitors at what one spent this week",
  run(bug) {
    const list: Check[] = [];
    const each = (name: string, holds: (now: Week, was: Week, c: Case) => boolean): void => {
      const bad = CASES.filter((c) => !holds(total(c.week), total(c.week - c.back), c));
      list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${named(bad[0])}.` : "", unit: ["comparison", "comparisons"] });
    };
    each("The four reasons add up to the change, to the cent", (now, was, c) => near(sum(split(now, was, c, bug)), now.takings - was.takings));
    each("In whole dollars, the way the page shows them, they still add up", (now, was, c) => whole(Object.values(split(now, was, c, bug))).reduce((a, b) => a + b, 0) === now.takings - was.takings);
    each("If no price changed, prices explain nothing", (now, was, c) => now.price.join() !== was.price.join() || split(now, was, c, bug).prices === 0);
    each("If twice as many people come and nothing else changes, visitors explain all of it", (_now, was, c) => only(split(twice(was), was, c, bug), "visitors", was.takings));
    each("If only the adult price changes, prices explain all of it", (_now, was, c) => only(split(dearer(was), was, c, bug), "prices", 2 * was.sold[0]));
    return list;
  },
};
