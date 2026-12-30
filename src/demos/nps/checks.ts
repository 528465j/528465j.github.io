// What must hold for every person, month and target. Runs in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { MONTHS, SURVEYS, TEAM } from "./data.ts";
import { kindOf, needed, score, tally, type Tally } from "./model.ts";

interface Case {
  who: number;
  month: number;
  target: number;
  t: Tally;
}
const CASES: Case[] = TEAM.flatMap((_, who) =>
  MONTHS.flatMap((_, month) => {
    const t = tally([month], who);
    return t.n ? Array.from({ length: 101 }, (_, target) => ({ who, month, target, t })) : [];
  }),
);

/** The same sum in decimals: 0.55 instead of 55. It looks right, and it is sometimes one too many. */
function inDecimals(t: Tally, target: number): number | null {
  const goal = target / 100;
  const gap = goal * t.n - (t.a - t.d);
  if (gap <= 0) return 0;
  return goal >= 1 ? null : Math.ceil(gap / (1 - goal));
}

/** Net and surveys after x more advocates, compared with the target in whole numbers. */
const reaches = (t: Tally, x: number, target: number): boolean => 100 * (t.a - t.d + x) >= target * (t.n + x);

const RULES: [string, (c: Case, x: number | null) => boolean][] = [
  ["The number of advocates given reaches the target", (c, x) => x === null || reaches(c.t, x, c.target)],
  ["One advocate fewer would miss it", (c, x) => !x || !reaches(c.t, x - 1, c.target)],
  ["It is nought only when the score is already there", (c, x) => (x === 0) === score(c.t)! >= c.target],
  ["Only a target of 100 is ever out of reach", (c, x) => (x === null) === (c.target === 100 && c.t.a < c.t.n)],
];

export const checks: CheckSet = {
  title: "Checks on every target",
  over: `${num(CASES.length)} cases: every person, month and target from 0 to 100`,
  bug: "Plant a bug: work in decimals, with 0.55 instead of 55",
  run(bug) {
    const answers = CASES.map((c) => (bug ? inDecimals : needed)(c.t, c.target));
    const list = RULES.map(([name, holds]) => {
      const bad = CASES.filter((c, i) => !holds(c, answers[i]));
      const [first] = bad;
      return {
        name,
        bad: bad.length,
        first: first ? `First failure: ${TEAM[first.who]} in ${MONTHS[first.month]}, at a target of ${first.target}. It gives ${answers[CASES.indexOf(first)]} instead of ${needed(first.t, first.target)}.` : "",
        unit: ["case", "cases"] as [string, string],
      };
    });
    const apart = MONTHS.filter((_, m) => {
      const rows = SURVEYS.filter((s) => s.month === m);
      const of = (kind: string): number => rows.filter((s) => kindOf(s.score) === kind).length;
      const all = tally([m]);
      return all.n !== rows.length || all.a !== of("Advocate") || all.p !== of("Passive") || all.d !== of("Detractor");
    });
    list.push({ name: "The store’s counts match the surveys, counted a second way", bad: apart.length, first: apart.length ? `First failure: ${apart[0]}.` : "", unit: ["month", "months"] });
    return list;
  },
};
