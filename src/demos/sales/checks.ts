// What must hold for every store, product and day of June. Runs in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { DAYS, JUNE, POINTS, PRODUCTS, SOLD, STORES } from "./data.ts";
import { monthsOf, pointsOf, read, readAll, required, span, type Reading } from "./model.ts";
import { ORDERS, OTHER } from "./orders.ts";

interface Case extends Reading {
  day: number;
  left: number;
}
const EACH_DAY = Array.from({ length: DAYS[JUNE] }, (_, i) => i + 1);
const CASES: Case[] = STORES.flatMap((_, store) =>
  PRODUCTS.flatMap((_, product) =>
    EACH_DAY.map((day) => {
      const time = span(monthsOf(2, -1), day);
      return { ...read(store, product, time), day, left: time.left };
    }),
  ),
);

/** Where the store ends up at a rate, in whole units. On the last day everything missing is due at once. */
const endsOn = (c: Case, rate: number): number => c.sold + rate * Math.max(c.left, 1);
/** Rounding in the last decimals never decides a check. */
const HAIR = 1e-9;

const RULES: [string, (c: Case, need: number | null) => boolean][] = [
  ["Selling at the required rate reaches the target", (c, need) => need === null || endsOn(c, need) >= c.target - HAIR],
  ["Selling any slower misses it", (c, need) => need === null || endsOn(c, need - 0.01) < c.target - HAIR],
  ["Nothing more is asked once the target is reached, and never before", (c, need) => (need === null) === c.sold >= c.target],
  ["PACE is 100% or more exactly when the projection reaches the target", (c) => c.pace >= 1 - HAIR === c.projection >= c.target - HAIR && c.pace >= 1 - HAIR === (c.way !== "down")],
];

export const checks: CheckSet = {
  title: "Checks on every target",
  over: `${num(CASES.length)} cases (every store, product and day of June)`,
  bug: "Plant a bug: count today as a day still to come",
  run(bug) {
    const needs = CASES.map((c) => required(c.target, c.sold, bug ? c.left + 1 : c.left));
    const list = RULES.map(([name, holds]) => {
      const bad = CASES.filter((c, i) => !holds(c, needs[i]));
      const [first] = bad;
      const need = first && needs[CASES.indexOf(first)];
      return {
        name,
        bad: bad.length,
        first: first ? `First failure: ${first.name} in ${STORES[first.store]} on ${first.day} June. At ${need?.toFixed(1)} a day they end on ${num(endsOn(first, need ?? 0))}, and the target is ${first.target}.` : "",
        unit: ["case", "cases"] as [string, string],
      };
    });
    const uneven = STORES.flatMap((name, store) =>
      EACH_DAY.filter((day) => {
        const all = readAll(store, span(monthsOf(2, -1), day));
        return pointsOf(all) !== all.reduce((n, r) => n + (r.sold >= r.target ? POINTS[r.product] : 0), 0);
      }).map((day) => `${name} on ${day} June`),
    );
    list.push({ name: "Points come only from targets that are reached", bad: uneven.length, first: uneven.length ? `First failure: ${uneven[0]}.` : "", unit: ["case", "cases"] });
    // The newest copy of each order that was completed, for a core product
    const counted = ORDERS.filter((o, i) => ORDERS[i + 1]?.id !== o.id && o.status === "Completed" && o.product !== OTHER);
    const total = new Map<string, number>();
    for (const o of counted) total.set(`${o.store} ${o.product} ${o.day}`, (total.get(`${o.store} ${o.product} ${o.day}`) ?? 0) + o.units);
    const apart = CASES.filter((c) => SOLD[c.store][c.product][JUNE][c.day] - SOLD[c.store][c.product][JUNE][c.day - 1] !== (total.get(`${c.store} ${c.name} ${c.day}`) ?? 0));
    list.push({ name: "The daily sales match the orders, counted a second way", bad: apart.length, first: apart.length ? `First failure: ${apart[0].name} in ${STORES[apart[0].store]} on ${apart[0].day} June.` : "", unit: ["case", "cases"] });
    return list;
  },
};
