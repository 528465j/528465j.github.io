// Made-up images with a made-up model's scores, and the rule for where to set the cut-off. Pure functions, no page code.
import { bell, mix, random } from "../lib/random.ts";

export interface Scored {
  id: number;
  melanoma: boolean;
  /** How sure the model is, out of 100. */
  score: number;
}

/** Where scores fall before they are squeezed into 0 to 100: the middle, then the spread. */
const YES: [number, number] = [0.5, 1.3];
const NO: [number, number] = [-2.2, 1.1];
/** A new camera makes every image look a little less like melanoma to the model. */
const DRIFT = 0.8;

const squeeze = (x: number): number => Math.round(100 / (1 + Math.exp(-x)));
const r = random(21);
const draw = (n: number, [middle, spread]: [number, number]): number[] => Array.from({ length: n }, () => middle + spread * bell(r));
const [found, clear, spare] = [draw(40, YES), draw(960, NO), draw(30, NO)];
const images = (yes: number[], no: number[], drift = 0): Scored[] =>
  [...yes.map((x) => ({ melanoma: true, x })), ...no.map((x) => ({ melanoma: false, x }))].map(({ melanoma, x }, i) => ({ id: i + 1, melanoma, score: squeeze(x - drift) }));

const SAMPLE = images(found, clear);
/** Every fourth melanoma, from the least to the most obvious, among more harmless images. */
const RARER = images([...found].sort((a, b) => a - b).filter((_, i) => i % 4 === 2), [...clear, ...spare]);
const CAMERA = images(found, clear, DRIFT);
/** The same scores, handed out again without looking. */
const dealt = mix(SAMPLE.map((x) => x.score), random(26));
const GUESSED = SAMPLE.map((x, i) => ({ ...x, score: dealt[i] }));

/** Which images: the sample, a clinic where melanoma is rarer, a new camera, or a model that guesses. */
export const SETS = [SAMPLE, RARER, CAMERA, GUESSED] as const;
export type Which = 0 | 1 | 2 | 3;

export interface Tally {
  /** Melanomas at or above the cut-off, and below it. */
  found: number;
  missed: number;
  /** Harmless images at or above the cut-off, and below it. */
  needless: number;
  clear: number;
}

/** The rule's first half: flag every image that scores the cut-off or more. `on` is off only when a bug is planted. */
export function tally(list: readonly Scored[], cut: number, on = true): Tally {
  const t = { found: 0, missed: 0, needless: 0, clear: 0 };
  for (const x of list) {
    const flagged = on ? x.score >= cut : x.score > cut;
    if (x.melanoma) flagged ? t.found++ : t.missed++;
    else flagged ? t.needless++ : t.clear++;
  }
  return t;
}

/** What a cut-off costs, counted in needless checks. */
export const cost = (t: Tally, miss: number): number => t.missed * miss + t.needless;

export const accuracy = (t: Tally): number => (t.found + t.clear) / (t.found + t.missed + t.needless + t.clear);
/** Of the images flagged, the share that are melanoma. Nothing flagged, no answer. */
export const precision = (t: Tally): number | null => (t.found + t.needless ? t.found / (t.found + t.needless) : null);
/** Of the melanomas, the share that were flagged. */
export const recall = (t: Tally): number => t.found / (t.found + t.missed);
export const f1 = (t: Tally): number => (2 * t.found) / (2 * t.found + t.needless + t.missed);

/** Every cut-off from 1 to 100, worked out once for each set. */
const seen = new Map<readonly Scored[], Tally[]>();
export function every(list: readonly Scored[]): Tally[] {
  if (!seen.has(list)) seen.set(list, Array.from({ length: 100 }, (_, i) => tally(list, i + 1)));
  return seen.get(list)!;
}

/** The rule's second half: the cut-off that costs least. In a tie the lower one wins, because it finds more. */
export function cheapest(list: readonly Scored[], miss: number): number {
  const costs = every(list).map((t) => cost(t, miss));
  return costs.indexOf(Math.min(...costs)) + 1;
}

/** How often a melanoma outscores a harmless image, over every pair. A tie counts as half. */
export function auc(list: readonly Scored[]): number {
  const [yes, no] = [list.filter((x) => x.melanoma), list.filter((x) => !x.melanoma)];
  let wins = 0;
  for (const a of yes) for (const b of no) wins += a.score > b.score ? 1 : a.score === b.score ? 0.5 : 0;
  return wins / yes.length / no.length;
}
