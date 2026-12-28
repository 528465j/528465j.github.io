// What must hold whatever the records say. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { COUNTS, claimsFor, counted, figures, judge, right, room, within, type Claim, type Figures, type Result } from "./model.ts";

type Case = { people: number | null; exact: 0 | 1 };
const CASES: Case[] = ([0, 1] as const).flatMap((exact) => [null, ...COUNTS].map((people) => ({ people, exact })));
const named = ({ people, exact }: Case): string => `${people === null ? "no count" : `${people} volunteers`}${exact ? ", with no rounding" : ""}`;

/** The planted bug: a claim is only stopped if it's outside its range, and a missing figure is outside nothing. */
const lenient = (claim: Claim, known: Figures): Result => (known.has(claim.measure) ? judge(claim, known) : "stays");

export const checks: CheckSet = {
  title: "Checks on the checker",
  over: `every count from ${COUNTS[0]} to ${COUNTS.at(-1)} and a missing one, with rounding and without`,
  bug: "Plant a bug: let a claim through when its record is missing",
  run(bug) {
    const rule = bug ? lenient : judge;
    const list: Check[] = [];
    const each = (name: string, holds: (c: Case, claims: Claim[], known: Figures) => boolean): void => {
      const bad = CASES.filter((c) => !holds(c, claimsFor(c.exact), figures(c.people)));
      list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${named(bad[0])}.` : "", unit: ["case", "cases"] });
    };
    each("No claim stays without a record", (_, claims, known) => claims.every((c) => known.has(c.measure) || rule(c, known) !== "stays"));
    each("Every claim that stays has a figure inside the range its words allow", (_, claims, known) => claims.every((c) => rule(c, known) !== "stays" || within(known.get(c.measure) ?? NaN, c)));
    each("Check the fixed draft again, and every fixed line stays", ({ people, exact }, claims, known) => claims.every((c) => rule(c, known) !== "fixed" || within(known.get(c.measure)!, right(c.line, people!, exact))));
    each("Losing the count never lets another claim through", (_, claims, known) => claims.every((c) => rule(c, figures(null)) !== "stays" || rule(c, known) === "stays"));
    each("A claim stays while the count is under its bar, and only then", ({ people }, claims, known) =>
      claims.filter(counted).every((c) => {
        const [least, most] = room(c)!;
        return (rule(c, known) === "stays") === (people !== null && people >= least && people <= most);
      }),
    );
    return list;
  },
};
