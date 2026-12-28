// What must hold for every store, product and day. Runs in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { DAYS, PRODUCTS, STORES, UNITS, pace, type Pace } from "./model.ts";

interface Case {
  store: number;
  product: number;
  day: number;
}
const CASES: Case[] = STORES.flatMap((_, store) => PRODUCTS.flatMap((_, product) => Array.from({ length: DAYS }, (_, i) => ({ store, product, day: i + 1 }))));

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
/** Days still to come, counted one at a time. */
const ahead = (day: number): number => {
  let n = 0;
  for (let d = day + 1; d <= DAYS; d++) n++;
  return n;
};

const RULES: [string, (p: Pace, c: Case) => boolean][] = [
  ["Selling at the needed rate for the days left lands on the target", (p, c) => !p.need || near(p.sold + p.need * ahead(c.day), p.target!)],
  ["Behind on rate always means the month ends short, and never otherwise", (p) => p.need === null || p.rate < p.need === p.behind],
  ["It asks for no rate on the last day", (p, c) => c.day < DAYS || !p.need],
  ["Each total matches the daily sales, added a second way", (p, c) => p.sold === UNITS[c.store][c.product].reduce((sum, n, d) => (d <= c.day ? sum + n : sum), 0)],
];

export const checks: CheckSet = {
  title: "Checks on every day",
  over: `${num(CASES.length)} cases: every store, product and day of the month`,
  bug: "Plant a bug: count today as a day still to come",
  run(bug) {
    const answers = CASES.map((c) => pace(c.store, c.product, c.day, { late: bug ? 1 : 0 }));
    return RULES.map(([name, holds]) => {
      const bad = CASES.filter((c, i) => !holds(answers[i], c));
      const [first] = bad;
      return { name, bad: bad.length, first: first ? `First failure: ${PRODUCTS[first.product].toLowerCase()} at ${STORES[first.store]} on ${first.day} October.` : "", unit: ["case", "cases"] };
    });
  },
};
