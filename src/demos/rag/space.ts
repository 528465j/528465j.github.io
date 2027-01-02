// The vector database as something to look at. 384 numbers can’t be drawn, so scripts/globe.py squeezed them into a direction
// on a globe: chunks that are close in meaning stand close together, and each question stands nearest to its best three.
// The same sums draw it in the build and turn it in the browser. The search itself always uses all 384 numbers.
import { moves } from "../lib/fly.ts";
import { VECTORS, asking, cosine } from "./assistant.ts";
import { QUESTIONS, chunks } from "./model.ts";
import { KEPT } from "./extract.ts";
import globe from "./globe.json" with { type: "json" };

export type Point = readonly [x: number, y: number, z: number];
const point = (all: number[], i: number): Point => {
  const [x, y, z] = all.slice(3 * i, 3 * i + 3);
  const far = Math.hypot(x, y, z);
  return [x / far, y / far, z / far];
};
const MANY = chunks({ length: 60, share: 20, old: 0 }).length;
const CHUNKS = Array.from({ length: MANY }, (_, i) => point(globe.chunks, i));
const ASKED = Array.from({ length: 2 * QUESTIONS.length }, (_, i) => point(globe.questions, i));
/** Where something stands: “7” is the eighth chunk, and “q3” a question. */
export const at = (name: string): Point => (name[0] === "q" ? ASKED[+name.slice(1)] : CHUNKS[+name]);
export const asks = (q: number, other: 0 | 1): string => `q${other * QUESTIONS.length + q}`;

// ---------- The search: a graph of near neighbours, and a walk along it ----------

/** Each chunk is linked to a few near ones, in different directions, the way vector databases do it. */
const LINKS: Set<number>[] = VECTORS.slice(0, MANY).map(() => new Set());
{
  const close = LINKS.map((_, i) => LINKS.map((_, j) => cosine(VECTORS[i], VECTORS[j])));
  close.forEach((row, i) => {
    const own: number[] = [];
    for (const j of row.map((_, j) => j).filter((j) => j !== i).sort((a, b) => row[b] - row[a])) {
      if (own.length === 4) break;
      // One that is closer to a neighbour than to this chunk can be reached through that neighbour
      if (own.every((o) => row[j] > close[j][o])) own.push(j);
    }
    for (const j of own) LINKS[i].add(j), LINKS[j].add(i);
  });
}
export const PAIRS: [number, number][] = LINKS.flatMap((to, i) => [...to].filter((j) => j > i).map((j): [number, number] => [i, j]));
/** Where every walk starts, and how many of the best it keeps open while it looks further. */
const [START, OPEN] = [1, 5];

export interface Walk {
  /** The chunks that were compared with the question, in order, and how close each one is. */
  seen: Map<number, number>;
  /** The hops from one chunk to the next. */
  hops: [from: number, to: number][];
  best: number[];
}
/** From neighbour to neighbour, always on from the closest one that hasn’t been looked around yet. */
export function walk(q: number, other: 0 | 1): Walk {
  const asked = asking(q, other);
  const seen = new Map([[START, cosine(asked, VECTORS[START])]]);
  const from = new Map<number, number>();
  const order = (): number[] => [...seen.keys()].sort((a, b) => seen.get(b)! - seen.get(a)!);
  const done = new Set<number>();
  const hops: Walk["hops"] = [];
  for (;;) {
    const next = order().slice(0, OPEN).find((i) => !done.has(i));
    if (next === undefined) return { seen, hops, best: order().slice(0, 3) };
    done.add(next);
    if (from.has(next)) hops.push([from.get(next)!, next]);
    for (const j of LINKS[next]) if (!seen.has(j)) seen.set(j, cosine(asked, VECTORS[j])), from.set(j, next);
  }
}

// ---------- The view ----------

export interface Camera {
  turn: number;
  tilt: number;
}
/** Turns the globe so that a point stands up and to the right of the middle, where a line to it can be seen. */
export function facing([x, y, z]: Point, right = 0.62, up = 0.42): Camera {
  const turn = Math.atan2(-x, z) + right;
  const across = Math.hypot(x, z) * Math.cos(right);
  return { turn, tilt: Math.atan2(y, across) - Math.asin(Math.min(1, Math.sin(up) / Math.hypot(y, across))) };
}
/** Left to right, top to bottom, and how far towards the visitor. */
function seen([x, y, z]: Point, { turn, tilt }: Camera): Point {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const [u, v] = [Math.sin(tilt), Math.cos(tilt)];
  const deep = z * c - x * s;
  const near = y * u + deep * v;
  const size = 1 + 0.1 * near;
  return [(x * c + z * s) * size, (deep * u - y * v) * size, near];
}
const to = (p: Point, far: number): Point => [p[0] * far, p[1] * far, p[2] * far];
/** A point on the shortest way round from one to another. */
function between(a: Point, b: Point, share: number): Point {
  const turn = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const [m, n] = turn < 1e-4 ? [1, 0] : [Math.sin((1 - share) * turn) / Math.sin(turn), Math.sin(share * turn) / Math.sin(turn)];
  return [a[0] * m + b[0] * n, a[1] * m + b[1] * n, a[2] * m + b[2] * n];
}
const put = (p: Point, view: Camera): string => seen(p, view).slice(0, 2).map((n) => n.toFixed(3)).join(" ");
const line = (points: Point[], view: Camera): string => `M${points.map((p) => put(p, view)).join("L")}`;
const steps = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n);
/** The lines of the globe itself: five circles one way and six the other, in short pieces. */
const ROUND = (lat: number, lon: number): Point => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
const MESH: Point[][] = [-60, -30, 0, 30, 60].map((lat) => steps(36).map((t) => ROUND((lat * Math.PI) / 180, 2 * Math.PI * t)));
for (let k = 0; k < 6; k++) MESH.push(steps(36).map((t) => ROUND(2 * Math.PI * t, (k * Math.PI) / 6)));

/** The links between chunks, each the shortest way round. */
const WEB: Point[][] = PAIRS.map(([i, j]) => steps(5).map((t) => between(CHUNKS[i], CHUNKS[j], t)));

/** One line by its name: “ray 7”, “hop 7 9”, “angle q3 7”, “mesh front” or “links back”. */
export function drawn(name: string, view: Camera): string {
  const [what, a, b] = name.split(" ");
  if (what === "ray") return line([[0, 0, 0], to(at(a), 0.985)], view);
  if (what === "angle") return line(steps(10).map((t) => to(between(at(a), at(b), t), +name.split(" ")[3])), view);
  if (what === "hop") return line(steps(6).map((t) => between(at(a), at(b), t)), view);
  const front = a === "front";
  return (what === "mesh" ? MESH : WEB)
    .flatMap((run) => run.slice(1).map((p, i): [Point, Point] => [run[i], p]))
    .filter(([p, q]) => seen(p, view)[2] + seen(q, view)[2] > 0 === front)
    .map(([p, q]) => `M${put(p, view)}L${put(q, view)}`)
    .join("");
}
/** Where a chunk stands on the screen, as the style of its tile. */
export function stands(name: string, view: Camera, far = 1): string {
  const [x, y, z] = seen(to(at(name), far), view);
  return `--x:${x.toFixed(3)};--y:${y.toFixed(3)};--z:${z.toFixed(3)};--o:${Math.round(50 + 49 * z)}`;
}

/** The middle of each guide's chunks, where its name stands. */
const HOMES = KEPT.map((d, i) => {
  const own = CHUNKS.filter((_, c) => Math.floor(c / 3) === i);
  const sum = own.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]] as Point, [0, 0, 0] as Point);
  return { name: d.title, at: to(sum, 1 / Math.hypot(...sum)) };
});
export interface Name {
  name: string;
  style: string;
  shown: boolean;
}
const AROUND = [[0, 0], [0, -0.13], [0, 0.13], [0, -0.21], [0, 0.21], [-0.2, 0], [0.2, 0], [-0.2, -0.13], [0.2, -0.13], [-0.2, 0.13], [0.2, 0.13]];
/** The guides' names that fit: only in front, and never over a tile or over each other. First of all the question's own, past the tip of its arrow. */
export function names(view: Camera, keep: string[] = [], asked = ""): Name[] {
  const taken = CHUNKS.map((p) => seen(p, view)).filter((p) => p[2] > -0.15).map(([x, y]) => [x - 0.09, y - 0.065, x + 0.09, y + 0.065]);
  const made = new Map<string, Name>();
  /** The first of its places where it is clear of everything, or none. */
  const settle = (name: string, [x, y]: readonly number[], wide: number, tall: number, tries: number[][], always = false): void => {
    for (const [dx, dy] of tries) {
      const box = [x + dx - wide, y + dy - tall, x + dx + wide, y + dy + tall];
      if (!taken.every((t) => box[2] < t[0] || box[0] > t[2] || box[3] < t[1] || box[1] > t[3])) continue;
      taken.push(box);
      return void made.set(name, { name, style: `--x:${(x + dx).toFixed(3)};--y:${(y + dy).toFixed(3)}`, shown: true });
    }
    if (always) taken.push([x - wide, y - tall, x + wide, y + tall]);
    made.set(name, { name, style: `--x:${x.toFixed(3)};--y:${y.toFixed(3)}`, shown: always });
  };
  if (asked) {
    const [x, y] = seen(at(asked), view);
    const turn = Math.atan2(y, x);
    // Outwards first, and then a little to either side
    const tries = [0.2, 0.3, 0.42, 0.55].flatMap((far) => [0, 0.5, -0.5, 1, -1, 1.5, -1.5].map((t) => [Math.cos(turn + t) * far * 1.5, Math.sin(turn + t) * far]));
    settle("The question", [x, y], 0.27, 0.075, tries, true);
  }
  const spots = HOMES.map((h) => ({ name: h.name, on: seen(h.at, view) })).sort((a, b) => +keep.includes(b.name) - +keep.includes(a.name) || b.on[2] - a.on[2]);
  for (const { name, on } of spots) settle(name, on, 0.0162 * name.length + 0.03, 0.045, on[2] > 0.1 ? AROUND : []);
  return [...(asked ? ["The question"] : []), ...HOMES.map((h) => h.name)].map((name) => made.get(name)!);
}

// ---------- In the browser it turns ----------

/** The view as it is now, once a browser has begun to turn it. */
let live: Camera | undefined;
export const camera = (goal: Camera): Camera => live ?? goal;
/** The shortest way round. */
const near = (from: number, goal: number): number => from + ((((goal - from + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

/** Keeps the globe turning while it is on show, lets a visitor drag it, and comes to rest with the question in view. */
export function turning(stage: HTMLElement): void {
  let frame = 0;
  let last = 0;
  let idle = 0;
  let held: { x: number; y: number; from: Camera } | undefined;
  /** Where a visitor has turned it. It stays there until something else is asked. */
  let own: { ask: string; view: Camera } | undefined;
  const home = (): HTMLElement | null => stage.querySelector<HTMLElement>(".globe");

  function paint(el: HTMLElement, view: Camera): void {
    for (const x of el.querySelectorAll<HTMLElement>("[data-at]")) for (const rule of stands(x.dataset.at!, view, +(x.dataset.far ?? 1)).split(";")) x.style.setProperty(...(rule.split(":") as [string, string]));
    for (const x of el.querySelectorAll<SVGPathElement>("[data-line]")) x.setAttribute("d", drawn(x.dataset.line!, view));
    const shown = names(view, el.dataset.keep?.split("|"), el.dataset.flag);
    el.querySelectorAll<HTMLElement>(".globe__name").forEach((x, i) => {
      x.classList.toggle("is-off", !shown[i].shown);
      for (const rule of shown[i].style.split(";")) x.style.setProperty(...(rule.split(":") as [string, string]));
    });
  }
  function step(now: number): void {
    const el = home();
    frame = 0;
    if (!el || !live) return void (live = undefined);
    const gone = Math.min(50, now - last);
    last = now;
    const box = el.getBoundingClientRect();
    if (box.bottom > 0 && box.top < innerHeight && !held && el.dataset.still === undefined) {
      idle += gone;
      const mine = own && own.ask === el.dataset.ask ? own.view : undefined;
      const goal = mine ?? facing(at(el.dataset.ask!));
      const sway = 0.16 * Math.sin(idle / 2600);
      if (el.dataset.free !== undefined) live = { turn: live.turn + gone * 0.00028, tilt: live.tilt + (0.25 - live.tilt) * gone * 0.001 };
      else {
        const ease = 1 - Math.exp(-gone / 420);
        live = { turn: live.turn + (near(live.turn, goal.turn + sway) - live.turn) * ease, tilt: live.tilt + (near(live.tilt, goal.tilt) - live.tilt) * ease };
      }
      paint(el, live);
    }
    frame = requestAnimationFrame(step);
  }
  stage.addEventListener("demo:draw", () => {
    const el = home();
    if (!el || !moves()) {
      if (!held) live = undefined;
      return;
    }
    if (frame) return;
    live ??= { turn: facing(at(el.dataset.ask!)).turn - 1.5, tilt: 0.25 };
    last = performance.now();
    frame = requestAnimationFrame(step);
  });
  stage.addEventListener("pointerdown", (e) => {
    const el = (e.target as Element).closest<HTMLElement>(".globe");
    if (!el || (e.target as Element).closest("button")) return;
    held = { x: e.clientX, y: e.clientY, from: live ?? facing(at(el.dataset.ask!)) };
    el.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent): void => {
      const r = el.clientWidth / 2.4;
      live = { turn: held!.from.turn + (m.clientX - held!.x) / r, tilt: Math.max(-1.5, Math.min(1.5, held!.from.tilt + (m.clientY - held!.y) / r)) };
      own = { ask: el.dataset.ask!, view: live };
      paint(el, live);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("lostpointercapture", () => (el.removeEventListener("pointermove", move), (held = undefined)), { once: true });
  });
}
