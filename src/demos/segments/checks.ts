// What must hold for any number of groups, on all three sets of customers. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { count, num } from "../lib/html.ts";
import { CUSTOMERS, SETS, fitted, scale, segment, stopAt, worked, type Fit, type Which, type Work } from "./model.ts";

const NAMES = ["the sample", "the customers with typing mistakes", "the evenly spread customers"];
const WHICH: Which[] = [0, 1, 2];
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;
const sameGroups = (a: Fit, b: Fit): boolean => a.group.every((g, i) => g === b.group[i]);

/** Every customer against every centre, worked out the long way. */
const strays = (w: Work, f: Fit): number =>
  SETS[0].filter((_, i) => {
    const far = f.centres.map(([a, b]) => Math.hypot(w.x[i] - a, w.y[i] - b));
    return far[f.group[i]] > Math.min(...far) + 1e-9;
  }).length;
const offCentre = (w: Work, f: Fit): boolean =>
  f.centres.some(([a, b], g) => {
    const own = [...f.group.keys()].filter((i) => f.group[i] === g);
    const mean = (v: Float64Array): number => own.reduce((sum, i) => sum + v[i], 0) / own.length;
    return !near(mean(w.x), a) || !near(mean(w.y), b);
  });
/** Customers who sit in a group made mostly of another kind. */
function misplaced(f: Fit): number {
  let own = 0;
  f.centres.forEach((_, g) => {
    const kinds = new Map<number, number>();
    CUSTOMERS.forEach((c, i) => f.group[i] === g && kinds.set(c.kind, (kinds.get(c.kind) ?? 0) + 1));
    own += Math.max(...kinds.values());
  });
  return CUSTOMERS.length - own;
}

export const checks: CheckSet = {
  title: "Checks on the groups",
  over: `one to ten groups on three sets of ${num(CUSTOMERS.length)} customers`,
  bug: "Plant a bug: leave each new centre where it starts",
  run(bug) {
    const sets = WHICH.map((which) => ({ work: worked(which, true), fits: bug ? segment(worked(which, true), 1) : fitted(which, true) }));
    const list: Check[] = [];
    const every = (name: string, holds: (w: Work, f: Fit, k: number, fits: Fit[]) => boolean): void => {
      const bad = sets.flatMap(({ work, fits }, which) => fits.flatMap((f, i) => (holds(work, f, i + 1, fits) ? [] : [`First failure: ${count(i + 1, "group")}, on ${NAMES[which]}.`])));
      list.push({ name, bad: bad.length, first: bad[0] ?? "", unit: ["case", "cases"] });
    };
    every("Every customer is in the group with the nearest centre", (w, f) => !strays(w, f));
    every("Every centre is the average of its own customers", (w, f) => !offCentre(w, f));
    every("One more group always explains more, never less", (_w, f, k, fits) => k === 1 || f.explained > fits[k - 2].explained);

    const cents = segment(scale(CUSTOMERS.map((c) => ({ ...c, age: 12 * c.age, income: 100 * c.income }))), bug ? 1 : Infinity);
    const moved = cents.flatMap((f, i) => (sameGroups(f, sets[0].fits[i]) ? [] : [`First failure: ${count(i + 1, "group")}.`]));
    list.push({ name: "Months for years, or cents for dollars, give the same groups", bad: moved.length, first: moved[0] ?? "", unit: ["case", "cases"] });

    const found = stopAt(sets[0].fits);
    const lost = misplaced(sets[0].fits[found - 1]);
    const ok = found === 5 && lost < 0.05 * CUSTOMERS.length;
    list.push({
      name: "The rule finds the five kinds of customer that were planted, and puts 19 in 20 with their own kind",
      bad: ok ? 0 : 1,
      first: ok ? "" : `It stops at ${count(found, "group")}, with ${count(lost, "customer")} away from their own kind.`,
      unit: ["result", "results"],
    });
    return list;
  },
};
