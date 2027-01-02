// The guides as a map: a row for each one and a bar for each word, so you can see what the assistant reads.
import { num } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { OLD_PAGES, PAGES, QUESTIONS, SIZE, WORDS, chunks, outcome, type Page, type Way } from "./model.ts";

interface Spot {
  x: number;
  y: number;
  w: number;
  /** Where its guide starts, under the name if that stands above it. */
  top: number;
}
interface Plan {
  /** The size of the names, smaller when the rows are tight. */
  text: number;
  spots: Spot[];
  names: { text: string; x: number; y: number }[];
  /** The height of a bar, and the distance from one line to the next. */
  bar: number;
  pitch: number;
  /** Whether each name stands above its guide. */
  above: boolean;
  /** Where last year's guides start, when they are there. */
  old: number | null;
}

const plans = new Map<string, Plan>();
/** Places every word: names beside the pages where there's room, above them on a phone, or left out. */
function plan(w: number, h: number, size: number, old: number): Plan {
  const key = `${w} ${h} ${size} ${old}`;
  if (plans.has(key)) return plans.get(key)!;
  const pages: Page[] = old ? [...PAGES, ...OLD_PAGES] : PAGES;
  const gap = old ? size * 1.5 : 0;
  const row = (h - gap) / pages.length;
  const text = Math.max(size * 0.86, Math.min(size, row * 1.07));
  const chars = Math.max(...pages.map((p) => p.words.reduce((n, x) => n + x.length + 1, 0)));
  const wide = text * 11.9;
  const beside = w - wide >= 240 && row >= text * 0.92;
  const above = !beside && row >= text * 1.9;
  const left = beside ? wide : 0;
  const head = above ? text * 1.15 : 0;
  // As many lines a page as it takes for a letter to be wide enough to see.
  let lines = 1;
  while (lines < 4 && (lines * (w - left)) / chars < 1.75) lines++;
  const pitch = Math.min((row - head - (above ? 3 : 1.5)) / lines, 11);
  const plan: Plan = { text, spots: [], names: [], bar: pitch * 0.66, pitch, above, old: old ? row * PAGES.length + gap : null };
  pages.forEach((page, i) => {
    const top = i * row + (i >= PAGES.length ? gap : 0);
    const block = head + lines * pitch;
    const y0 = top + (beside ? (row - block) / 2 : 0);
    if (beside) plan.names.push({ text: page.title, x: 0, y: top + row / 2 + text * 0.34 });
    if (above) plan.names.push({ text: page.title, x: 0, y: top + text * 0.86 });
    // The letter is as wide as it can be with every word on a whole line.
    let unit = (lines * (w - left)) / chars;
    for (;;) {
      const spots: Spot[] = [];
      let [x, line] = [left, 0];
      for (const word of page.words) {
        const long = word.length * unit;
        if (x > left && x + long > w) [x, line] = [left, line + 1];
        spots.push({ x, y: y0 + head + (line + 0.5) * pitch, w: long, top: top + head });
        x += long + unit;
      }
      if (line < lines) {
        plan.spots.push(...spots);
        break;
      }
      unit *= 0.98;
    }
  });
  plans.set(key, plan);
  return plan;
}

export function map(way: Way, q: number, size: Size): string {
  const { w, h, text } = size;
  const { spots, names, bar, pitch, above, old, text: small } = plan(w, h, text, way.old);
  const list = chunks(way);
  const { read, found, kind } = outcome(way, q);
  const { answer } = QUESTIONS[q];
  const f = (n: number): string => n.toFixed(1);
  const seen = new Set(read.flatMap((p) => Array.from({ length: list[p][1] - list[p][0] + 1 }, (_, i) => list[p][0] + i)));
  const drawn = { rest: "", read: "", answer: "", lost: "" };
  spots.forEach((s, i) => {
    const mine = answer && i >= answer[0] && i <= answer[1];
    drawn[mine ? (seen.has(i) ? "answer" : "lost") : seen.has(i) ? "read" : "rest"] += `M${f(s.x)} ${f(s.y)}h${f(s.w)}`;
  });
  const cuts = list.map(([a]) => `M${f(Math.max(1, spots[a].x - 1))} ${f(spots[a].y - pitch * 0.5)}v${f(pitch)}`).join("");
  const box = text * 1.12;
  const placed: [x: number, y: number][] = [];
  const marks = read
    .map((p, i) => {
      const s = spots[list[p][0]];
      // Clear of the name above it, and beside the number of a chunk that starts close by
      let [x, y] = [s.x, above ? Math.max(s.y - box / 2, s.top) : s.y - box / 2];
      while (placed.some(([a, b]) => Math.abs(a - x) < box && Math.abs(b - y) < box)) x += box * 1.12;
      placed.push([x, y]);
      return `<g class="rank"><rect x="${f(x)}" y="${f(y)}" width="${f(box)}" height="${f(box)}"/><text x="${f(x + box / 2)}" y="${f(y + box / 2 + text * 0.35)}" text-anchor="middle">${i + 1}</text></g>`;
    })
    .join("");
  const told = answer ? `The assistant reads ${num(seen.size)} of the guides’ ${num(way.old ? WORDS.length : SIZE)} words, with ${kind === "whole" ? "all" : `${found} of the ${answer[1] - answer[0] + 1} words`} of the answer among them.` : "No guide has the answer.";
  return (
    `<svg data-chart class="book" viewBox="0 0 ${w} ${h}" role="img" aria-label="${told}">` +
    names.map((n) => `<text class="ax" x="${f(n.x)}" y="${f(n.y)}"${small < text ? ` style="font-size:${f(small)}px"` : ""}>${n.text}</text>`).join("") +
    (old === null ? "" : `<text class="tl" x="0" y="${f(old - text * 0.4)}">Last year’s guides</text>`) +
    `<path class="cuts" d="${cuts}"/><g stroke-width="${f(bar)}"><path class="rest" d="${drawn.rest}"/><path class="read" d="${drawn.read}"/><path class="answer" d="${drawn.answer}"/></g>` +
    `<path class="lost" stroke-width="${f(Math.max(1.5, bar * 0.35))}" d="${drawn.lost}"/>${marks}</svg>`
  );
}
