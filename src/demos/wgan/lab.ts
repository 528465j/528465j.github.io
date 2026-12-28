import { count, num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import { stepOf, type State } from "./demo.ts";
import { CLOSE, EVERY, GROUPS, MIDDLES, REAL, made, report, stopAt } from "./model.ts";

export const lab: Lab<State> = {
  tables: (s) => [
    {
      name: "points",
      columns: ["source text", "step integer", "x real", "y real"],
      rows: [
        ...REAL.map(([x, y]) => ["real", null, x, y]),
        ...made("wasserstein", s.start, s.which, s.few).flatMap((points, i) => points.map(([x, y]) => ["made", i * EVERY, x, y])),
      ],
    },
    { name: "middles", columns: ["group_id integer", "x real", "y real"], rows: MIDDLES.map(([x, y], g) => [g + 1, x, y]) },
  ],
  params: (s) => ({ ":step": stepOf(s), ":limit": s.limit, ":close": CLOSE, ":groups": GROUPS }),
  about(s) {
    const checks = made("wasserstein", s.start, s.which, s.few);
    return `Reads ${num(REAL.length)} real points and ${num(checks.length * checks[0].length)} made ones, and judges all ${count(checks.length, "check")}.`;
  },
  agree(rows, s) {
    const checks = report("wasserstein", s.start, s.which, s.few);
    const first = stopAt(checks, s.limit);
    const want = [...new Set(first === null ? [stepOf(s)] : [stepOf(s), first])].sort((a, b) => a - b);
    const near = (a: unknown, b: number): boolean => Math.abs(+a! - b) < 1e-6;
    // With no good check there is no first step, so the query has nothing to put beside the others.
    const same =
      rows.length === want.length &&
      rows.every((r, i) => {
        const c = checks[want[i] / EVERY];
        return r.step === want[i] && near(r.score, c.total) && r.filled === c.filled && near(r.inside_percent, 100 * c.inside) && (r.stop_here === 1) === (want[i] === first);
      });
    return same ? "All rows agree with the demo." : "The rows do not match the demo.";
  },
};
