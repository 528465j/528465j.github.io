// What each model makes, beside the eight groups it should copy, and every score so far above the tape.
import { count, num, pct } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { CLOSE, EVERY, GROUPS, LAST, MIDDLES, fair, groupOf, type Judged, type Point } from "./model.ts";

/** From the middle of a panel to its edge. Points past the frame sit on it. */
const REACH = 13.4;
export const past = (points: readonly Point[]): boolean => points.some(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) > REACH);

export interface Side {
  name: string;
  points: readonly Point[];
  judged: Judged;
}

function panel({ name, points, judged }: Side, x0: number, y0: number, side: number, text: number): string {
  const unit = side / 2 / REACH;
  const at = (v: number): number => Math.max(-REACH + 0.2, Math.min(REACH - 0.2, v)) * unit;
  const [cx, cy] = [x0 + side / 2, y0 + side / 2];
  const X = (x: number): string => (cx + at(x)).toFixed(1);
  const Y = (y: number): string => (cy - at(y)).toFixed(1);
  const dot = Math.max(3.4, side / 64);
  const drawn = (inside: boolean): string => points.filter((p) => groupOf(p) >= 0 === inside).map(([x, y]) => `M${X(x)} ${Y(y)}h0`).join("");
  // Each group's count sits towards the middle of the ring, where there is always room.
  const far = side < 230 ? 0 : 1 - (CLOSE * unit + text * 0.95) / (10 * unit);
  const full = MIDDLES.map((_, g) => judged.counts[g] >= fair(points.length));
  const rings = MIDDLES.map(([x, y], g) => `<circle class="${full[g] ? "ring" : "ring empty"}" cx="${X(x)}" cy="${Y(y)}" r="${(CLOSE * unit).toFixed(1)}"/>`).join("");
  const counts = far && MIDDLES.map(([x, y], g) => `<text class="${full[g] ? "tl" : "ax"}" x="${X(x * far)}" y="${(cy - at(y * far) + text * 0.35).toFixed(1)}" text-anchor="middle">${judged.counts[g]}</text>`).join("");
  const short = side < 230;
  return (
    `<text><tspan class="tl" x="${x0.toFixed(1)}" y="${(y0 - text * 1.75).toFixed(1)}">${name}</tspan>` +
    `<tspan class="ax" x="${x0.toFixed(1)}" y="${(y0 - text * 0.5).toFixed(1)}">${pct(judged.inside, 0)} ${short ? "" : `of ${num(points.length)} points `}inside a group</tspan></text>` +
    `<rect class="frame" x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>${rings}` +
    `<path class="out" stroke-width="${dot.toFixed(1)}" d="${drawn(false)}"/><path class="in" stroke-width="${dot.toFixed(1)}" d="${drawn(true)}"/>${counts || ""}`
  );
}

export function rings(sides: Side[], size: Size): string {
  const { w, h, text } = size;
  const head = text * 2.75;
  const gap = Math.max(14, w * 0.04);
  const side = Math.min(h - head, (w - gap) / 2);
  const left = (i: number): number => (w - 2 * side - gap) / 4 + i * (side + gap + (w - 2 * side - gap) / 2);
  const told = sides.map(({ name, judged }) => `${name}: ${pct(judged.inside, 0)} of points inside a group, ${count(judged.filled, "group")} of ${GROUPS} filled`).join(". ");
  return `<svg data-chart class="rings" viewBox="0 0 ${w} ${h}" role="img" aria-label="${told}.">${sides.map((s, i) => panel(s, left(i), head, side, text)).join("")}</svg>`;
}

/** Every score as a line above the tape, one for each model, as tall as the higher of the two. */
export function scores(ours: Judged[], plain: Judged[], step: number, track: number, lift: number): string {
  const top = Math.max(...ours.map((c) => c.total), ...plain.map((c) => c.total));
  const y = (v: number): number => 28 + (1 - v / top) * (lift - 36);
  const x = (check: number): number => (check * EVERY) / LAST;
  const line = (list: Judged[], cls: string): string =>
    `<polyline class="${cls}" points="${list.map((c, i) => `${(x(i) * track).toFixed(1)},${y(c.total).toFixed(1)}`).join(" ")}"/>`;
  const dots = (list: Judged[], cls: string): string =>
    list.map((c, i) => `<i class="${cls}${i * EVERY === step ? " now" : ""}" data-k="${cls}${i}" style="left:${(100 * x(i)).toFixed(2)}%;top:${y(c.total).toFixed(1)}px"></i>`).join("");
  return (
    `<div class="path-up scored" data-k="scores" role="img" aria-label="At step ${num(step)}, the first model scores ${ours[step / EVERY].total.toFixed(1)} and the plain GAN ${plain[step / EVERY].total.toFixed(1)}. Lower is better.">` +
    `<svg data-k="lines" viewBox="0 0 ${track} ${lift}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${line(plain, "later")}${line(ours, "done")}</svg>` +
    `${dots(plain, "p")}${dots(ours, "o")}<span class="path-up__name" data-k="name" style="${step / LAST < 0.5 ? "right" : "left"}:0">Score: lower is better</span></div>`
  );
}
