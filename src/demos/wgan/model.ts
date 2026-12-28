// Two small models learning to copy a ring of points, and three ways to judge what they make. Pure functions, no page code.
// scripts/train-ring.py trained them and wrote runs.json. The demo replays what each one made at every check.
import { bell, random } from "../lib/random.ts";
import data from "./runs.json" with { type: "json" };

export type Point = readonly [x: number, y: number];
/** Steps between checks, and the number of checks. */
export const EVERY = data.every;
export const CHECKS = 13;
export const LAST = EVERY * (CHECKS - 1);
/** Points saved at each check, and how few the demo can score instead. */
export const SHOWN = data.shown;
export const FEW = 20;
export const STARTS = 8;

/** The real points sit in eight groups around a ring. A made point is inside a group when it's this close to the middle. */
export const GROUPS = 8;
const RADIUS = 10;
const SPREAD = 0.6;
export const CLOSE = 3 * SPREAD;
export const MIDDLES: Point[] = Array.from({ length: GROUPS }, (_, g) => {
  const turn = (2 * Math.PI * g) / GROUPS;
  return [RADIUS * Math.cos(turn), RADIUS * Math.sin(turn)];
});
const r = random(5);
export const REAL: Point[] = Array.from({ length: 400 }, (_, i) => {
  const [x, y] = MIDDLES[i % GROUPS];
  return [x + SPREAD * bell(r), y + SPREAD * bell(r)];
});
/** Real points from every second group, and none from the others. */
export const HALF: Point[] = REAL.filter((_, i) => i % 2 === 0).slice(0, SHOWN);

/** As trained, the Wasserstein GAN without its penalty, with 100 times the penalty, or the copy of four groups in its place. */
export type Which = 0 | 1 | 2 | 3;
const PENALTIES = [0.1, 0, 10];
export type Model = "wasserstein" | "plain";

const ready = new Map<string, Point[][]>();
/** What a model made at every check. Each coordinate was saved as one byte: eighths, from -16. */
function saved(model: Model, start: number, penalty: number | null): Point[][] {
  const key = `${model} ${start} ${penalty}`;
  if (!ready.has(key)) {
    const run = data.runs.find((x) => x.model === model && x.start === start && x.penalty === penalty)!;
    const bytes = Uint8Array.from(atob(run.points), (c) => c.charCodeAt(0));
    const point = (i: number): Point => [bytes[2 * i] / 8 - 16, bytes[2 * i + 1] / 8 - 16];
    ready.set(key, Array.from({ length: CHECKS }, (_, check) => Array.from({ length: SHOWN }, (_, i) => point(check * SHOWN + i))));
  }
  return ready.get(key)!;
}
/** Every check of one model. Only the first start was trained with other penalties. */
export function made(model: Model, start: number, which: Which, few = 0): Point[][] {
  const all = model === "plain" ? saved("plain", start, null) : which === 3 ? Array<Point[]>(CHECKS).fill(HALF) : saved("wasserstein", which ? 1 : start, PENALTIES[which]);
  return few ? all.map((points) => points.slice(0, FEW)) : all;
}

export interface Shape {
  /** The average point. */
  x: number;
  y: number;
  /** How far the points spread across, up and down, and both together. */
  xx: number;
  yy: number;
  xy: number;
}
export function shape(points: readonly Point[]): Shape {
  const mean = (of: (p: Point) => number): number => points.reduce((sum, p) => sum + of(p), 0) / points.length;
  const [x, y] = [mean((p) => p[0]), mean((p) => p[1])];
  return { x, y, xx: mean((p) => (p[0] - x) ** 2), yy: mean((p) => (p[1] - y) ** 2), xy: mean((p) => (p[0] - x) * (p[1] - y)) };
}

/** The Fréchet distance, the sum inside FID: how far apart the averages are, plus how different the spreads are. */
export function score(a: Shape, b: Shape, averages = true): { gap: number; spread: number; total: number } {
  const gap = averages ? (a.x - b.x) ** 2 + (a.y - b.y) ** 2 : 0;
  const size = (s: Shape): number => s.xx * s.yy - s.xy ** 2;
  const both = Math.sqrt(a.xx * b.xx + a.yy * b.yy + 2 * a.xy * b.xy + 2 * Math.sqrt(Math.max(0, size(a) * size(b))));
  // Rounding can leave a hair below zero when the two shapes are the same.
  const spread = Math.max(0, a.xx + a.yy + b.xx + b.yy - 2 * both);
  return { gap, spread, total: gap + spread };
}
export const TRUTH = shape(REAL);

export interface Judged {
  gap: number;
  spread: number;
  total: number;
  /** How many points are inside each group. */
  counts: number[];
  /** Groups holding at least a fifth of their fair share of points. */
  filled: number;
  /** The share of points inside any group. */
  inside: number;
}

export const fair = (points: number): number => points / GROUPS / 5;
export const groupOf = ([x, y]: Point): number => MIDDLES.findIndex(([a, b]) => (x - a) ** 2 + (y - b) ** 2 <= CLOSE ** 2);
export function judge(points: readonly Point[]): Judged {
  const counts = Array<number>(GROUPS).fill(0);
  for (const p of points) {
    const g = groupOf(p);
    if (g >= 0) counts[g]++;
  }
  const inside = counts.reduce((a, b) => a + b, 0) / points.length;
  return { ...score(shape(points), TRUTH), counts, filled: counts.filter((n) => n >= fair(points.length)).length, inside };
}

const judged = new Map<string, Judged[]>();
/** Every check of one model, judged once. */
export function report(model: Model, start: number, which: Which, few = 0): Judged[] {
  const key = `${model} ${start} ${model === "plain" ? 0 : which} ${few}`;
  if (!judged.has(key)) judged.set(key, made(model, start, which, few).map(judge));
  return judged.get(key)!;
}

/** The rule: the first check with all eight groups filled and enough of the points inside them. */
export function stopAt(checks: readonly Judged[], limit: number): number | null {
  const i = checks.findIndex((c) => c.filled === GROUPS && c.inside >= limit / 100);
  return i < 0 ? null : i * EVERY;
}
