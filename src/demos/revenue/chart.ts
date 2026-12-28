// The change between two weeks as blocks from one level to the other, and every week's takings above the tape.
import { esc, num } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { WEEKS, total, type Reasons, type Week } from "./model.ts";

export const money = (x: number): string => `$${num(Math.abs(x))}`;
/** +$1,754 or −$4,733, with a real minus sign. */
export const signed = (x: number): string => (x ? `${x > 0 ? "+" : "\u2212"}${money(x)}` : "$0");
export const cents = (x: number): string => `$${x.toFixed(2)}`;
const f = (n: number): string => n.toFixed(1);

export type Key = keyof Reasons | "average";
export interface Block {
  key: Key;
  name: string;
  /** For a narrow screen. */
  brief: string;
  /** Whole dollars. All the blocks together make the change. */
  amount: number;
  /** What moved, in a few words. */
  note: string;
}

const RANGES = [4000, 8000, 16_000, 24_000, 32_000, 48_000];
/** Starts at the takings of the week it is compared with, and climbs or falls to the chosen week's. A report that is held back gives no reasons. */
export function bridge(was: Week, now: Week, list: Block[], before: string, open: string, held: boolean, size: Size): string {
  const { w, h, text } = size;
  const wide = w >= 560;
  const [left, foot, top] = [text * 2.9, text * (wide ? 2.9 : 1.7), text * 0.6];
  const levels = list.reduce((all, b) => [...all, all.at(-1)! + b.amount], [was.takings]);
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  const range = RANGES.find((x) => x >= (high - low) * 1.25 + 1000) ?? RANGES.at(-1)!;
  const base = (low + high - range) / 2;
  const y = (v: number): number => top + (1 - (v - base) / range) * (h - top - foot);
  const col = (w - left) / (list.length + 2);
  const step = range / 4;
  let grid = "";
  for (let v = Math.ceil(base / step) * step; v <= base + range; v += step) grid += `<path class="gr" d="M${f(left)} ${f(y(v))}H${w}"/><text class="ax" x="0" y="${f(y(v) + text * 0.35)}">$${v / 1000}k</text>`;
  const middle = (i: number): string => f(left + col * (i + 0.5));
  const name = (i: number, words: string, note = ""): string =>
    `<text class="tl" x="${middle(i)}" y="${f(h - foot + text * 1.3)}" text-anchor="middle">${words}</text>${wide && note ? `<text class="ax" x="${middle(i)}" y="${f(h - foot + text * 2.5)}" text-anchor="middle">${note}</text>` : ""}`;
  // On a phone the columns are narrow, so a week's total sits on the other side of its line from the amount beside it.
  const level = (i: number, v: number, words: string, beside: number, me = ""): string =>
    `<path class="end${me}" d="M${f(left + col * i + 3)} ${f(y(v))}h${f(col - 6)}"/><text class="amount" x="${middle(i)}" y="${f(y(v) + (wide || beside < 0 ? -text * 0.6 : text * 1.25))}" text-anchor="middle">${money(v)}</text>${name(i, words, held && me ? "so far" : "")}`;
  const body = list
    .map((b, i) => {
      const [y0, y1] = [y(levels[i]), y(levels[i + 1])].sort((p, q) => p - q);
      const x0 = left + col * (i + 1) + col * 0.14;
      const label = b.amount < 0 ? y1 + text * 1.15 : y0 - text * 0.5;
      return (
        `<g class="block${b.amount < 0 ? " less" : ""}${open === b.key ? " on" : ""}" data-set="${esc(JSON.stringify({ chip: b.key }))}">` +
        `<path class="join" d="${i ? "" : `M${f(left + col - 3)} ${f(y(levels[0]))}H${f(x0)}`}M${f(x0 + col * 0.72)} ${f(y(levels[i + 1]))}h${f(col * 0.28 + (i === list.length - 1 ? 3 - col * 0.14 : 0))}"/>` +
        `<rect class="hit" x="${f(left + col * (i + 1))}" y="0" width="${f(col)}" height="${h}"/>` +
        `<rect x="${f(x0)}" y="${f(y0)}" width="${f(col * 0.72)}" height="${f(Math.max(b.amount ? 2.5 : 1.5, y1 - y0))}"/>` +
        `${held ? "" : `<text class="amount" x="${middle(i + 1)}" y="${f(label)}" text-anchor="middle">${signed(b.amount)}</text>`}${name(i + 1, wide ? b.name : b.brief, held ? "" : b.note)}</g>`
      );
    })
    .join("");
  const told = `${before}: ${money(was.takings)}. ${held ? "Held back: Saturday is missing. " : list.map((b) => `${b.name}: ${signed(b.amount)}. `).join("")}This week${held ? " so far" : ""}: ${money(now.takings)}.`;
  const stamp = held ? `<text class="gw" x="${f(left + 8)}" y="${f(top + text * 1.9)}">Held back: Saturday is missing</text>` : "";
  return `<svg data-chart class="bridge${held ? " held" : ""}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(told)}">${grid}${level(0, was.takings, wide ? before : "Then", list[0].amount)}${body}${level(list.length + 1, now.takings, wide ? "This week" : "Now", list.at(-1)!.amount, " me")}${stamp}</svg>`;
}

/** A little above the best week in either year. */
const TALL = 54_000;
const ROOM = 22;
/** Every week's takings, with the two that are compared picked out. A year back, each week has a line for the year before. */
export function weeks(week: number, takings: number, back: 0 | 1, track: number, lift: number): string {
  const each = track / WEEKS;
  const y = (v: number): number => lift - (v / TALL) * (lift - ROOM);
  const bar = (i: number, v: number): string => `M${f((i + 0.12) * each)} ${lift}V${f(y(v))}h${f(each * 0.76)}V${lift}z`;
  const line = (i: number): string => `M${f(i * each)} ${f(y(total(i - WEEKS).takings))}h${f(each)}`;
  const others = Array.from({ length: WEEKS }, (_, i) => i).filter((i) => i !== week);
  const before = back ? -1 : week - 1;
  const full = total(week).takings;
  return (
    `<div class="path-up weeks" data-k="weeks"><svg viewBox="0 0 ${track} ${lift}" preserveAspectRatio="none" aria-hidden="true" focusable="false">` +
    `<path d="${others.filter((i) => i !== before).map((i) => bar(i, total(i).takings)).join("")}"/>` +
    `<path class="was" d="${before >= 0 ? bar(before, total(before).takings) : ""}"/>` +
    `<path class="due" d="${takings < full ? bar(week, full) : ""}"/><path class="now" d="${bar(week, takings)}"/>` +
    `<path class="year" d="${back ? others.map(line).join("") : ""}"/><path class="year me" d="${back ? line(week) : ""}"/></svg>` +
    `<span class="path-up__name" data-k="name" style="${week < WEEKS / 2 ? "right" : "left"}:0">${back && track < 700 ? "Line: the year before" : `Takings each week${back ? ", and a line for the year before" : ""}`}</span></div>`
  );
}
