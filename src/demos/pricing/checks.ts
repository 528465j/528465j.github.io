// What must hold for every offer on every day of the quarter. Runs in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { DAYS, OFFERS, PLANS, longDate, type Offer } from "./data.ts";
import { filtered, read, type Reading } from "./model.ts";
import { money } from "./talk.ts";

interface Case {
  offer: Offer;
  day: number;
}
const EVERY_DAY = Array.from({ length: DAYS }, (_, i) => i + 1);
const CASES: Case[] = OFFERS.flatMap((offer) => EVERY_DAY.map((day) => ({ offer, day })));

/** What a customer is billed each month, one month at a time, without the page’s own sum. */
function bills({ kind, amount, months, plan }: Offer): number[] {
  const { price } = PLANS[plan];
  let credit = kind === "Credit" ? amount : 0;
  return Array.from({ length: months }, (_, i) => {
    if (kind === "Set price") return amount;
    if (kind === "Dollars off") return price - amount;
    if (kind === "Percent off") return price * (1 - amount / 100);
    const share = credit / (months - i);
    credit -= share;
    return price - share;
  });
}
const add = (list: number[]): number => list.reduce((a, b) => a + b, 0);
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
/** Whether a customer can have it on that day, straight from its two dates. */
const usable = ({ offer, day }: Case): boolean => offer.starts <= day && day <= offer.ends;

const RULES: [name: string, holds: (c: Case, r: Reading) => boolean, says: (c: Case, r: Reading) => string][] = [
  ["The bills, added up month by month, come to what the page promises", ({ offer }, r) => near(offer.months * r.before - add(bills(offer)), r.total) && bills(offer).every((b) => near(b, r.after)), ({ offer }, r) => `The page says ${money(r.total)} saved, and the bills say ${money(offer.months * r.before - add(bills(offer)))}.`],
  ["An offer is Active on its first day, its last day and every day between", (c, r) => (r.status === "Active") === usable(c), (c, r) => `The page says ${r.status}, and the customer ${usable(c) ? "can still have it" : "can’t have it"}.`],
  ["Days Remaining is nought on the last day, and blank when an offer isn’t on", (c, r) => (usable(c) ? r.days === c.offer.ends - c.day : r.days === null), (c, r) => `The page says ${r.days ?? "nothing"}, and there ${c.offer.ends - c.day === 1 ? "is 1 day" : `are ${Math.max(0, c.offer.ends - c.day)} days`} to go.`],
  ["No offer asks more than its plan costs", (_, r) => r.after > 0 && r.after < r.before, (_, r) => `It asks ${money(r.after)}, and the plan costs ${money(r.before)}.`],
];

export const checks: CheckSet = {
  title: "Checks on every offer",
  over: `${num(CASES.length)} cases (every offer on every day of the quarter)`,
  bug: "Plant a bug: end each offer a day early",
  run(bug) {
    const readings = CASES.map(({ offer, day }) => read(bug ? { ...offer, ends: offer.ends - 1 } : offer, day));
    const list = RULES.map(([name, holds, says]) => {
      const bad = CASES.flatMap((c, i) => (holds(c, readings[i]) ? [] : [i]));
      const [i] = bad;
      return { name, bad: bad.length, first: bad.length ? `First failure: ${CASES[i].offer.code} on ${longDate(CASES[i].day)}. ${says(CASES[i], readings[i])}` : "", unit: ["case", "cases"] as [string, string] };
    });
    // An offer open to both has to turn up under either choice, on every day it is on
    const lost = EVERY_DAY.flatMap((day) => {
      const page = [0, 1].map((who) => new Set(filtered({ who, product: -1, plan: -1, status: "Active" }, day).map((r) => r.code)));
      return OFFERS.filter((offer) => offer.open === "Both" && usable({ offer, day }) && !page.every((found) => found.has(offer.code))).map((o) => `${o.code} on ${longDate(day)}`);
    });
    list.push({ name: "An offer open to both turns up for consumers and for businesses", bad: lost.length, first: lost.length ? `First failure: ${lost[0]}.` : "", unit: ["case", "cases"] });
    return list;
  },
};
