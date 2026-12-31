// What the report, the semantic model and the checks all read. A place is its number in PLACES, and ALL is Australia.
import { ACT, ALL, COUNSELLOR, DEATHS, DISTRESS, GAP, GAP_LIMITS, GP, IN_TOTAL, LIFE_PLACES, MEASURED, NT, PLACES, PREJUDICE, RATE, WINDOWS } from "./data.ts";

export type Cell = number | null;
export const LAST = WINDOWS.length - 1;
export const placeName = (p: number): string => (p === ALL ? "Australia" : PLACES[p].name);
/** The two territories take “the” inside a sentence. */
export const inWords = (p: number): string => (p === ACT || p === NT ? `the ${placeName(p)}` : placeName(p));

/** 1 comes first. Places with the same figure share a place, and a place without a figure has none. */
export const ranks = (values: Cell[]): Cell[] => values.map((v) => (v === null ? null : 1 + values.filter((w) => w !== null && w > v).length));
export const countOf = (values: Cell[]): number => values.filter((v) => v !== null).length;
export const topOf = (values: Cell[]): number => ranks(values).indexOf(1);
export const nth = (n: number): string => `${n}${["th", "st", "nd", "rd"][n] ?? "th"}`;
/** “most”, “2nd most” or “fewest”, out of the places that have a figure. */
export const standing = (rank: number, of: number, most: string, least: string): string => (rank === 1 ? most : rank === of ? least : `${nth(rank)} ${most}`);
/** Starts a sentence. */
export const start = (words: string): string => words[0].toUpperCase() + words.slice(1);

/** Two survey figures are too close to call until they are further apart than their margins allow together. */
export const tooClose = (a: number, am: number, b: number, bm: number): boolean => (a - b) ** 2 <= am ** 2 + bm ** 2;

/** Life expectancy is published for four places and Australia. The rest are shown Australia’s, and told so. */
export interface Shown {
  /** Where it sits in LIFE_PLACES. */
  at: number;
  place: number;
  /** The place asked for has figures of its own. */
  own: boolean;
}
export function lifeFor(place: number): Shown {
  const at = LIFE_PLACES.indexOf(place);
  return at < 0 ? { at: LIFE_PLACES.length - 1, place: ALL, own: false } : { at, place, own: true };
}

/** The straight line that fits a set of evenly spaced points best, as DAX’s LINESTX draws it. */
export function fit(values: number[]): (x: number) => number {
  const n = values.length;
  const [mx, my] = [(n - 1) / 2, values.reduce((a, b) => a + b) / n];
  let [up, across] = [0, 0];
  values.forEach((v, x) => {
    up += (x - mx) * (v - my);
    across += (x - mx) ** 2;
  });
  return (x) => my + (up / across) * (x - mx);
}
/** The measured gaps of one sex in one of LIFE_PLACES, oldest first. */
export const gaps = (sex: number, at: number): number[] => GAP[sex].slice(0, MEASURED).map((row) => row[at]);
/** Our own straight line through them, at any of the six periods. */
export const onLine = (sex: number, at: number, period: number): number => fit(gaps(sex, at))(period);

// ---------- Seven fair questions about need, answered for every place ----------

export interface Ask {
  id: string;
  name: string;
  /** What someone deciding where help goes would ask. */
  ask: string;
  /** The chart it is answered in. */
  chart: number;
  values: Cell[];
  margins?: Cell[];
  /** What follows the number, if anything. */
  unit: string;
  digits: number;
}
const each = PLACES.map((_, p) => p);
/** The gap for males. Females put the four places in the same order. */
const gapNow = (sex: number): Cell[] => each.map((p) => (LIFE_PLACES.includes(p) ? GAP[sex][MEASURED - 1][LIFE_PLACES.indexOf(p)] : null));
const gapMargin = (sex: number): Cell[] => each.map((p) => (LIFE_PLACES.includes(p) ? (GAP_LIMITS[sex][LIFE_PLACES.indexOf(p)][1] - GAP_LIMITS[sex][LIFE_PLACES.indexOf(p)][0]) / 2 : null));
const own = (row: Cell[]): Cell[] => row.slice(0, ALL);

export const ASKS: Ask[] = [
  { id: "count", name: "Suicide deaths", ask: "Where are there the most?", chart: 2, values: own(DEATHS[LAST]), unit: "", digits: 0 },
  { id: "rate", name: "Deaths per 100,000", ask: "Where is the risk highest?", chart: 2, values: own(RATE[LAST]), unit: "", digits: 1 },
  { id: "distress", name: "High distress", ask: "Where is it most common?", chart: 8, values: own(DISTRESS.share), margins: own(DISTRESS.margin), unit: "%", digits: 1 },
  { id: "gp", name: "Missed a GP", ask: "Where do people go without?", chart: 5, values: own(GP.share), margins: own(GP.margin), unit: "%", digits: 1 },
  { id: "counsellor", name: "Missed a counsellor", ask: "Where is support missed?", chart: 6, values: own(COUNSELLOR.share), margins: own(COUNSELLOR.margin), unit: "%", digits: 1 },
  { id: "prejudice", name: "Racial prejudice", ask: "Where is it met most?", chart: 7, values: own(PREJUDICE.at(-1)!.share), margins: own(PREJUDICE.at(-1)!.margin), unit: "%", digits: 0 },
  { id: "gap", name: "Life expectancy gap", ask: "Where are most years lost?", chart: 9, values: gapNow(0), margins: gapMargin(0), unit: " years", digits: 1 },
];
export const gapFor = gapNow;

/** The places that can’t be told apart from the first one, once the margins are counted. */
export function near(a: Ask): number[] {
  const top = topOf(a.values);
  if (!a.margins) return [];
  return each.filter((p) => p !== top && a.values[p] !== null && tooClose(a.values[top]!, a.margins![top]!, a.values[p]!, a.margins![p]!));
}

/** The published total, less the five places it is made of. Nought when every count was typed right. */
export const totalOff = (deaths: number[]): number => deaths[ALL] - IN_TOTAL.reduce((n, p) => n + deaths[p], 0);
