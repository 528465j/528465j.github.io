// What must hold for the published figures and for the order made from them. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { AVERAGE, CARE, NT, PLACES, SURVEYS, WA, answers, tooClose } from "./model.ts";
import { AIHW, type Published } from "./published.ts";

const VIC = 1;
const total = (list: number[]): number => list.reduce((a, b) => a + b, 0);
/** The share left once people with no score are taken out of the count. */
const answered = (share: number, blank: number): number => (100 * share) / (100 - blank);

export const checks: CheckSet = {
  title: "Checks on the figures",
  over: "seven places in two surveys, with two years of Medicare records",
  bug: "Plant a bug: type Victoria’s 39.8% as 38.9%",
  run(bug) {
    const [now, before] = SURVEYS;
    const years: Published[] = bug ? [{ ...now, share: now.share.with(VIC, 38.9) }, before] : SURVEYS;
    const list: Check[] = [];
    const add = (name: string, bad: string[], unit: [string, string]): void => void list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${bad[0]}.` : "", unit });
    /** Every question in both years, with the blanks counted and left out. */
    const orders = years.flatMap((y) => [false, true].flatMap((drop) => answers(y, drop).map((all, q) => ({ all, q, name: `question ${q + 1}, ${y.year}` }))));

    add(
      "Each share matches its own count of adults, within half a point",
      years.flatMap((y) =>
        PLACES.flatMap((p, i) => {
          const own = (100 * y.high[i]) / (y.high[i] + y.lower[i] + y.noScore[i]);
          return Math.abs(own - y.share[i]) <= 0.5 ? [] : [`${p.name} in ${y.year} says ${y.share[i]}%, but its counts give ${own.toFixed(1)}%`];
        }),
      ),
      ["figure", "figures"],
    );
    add(
      "The seven places leave a small remainder of Australia’s count, which is the ACT",
      years.flatMap((y) =>
        (["high", "lower", "noScore"] as const).flatMap((k) => {
          const rest = y.all[k] - total(y[k]);
          return rest >= -0.05 && rest <= 0.03 * y.all[k] ? [] : [`${y.year} leaves ${rest.toFixed(1)} thousand`];
        }),
      ),
      ["count", "counts"],
    );
    const [wa, all] = [answered(years[0].share[WA], years[0].blank[WA]), answered(years[0].all.share, years[0].all.blank)];
    add(
      `Leaving out the blanks turns this source’s figures into the other official ones: ${AIHW.wa}% for Western Australia, ${AIHW.all}% for Australia`,
      [...(Math.round(wa) === AIHW.wa ? [] : [`Western Australia comes to ${wa.toFixed(1)}%`]), ...(Math.round(all) === AIHW.all ? [] : [`Australia comes to ${all.toFixed(1)}%`])],
      ["figure", "figures"],
    );
    add(
      "Every order starts at first, and a tie shares a position",
      orders.flatMap(({ all, q, name }) => {
        const sorted = all.map((a) => a.value).sort((a, b) => (q === CARE || q === AVERAGE ? a - b : b - a));
        return all.every((a) => a.comes === 1 + sorted.indexOf(a.value)) ? [] : [name];
      }),
      ["order", "orders"],
    );
    add(
      "Too close to call works both ways, and never covers a gap wider than the two margins added",
      orders.flatMap(({ all, name }) => (all.every((a) => all.every((b) => tooClose(a, b) === tooClose(b, a) && (!tooClose(a, b) || Math.abs(a.value - b.value) <= a.margin + b.margin + 1e-9))) ? [] : [name])),
      ["order", "orders"],
    );
    add(
      "The Northern Territory comes 5th, last, first and last in both surveys, with the blanks or without",
      years.flatMap((y) => [false, true].flatMap((drop) => (answers(y, drop).slice(0, AVERAGE).map((l) => l[NT].comes).join() === "5,7,1,7" ? [] : [y.year]))),
      ["case", "cases"],
    );
    return list;
  },
};
