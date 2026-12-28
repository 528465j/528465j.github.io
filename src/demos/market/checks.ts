// What must hold whenever the report is run. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { DAYS, LEAST, TODAY, WINDOWS, answer, date, known, report, sold, type Ask, type Sale } from "./model.ts";

const ASKS: Ask[] = WINDOWS.flatMap((days) => ([0, 1] as const).flatMap((typo) => DAYS.map((day) => ({ day, days, typo }))));
const named = (a: Ask): string => `${date(a.day)}, ${a.days} days back${a.typo ? ", with a price typed wrong" : ""}`;

/** Runs the report on a later day. The planted bug: it takes every sale it can see, and forgets to ask when each went on record. */
const rerun = (ask: Ask, on: number, bug: boolean): Sale[] => (bug ? sold(ask).filter((s) => s.recorded <= on) : known(ask).filter((s) => s.recorded <= on));

export const checks: CheckSet = {
  title: "Checks on the report",
  over: `${ASKS.length.toLocaleString("en-AU")} reports: every date, looking back 30, 60 and 90 days, with and without a price typed wrong`,
  bug: "Plant a bug: forget to ask when each sale went on record",
  run(bug) {
    const list: Check[] = [];
    const each = (name: string, holds: (a: Ask, used: Sale[]) => boolean): void => {
      const bad = ASKS.filter((a) => !holds(a, rerun(a, TODAY, bug)));
      list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${named(bad[0])}.` : "", unit: ["report", "reports"] });
    };
    each("Run again a week later, a month later and today, a report gives the same answer", (a, used) => {
      const first = answer(rerun(a, a.day, bug));
      return [a.day + 7, a.day + 30].every((on) => answer(rerun(a, on, bug)).middle === first.middle) && answer(used).middle === first.middle;
    });
    each("No report uses a sale that wasn’t on record by its date", (a, used) => used.every((s) => s.recorded <= a.day));
    each("No report uses a sale from outside its days, or uses one twice", (a, used) => used.every((s) => s.sold <= a.day && s.sold > a.day - a.days) && new Set(used.map((s) => s.id)).size === used.length);
    each("At least half the prices are at or below the middle, and half at or above it", (a, used) => {
      const { middle } = answer(used);
      return middle === null || (2 * used.filter((s) => s.price <= middle).length >= used.length && 2 * used.filter((s) => s.price >= middle).length >= used.length);
    });
    each(`Fewer than ${LEAST} sales gives no price, and ${LEAST} or more always gives one`, (a) => (report(a).sales < LEAST) === (report(a).middle === null));
    return list;
  },
};
