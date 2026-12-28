// A scan beside the numbers that replace it, its closest match before and after, and how far every distance moved.
import { num, pct } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { MOST, PAIRS, SIDE, every, type Study } from "./model.ts";

/** Between neighbouring pictures, and between them and the dots. */
const GAP = 20;
/** A picture is no larger than this, and the dots get at least this width or height. */
const LARGEST = 200;
const ROOM = { w: 210, h: 190 };
/** The furthest move the dots show. Anything beyond sits on the edge. */
const EDGE = 0.75;

/** A grid of squares, one line for each run of the same grey. */
function squares(values: number[], x: number, y: number, cell: number, grey: (v: number) => number): string {
  const lines = new Map<number, string>();
  for (let i = 0; i < values.length; ) {
    const shade = grey(values[i]);
    let n = 1;
    while ((i + n) % SIDE && i + n < values.length && grey(values[i + n]) === shade) n++;
    lines.set(shade, `${lines.get(shade) ?? ""}M${x + (i % SIDE) * cell} ${y + (Math.floor(i / SIDE) + 0.5) * cell}h${n * cell}`);
    i += n;
  }
  return `<g fill="none" stroke-width="${cell}" shape-rendering="crispEdges">${[...lines].map(([v, d]) => `<path stroke="rgb(${v},${v},${v})" d="${d}"/>`).join("")}</g>`;
}
/** Nine greys, from almost black to almost white. */
const shade = (share: number): number => 18 + 28 * Math.round(8 * Math.min(1, Math.max(0, share)));

export interface Shown {
  study: Study;
  /** How many numbers are kept, and the scan on show. */
  k: number;
  scan: number;
  limit: number;
}

export function sheet({ study, k, scan, limit }: Shown, size: Size): string {
  const { w, h, text } = size;
  const head = text * 2.75;
  // Two pictures by two or four in a row, above the dots or beside them: whichever draws the pictures largest.
  const ways = [4, 2].flatMap((across) => {
    const down = 4 / across;
    return [true, false].map((above) => {
      const high = (h - 14 * (down - 1) - (above ? ROOM.h + 14 : 0)) / down - head;
      const wide = (w - GAP * (across - 1) - (above ? 0 : ROOM.w + GAP)) / across;
      return { across, above, side: Math.min(LARGEST, high, wide) };
    });
  });
  const { across, above, ...best } = ways.reduce((a, b) => (b.side > a.side ? b : a));
  const cell = Math.max(2, Math.floor((best.side / SIDE) * 2) / 2);
  const side = cell * SIDE;
  // From one picture to the next. The names above them need room too.
  const pitch = above ? (w - side) / (across - 1) : Math.max(side + GAP, text * 7.5);
  const at = (i: number): [number, number] => [Math.round((i % across) * pitch), Math.round(Math.floor(i / across) * (side + head + 14))];

  const depth = study.scans[0].pixels.length / MOST;
  const middle = Math.floor(depth / 2) * MOST;
  const slice = (i: number): number[] => study.scans[i].pixels.slice(middle, middle + MOST);
  const now = study.kept[k - 1];
  const [was, is] = [study.closest[scan], now.closest[scan]];
  const found = (i: number): string => (study.scans[i].place === study.scans[scan].place ? "Same" : "Wrong");
  const block = study.mixed[scan].slice(0, k);
  const top = Math.max(...block.map(Math.abs));

  const name = (i: number, big: string, small: string): string => {
    const [x, y] = at(i);
    return `<text><tspan class="tl" x="${x}" y="${(y + text * 0.95).toFixed(1)}">${big}</tspan><tspan class="ax" x="${x}" y="${(y + text * 2.15).toFixed(1)}">${small}</tspan></text>`;
  };
  const place = (i: number): [number, number] => [at(i)[0], Math.round(at(i)[1] + head)];
  const photo = (i: number, of: number): string => squares(slice(of), ...place(i), cell, (v) => shade(v / 99));

  // The pixels that go into the last number kept, where the tape stands.
  const [x0, y0] = place(0);
  const marks = study.mix[k - 1]
    .filter(([p]) => p >= middle && p < middle + MOST)
    .map(([p, sign]) => `<rect class="${sign > 0 ? "adds" : "takes"}" x="${x0 + ((p - middle) % SIDE) * cell + 1}" y="${y0 + Math.floor((p - middle) / SIDE) * cell + 1}" width="${cell - 2}" height="${cell - 2}"/>`)
    .join("");
  const [x1, y1] = place(1);
  const last = `<rect class="last" x="${x1 + ((k - 1) % SIDE) * cell}" y="${y1 + Math.floor((k - 1) / SIDE) * cell}" width="${cell}" height="${cell}"/>`;

  return (
    `<svg data-chart class="scans" viewBox="0 0 ${w} ${h}" role="img" aria-label="Scan ${scan + 1}, and the ${num(k)} numbers that replace its ${num(MOST * depth)}. Its closest match is scan ${was + 1} by every pixel, with the spot in the ${found(was).toLowerCase()} place, and scan ${is + 1} by the ${num(k)} numbers, with the spot in the ${found(is).toLowerCase()} place. Nine in ten of ${num(PAIRS.length)} distances moved by ${pct(now.nine)} or less.">` +
    name(0, `Scan ${scan + 1}`, depth > 1 ? "The middle slice" : `${num(MOST)} pixels`) +
    photo(0, scan) +
    marks +
    name(1, `Scan ${scan + 1}, shrunk`, `${num(k)} number${k === 1 ? "" : "s"}`) +
    `<rect class="full" x="${x1 + 0.5}" y="${y1 + 0.5}" width="${side - 1}" height="${side - 1}"/>` +
    squares(block, x1, y1, cell, (v) => shade(0.5 + v / top / 2)) +
    last +
    (k < 0.8 * MOST ? `<text class="ax" x="${x1 + side / 2}" y="${(y1 + (Math.ceil(k / SIDE) * cell + side) / 2 + text * 0.35).toFixed(1)}" text-anchor="middle">${pct(1 - k / (MOST * depth), 0)} saved</text>` : "") +
    name(2, "Closest before", `${found(was)} place`) +
    photo(2, was) +
    name(3, "Closest after", `${found(is)} place`) +
    photo(3, is) +
    (above ? dots(study, k, scan, limit, 0, at(3)[1] + head + side + 16, w, h, text) : dots(study, k, scan, limit, across * pitch, 0, w, h, text)) +
    "</svg>"
  );
}

/** Every pair of scans: the most alike on the left, and up or down by how far shrinking moved them. */
function dots(study: Study, k: number, scan: number, limit: number, x0: number, y0: number, x1: number, y1: number, text: number): string {
  const [top, foot] = [y0 + text * 1.5, y1 - text * 1.5];
  const middle = (top + foot) / 2;
  const reach = (foot - top) / 2;
  const scale = every(study.scans[0].pixels.length) / k;
  const X = (place: number): number => x0 + 4 + (place / (PAIRS.length - 1)) * (x1 - x0 - 8);
  const Y = (share: number): number => middle - (Math.max(-EDGE, Math.min(EDGE, share)) / EDGE) * reach;
  const paths = ["", ""];
  study.order.forEach((i, place) => {
    const [a, b] = PAIRS[i];
    const moved = Math.sqrt((study.after[k - 1][i] * scale) / study.before[i]) - 1;
    paths[+(a === scan || b === scan)] += `M${X(place).toFixed(1)} ${Y(moved).toFixed(1)}h0`;
  });
  const band = Y(limit / 100);
  const line = (share: number): string => `<line class="th" x1="${x0.toFixed(1)}" x2="${x1}" y1="${Y(share).toFixed(1)}" y2="${Y(share).toFixed(1)}"/>`;
  const label = (y: number, words: string): string => `<text class="ax" x="${x0.toFixed(1)}" y="${y.toFixed(1)}">${words}</text>`;
  return (
    `<rect class="zone" x="${x0.toFixed(1)}" y="${band.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(2 * (middle - band)).toFixed(1)}"/>` +
    `<path class="pairs" d="${paths[0]}"/><path class="pairs me" d="${paths[1]}"/>` +
    line(limit / 100) +
    line(-limit / 100) +
    `<text class="tl" x="${x1}" y="${(band - 6).toFixed(1)}" text-anchor="end">+${limit}%</text><text class="tl" x="${x1}" y="${(2 * middle - band + text).toFixed(1)}" text-anchor="end">−${limit}%</text>` +
    label(y0 + text * 0.95, "Further apart once shrunk") +
    label(y1 - 3, "Closer together")
  );
}
