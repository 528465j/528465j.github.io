import { num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import { keptOf, type State } from "./demo.ts";
import { NINE, PAIRS, SCANS, every, look } from "./model.ts";

export const lab: Lab<State> = {
  tables(s) {
    const { scans, mix } = look(s.which);
    return [
      { name: "pixels", columns: ["scan_id integer", "pixel integer", "value integer"], rows: scans.flatMap((x, i) => x.pixels.map((v, p) => [i + 1, p, v])) },
      { name: "mixes", columns: ["kept_id integer", "pixel integer", "sign integer"], rows: mix.flatMap((m, i) => m.map(([p, sign]) => [i + 1, p, sign])) },
    ];
  },
  params: (s) => ({ ":kept": keptOf(s), ":every": every(look(s.which).scans[0].pixels.length), ":limit": s.limit }),
  about: (s) => `Reads ${num(SCANS * look(s.which).scans[0].pixels.length)} pixels, shrinks ${SCANS} scans and compares every pair, before and after.`,
  agree([r], s) {
    const { nine, worst } = look(s.which).kept[keptOf(s) - 1];
    const near = (a: unknown, b: number): boolean => Math.abs(+a! / 100 - b) < 1e-9;
    const same = r && r.pairs === PAIRS.length && near(r.nine_in_ten_within, nine) && near(r.furthest, worst) && +r.within_limit! >= NINE === nine <= s.limit / 100;
    return same ? `All ${num(PAIRS.length)} distances agree with the demo.` : "The distances do not match the demo.";
  },
};
