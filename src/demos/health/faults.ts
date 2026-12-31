// Three ways a published table can go wrong on its way into the model, each as one changed row. The checks have to catch all three.
import { IN_TOTAL, LIFE_PERIODS, MEASURED, PLACES, SEXES, WINDOWS } from "./data.ts";
import type { Fault, State } from "./demo.ts";
import { lifeFor } from "./model.ts";
import type { MeasureName } from "./measures.ts";
import { windowOf } from "./report.ts";
import { ALL_GROUPS, AUSTRALIA, FACTS, US, type Table, type Value } from "./tables.ts";

/** Two digits that change places: 276 is typed as 267. */
export function mistyped(n: number): number {
  const d = String(n).split("");
  for (let i = d.length - 1; i; i--)
    if (d[i] !== d[i - 1]) {
      [d[i - 1], d[i]] = [d[i], d[i - 1]];
      return +d.join("");
    }
  return n + 1;
}
/** Two letters that change places: NSW is typed as NWS. */
export const misspelt = (place: string): string => place.slice(0, -2) + place.at(-1) + place.at(-2);

/** The place whose count goes wrong. Only five places are part of a published total, so for the other three it’s New South Wales. */
export const typoAt = (place: number): number => (IN_TOTAL.includes(place) ? place : 0);

/** Which check catches it. */
export const CAUGHT: Record<Exclude<Fault, "">, MeasureName> = { swap: "Limits out of order", typo: "Off the published total", name: "Rows with no place" };

const put = (r: Value[], ...changes: [number, Value][]): Value[] => r.map((v, i) => (changes.find(([k]) => k === i) ?? [i, v])[1]);
const with1 = (t: Table, is: (r: Value[]) => boolean, change: (r: Value[]) => Value[]): Table => ({ ...t, rows: t.rows.map((r) => (is(r) ? change(r) : r)) });
/** The three tables of figures as they arrive, with the fault that is switched on. */
export function factsFor(s: State): Table[] {
  const [Deaths, Survey, Life] = FACTS;
  const count = (place: number) => (r: Value[]): boolean => r[0] === WINDOWS[windowOf(s)] && r[1] === PLACES[place].short && r[2] === US && r[3] === ALL_GROUPS;
  switch (s.fault) {
    case "typo":
      return [with1(Deaths, count(typoAt(s.place)), (r) => put(r, [4, mistyped(r[4] as number)])), Survey, Life];
    case "name":
      return [with1(Deaths, count(s.place), (r) => put(r, [1, misspelt(r[1] as string)])), Survey, Life];
    case "swap": {
      const { own } = lifeFor(s.place);
      const place = own ? PLACES[s.place].short : AUSTRALIA;
      return [Deaths, Survey, with1(Life, (r) => r[0] === LIFE_PERIODS[MEASURED - 1] && r[1] === place && r[2] === US && r[3] === SEXES[s.sex], (r) => put(r, [5, r[6]], [6, r[5]]))];
    }
    default:
      return FACTS;
  }
}
