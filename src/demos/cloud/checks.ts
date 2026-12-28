// What must hold for the recommendation to stand. Runs in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { CRITERIA, ONCE, PLATFORMS, POINTS, points, score, tipping } from "./model.ts";

/** Every way to include or leave out the seven criteria. */
const SETS = Array.from({ length: 2 ** CRITERIA.length }, (_, k) => CRITERIA.map((_, c) => (k >> c) & 1));
const names = (w: number[]): string => CRITERIA.filter((_, c) => !w[c]).map((x) => x.name.toLowerCase()).join(", ");

export const checks: CheckSet = {
  title: "Checks on the recommendation",
  over: `all ${SETS.length} ways to include or leave out a criterion`,
  bug: "Plant a bug: treat a weight of 0 as missing, and count it once",
  run(bug) {
    const add = (w: number[]) => score(bug ? w.map((n) => n || 1) : w);
    const out = (n: number) => SETS.filter((w) => w.filter((x) => !x).length === n);
    const check = (name: string, cases: number[][], holds: (w: number[]) => boolean, unit: [string, string] = ["combination", "combinations"]) => {
      const bad = cases.filter((w) => !holds(w));
      return { name, bad: bad.length, first: bad.length ? `First failure: leaving out ${names(bad[0]) || "nothing"}.` : "", unit };
    };
    const leads = (w: number[]) => add(w).lead.join() === "0";
    return [
      check("Every platform has a rating and a reason on every criterion", [ONCE], () => CRITERIA.every((x) => x.ratings.length === PLATFORMS.length && x.ratings.every(([r, why]) => r in POINTS && why))),
      check("Points added by rating match points added by criterion", SETS, (w) =>
        PLATFORMS.every((_, p) => 2 * CRITERIA.filter((x, c) => w[c] && x.ratings[p][0] === "best").length + CRITERIA.filter((x, c) => w[c] && x.ratings[p][0] === "adequate").length === add(w).totals[p]),
      ),
      check("Leave out any one criterion and Snowflake still leads", out(1), leads),
      check("Leave out any two and Snowflake still leads", out(2), leads),
      check("One step before each tipping point, the leader still leads", CRITERIA.map((_, c) => ONCE.map((_, i) => (i === c ? 1 : 0))), (only) => {
        const c = only.indexOf(1);
        const tip = tipping(ONCE, c);
        return !tip || (leads(ONCE.map((w, i) => (i === c ? tip.at - 1 : w))) && add(ONCE.map((w, i) => (i === c ? tip.at : w))).lead.length > 1 && points(c, tip.platform) > points(c, 0));
      }),
    ];
  },
};
