// Draws the customers as dots, the groups as straight cuts between them, and what each group is worth. Returns SVG as text.
import { esc, num, pct } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { SETS, fitted, groups, nameOf, worked, type Which } from "./model.ts";

type Point = [number, number];
const f = (n: number): string => n.toFixed(1);
export const thousands = (dollars: number): string => `$${num(1000 * Math.round(dollars / 1000))}`;

/** The part of the plot that is closer to one centre than to any other. */
function cell(centres: Point[], own: number, box: Point[]): Point[] {
  const [a, b] = centres[own];
  let shape = box;
  centres.forEach(([p, q], other) => {
    if (other === own) return;
    // Below nought on our side of the cut, above it on theirs.
    const side = ([x, y]: Point): number => 2 * (x * (p - a) + y * (q - b)) - (p * p + q * q - a * a - b * b);
    shape = shape.flatMap((to, i) => {
      const from = shape[(i + shape.length - 1) % shape.length];
      const [s, t] = [side(from), side(to)];
      const cut: Point[] = s < 0 !== t < 0 ? [[from[0] + ((to[0] - from[0]) * s) / (s - t), from[1] + ((to[1] - from[1]) * s) / (s - t)]] : [];
      return t < 0 ? [...cut, to] : cut;
    });
  });
  return shape;
}

const AGES: Point = [15, 95];
/** Round steps up the side of the chart, three to five of them. */
function steps(top: number): number[] {
  const rough = top / 4;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * ten).find((x) => x >= rough * 0.8)!;
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
}

export function chart(which: Which, on: boolean, k: number, picked: number, size: Size): string {
  const { w, h, text: t } = size;
  const small = w < 440;
  const list = SETS[which];
  const fit = fitted(which, on)[k - 1];
  const all = groups(which, on, k);
  const { unit, middle } = worked(which, on);

  // The shares sit beside the plot, or under it on a phone.
  const beside = small ? 0 : 11.2 * t;
  const under = small ? 5.6 * t : 0;
  const [L, R, T, B] = [3.3 * t, w - beside - (small ? 0 : 1.8 * t), 1.5 * t, h - under - 2.5 * t];
  const top = 1.04 * Math.max(...list.map((c) => c.income));
  const X = (age: number): number => L + ((age - AGES[0]) / (AGES[1] - AGES[0])) * (R - L);
  const Y = (income: number): number => B - (income / top) * (B - T);
  const at = ([x, y]: Point): Point => [X(middle[0] + x * unit[0]), Y(middle[1] + y * unit[1])];

  let axes = "";
  for (const v of steps(top)) axes += `<line class="gr" x1="${f(L)}" x2="${f(R)}" y1="${f(Y(v))}" y2="${f(Y(v))}"/><text class="ax" x="${f(L - 0.5 * t)}" y="${f(Y(v) + 0.35 * t)}" text-anchor="end">$${v >= 1e6 ? `${v / 1e6}m` : v ? `${v / 1e3}k` : 0}</text>`;
  for (let age = 20; age <= 90; age += small ? 20 : 10) axes += `<text class="ax" x="${f(X(age))}" y="${f(B + 1.3 * t)}" text-anchor="middle">${age}</text>`;
  axes += `<text class="ax" x="${f(L)}" y="${f(0.9 * t)}">Income a year</text><text class="ax" x="${f(R)}" y="${f(B + (small ? 1.3 : 2.4) * t)}" text-anchor="end">Age</text>`;

  // Twice the plot's own edges, in the units K-means works in.
  const edge = (age: number, income: number): Point => [(age - middle[0]) / unit[0], (income - middle[1]) / unit[1]];
  const box = [edge(AGES[0], 0), edge(AGES[1], 0), edge(AGES[1], top), edge(AGES[0], top)];
  const dots = all.map(() => "");
  list.forEach((c, i) => (dots[fit.group[i]] += `M${f(X(c.age))} ${f(Y(c.income))}h0`));

  const wide = (words: string): number => words.length * 0.53 * t;
  const r = 0.86 * t;
  const labels = all.map((g, i) => {
    const [x, y] = at(fit.centres[i]);
    const words = nameOf(g);
    const long = wide(words) + 2 * r + 0.9 * t;
    return { x, y, words, long, from: Math.min(R - long, Math.max(L + 2, x - r)) };
  });
  // Names go on only if every one has room.
  const clash = labels.some((a, i) => labels.some((b, j) => i < j && Math.abs(a.y - b.y) < 2.3 * t && a.from < b.from + b.long && b.from < a.from + a.long));
  const named = !small && !clash && (R - L) / k > 5 * t;

  const cells = all
    .map((g, i) => {
      const shape = cell(fit.centres, i, box).map((p) => at(p).map(f).join(","));
      const tip = `${i + 1}. ${nameOf(g)}|${num(g.n)} customers, ${pct(g.size, 0)} of them all|$${num(g.spend)} a week each`;
      return `<g class="cell${i === picked ? " on" : ""}" data-k="g${i}" data-pick="${g.heart}" data-tip="${esc(tip)}"><polygon points="${shape.join(" ")}"/><path class="dots" d="${dots[i]}"/></g>`;
    })
    .join("");
  const centres = labels
    .map(({ x, y, words, long, from }, i) => {
      const cls = `mid${i === picked ? " on" : ""}`;
      const cx = named ? from + r : x;
      const plate = named ? `<rect x="${f(from)}" y="${f(y - r)}" width="${f(long)}" height="${f(2 * r)}" rx="${f(r)}"/>` : "";
      return `<g class="${cls}" data-k="c${i}">${plate}<circle cx="${f(cx)}" cy="${f(y)}" r="${f(r)}"/><text x="${f(cx)}" y="${f(y + 0.36 * t)}" text-anchor="middle">${i + 1}</text>${named ? `<text class="nm" x="${f(cx + r + 0.35 * t)}" y="${f(y + 0.35 * t)}">${words}</text>` : ""}</g>`;
    })
    .join("");

  // With one group, show the scale instead: one step across is as far as one step up.
  let ruler = "";
  if (k === 1 && on) {
    const [x, y] = at(fit.centres[0]);
    const [x1, y1] = at([1, 1]);
    ruler =
      `<g class="ruler" data-k="ruler"><path d="M${f(x)} ${f(y)}H${f(x1)}m0 ${f(-0.4 * t)}v${f(0.8 * t)}M${f(x)} ${f(y)}V${f(y1)}m${f(-0.4 * t)} 0h${f(0.8 * t)}"/>` +
      `<text x="${f(x1 + 0.6 * t)}" y="${f(y + 0.35 * t)}">${Math.round(unit[0])} years</text><text x="${f(x)}" y="${f(y1 - 0.6 * t)}" text-anchor="middle">${thousands(unit[1])}</text></g>`;
  }

  const told = `${num(list.length)} customers by age and income, in ${k === 1 ? "one group" : `${k} groups`}. ${all.map((g, i) => `${i + 1}, ${nameOf(g)}: ${pct(g.size, 0)} of customers, ${pct(g.money, 0)} of spending`).join(". ")}.`;
  return (
    `<svg data-chart data-k="chart" class="crowd" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(told)}">${axes}${cells}${k > 1 || !on ? centres : ""}${ruler}` +
    `${shares(all, picked, size, small, [R + 3.4 * t, T], [L, B + 3.4 * t], [w, B, R])}</svg>`
  );
}

/** Two stacks, customers and spending. A group that is worth more than its size grows from the first to the second. */
function shares(all: ReturnType<typeof groups>, picked: number, { text: t }: Size, small: boolean, side: Point, foot: Point, [w, bottom, right]: number[]): string {
  const thick = small ? 1.45 * t : 3.5 * t;
  const gap = small ? 0.8 * t : 2 * t;
  const [x0, y0] = small ? foot : side;
  const long = small ? right - x0 : bottom - y0;
  let [a, b] = [0, 0];
  let out = "";
  all.forEach((g, i) => {
    const [from, to] = [a, b];
    a += g.size;
    b += g.money;
    const place = (level: number, p: number, q: number): string => {
      const across = (small ? y0 : x0) + level * (thick + gap);
      const [s, e] = [p * long + (p ? 1 : 0), q * long - (q < 0.999 ? 1 : 0)];
      const room = Math.max(0, e - s);
      const [x, y, wide, high] = small ? [x0 + s, across, room, thick] : [across, y0 + s, thick, room];
      const share = pct(q - p, 0);
      const fits = small ? room > 2.2 * t : room > 1.1 * t;
      return `<rect x="${f(x)}" y="${f(y)}" width="${f(wide)}" height="${f(high)}"/>${fits ? `<text x="${f(x + wide / 2)}" y="${f(y + high / 2 + 0.35 * t)}" text-anchor="middle">${share}</text>` : ""}`;
    };
    const [p, q] = [(small ? y0 : x0) + thick, (small ? y0 : x0) + thick + gap];
    const along = (v: number): number => (small ? x0 : y0) + v * long;
    const link = small
      ? `M${f(along(from))} ${f(p)}H${f(along(a))}L${f(along(b))} ${f(q)}H${f(along(to))}Z`
      : `M${f(p)} ${f(along(from))}V${f(along(a))}L${f(q)} ${f(along(b))}V${f(along(to))}Z`;
    const mid = along((from + a) / 2);
    const name = (a - from) * long > (small ? 0.9 : 0.8) * t ? (small ? `<text class="no" x="${f(mid)}" y="${f(y0 - 0.35 * t)}" text-anchor="middle">${i + 1}</text>` : `<text class="no" x="${f(x0 - 0.45 * t)}" y="${f(mid + 0.35 * t)}" text-anchor="end">${i + 1}</text>`) : "";
    out += `<g class="part${i === picked ? " on" : ""}" data-k="p${i}"><path d="${link}"/>${place(0, from, a)}${place(1, to, b)}${name}</g>`;
  });
  const head = small
    ? `<text class="ax" x="${f(x0 - 0.5 * t)}" y="${f(y0 + thick / 2 + 0.35 * t)}" text-anchor="end">Size</text><text class="ax" x="${f(x0 - 0.5 * t)}" y="${f(y0 + 1.5 * thick + gap + 0.35 * t)}" text-anchor="end">Spend</text>`
    : `<text class="ax" x="${f(x0 + thick)}" y="${f(y0 - 0.6 * t)}" text-anchor="end">Customers</text><text class="ax" x="${f(Math.min(w, x0 + thick + gap))}" y="${f(y0 - 0.6 * t)}">Spending</text>`;
  return `<g class="parts" data-k="parts">${head}${out}</g>`;
}
