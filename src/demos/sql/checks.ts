// What must hold whichever way the five fixes run. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { FIXES, MONTHS, PRICES, SAMPLE, byLooks, clean, monthOf, total, type Fix, type Line } from "./model.ts";

/** What each month really came to: every order that a customer placed, less every refund. */
const TRUTH = MONTHS.map((_, i) => SAMPLE.events.reduce((sum, e) => (e.month === i + 1 && !e.tester ? sum + e.dollars : sum), 0));

const orders = <T>(list: T[]): T[][] => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])));
const money = (x: number): string => `$${num(x)}`;
const { rows } = SAMPLE;

/** Rows kept, plus rows dropped by each fix on its own turn, must come to the rows loaded. */
function lostRows(fixes: Fix[]): number {
  let lines: Line[] = clean(rows, []);
  let dropped = 0;
  for (const f of fixes) {
    const after = f.run(lines);
    dropped += lines.length - after.length;
    lines = after;
  }
  return Math.abs(rows.length - dropped - lines.length);
}

export const checks: CheckSet = {
  title: "Checks on the clean rows",
  over: `${num(rows.length)} rows, and all 120 ways to order the five fixes`,
  bug: "Plant a bug: call it a copy when the customer, day and amount match",
  run(bug) {
    const fixes = bug ? [byLooks, ...FIXES.slice(1)] : FIXES;
    const list: Check[] = [];
    const add = (name: string, bad: string[], unit: [string, string]): void => void list.push({ name, bad: bad.length, first: bad[0] ?? "", unit });
    const once = clean(rows, fixes);
    const { all } = total(once);

    add(
      "Each clean month matches what customers really paid",
      MONTHS.flatMap((m, i) => (all[i] === TRUTH[i] ? [] : [`First failure: ${m} comes to ${money(all[i])} instead of ${money(TRUTH[i])}.`])),
      ["month", "months"],
    );
    add(
      "Any order of the five fixes gives the same months",
      orders(fixes).flatMap((o) => (total(clean(rows, o)).all.every((x, i) => x === all[i]) ? [] : [`First failure: ${o.map((f) => f.name.toLowerCase()).join(", ")}.`])),
      ["order", "orders"],
    );
    add(
      "Loading any month’s file a second time changes nothing",
      MONTHS.flatMap((m, i) => (total(clean([...rows, ...rows.filter((x) => monthOf(x, true) === i + 1)], fixes)).all.every((x, k) => x === all[k]) ? [] : [`First failure: ${m}.`])),
      ["file", "files"],
    );
    add(
      "Every row is kept, or dropped by one fix",
      orders(fixes).flatMap((o) => (lostRows(o) ? [`First failure: ${o.map((f) => f.name.toLowerCase()).join(", ")}.`] : [])),
      ["order", "orders"],
    );
    add(
      "Every amount left is a price on the list, in a month that has happened",
      once.flatMap((x) => (PRICES.includes(Math.abs(x.amount)) && x.month >= 1 && x.month <= 6 ? [] : [`First failure: order ${x.order}.`])),
      ["row", "rows"],
    );
    return list;
  },
};
