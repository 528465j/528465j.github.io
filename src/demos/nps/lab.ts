import { count, num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { MONTHS, ROWS, TEAM, needed, nps, tally } from "./model.ts";

export const lab: Lab<State> = {
  tables: () => [{ name: "surveys", columns: ["consultant text", "month text", "score integer"], rows: ROWS.map(([w, m, score]) => [TEAM[w], MONTHS[m], score]) }],
  params: (s) => ({ ":month": MONTHS[s.month], ":target": s.target, ":minimum": s.min }),
  about: (s) => `Reads ${num(ROWS.length)} answers, for ${MONTHS[s.month]} and a target of ${s.target}.`,
  agree(rows, s) {
    const team = TEAM.map((t, w) => ({ t, x: tally(s.month, w) })).filter(({ x }) => x.n);
    const same = team.filter(({ t, x }) => {
      const row = rows.find((r) => r.consultant === t);
      const held = x.n < s.min;
      return row && row.surveys === x.n && row.score === (held ? null : Math.round(nps(x)!)) && row.advocates_needed === (held ? null : needed(x, s.target));
    }).length;
    return same === team.length && rows.length === team.length ? `All ${count(same, "consultant")} match the demo.` : `${same} of ${count(team.length, "consultant")} match the demo.`;
  },
};
