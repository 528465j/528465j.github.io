// The rules behind the report, in one place. The charts, the model, the code and the questions all read from here.
import { MONTHS, STARS, SURVEYS, TEAM, YEAR, quarterOf, type Survey } from "./data.ts";

/** Surveys, advocates, passives and detractors. */
export interface Tally {
  n: number;
  a: number;
  p: number;
  d: number;
}
export type Kind = "Advocate" | "Passive" | "Detractor";
export const kindOf = (score: number): Kind => (score >= 9 ? "Advocate" : score >= 7 ? "Passive" : "Detractor");

const put = (t: Tally, score: number): void => {
  t.n++;
  if (score >= 9) t.a++;
  else if (score >= 7) t.p++;
  else t.d++;
};
const empty = (): Tally => ({ n: 0, a: 0, p: 0, d: 0 });
/** Counted once for each person and month, because every chart needs them. */
const BY: Tally[][] = TEAM.map(() => MONTHS.map(empty));
for (const s of SURVEYS) put(BY[s.who][s.month], s.score);

/** The counts for one person, or for the whole store, over some months. `sent` is a survey added on the page. */
export function tally(months: readonly number[], who?: number, sent?: Survey): Tally {
  const t = empty();
  for (const w of who === undefined ? TEAM.keys() : [who])
    for (const m of months) {
      const x = BY[w][m];
      t.n += x.n;
      t.a += x.a;
      t.p += x.p;
      t.d += x.d;
    }
  if (sent && months.includes(sent.month) && (who === undefined || who === sent.who)) put(t, sent.score);
  return t;
}

/** Advocates less detractors, as a share of all surveys. Null when nobody answered. */
export const score = (t: Tally): number | null => (t.n ? (100 * (t.a - t.d)) / t.n : null);

/** The highest star rating a score reaches. 0 means under three stars. */
export const stars = (s: number): number => STARS.reduce((best, [n, cut]) => (s >= cut ? n : best), 0);

/**
 * How many advocates in a row bring the score up to the target. Each one adds 1 to the top and 1 to the
 * bottom, so (net + x) ÷ (n + x) = target. Whole numbers all the way: in decimals, 1 − 0.8 is a hair
 * under 0.2, and rounding up then gives one advocate too many. Null means no number is enough.
 */
export function needed(t: Tally, target: number): number | null {
  const gap = target * t.n - 100 * (t.a - t.d);
  if (gap <= 0) return 0;
  return target >= 100 ? null : Math.ceil(gap / (100 - target));
}

/** Each month's score, leaving out the months with no surveys. */
export const path = (months: readonly number[], who?: number, sent?: Survey): [number, number][] =>
  months.flatMap((m): [number, number][] => {
    const s = score(tally([m], who, sent));
    return s === null ? [] : [[m, s]];
  });

/** The last month's score less the first month's. A month with no surveys counts as 0, as it does in the real report. */
export function change(months: readonly number[], who?: number, sent?: Survey): number {
  const at = (m: number): number => score(tally([m], who, sent)) ?? 0;
  return at(months.at(-1)!) - at(months[0]);
}

/** A swing needs three months to mean anything. */
export const LEAST = 3;
export const mean = (list: number[]): number | null => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
/** How far the monthly scores sit from their own average: the standard deviation, in points. */
export function swing(scores: number[]): number | null {
  if (scores.length < LEAST) return null;
  const middle = mean(scores)!;
  return Math.sqrt(scores.reduce((a, b) => a + (b - middle) ** 2, 0) / scores.length);
}

/** The months a pair of slicers leaves in. Quarter 0 is both, and a month outside the quarter means all of it. */
export function monthsOf(quarter: number, month: number): number[] {
  const all = [...MONTHS.keys()].filter((m) => !quarter || quarterOf(m) === quarter);
  return all.includes(month) ? [month] : all;
}
export const spanName = (months: readonly number[]): string => (months.length === 1 ? MONTHS[months[0]] : `${MONTHS[months[0]]} to ${MONTHS[months.at(-1)!]}`);
export const periodName = (months: readonly number[]): string => `${spanName(months)} ${YEAR}`;

/** Everything the report shows about one person. */
export interface Reading extends Tally {
  who: number;
  name: string;
  score: number | null;
  stars: number;
  /** Advocates required to reach 3, 4 and 5 stars. Null with no surveys. */
  need: (number | null)[];
}
export const read = (months: readonly number[], who: number, sent?: Survey): Reading => {
  const t = tally(months, who, sent);
  const s = score(t);
  return { ...t, who, name: TEAM[who], score: s, stars: s === null ? 0 : stars(s), need: STARS.map(([, cut]) => (t.n ? needed(t, cut) : null)) };
};
export interface Course {
  who: number;
  name: string;
  path: [number, number][];
  by: number;
  average: number | null;
  swing: number | null;
}
export const course = (months: readonly number[], who: number, sent?: Survey): Course => {
  const line = path(months, who, sent);
  const scores = line.map(([, s]) => s);
  return { who, name: TEAM[who], path: line, by: change(months, who, sent), average: mean(scores), swing: swing(scores) };
};
