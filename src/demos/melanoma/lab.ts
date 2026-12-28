import { num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import type { State } from "./demo.ts";
import { SETS, cheapest, cost, every } from "./model.ts";

const cutOf = (s: State): number => (s.at === s.miss ? s.cut : cheapest(SETS[s.which], s.miss));

export const lab: Lab<State> = {
  tables: (s) => [{ name: "images", columns: ["image_id integer", "melanoma integer", "score integer"], rows: SETS[s.which].map((x) => [x.id, +x.melanoma, x.score]) }],
  params: (s) => ({ ":cutoff": cutOf(s), ":miss_cost": s.miss }),
  about: (s) => `Reads ${num(SETS[s.which].length)} images and tries every cut-off from 1 to 100.`,
  agree(rows, s) {
    const best = cheapest(SETS[s.which], s.miss);
    const want = [...new Set([best, cutOf(s)])];
    const same = want.filter((cut) => {
      const t = every(SETS[s.which])[cut - 1];
      const r = rows.find((x) => x.cutoff === cut);
      return r && r.found === t.found && r.missed === t.missed && r.needless === t.needless && r.total_cost === cost(t, s.miss) && (r.place === 1) === (cut === best);
    }).length;
    const which = want.length > 1 ? "both cut-offs" : "the cut-off";
    return same === want.length && rows.length === same ? `All figures match the demo for ${which}.` : `${same} of ${want.length} cut-offs match the demo.`;
  },
};
