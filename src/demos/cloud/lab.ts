import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { CRITERIA, PLATFORMS, score } from "./model.ts";

export const lab: Lab<State> = {
  tables: (s) => [
    { name: "ratings", columns: ["criterion text", "platform text", "rating text"], rows: CRITERIA.flatMap((c) => c.ratings.map(([r], p) => [c.name, PLATFORMS[p], r])) },
    { name: "weights", columns: ["criterion text", "weight integer"], rows: CRITERIA.map((c, i) => [c.name, s.w[i]]) },
  ],
  params: () => ({}),
  about: () => "Reads the 21 ratings and the weights set above.",
  agree(rows, s) {
    const { totals } = score(s.w);
    const same = rows.filter((r) => totals[PLATFORMS.indexOf(r.platform as any)] === r.points).length;
    return same === 3 && rows.length === 3 ? "All three totals match the demo." : `${same} of the 3 totals match the demo.`;
  },
};
