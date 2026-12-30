// Two drawings: every place's position on every question, above the tape, and one question's figures with their margins.
import { num } from "../lib/html.ts";
import type { Size } from "../lib/types.ts";
import { AVERAGE, CARE, MISSED, PEOPLE, PLACES, SHARE, tooClose, type Answer } from "./model.ts";
import type { Published } from "./published.ts";

const f = (n: number): string => n.toFixed(1);
/** Questions sit one unit apart on the tape, with room after the last for its name. */
export const END = 4.7;

export const figure = (q: number, value: number): string => (q === PEOPLE ? num(100 * Math.round(value / 100)) : q === AVERAGE ? value.toFixed(2) : `${value.toFixed(1)}%`);
const give = (q: number, margin: number): string => (margin ? ` ± ${q === PEOPLE ? num(100 * Math.round(margin / 100)) : margin.toFixed(1)}` : "");

const CAPS: string[] = [];
CAPS[PEOPLE] = "Aboriginal and Torres Strait Islander adults in high or very high distress, past 4 weeks";
CAPS[SHARE] = "Share of Aboriginal and Torres Strait Islander adults in high or very high distress, past 4 weeks";
CAPS[CARE] = "Share of Aboriginal and Torres Strait Islander people who had mental health care through Medicare, past year";
CAPS[MISSED] = "Share of Aboriginal and Torres Strait Islander adults who needed a counsellor and didn’t go, past year";
CAPS[AVERAGE] = "Each place’s average position over the four questions";

const TICKS: number[][] = [];
TICKS[PEOPLE] = [0, 20000, 40000, 60000];
TICKS[SHARE] = TICKS[CARE] = TICKS[MISSED] = [0, 10, 20, 30, 40, 50];
TICKS[AVERAGE] = [1, 2, 3, 4, 5, 6, 7];
/** The ends of each question's scale. The three shares keep one scale, so a dot moves by what really changes. */
const SCALE: [number, number][] = [];
SCALE[PEOPLE] = [0, 70000];
SCALE[SHARE] = SCALE[CARE] = SCALE[MISSED] = [0, 50];
SCALE[AVERAGE] = [1, 7];

export function chart(all: Answer[][], y: Published, q: number, me: number, bare: boolean, nation: number | null, size: Size): string {
  const { w, h, text: t } = size;
  const small = w < 560;
  const list = all[q];
  const line = [...PLACES.keys()].sort((a, b) => list[a].comes - list[b].comes || a - b);
  const [L, R] = [(small ? 4.7 : 11.6) * t, w - (small ? 6.2 : q === PEOPLE ? 8.6 : 7.4) * t];
  const [T, B] = [1.7 * t, h - 1.9 * t];
  const [from, to] = SCALE[q];
  const X = (v: number): number => L + ((v - from) / (to - from)) * (R - L);
  const step = (B - T) / PLACES.length;

  let axes = "";
  for (const v of TICKS[q]) {
    if (small && q === PEOPLE && v === 60000) continue;
    axes += `<line class="gr" x1="${f(X(v))}" x2="${f(X(v))}" y1="${f(T)}" y2="${f(B)}"/>`;
    axes += `<text class="ax" x="${f(X(v))}" y="${f(B + 1.4 * t)}" text-anchor="middle">${q === AVERAGE ? (v === 1 ? "First" : v === 7 ? "Last" : v) : q === PEOPLE ? num(v) : `${v}%`}</text>`;
  }
  if (nation !== null) axes += `<line class="th" x1="${f(X(nation))}" x2="${f(X(nation))}" y1="${f(T - 0.4 * t)}" y2="${f(B)}"/><text class="tl" x="${f(X(nation))}" y="${f(T - 0.8 * t)}" text-anchor="middle">Australia ${figure(q, nation)}</text>`;

  const rows = PLACES.map((p, i) => {
    const a = list[i];
    const at = line.indexOf(i);
    const close = i !== me && !bare && a.margin > 0 && tooClose(a, list[me]);
    const x = X(a.value);
    let marks = "";
    if (q === CARE) marks = `<line class="gap" x1="${f(x)}" x2="${f(X(y.share[i]))}" y1="0" y2="0"/><line class="ref" x1="${f(X(y.share[i]))}" x2="${f(X(y.share[i]))}" y1="${f(-0.55 * t)}" y2="${f(0.55 * t)}"/>`;
    if (q === AVERAGE) {
      const four = all.slice(0, AVERAGE).map((l) => X(l[i].comes));
      marks = `<line class="gap" x1="${f(Math.min(...four))}" x2="${f(Math.max(...four))}" y1="0" y2="0"/>${four.map((v) => `<line class="ref" x1="${f(v)}" x2="${f(v)}" y1="${f(-0.55 * t)}" y2="${f(0.55 * t)}"/>`).join("")}`;
    }
    const reach = bare ? 0 : X(from + a.margin) - L;
    const whisker = reach ? `<path class="wh" d="M${f(-reach)} -5v10M${f(-reach)} 0H${f(reach)}M${f(reach)} -5v10"/>` : "";
    const margin = bare || small ? "" : give(q, a.margin);
    return (
      `<g class="placing${i === me ? " on" : ""}" data-k="${p.short}" data-pick="${i}" data-tip="${p.name}|${figure(q, a.value)}${bare ? "" : give(q, a.margin)}${close ? "|Too close to call" : ""}" style="transform:translate(0,${f(T + (at + 0.5) * step)}px)">` +
      `<rect class="hit" x="0" y="${f(-step / 2)}" width="${w}" height="${f(step)}"/>` +
      `<text class="ax" x="${f(0.9 * t)}" y="${f(0.35 * t)}" text-anchor="end">${a.comes}</text><text class="nm" x="${f(1.8 * t)}" y="${f(0.35 * t)}">${small ? p.short : p.name}</text>` +
      `<line class="gr" x1="${f(L)}" x2="${f(R)}" y1="0" y2="0"/>${marks}` +
      `<g class="dot${i === me ? " hot" : close ? " none" : ""}" style="transform:translate(${f(x)}px,0)">${whisker}<circle r="${f(0.5 * t)}"/></g>` +
      `<text x="${w}" y="${f(0.35 * t)}" text-anchor="end"><tspan class="nm">${figure(q, a.value)}</tspan><tspan class="ax">${margin}</tspan></text></g>`
    );
  });
  // The place in blue is drawn last, so nothing covers it.
  const on = rows.splice(me, 1);
  const told = line.map((i) => `${PLACES[i].name} ${figure(q, list[i].value)}${bare ? "" : give(q, list[i].margin)}`).join(", ");
  return `<p class="cap" data-k="cap">${CAPS[q]}</p><svg data-chart data-k="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${CAPS[q]}. In order: ${told}.">${axes}${[...rows, ...on].join("")}</svg>`;
}

/** Each place's position on each question, joined up across the tape. */
export function positions(all: Answer[][], q: number, me: number, told: string, track: number, lift: number): string {
  const step = lift / PLACES.length;
  const lines = all.map((list) => [...PLACES.keys()].sort((a, b) => list[a].comes - list[b].comes || a - b));
  const y = (stop: number, i: number): number => (lines[stop].indexOf(i) + 0.5) * step;
  const x = (stop: number): number => (100 * stop) / END;
  // Flat past the name, then straight to the next.
  const [name, rest] = [(100 * (track < 600 ? 34 : 50)) / track, (100 * 5) / track];
  const order = [...PLACES.keys()].filter((i) => i !== me).concat(me);
  const paths = order
    .map((i) => {
      const points = all.flatMap((_, stop) => [stop > 0 && x(stop) - rest, stop < AVERAGE && x(stop) + name].filter((at) => at !== false).map((at) => `${at.toFixed(2)},${f(y(stop, i))}`));
      return `<polyline data-k="${PLACES[i].short}"${i === me ? ' class="me"' : ""} points="${points.join(" ")}"/>`;
    })
    .join("");
  const names = all
    .map((_, stop) => PLACES.map((p, i) => `<b class="${i === me ? "me" : ""}${stop === q ? " now" : ""}" data-k="${stop}-${p.short}" style="left:${x(stop).toFixed(3)}%;top:${f(y(stop, i))}px">${p.short}</b>`).join(""))
    .join("");
  return `<div class="positions" data-k="positions" role="img" aria-label="${told}"><svg viewBox="0 0 100 ${lift}" preserveAspectRatio="none">${paths}</svg>${names}</div>`;
}
