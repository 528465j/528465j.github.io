// Made-up scans, shrunk by random mixes of their pixels, and the rule for how many mixes to keep. Pure functions, no page code.
import { bell, random } from "../lib/random.ts";

/** A slice is 20 pixels each way. The 3-D scans have five slices. */
export const SIDE = 20;
export const SLICES = 5;
export const SCANS = 40;
/** The most numbers the tape can keep: as many as one slice has. */
export const MOST = SIDE * SIDE;
/** The bright spot sits in one of eight places, five scans to each. */
const PLACES = 8;
/** What a stuck pixel reads. The others run from 0 to 99. */
export const STUCK = 999;

export interface Scan {
  place: number;
  pixels: number[];
}
/** One kept number: the pixels it adds (1) and the ones it takes away (-1). */
export type Mix = [pixel: number, sign: number][];

function scans(seed: number, slices: number): Scan[] {
  const r = random(seed);
  const near = (middle: number, spread: number): number => middle + spread * bell(r);
  return Array.from({ length: SCANS }, (_, i) => {
    const place = i % PLACES;
    const turn = (2 * Math.PI * place) / PLACES;
    const [x0, y0] = [near(9.5 + 5.4 * Math.cos(turn), 0.45), near(9.5 + 5.4 * Math.sin(turn), 0.45)];
    const [size, bright, tissue] = [near(1.9, 0.15), near(50, 5), near(32, 2)];
    const [wide, high] = [near(8.9, 0.25), near(8.9, 0.25)];
    const pixels: number[] = [];
    for (let z = 0; z < slices; z++)
      for (let y = 0; y < SIDE; y++)
        for (let x = 0; x < SIDE; x++) {
          const deep = z - (slices - 1) / 2;
          const inside = ((x - 9.5) / wide) ** 2 + ((y - 9.5) / high) ** 2 < 1;
          const spot = bright * Math.exp(-((x - x0) ** 2 + (y - y0) ** 2 + deep ** 2) / (2 * size * size));
          pixels.push(Math.max(0, Math.min(99, Math.round(near(inside ? tissue + spot : 5, 5)))));
        }
    return { place, pixels };
  });
}

/** Each kept number uses about one pixel in `every`, picked at random: half of them added, half taken away. */
export const every = (pixels: number): number => Math.round(Math.sqrt(pixels));
export function draw(seed: number, pixels: number, r = random(seed)): Mix[] {
  const share = 1 / every(pixels);
  return Array.from({ length: MOST }, () => {
    const mix: Mix = [];
    for (let p = 0; p < pixels; p++) {
      const u = r();
      if (u < share) mix.push([p, u < share / 2 ? 1 : -1]);
    }
    return mix;
  });
}

export const shrink = (pixels: number[], mix: Mix[]): number[] => mix.map((m) => m.reduce((sum, [p, sign]) => sum + sign * pixels[p], 0));

/** Every pair of scans, once. */
export const PAIRS: [number, number][] = [];
for (let a = 0; a < SCANS; a++) for (let b = a + 1; b < SCANS; b++) PAIRS.push([a, b]);

const gap = (a: number[], b: number[]): number => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0);

export interface Result {
  /** Nine in ten distances moved by this share or less. */
  nine: number;
  /** The furthest any distance moved. */
  worst: number;
  /** The scan closest to each one. */
  closest: number[];
  /** How many of those have the spot in the same place. */
  right: number;
}

export interface Study {
  scans: Scan[];
  mix: Mix[];
  /** Each scan as mixed numbers, all 400 of them. */
  mixed: number[][];
  /** The distance between each pair of scans, squared, from every pixel. */
  before: number[];
  /** The same from the first 1, 2, 3 and more numbers, before scaling. */
  after: Float64Array[];
  /** The pairs, the most alike first. */
  order: number[];
  /** The closest match by every pixel, and how many are right. */
  closest: number[];
  right: number;
  /** What keeping 1, 2, 3 and more numbers does. */
  kept: Result[];
}

export const NINE = Math.floor(0.9 * PAIRS.length);

/** The scan at the smallest distance from each one. In a tie, the first. */
export function nearest(gaps: ArrayLike<number>): number[] {
  const best = Array<number>(SCANS).fill(Infinity);
  const who = Array<number>(SCANS).fill(-1);
  PAIRS.forEach(([a, b], i) => {
    if (gaps[i] < best[a]) [best[a], who[a]] = [gaps[i], b];
    if (gaps[i] < best[b]) [best[b], who[b]] = [gaps[i], a];
  });
  return who;
}

export function study(list: Scan[], mix: Mix[], mixed = list.map((s) => shrink(s.pixels, mix))): Study {
  const before = PAIRS.map(([a, b]) => gap(list[a].pixels, list[b].pixels));
  const right = (closest: number[]): number => closest.filter((b, a) => list[a].place === list[b].place).length;
  const scale = every(list[0].pixels.length);
  const sum = new Float64Array(PAIRS.length);
  const after = mix.map((_, k) => {
    PAIRS.forEach(([a, b], i) => (sum[i] += (mixed[a][k] - mixed[b][k]) ** 2));
    return sum.slice();
  });
  const kept = after.map((sums, k): Result => {
    const moved = sums.map((x, i) => Math.abs(Math.sqrt((x * scale) / (k + 1) / before[i]) - 1)).sort();
    const closest = nearest(sums);
    return { nine: moved[NINE - 1], worst: moved[moved.length - 1], closest, right: right(closest) };
  });
  const closest = nearest(before);
  const order = PAIRS.map((_, i) => i).sort((a, b) => before[a] - before[b]);
  return { scans: list, mix, mixed, before, after, order, closest, right: right(closest), kept };
}

/** One slice each, 3-D scans, the same slices with an unlucky mix, or with a stuck pixel. */
export type Which = 0 | 1 | 2 | 3;
export const SETS = 4;
const SEEDS = { scans: 9, mix: 26, unlucky: 2, stuck: 1 };

const made: Study[] = [];
export function look(which: Which): Study {
  made[which] ??= (() => {
    const list = scans(SEEDS.scans, which === 1 ? SLICES : 1);
    if (which === 3) {
      const r = random(SEEDS.stuck);
      for (const s of list) s.pixels[Math.floor(r() * MOST)] = STUCK;
    }
    return study(list, draw(which === 2 ? SEEDS.unlucky : SEEDS.mix, list[0].pixels.length));
  })();
  return made[which];
}

/** The rule: the fewest numbers that keep nine in ten distances within the limit, there and at every higher count. None, if even 400 are too few. */
export function fewest(kept: Result[], limit: number): number | null {
  let k = kept.length;
  while (k && kept[k - 1].nine <= limit / 100) k--;
  return k < kept.length ? k + 1 : null;
}
