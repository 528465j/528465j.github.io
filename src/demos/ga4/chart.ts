// Draws the pages as dots: sessions across, engagement rate up. Returns SVG as text.
import { esc, num, pct } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { PAGES, wilson, type Group, type Rated } from "./model.ts";

export const GROUP: Record<Group, string> = { keep: "Keep", promote: "Promote", fix: "Fix", review: "Review", none: "Not rated" };
export const idOf = (name: string): number => PAGES.findIndex((p) => p[0] === name);

export interface Look {
  /** Which thresholds are drawn: floor, bar, alt, median. */
  lines: string[];
  /** Name the four groups on the chart. */
  groups?: boolean;
  /** Show the lucky page against its true rate. */
  truth?: boolean;
  /** Pages drawn in blue. */
  hot: number[];
  pick: number;
  ranges: boolean;
  weighted: boolean;
}

export const tally = (r: Rated): Record<Group, number> => {
  const n: Record<Group, number> = { keep: 0, promote: 0, fix: 0, review: 0, none: 0 };
  for (const p of r.pages) n[p.group]++;
  return n;
};

type Box = [number, number, number, number];
const hits = (a: Box, b: Box): boolean => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const f = (n: number): string => n.toFixed(1);

export function chart(r: Rated, v: Look, size: Size): string {
  const { w: W, h: H, text: fs } = size;
  const small = W < 520;
  /** About the width of a character, and the height of a line of words. */
  const cw = fs * 0.54;
  const lh = Math.round(fs * 1.24);
  const dot = small ? 5 : fs * 0.45;
  // The margins hold the names of the lines, where no dot can cover them.
  const L = 8 + fs * 2.5;
  const R = small ? 50 : 8 + 14 * cw;
  const B = fs * 3.2;
  // The axis title and the names of the upright lines share a row if there is room.
  const two = L + (W - L - R) / 4 < 24 * cw;
  const T = fs * (two ? 3.4 : 2.2);
  const top = T - fs * 0.7;
  const lo = Math.log10(0.8);
  const hi = Math.log10(20000);
  const X = (s: number) => L + ((Math.log10(s) - lo) / (hi - lo)) * (W - L - R);
  const Y = (p: number) => H - B - 8 - p * (H - T - B - 16);
  const on = (k: string) => v.lines.includes(k);
  const hot = new Set(v.hot);
  const xf = on("floor") ? X(Math.max(1, r.floor)) : L;
  const xm = X(Math.max(1, r.median));
  const yb = Y(r.bar);
  let back = "";
  let lines = "";
  let words = "";
  let whisk = "";
  let dots = "";
  let labels = "";
  /** Where words and their leader lines already are, and where the level lines are. */
  const boxes: Box[] = [];
  const bars: Box[] = [];
  const text = (cls: string, x: number, y: number, t: string, anchor = "start") =>
    `<text class="${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}">${esc(t)}</text>`;
  const line = (cls: string, x1: number, y1: number, x2: number, y2: number) =>
    `<line class="${cls}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;

  const seen = r.pages.filter((p) => p.s > 0);
  const points: Box[] = seen.map((p) => [X(p.s) - dot - 2, Y(p.er) - dot - 2, dot * 2 + 4, dot * 2 + 4]);
  if (on("floor")) back += `<rect class="zone" x="${f(L)}" y="${f(T)}" width="${f(Math.max(0, xf - L))}" height="${f(H - T - B)}"/>`;
  for (const p of [0, 0.25, 0.5, 0.75, 1]) back += line("gr", L, Y(p), W - R, Y(p)) + text("ax", L - 8, Y(p) + 5, p * 100 + "%", "end");
  for (const s of [1, 10, 100, 1000, 10000]) back += text("ax", X(s), H - B + fs * 1.25, num(s), "middle");
  back += text("ax", 4, two ? fs : top, "Engagement rate");
  back += text("ax", W - R, H - 4, small ? "Sessions (each step is ten times the last)" : "Sessions on the chosen dates (each step is ten times the last)", "end");

  // The upright lines carry their names like flags: the floor's to the left, the median's to the right.
  if (on("floor")) {
    const t = "Floor " + num(Math.ceil(r.floor));
    const from = two ? 0 : 4 + 14 * cw;
    const fits = xf - 6 - t.length * cw * 0.9 > from;
    lines += line("th", xf, fits ? top - fs * 0.75 : T - 4, xf, H - B) + (fits ? text("tl", xf - 6, top, t, "end") : text("tl", Math.max(xf, from), top, t));
  }
  if (on("median") && r.rated) {
    const t = "Median " + num(Math.ceil(r.median));
    lines += line("th", xm, top - fs * 0.75, xm, H - B) + text("tl", Math.min(xm + 6, W - t.length * cw), top, t);
  }
  const levels: [number, string, number, string][] = [];
  if (on("bar")) levels.push([yb, v.weighted ? "Site" : "Simple", r.bar, ""]);
  if (on("alt")) levels.push([Y(r.barSimple), "Simple", r.barSimple, " alt"]);
  levels.sort((a, b) => a[0] - b[0]);
  const push = levels.length > 1 ? Math.max(0, lh * 2 + 4 - (levels[1][0] - levels[0][0])) / 2 : 0;
  levels.forEach(([y, name, share, cls], i) => {
    const at = y + (i ? push : -push) - 4;
    lines += line("th" + cls, xf, y, W - R, y);
    lines += text("tl" + cls, W - R + 7, at, small ? name : name + " average") + text("tl" + cls, W - R + 7, at + lh, pct(share));
    bars.push([xf, y - 2, W - R - xf, 4]);
  });
  if (v.groups && r.rated) {
    const n = tally(r);
    const gs = fs * (small ? 1.25 : 1.45);
    const put = (k: Group, x: number, y: number, anchor: string, room: number) => {
      const t = `${GROUP[k]} ${n[k]}`;
      const w = t.length * gs * 0.58;
      if (w > room - 12) return;
      words += text("gw", x, y, t, anchor);
      boxes.push([anchor === "end" ? x - w : x, y - gs, w, gs + 6]);
    };
    put("promote", xf + 9, T + gs + 1, "start", xm - xf);
    put("review", xf + 9, H - B - 10, "start", xm - xf);
    put("keep", W - R - 4, T + gs + 1, "end", W - R - xm);
    put("fix", W - R - 4, H - B - 10, "end", W - R - xm);
  }

  if (v.ranges)
    for (const p of seen) {
      const [a, b] = wilson(p.e, p.s);
      whisk += line("wh", X(p.s), Y(a), X(p.s), Y(b));
    }
  if (v.truth && v.hot.length) {
    const p = r.pages[v.hot[0]];
    const x = X(p.s);
    const t = PAGES[p.id][2];
    whisk += line("tr", x, Y(1), x, Y(t)) + line("tr", x - 8, Y(t), x + 8, Y(t));
    labels += text("dl", x + 14, Y(1) + 5, p.name) + text("dl", x + 14, (Y(1) + Y(t)) / 2, "True rate " + pct(t, 0));
  }
  for (const p of r.pages) {
    const cls = `dot${on("floor") && !p.rated ? " none" : ""}${hot.has(p.id) ? " hot" : v.truth ? " dim" : ""}${v.pick === p.id ? " pick" : ""}`;
    const radius = (v.pick === p.id ? 1.4 : 1) * dot;
    const at = p.s ? `transform:translate(${f(X(p.s))}px,${f(Y(p.er))}px)` : "display:none";
    const tip = `${pct(p.er)} engaged|${p.name}|${num(p.s)} ${p.s === 1 ? "session" : "sessions"}`;
    dots += `<g class="${cls}" data-k="d${p.id}"${p.s ? ` data-pick="${p.id}"` : ""} data-tip="${esc(tip)}" style="${at}"><circle r="${radius}"/></g>`;
  }
  if (!v.truth) {
    const order = [v.pick, ...v.hot.slice().sort((a, b) => r.pages[b].s - r.pages[a].s), idOf("Opening hours")];
    const want = order.filter((id, i, l) => id >= 0 && r.pages[id].s && l.indexOf(id) === i).slice(0, small ? 4 : 9);
    for (const id of want) {
      const p = r.pages[id];
      const x = X(p.s);
      const y = Y(p.er);
      const w = p.name.length * (cw - 0.2) + 2;
      const g = fs * 0.76 + (id === v.pick ? 5 : 0);
      const free = (b: Box, strict: boolean) =>
        b[0] > L &&
        b[0] + w < W - R &&
        b[1] > T &&
        b[1] + lh < H - B &&
        ![...boxes, ...bars].some((o) => hits(b, o)) &&
        (!strict || !points.some((o) => hits(b, o))) &&
        !(strict && [on("floor") && xf, on("median") && xm].some((l) => l && b[0] < l + 3 && b[0] + w > l - 3));
      const box = ([bx, by]: number[]): Box => [bx, by, w, lh];
      const near = [[x + g, y - lh / 2], [x - g - w, y - lh / 2], [x - w / 2, y - lh - g + 2], [x - w / 2, y + g - 2]].map(box);
      const far = (small ? [36, 54] : [40, 62, 84, 106])
        .flatMap((d) => [[x - w / 2, y + d], [x - w / 2, y - d - lh], [x + 14, y + d], [x + 14, y - d - lh], [x - w - 14, y + d], [x - w - 14, y - d - lh]])
        .map(box);
      const end = (b: Box): [number, number] => [Math.min(b[0] + w, Math.max(b[0], x)), b[1] > y ? b[1] + 3 : b[1] + lh - 2];
      const lead = (b: Box): Box[] => {
        const [ex, ey] = end(b);
        return [1, 2, 3, 4, 5, 6, 7].map((k) => [x + ((ex - x) * k) / 8 - 2, y + ((ey - y) * k) / 8 - 2, 4, 4]);
      };
      const spot =
        near.find((b) => free(b, true)) ??
        far.find((b) => free(b, true) && !lead(b).some((o) => boxes.some((q) => hits(o, q)))) ??
        (id === v.pick ? near.find((b) => free(b, false)) : undefined);
      if (!spot) continue;
      if (far.includes(spot)) {
        labels += line("ld", x, y, ...end(spot));
        boxes.push(...lead(spot));
      }
      boxes.push(spot);
      labels += text("dl", spot[0], spot[1] + lh - fs * 0.3, p.name);
    }
  }
  return (
    `<svg data-chart viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${r.rated} of ${r.pages.length} pages have enough sessions to rate. Each dot is a page, placed by sessions and engagement rate.`)}">` +
    `<g data-k="back">${back}</g><g data-k="lines">${lines}</g><g data-k="words">${words}</g><g data-k="whisk">${whisk}</g><g data-k="dots">${dots}</g><g data-k="labels">${labels}</g></svg>`
  );
}
