// What a chart gets back from the model: its measures, once for each mark along its axis.
import { chartOf } from "./charts.ts";
import { valueHere } from "./context.ts";
import { AGES, ALL, LIFE_PERIODS, LIFE_PLACES, MEASURED, PLACES, PREJUDICE_YEARS, REASONS, SEXES, WINDOWS } from "./data.ts";
import type { State } from "./demo.ts";
import { figOf } from "./files.ts";
import type { MeasureName } from "./measures.ts";
import { lifeFor, placeName } from "./model.ts";
import { windowOf } from "./report.ts";
import { ALL_GROUPS, AREAS_BRIEF, AUSTRALIA, MET, MISSED_COUNSELLOR, MISSED_GP, SURVEY, US, type Filter } from "./tables.ts";
import { shownAs, valueOf } from "./values.ts";

export interface Result {
  columns: string[];
  rows: { cells: string[]; mine: boolean }[];
  /** What the filters leave in, for every row. */
  within: string;
}
interface Mark {
  name: string;
  filter: Filter;
  /** The place on the tape, or the figure that is followed. */
  mine?: boolean;
}
type Axis = [column: string, marks: Mark[], within: string];

/** The marks of a chart. Two of the charts show one thing in several ways, so they have none. */
export function axisOf(n: number, s: State): Axis | null {
  const [here, period, sex] = [PLACES[s.place], WINDOWS[windowOf(s)], SEXES[s.sex]];
  const life = lifeFor(s.place);
  const key = (p: number): string => (p === ALL ? AUSTRALIA : PLACES[p].short);
  const now = { Periods: [period], Places: [here.short], People: [US] };
  const lives = { Places: [key(life.place)], People: [US], Groups: [sex] };
  const groups = (names: readonly string[]): Axis => ["Group", names.map((name) => ({ name, filter: { ...now, Groups: [name] } })), `${here.name}, ${period}`];
  const reasons = (first: number): Axis => ["Answer", REASONS.map((name, i) => ({ name, filter: { Places: now.Places, People: now.People, Answers: [first + 1 + i] } })), `${here.name}, ${SURVEY}`];
  const over = (periods: string[], followed = false): Axis => ["Period", periods.map((p, i) => ({ name: p, filter: { ...lives, Periods: [p] }, mine: followed && i === MEASURED - 1 })), `${placeName(life.place)}, ${sex.toLowerCase()}`];
  switch (n) {
    case 1:
      return groups(SEXES);
    case 2:
      return ["Place", PLACES.map((p, i) => ({ name: p.short, filter: { ...now, Places: [p.short], Groups: [ALL_GROUPS] }, mine: i === s.place })), `Every place, ${period}`];
    case 3:
      return groups(AGES);
    case 4:
      return groups(AREAS_BRIEF);
    case 5:
      return reasons(MISSED_GP);
    case 6:
      return reasons(MISSED_COUNSELLOR);
    case 7:
      return ["Period", PREJUDICE_YEARS.map((name) => ({ name, filter: { Periods: [name], Places: now.Places, People: now.People, Answers: [MET] } })), here.name];
    case 9:
      return ["Place", LIFE_PLACES.map((p) => ({ name: key(p), filter: { ...lives, Periods: [LIFE_PERIODS[MEASURED - 1]], Places: [key(p)] }, mine: p === life.place })), `${sex}, ${LIFE_PERIODS[MEASURED - 1]}`];
    case 10:
      return over(LIFE_PERIODS);
    case 11:
      return over(LIFE_PERIODS.slice(0, MEASURED), figOf(s).chart === n);
    default:
      return null;
  }
}

export function resultOf(n: number, s: State): Result {
  const c = chartOf(n);
  const measures = [c.measure, ...c.also].filter((m) => m !== "Place shown") as MeasureName[];
  const axis = axisOf(n, s);
  if (axis) {
    const [column, marks, within] = axis;
    return { columns: [column, ...measures], rows: marks.map((m) => ({ cells: [m.name, ...measures.map((x) => shownAs(x, valueOf(x, m.filter)))], mine: !!m.mine })), within };
  }
  const at = { ...s, chart: n, measure: "" };
  return {
    columns: ["Measure", PLACES[s.place].short],
    rows: measures.map((m) => ({ cells: [m, shownAs(m, valueHere(m, at))], mine: m === c.measure && n === figOf(s).chart })),
    within: `${PLACES[s.place].name}, ${n === 8 ? SURVEY : WINDOWS[windowOf(s)]}`,
  };
}
