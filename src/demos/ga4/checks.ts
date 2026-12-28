// Rules that must hold on every date range. They run in the build, in the tests and on the page.
import type { CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { DAYS, ROWS, rate, span, type Rated } from "./model.ts";

/** Site totals counted a second way, straight from the rows. */
const site = [2, 3].map((field) => {
  const t = new Int32Array(DAYS + 1);
  for (const row of ROWS) t[row[1] + 1] += row[field];
  for (let d = 1; d <= DAYS; d++) t[d] += t[d - 1];
  return t;
});

const RULES: [string, (r: Rated, a: number, b: number) => boolean][] = [
  ["The floor is never under 10 sessions", (r) => r.floor >= 10],
  ["Past 10,000 sessions, the floor is exactly 0.1%", (r) => r.total <= 10000 || r.floor === 0.001 * r.total],
  ["The bar equals engaged sessions ÷ sessions, counted a second way", (r, a, b) => r.bar === (site[1][b + 1] - site[1][a]) / (site[0][b + 1] - site[0][a])],
  ["No page under the floor is rated, and every other page is", (r) => r.pages.every((p) => (p.group !== "none") === (p.s >= r.floor && p.s > 0))],
  [
    "The median leaves half the rated pages on each side",
    (r) => {
      const s = r.pages.filter((p) => p.rated);
      return s.filter((p) => p.s >= r.median).length * 2 >= s.length && s.filter((p) => p.s <= r.median).length * 2 >= s.length;
    },
  ],
];

export const checks: CheckSet = {
  title: "Checks on every date range",
  over: `all ${num((DAYS * (DAYS + 1)) / 2)} date ranges in the sample`,
  bug: "Plant a bug: drop the minimum of 10 sessions",
  run(bug) {
    const list = RULES.map(([name]) => ({ name, bad: 0, first: "" }));
    for (let a = 0; a < DAYS; a++)
      for (let b = a; b < DAYS; b++) {
        const r = rate(a, b, bug ? { minSessions: 0 } : {});
        RULES.forEach(([, holds], i) => {
          if (holds(r, a, b)) return;
          if (!list[i].bad++) list[i].first = `First failure: ${span(a, b)}, where the floor was ${r.floor.toFixed(1)} sessions.`;
        });
      }
    return list.map((c) => ({ ...c, unit: ["date range", "date ranges"] }));
  },
};
