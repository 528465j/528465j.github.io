// Made-up survey counts for a team of eight, and the rules of the NPS demo.

export const MONTHS = ["January", "February", "March", "April", "May", "June"] as const;
export const NOW = 5;
export const MINIMUM = 10;
/** Star rating and the score it takes. The cut-offs are made up. */
export const STARS: [number, number][] = [[3, 40], [4, 55], [5, 70]];
export const TEAM = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** Advocates, passives and detractors for each consultant, January to June. January is quiet, and F joined in June. */
type Counts = [number, number, number];
const NONE: Counts = [0, 0, 0];
const COUNTS: Counts[][] = [
  [[4, 1, 1], [15, 3, 2], [18, 4, 2], [14, 3, 2], [17, 4, 2], [17, 3, 2]],
  [[6, 2, 1], [16, 6, 3], [18, 5, 3], [18, 7, 3], [20, 7, 3], [18, 6, 3]],
  [[4, 3, 1], [12, 8, 4], [14, 8, 5], [11, 7, 4], [12, 9, 4], [14, 8, 4]],
  [[2, 2, 1], [8, 6, 3], [9, 6, 4], [9, 4, 3], [10, 6, 4], [9, 5, 4]],
  [[5, 1, 1], [12, 6, 5], [18, 3, 1], [14, 5, 5], [16, 4, 1], [17, 5, 3]],
  [NONE, NONE, NONE, NONE, NONE, [4, 0, 0]],
  [[4, 0, 0], [13, 1, 1], [14, 2, 1], [15, 2, 1], [12, 1, 1], [14, 1, 1]],
  [[6, 3, 2], [11, 6, 5], [12, 7, 6], [11, 6, 6], [12, 7, 7], [10, 8, 6]],
];

/** One row per answer: consultant, month, score from 0 to 10. */
export type Row = [number, number, number];
const SCORES = [[10, 9, 10], [8, 7], [5, 3, 6, 0, 4]];
export const ROWS: Row[] = COUNTS.flatMap((months, who) =>
  months.flatMap((counts, month) => counts.flatMap((n, kind) => Array.from({ length: n }, (_, i): Row => [who, month, SCORES[kind][i % SCORES[kind].length]]))),
);

export interface Tally {
  /** Surveys, advocates, passives, detractors. */
  n: number;
  a: number;
  p: number;
  d: number;
}

/** Counts the answers for one consultant, or for the whole store. */
export function tally(month: number, who?: number): Tally {
  const t = { n: 0, a: 0, p: 0, d: 0 };
  for (const [w, m, score] of ROWS) {
    if (m !== month || (who !== undefined && w !== who)) continue;
    t.n++;
    if (score >= 9) t.a++;
    else if (score >= 7) t.p++;
    else t.d++;
  }
  return t;
}

/** Advocates less detractors, as a share of all surveys. Null with no surveys. */
export const nps = (t: Tally): number | null => (t.n ? (100 * (t.a - t.d)) / t.n : null);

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

/** How far the monthly scores move around their own average: the standard deviation, in points. */
export function swing(scores: number[]): number | null {
  if (scores.length < 3) return null;
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length);
}

/** The highest star rating a score reaches. 0 means under three stars. */
export const stars = (score: number): number => STARS.reduce((best, [n, cut]) => (score >= cut ? n : best), 0);
