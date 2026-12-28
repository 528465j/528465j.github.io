import { count, num } from "../lib/html.ts";
import type { Lab } from "../lib/lab.ts";
import { placeOf, type State } from "./demo.ts";
import { PLACES, SURVEYS, answers, tooClose } from "./model.ts";

const every = SURVEYS.flatMap((y) => PLACES.map((p, i) => ({ y, i, place: p.name })));
const tables = [
  { name: "distress", columns: ["survey text", "place text", "people integer", "share real", "margin real", "no_score real"], rows: every.map(({ y, i, place }) => [y.year, place, Math.round(1000 * y.high[i]), y.share[i], y.shareMargin[i], y.blank[i]]) },
  { name: "medicare", columns: ["period text", "place text", "reached real"], rows: every.map(({ y, i, place }) => [y.year, place, y.care[i]]) },
  { name: "went_without", columns: ["survey text", "place text", "share real", "margin real"], rows: every.map(({ y, i, place }) => [y.year, place, y.missed[i], y.missedMargin[i]]) },
];

export const lab: Lab<State> = {
  tables: () => tables,
  params: (s) => ({ ":question": s.q + 1, ":place": PLACES[placeOf(s)].name, ":survey": SURVEYS[s.before].year, ":leave_out_blanks": s.drop }),
  about: () => `Reads ${num(tables.reduce((n, t) => n + t.rows.length, 0))} published rows from three sources.`,
  agree(rows, s) {
    const list = answers(SURVEYS[s.before], !!s.drop)[s.q];
    const me = placeOf(s);
    const near = (a: unknown, b: number): boolean => Math.abs(+a! - b) <= 1e-9 * Math.max(1, Math.abs(b));
    const same = list.filter((a, i) => {
      const r = rows.find((x) => x.place === PLACES[i].name);
      return r && near(r.answer, a.value) && near(r.margin, a.margin) && r.comes === a.comes && r.too_close === +(i !== me && tooClose(a, list[me]));
    }).length;
    return same === list.length && rows.length === same ? `All ${count(same, "place")} match the demo.` : `${same} of ${count(list.length, "place")} match the demo.`;
  },
};
