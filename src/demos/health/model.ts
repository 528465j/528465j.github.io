// Four fair questions about need, answered for seven places from three published sources.
import { BEFORE, NOW, type Published } from "./published.ts";

export const PLACES = [
  { short: "NSW", name: "New South Wales" },
  { short: "Vic", name: "Victoria" },
  { short: "Qld", name: "Queensland" },
  { short: "WA", name: "Western Australia" },
  { short: "SA", name: "South Australia" },
  { short: "Tas", name: "Tasmania" },
  { short: "NT", name: "Northern Territory" },
] as const;
export const [WA, NT] = [3, 6];
export const SURVEYS: Published[] = [NOW, BEFORE];

/** The questions, in the order they sit on the tape. The last stop averages the other four. */
export const [PEOPLE, SHARE, CARE, MISSED, AVERAGE] = [0, 1, 2, 3, 4];

export interface Answer {
  value: number;
  /** 95% margin. 0 for a count of records, which has none. */
  margin: number;
  /** 1 comes first. Places with the same figure share a place. */
  comes: number;
}

/** Most comes first, except for care, where the place reached least does. */
const inOrder = (values: number[], least: boolean): number[] => values.map((v) => 1 + values.filter((w) => (least ? w < v : w > v)).length);

/** Every place's answer to every question: answers(survey, false)[SHARE][NT]. */
export function answers(y: Published, leaveOutBlanks: boolean): Answer[][] {
  const over = y.blank.map((b) => (leaveOutBlanks ? 100 / (100 - b) : 1));
  const figures: [number[], number[]][] = [];
  figures[PEOPLE] = [y.high.map((n) => 1000 * n), y.high.map((n, i) => (1000 * n * y.shareMargin[i]) / y.share[i])];
  figures[SHARE] = [y.share.map((s, i) => s * over[i]), y.shareMargin.map((m, i) => m * over[i])];
  figures[CARE] = [y.care, y.care.map(() => 0)];
  figures[MISSED] = [y.missed, y.missedMargin];
  const four = figures.map(([values, margins], q) => {
    const comes = inOrder(values, q === CARE);
    return values.map((value, i) => ({ value, margin: margins[i], comes: comes[i] }));
  });
  const means = PLACES.map((_, i) => four.reduce((sum, list) => sum + list[i].comes, 0) / four.length);
  const comes = inOrder(means, true);
  return [...four, means.map((value, i) => ({ value, margin: 0, comes: comes[i] }))];
}

/** Two figures are too close to call until they are further apart than both margins allow together. */
export const tooClose = (a: Answer, b: Answer): boolean => (a.value - b.value) ** 2 <= a.margin ** 2 + b.margin ** 2;
