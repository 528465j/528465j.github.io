import { chip, count, esc, mark, num, patch } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { DAYS, PRODUCTS, RETURN, STORES, UNSET, pace, units, weekday, type Options, type Pace } from "./model.ts";

/** Days of sales before anything is compared: one of each day of the week. */
const WEEK = 7;
/** The strips run from 40% to 160% of target, with the target in the middle. */
const [LOW, HIGH] = [40, 160];
const [BRIDGE, TREES, HOSES] = [1, 1, 3];

export interface State extends BaseState {
  store: number;
  product: number;
  day: number;
  wait: number;
  /** 1 adds one big return. */
  back: number;
  /** 1 takes one target away. */
  unset: number;
}

const initial: State = { step: 0, chip: "need", ask: 0, store: BRIDGE, product: TREES, day: 14, wait: WEEK, back: 0, unset: 0 };

export const rules = (s: State): Options => ({ back: s.back === 1, unset: s.unset === 1 });
const at = (s: State, product = s.product, store = s.store): Pace => pace(store, product, s.day, rules(s));
/** How many of the eight stores are heading for less than their target. */
const short = (s: State, product = s.product): number => STORES.filter((_, store) => at(s, product, store).behind).length;

const name = (product: number): string => PRODUCTS[product];
const lower = (product: number): string => name(product).toLowerCase();
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const daily = (x: number): string => x.toFixed(1);

function say(s: State, p: Pace): string {
  const store = chip("store", STORES[s.store], s.chip);
  const product = chip("product", lower(s.product), s.chip);
  if (s.day < s.wait) return `${store} has sold ${mark(String(p.sold))} ${product} in ${count(s.day, "day")}. Wait for ${chip("wait", s.wait === WEEK ? "a full week" : `day ${s.wait}`, s.chip)} before judging the pace.`;
  const sells = `${store} sells ${chip("rate", daily(p.rate), s.chip)} ${product} a day`;
  if (p.target === null) return `${sells}. There is ${chip("target", "no target", s.chip)} to compare it with.`;
  const goal = chip("target", num(p.target), s.chip);
  if (!p.left) return `${store} sold ${chip("rate", num(p.sold), s.chip)} ${product} in October, ${chip("need", p.behind ? `${num(p.target - p.sold)} short` : `${num(p.sold - p.target)} over`, s.chip)} ${p.behind ? "of " : ""}${goal}.`;
  if (p.need === 0) return `${sells}, and has ${chip("need", "already reached", s.chip)} ${goal}.`;
  const need = chip("need", daily(p.need!), s.chip);
  return p.behind ? `${sells}. It needs ${need} a day from here to reach ${goal}.` : `${sells}. ${need} a day from here is enough to reach ${goal}.`;
}

const pick = (key: string, label: string, names: readonly string[], now: number): string =>
  `<label data-k="${key}">${label} <select data-bind="${key}">${names.map((n, i) => `<option value="${i}"${i === now ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;

function work(s: State, p: Pace): string {
  if (s.chip === "store") return pick("store", "Store", STORES, s.store);
  if (s.chip === "product") return `${pick("product", "Product", PRODUCTS, s.product)}<span data-k="w">Or press a name in the table.</span>`;
  if (s.day < s.wait || s.chip === "wait")
    return `<span data-k="w">Seven days hold one of each day of the week, busy and quiet.</span>${s.step ? "" : `<label data-k="wait">Compare from day <input type="number" data-bind="wait" min="1" max="${DAYS}" step="1" value="${s.wait}"></label>`}`;
  const say = (words: string): string => `<span data-k="w">${words}</span>`;
  if (s.chip === "rate") return say(`${num(p.sold)} sold ÷ ${count(s.day, "day")} = ${daily(p.rate)} a day.`);
  if (p.target === null) return say("The gap stays blank. Reading a missing target as nought would show the product as finished.");
  if (s.chip === "target") return say(`${STORES[s.store]}’s target for October. Spread over ${DAYS} days, it is ${daily(p.target / DAYS)} a day.`);
  if (p.need === null) return say(`(${num(p.target)} − ${num(p.sold)}) ÷ 0 days left can’t be worked out, so there is no rate to ask for.`);
  if (p.need === 0) return say(`${num(p.sold)} sold, with ${count(p.left, "day")} left.`);
  return say(`(${num(p.target)} − ${num(p.sold)}) ÷ ${count(p.left, "day")} left = ${daily(p.need)} a day.`);
}

/** The end of a day sits where the next one starts, so the red line has the days gone on its left and the days left on its right. */
const TICKS: Tick[] = Array.from({ length: DAYS + 1 }, (_, i) => {
  const day = i + 1;
  if (day === 1 || (day <= DAYS && weekday(day) === 1)) return { at: i / DAYS, size: "l", label: `${day} Oct`, brief: String(day) };
  return { at: i / DAYS, size: i === DAYS ? "m" : "s" };
});

/** Room for a label above the tape, in pixels. */
const LABEL = 140;

/** Each day's sales, the average so far, and the average still needed. The step between the two lines is the gap. */
function pins(s: State, p: Pace, size: Size): string {
  const days = Array.from({ length: DAYS }, (_, i) => units(s.store, s.product, i + 1, rules(s)));
  const top = Math.max(...days, (2 * (p.target ?? 0)) / DAYS);
  const part = (x: number): string => `${((100 * Math.min(x, top)) / top).toFixed(1)}%`;
  const along = `${((100 * s.day) / DAYS).toFixed(3)}%`;
  const bars = days.slice(0, s.day).map((n, i) => `<i data-k="d${i}" style="left:${((100 * i) / DAYS).toFixed(3)}%;height:${part(Math.max(0, n))}"></i>`).join("");
  const held = s.day < s.wait;
  const needs = !held && p.need;
  // A label with too little room on its own side of the red line moves to the other side.
  const gone = (s.day / DAYS) * size.track;
  const [early, late] = [gone < LABEL, size.track - gone < LABEL];
  return (
    `<div class="run" data-k="run" aria-hidden="true"><div class="run__plot" data-k="plot">${bars}` +
    (held ? "" : `<b data-k="now" style="width:${along};bottom:${part(p.rate)}"></b>`) +
    (needs ? `<b class="need" data-k="need" style="left:${along};bottom:${part(needs)}"></b>` : "") +
    `</div><span data-k="l-now" style="left:${early ? `calc(${along} + 10px)` : 0}">${held ? "Each day’s sales" : `${daily(p.rate)} a day so far`}</span>` +
    `<span data-k="l-need" style="right:${late ? `calc(100% - ${along} + 10px)` : 0}">${needs ? `${daily(needs)} a day needed` : ""}</span></div>`
  );
}

function tape(s: State, p: Pace, size: Size): Tape {
  const flag = `End of ${DAY_NAMES[weekday(s.day)]} ${s.day} October`;
  return {
    ticks: TICKS,
    pins: pins(s, p, size),
    lift: size.present ? 94 : size.track < 600 ? 104 : 130,
    handles: [{ key: "day", at: s.day / DAYS, flag, name: "Day of the month", value: s.day, min: 0, max: DAYS }],
  };
}

const place = (share: number): string => Math.min(1, Math.max(0, (share - LOW) / (HIGH - LOW))).toFixed(3);

function sheet(s: State): string {
  const held = s.day < s.wait;
  const rows = PRODUCTS.map((_, product) => {
    const p = at(s, product);
    const on = product === s.product;
    const others = STORES.map((_, store) => at(s, product, store).share).filter((x, store): x is number => x !== null && store !== s.store);
    const told = p.share === null ? "No target" : `${STORES[s.store]} is on pace for ${Math.round(p.share)}% of target. The others run from ${Math.round(Math.min(...others))}% to ${Math.round(Math.max(...others))}%.`;
    const strip = held
      ? '<span class="quiet">Waits for a full week</span>'
      : `<span class="strip" role="img" aria-label="${told}">${others.map((x) => `<i style="--at:${place(x)}"></i>`).join("")}${p.share === null ? "" : `<b style="--at:${place(p.share)}"></b>`}</span>` +
        `<span class="share">${p.share === null ? '<span class="quiet">No target</span>' : `${Math.round(p.share)}%`}</span>`;
    const need = held || p.target === null ? "" : p.need === null ? `${num(p.target - p.sold)} short` : p.need ? daily(p.need) : '<span class="quiet">Reached</span>';
    return (
      `<tr role="row" data-k="t${product}" class="${on ? "on" : ""}${p.behind && !held ? " behind" : ""}"><th role="rowheader" scope="row"><button type="button" class="crit" aria-pressed="${on}" data-set="${patch({ product })}">${name(product)}</button></th>` +
      `<td role="cell">${num(p.sold)}${p.target === null ? "" : ` <small>of ${num(p.target)}</small>`}</td>` +
      `<td role="cell"${held ? "" : ' data-now'} class="n">${held ? "" : daily(p.rate)}</td><td role="cell"${!held && p.need ? " data-need" : ""} class="n">${need}</td>` +
      `<td role="cell"><span class="ends">${strip}</span></td></tr>`
    );
  }).join("");
  const scale = held ? "" : `<span class="ends"><span class="scale" aria-hidden="true"><span>${LOW}%</span><span>Target</span><span>${HIGH}%</span></span><span class="share"></span></span>`;
  return (
    `<table class="pace" role="table" data-k="pace"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col"><span class="sr">Product</span></th><th role="columnheader" scope="col">Sold</th><th role="columnheader" scope="col" class="n">A day so far</th><th role="columnheader" scope="col" class="n">A day needed</th>` +
    `<th role="columnheader" scope="col">On pace for${scale}</th></tr></thead><tbody role="rowgroup">${rows}</tbody></table>`
  );
}

const key = (s: State): string => `<span><i></i>${STORES[s.store]}</span><span><i class="n"></i>The other seven stores</span><span><i class="w"></i>Target</span>`;

/** One store behind is a talk with that store. Most of them behind is a question about the product. */
function cohort(s: State, p: Pace): string {
  const n = short(s);
  const over = s.day === DAYS;
  const behind = over ? "missed it" : "are behind";
  const half = STORES.length / 2;
  const store = STORES[s.store];
  if (!p.behind) return n === 0 ? `Every store ${over ? "reached it" : "is on pace"}.` : n > half ? `${n} of the 8 stores ${behind}, so ask ${store} what works.` : `${count(n, "other store")} ${n === 1 && !over ? "is behind" : behind}.`;
  if (n === 1) return `The other seven stores ${over ? "reached it" : "are on pace"}, so start with ${store}.`;
  if (n > half) return `${n} of the 8 stores ${behind}, so look at the product before the store.`;
  return n === half ? `Half the stores ${behind}, so it could be the product or the store.` : `${n} of the 8 stores ${behind}, so start with those.`;
}

function words(s: State, p: Pace): { title: string; text: string[] } {
  const what = name(s.product);
  const store = STORES[s.store];
  if (s.day < s.wait) return { title: "Too early to call", text: [`${count(s.day, "day")} of sales can lean towards a weekend or away from it. The totals show, and the comparison starts on day ${s.wait}.`] };
  if (p.target === null) return { title: `${what} have no target`, text: ["Nobody entered one, so the demo leaves the comparison blank and says why.", `${store} still shows its sales: ${num(p.sold)} in ${count(s.day, "day")}.`] };
  if (s.back && s.product === RETURN.product && s.store === RETURN.store && s.day >= RETURN.day) {
    const before = pace(s.store, s.product, s.day);
    return {
      title: `One return, ${RETURN.units} units`,
      text: [`One customer brought back ${RETURN.units} ${lower(s.product)} on ${RETURN.day} October. The rate needed went from ${daily(before.need!)} to ${daily(p.need ?? 0)} a day.`, "Nothing changed on the shop floor, so check for a return before calling the store."],
    };
  }
  const end = Math.round(p.end);
  if (p.need === null) return { title: "No days left", text: [`October ended on ${num(p.sold)} of ${num(p.target)}. With no days left, the sum would divide by nought, so the demo gives the result instead of a rate.`, cohort(s, p)] };
  const gap = Math.abs(p.target - end);
  return {
    title: `${what} are ${p.behind ? "behind" : "on pace"} at ${store}`,
    text: [s.day === DAYS ? `October ended on ${num(p.sold)} of ${num(p.target)}.` : `At this rate, October ends on ${num(end)} of ${num(p.target)}${gap ? `: ${num(gap)} ${p.behind ? "short" : "over"}` : ""}.`, cohort(s, p)],
  };
}

export const demo: Demo<State> = {
  id: "sales",
  initial,
  data: "A made-up chain of eight garden centres in October 2026. Nothing here comes from Telstra.",
  view(s, size) {
    const p = at(s);
    return { say: say(s, p), work: work(s, p), tape: tape(s, p, size), sheet: sheet(s), key: key(s), opts: pick("store", "Store", STORES, s.store), ...words(s, p) };
  },
  pull: (_s, _handle, value) => ({ day: Math.min(DAYS, Math.max(1, Math.round(value))) }),
  steps: [
    {
      title: "On pace, or just early?",
      set: { day: 3, wait: 1 },
      text: () => "After three days, every product at Bridge looks on pace. Those days ran from Thursday to Saturday. The quiet start of the week hasn’t come yet, so the rule waits for a full week.",
    },
    {
      title: "Two rates, one gap",
      set: {},
      text: (s) => {
        const p = at(s);
        return `Two full weeks in, fruit trees sell at ${daily(p.rate)} a day and need ${daily(p.need!)}. The gap is about ${Math.round(7 * (p.need! - p.rate))} more a week, which a store can plan for.`;
      },
    },
    {
      title: "The store, or the product?",
      set: { chip: "product" },
      text: (s) => `Fruit trees are behind at ${short(s)} of the 8 stores. A push at Bridge won’t fix that, so the place to look is the product: its price, its stock or the season.`,
    },
    {
      title: "Where one talk helps",
      set: { product: HOSES },
      text: () => "Only Bridge is behind on hoses. The other seven stores are on pace, so this one is worth a conversation with Bridge.",
    },
    {
      title: "Leave it a week",
      set: { product: HOSES, day: 21 },
      text: (s) => {
        const [was, now] = [pace(BRIDGE, HOSES, 14), at(s)];
        return `Hoses still sell at about the same rate. The rate needed has gone from ${daily(was.need!)} to ${daily(now.need!)} a day, because the same shortfall now has fewer days to fit into.`;
      },
    },
  ],
  breaks: [
    { id: "last", label: "The last day", set: { day: DAYS } },
    { id: "back", label: "A big return", set: { product: RETURN.product, back: 1 } },
    { id: "unset", label: "No target set", set: { product: UNSET.product, unset: 1, chip: "target" } },
  ],
  questions: [
    { q: "Why a required run rate?", a: "Being at 39% of target on day 14 could be good or bad. Needing 3.9 a day is something a store can act on tomorrow.", set: { store: BRIDGE, product: TREES, day: 14, wait: WEEK, back: 0, unset: 0, chip: "need" } },
    { q: "Why compare the other stores?", a: "The same shortfall can mean two things. Behind at six of eight stores points to the product. Behind at only one points to the store.", set: { store: BRIDGE, product: HOSES, day: 14, wait: WEEK, back: 0, unset: 0, chip: "product" } },
    { q: "Why wait a full week?", a: "In this sample, Saturdays sell about three times as much as Tuesdays. Any seven days in a row hold one of each, so no store looks good or bad because of the calendar.", set: { store: BRIDGE, product: TREES, day: 3, wait: WEEK, back: 0, unset: 0, chip: "wait" } },
    { q: "Where does it fall short?", a: "It treats every day as equal. Just after a weekend it looks too hopeful, and just before one too gloomy. With a year of history, weighting the days would fix that.", set: { store: BRIDGE, product: TREES, day: 11, wait: WEEK, back: 0, unset: 0, chip: "need" } },
  ],
};
