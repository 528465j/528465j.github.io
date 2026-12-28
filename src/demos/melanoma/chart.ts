// Every image as a dot, in two piles: flagged, and left alone.
import { num } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import type { Tally } from "./model.ts";

/** Columns left empty between the two piles. */
const GAP = 1.5;

export function piles(t: Tally, size: Size): string {
  const { w, h, text } = size;
  const top = text * 2.8;
  const total = t.found + t.missed + t.needless + t.clear;
  // The most rows that still fit, so the dots are as large as they can be and never change size.
  let [rows, cell] = [1, 0];
  for (let n = 5; n <= 60; n++) {
    const wide = Math.min((h - top) / n, w / (Math.ceil(total / n) + 1 + GAP));
    if (wide > cell) [rows, cell] = [n, wide];
  }
  const start = t.found + t.needless ? Math.ceil((t.found + t.needless) / rows) + GAP : 0;
  const line = (from: number, n: number, column: number): string => {
    let d = "";
    for (let i = from; i < from + n; i++) d += `M${((column + Math.floor(i / rows) + 0.5) * cell).toFixed(1)} ${(top + ((i % rows) + 0.5) * cell).toFixed(1)}h0`;
    return d;
  };
  const dots = (cls: string, first: string): string => `<path class="${cls}" d="${first}" stroke-width="${(cell * 0.74).toFixed(1)}"/>`;
  const label = (x: number, n: number, name: string, are: number, anchor: string): string =>
    `<text x="${x.toFixed(1)}" text-anchor="${anchor}"><tspan class="tl" x="${x.toFixed(1)}" y="${(text * 0.95).toFixed(1)}">${name}: ${num(n)}</tspan><tspan class="ax" x="${x.toFixed(1)}" y="${(text * 2.15).toFixed(1)}">${num(are)} ${are === 1 ? "is" : "are"} melanoma</tspan></text>`;
  // The second label starts over its own pile, unless that would run off the right or into the first label.
  const wide = text * 8.6;
  const x = start ? Math.max(start * cell, wide) : 0;
  const second = x + wide > w ? label(w, t.missed + t.clear, "Left alone", t.missed, "end") : label(x, t.missed + t.clear, "Left alone", t.missed, "start");
  return (
    `<svg data-chart class="piles" viewBox="0 0 ${w} ${h}" role="img" aria-label="Flagged: ${num(t.found + t.needless)} images, ${t.found} of them melanoma. Left alone: ${num(t.missed + t.clear)}, ${t.missed} of them melanoma.">` +
    dots("no", line(t.found, t.needless, 0) + line(t.missed, t.clear, start)) +
    dots("yes", line(0, t.found, 0) + line(0, t.missed, start)) +
    (start ? label(0, t.found + t.needless, "Flagged", t.found, "start") : "") +
    second +
    "</svg>"
  );
}
