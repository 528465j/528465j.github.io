// Why the report is worth opening: three products behind their targets, of which one is worth the push. Then all 64 targets at once.
import { patch } from "../lib/html.ts";
import { smooth } from "../lib/drawing.ts";
import { starsName } from "./beside.ts";
import { DAYS, JUNE, MONTHS, POINTS, PRODUCTS, STORES, soft } from "./data.ts";
import type { State } from "./demo.ts";
import { course, monthsOf, pointsOf, read, readAll, span, starsOf, type Reading } from "./model.ts";
import { starRow } from "./report.ts";
import { arrived } from "./sent.ts";
import { percent } from "./values.ts";

/** Corner on 24 June. It has three targets still to reach: the furthest behind, the one worth pushing, and the closest. */
export const [STORE, DAY] = [2, 24];
export const TRIO = [5, 1, 7] as const;
const [SATELLITE, MOBILE, TABLETS] = TRIO;
const QUARTER = span(monthsOf(2, -1), DAY);
const HALF = span(monthsOf(0, -1), DAY);
export const reading = (p: number): Reading => read(STORE, p, QUARTER);
/** How many times faster it would have to sell from here. */
export const times = (p: number): number => reading(p).need! / reading(p).rate;
/** The store’s points and stars, once this product reaches its target too. The one that gets there alone is counted either way. */
export const points = (p?: number): number => pointsOf(readAll(STORE, QUARTER)) + [...new Set([TABLETS, ...(p === undefined ? [] : [p])])].reduce<number>((n, x) => n + POINTS[x], 0);
/** A few words that a narrow screen may not split. */
const held = (words: string): string => words.replace(/ /g, "\u00a0");
const asFast = (p: number): string => (times(p) <= 1 ? "<b>Fast enough</b>" : `<b>${times(p) < 5 ? times(p).toFixed(1) : Math.round(times(p))} times</b> ${held("its rate")}`);

/** The months that are over. June would look like a fall, because it still has days to run. */
const over = (p: number) => course(STORE, p, HALF).slice(0, JUNE);
export const sold = (p: number): number[] => over(p).map((m) => m.sold);
/** Sold against target, month by month, on one scale for each product. */
function months(p: number): string {
  const line = over(p);
  // Every product runs from 40% to 105% of its highest target, so the three can be compared
  const top = Math.max(...line.map((m) => m.target));
  const [w, h] = [200, 56];
  const at = (v: number, i: number): [number, number] => [(i / (line.length - 1)) * w, h * (1 - (v / top - 0.4) / 0.65)];
  return (
    `<svg class="race" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="race__target" d="${smooth(line.map((m, i) => at(m.target, i)))}"/><path class="race__sold" d="${smooth(line.map((m, i) => at(m.sold, i)))}"/></svg>` +
    `<small class="ends"><span>Jan</span> <span>${MONTHS[JUNE - 1].slice(0, 3)}</span></small>`
  );
}

interface Clue {
  /** The chart it comes from. */
  n: number;
  name: string;
  ask: string;
  show: (p: number) => string;
}
export const CLUES: Clue[] = [
  { n: 6, name: "Run rate", ask: "How much faster must it sell?", show: (p) => `${asFast(p)}<i class="bar" style="--p:${Math.min(100, 100 / times(p)).toFixed(0)}%"></i><small>${reading(p).rate.toFixed(1)} a day, ${held(`needs ${reading(p).need!.toFixed(1)}`)}</small>` },
  { n: 5, name: "PACE", ask: "Where does that rate end up?", show: (p) => `<b>${percent(reading(p).pace, 0)}</b> ${held(`by ${DAYS[JUNE]} June`)}` },
  { n: 3, name: "Cohort", ask: "Is it us, or everyone?", show: (p) => `<b>${percent(reading(p).cohort, 0)}</b> ${held("in the cohort")}` },
  { n: 7, name: "Trend", ask: "Is it getting better?", show: (p) => `<b>${sold(p)[0]} to ${sold(p).at(-1)}</b> ${held("a month")}${months(p)}` },
  { n: 4, name: "Points", ask: "What is it worth?", show: (p) => `<b>${POINTS[p]}</b> points${p === TABLETS ? " anyway" : `: ${held(starsName(starsOf(points(p))))}`}` },
];
/** Every clue, and what to push. */
export const ALL = CLUES.length + 1;

const cue = (n: number, name: string, ask: string): string => `<div class="cue"><span class="tag">${n}</span><span>${name}<small>${ask}</small></span></div>`;
const hush = '<span class="hush" aria-hidden="true">?</span>';

export function why(s: State): string {
  const done = s.clue === ALL;
  const rows = CLUES.map((c, i) => {
    const on = i < s.clue;
    return `<tr data-k="c${c.n}" class="${on ? "on" : ""}"><th scope="row">${cue(c.n, c.name, c.ask)}</th>${TRIO.map((p) => `<td>${on ? c.show(p) : hush}</td>`).join("")}</tr>`;
  }).join("");
  const say: Record<number, string> = { [SATELLITE]: "Out of reach", [MOBILE]: `<b>${PRODUCTS[MOBILE]}</b>`, [TABLETS]: "Gets there alone" };
  return (
    `<table class="same same--three" data-k="same"><thead><tr><th scope="col"><span class="sr">What the report shows</span></th>${TRIO.map((p) => `<th scope="col">${PRODUCTS[p]}</th>`).join("")}</tr></thead><tbody>` +
    `<tr class="on same__score"><th scope="row">${cue(1, "Achievement", "A plain report stops here")}</th>${TRIO.map((p) => `<td><b>${percent(reading(p).reach, 0)}</b></td>`).join("")}</tr>${rows}</tbody>` +
    `<tfoot><tr class="${done ? "on" : ""}"><th scope="row">Push today</th>${TRIO.map((p) => `<td${done && p === MOBILE ? ' class="pick"' : ""}>${done ? say[p] : hush}</td>`).join("")}</tr></tfoot></table>`
  );
}

export function whySide(s: State): string {
  const done = s.clue === ALL;
  const [satellite, mobile, tablets] = TRIO.map(reading);
  const lines = [
    `It is ${DAY} June in ${STORES[STORE]}, with ${QUARTER.left} days of the quarter left. Three products are behind. A plain sales report says to push ${satellite.name}, because they are the furthest behind.`,
    `${satellite.name} would have to sell ${Math.round(times(SATELLITE))} times as fast as they have all quarter. ${mobile.name} need about twice their rate. ${tablets.name} already sell fast enough.`,
    `Carry today’s rate to the end of June, and ${tablets.name} pass their target on their own. ${mobile.name} stop at ${percent(mobile.pace, 0)} of theirs, and ${satellite.name} at ${percent(satellite.pace, 0)}.`,
    `${satellite.name} are behind in every store like this one, so it isn’t ${STORES[STORE]}. ${mobile.name} reach their target in the same stores, so it can be done.`,
    `${mobile.name} have sold more every month since January. ${satellite.name} still sell ${Math.min(...sold(SATELLITE))} or ${Math.max(...sold(SATELLITE))} a month.`,
    `${mobile.name} are worth ${POINTS[MOBILE]} points, twice as many as the others. They alone take ${STORES[STORE]} from ${starsOf(points())} stars to ${starsOf(points(MOBILE))}.`,
    `They take a real push, but stores like this one have managed it, and they bring the next star. The percentage alone would have sent all ${QUARTER.left} days into ${satellite.name}.`,
  ];
  return (
    `<h3 data-k="h">${done ? `Push ${mobile.name}.` : "Which product do you push today?"}</h3><p data-k="p">${lines[Math.min(s.clue, lines.length - 1)]}</p>` +
    `<div class="btns needs-js" data-k="b">` +
    (done
      ? `<a class="btn btn--main" data-k="see" data-go="dashboard" href="#dashboard" data-set="${patch({ page: 1, chart: 6, measure: "", store: STORE, day: DAY, q: 2, m: -1, product: MOBILE, cut: 100, stop: 0 })}">See it in the report</a><button type="button" class="btn" data-k="next" data-set="${patch({ clue: 0 })}">Hide the clues</button>`
      : `<button type="button" class="btn btn--main" data-k="next" data-set="${patch({ clue: s.clue + 1 })}">${s.clue < CLUES.length ? (s.clue ? "Next clue" : "Show a clue") : "So, push which?"}</button>`) +
    `</div>`
  );
}

// ---------- Every target at once ----------

type Standing = "met" | "close" | "short";
const standing = (r: Reading): Standing => (r.reached ? "met" : r.way === "down" ? "short" : "close");
/** How many of the 64 targets are reached, on pace and behind. */
export function tallies(s: State): Record<Standing, number> {
  const time = span(monthsOf(2, -1), s.day);
  const out = { met: 0, close: 0, short: 0 };
  for (const store of STORES.keys()) for (const r of readAll(store, time, arrived(s))) out[standing(r)]++;
  return out;
}

export function board(s: State): string {
  const time = span(monthsOf(2, -1), s.day);
  const n = tallies(s);
  const rows = STORES.map((name, store) => {
    const all = readAll(store, time, arrived(s));
    const earned = pointsOf(all);
    const open = patch({ part: "dashboard", store, page: 0, chart: 1, measure: "", q: 2, m: -1, product: -1, cut: 100 });
    return (
      `<tr data-k="${store}"${store === s.store ? ' class="here"' : ""}><th scope="row"><a href="#dashboard" data-go="dashboard" data-set="${open}" aria-label="${name}: open its report">${name}</a></th>` +
      all.map((r) => `<td class="${standing(r)}"><span>${percent(r.reach, 0)}</span></td>`).join("") +
      `<td class="sum">${earned}</td><td class="sum"><span class="stars" role="img" aria-label="${starsName(starsOf(earned))}">${starRow(starsOf(earned))}</span></td></tr>`
    );
  }).join("");
  const left = time.left ? `${time.left} ${time.left === 1 ? "day" : "days"} left` : "the last day";
  return (
    `<div class="nine all64"${s.board ? " data-nine" : ""} data-k="board"><div class="all64__grid"><h3>Eight stores, eight products, one report</h3>` +
    `<div class="all64__top"><p data-k="n"><b>${s.day} June, ${left}.</b> ${n.met} of 64 targets reached, ${n.close} on pace, ${n.short} behind.</p><button type="button" class="btn btn--small needs-js" data-k="play" data-play>${s.play ? "Stop" : "Play June"}</button></div>` +
    `<div class="scroll" tabindex="0" role="region" aria-label="All 64 targets"><table><thead><tr><th scope="col">Store</th>${[...PRODUCTS.map(soft), "Points", "Stars"].map((name, i) => `<th scope="col"${i < PRODUCTS.length ? "" : ' class="sum"'}><span>${name}</span></th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p class="key" data-k="key"><span><i class="met"></i>Reached</span><span><i class="close"></i>On pace</span><span><i class="short"></i>Behind</span></p></div>` +
    `<section class="real" data-k="real"><h3>What the real report did</h3><div class="real__stars"><span>${starRow(2)}</span><i aria-hidden="true"></i><span>${starRow(3)}</span></div>` +
    `<p>It helped lift the store rating from <b>2 stars to 3</b> in August 2025. That ended a four-month low-performance streak and earned management recognition.</p></section></div>`
  );
}
