import { chip, count, esc, mark, patch } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { JOINING, LONGEST, OFFERS, PLANS, WANTS, date, deal, pieces, stretches, type Deal, type Offer, type Plan, type Want } from "./model.ts";

/** The bars in the table are drawn against this many dollars, whatever the plan. */
const FULL = 200;
/** Dates to look from: one before each offer ends, and one after them all. Counted from 1 October 2026. */
const DATES = [14, 19, 32, 62, 93];
const [CLASSES, CHILDCARE] = [2, 4] as const;
const UP_FRONT = 3;

export interface State extends BaseState {
  want: Want;
  stay: number;
  today: number;
  /** The offer to look at more closely. -1 is the best one. */
  offer: number;
}

const initial: State = { step: 0, chip: "saves", ask: 0, want: CLASSES, stay: 12, today: DATES[0], offer: -1 };

const money = (x: number): string => "$" + x.toLocaleString("en-AU", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2 });
const inside = (o: Offer): string => o.name[0].toLowerCase() + o.name.slice(1);
const months = (n: number): string => count(n, "month");
/** What a stay costs with no offer, joining fee included. */
const fullPrice = (plan: Plan, stay: number): number => JOINING + stay * plan.monthly;

function say(s: State, d: Deal): string {
  const want = chip("want", WANTS[s.want], s.chip);
  if (!d.plan) return `For ${want}, there is ${chip("plan", "no plan", s.chip)}.`;
  const plan = `For ${want}, the cheapest plan is ${chip("plan", d.plan.name, s.chip)}`;
  if (d.best < 0) return `${plan}, at ${chip("saves", money(d.plan.monthly), s.chip)} a month. ${mark("No offer")} is running.`;
  return `${plan}. Over ${chip("stay", months(s.stay), s.chip)}, ${chip("offer", inside(OFFERS[d.best]), s.chip)} saves the most: ${chip("saves", money(d.saves[d.best]!), s.chip)}.`;
}

const wants = (s: State): string =>
  `<label data-k="want">They want <select data-bind="want">${WANTS.map((w, i) => `<option value="${i}"${i === s.want ? " selected" : ""}>${w}</option>`).join("")}</select></label>`;

/** How one offer's saving is worked out. */
function sum(o: Offer, plan: Plan, stay: number): string {
  if (o.feeOff) return `The ${money(JOINING)} joining fee, once.`;
  if (o.prepaid) {
    const covered = Math.min(stay, o.covers);
    if (covered >= o.prepaid) return `${o.prepaid} × ${money(plan.monthly)} up front instead of ${covered} × ${money(plan.monthly)}: ${money((covered - o.prepaid) * plan.monthly)} less.`;
    return `${o.prepaid} × ${money(plan.monthly)} up front, for only ${months(stay)}: ${money((o.prepaid - covered) * plan.monthly)} more than paying monthly.`;
  }
  const list = pieces(o, plan, stay);
  return `${months(list.length)} × ${money(list[0])} = ${money(list.length * list[0])}.`;
}

function work(s: State, d: Deal): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  if (s.chip === "want" || !d.plan) return wants(s);
  const { plan } = d;
  if (s.chip === "plan") {
    const fit = PLANS.filter((p) => p.has.includes(s.want));
    return line(fit.length === 1 ? `${plan.name} is the only plan with ${WANTS[s.want]}: ${money(plan.monthly)} a month.` : `${fit.length} plans have ${WANTS[s.want]}: ${fit.map((p) => `${p.name} at ${money(p.monthly)}`).join(", ")}.`);
  }
  if (d.best < 0) return line(`${months(s.stay)} costs ${money(fullPrice(plan, s.stay))}, including ${money(JOINING)} to join.`);
  if (s.chip === "stay") return line(`At full price: ${money(JOINING)} to join + ${s.stay} × ${money(plan.monthly)} = ${money(fullPrice(plan, s.stay))}. Pull the red line to change the stay.`);
  if (s.chip === "offer") return line(`Its last day is ${date(OFFERS[d.best].ends)}: ${left(OFFERS[d.best], s.today)}.`);
  return line(sum(OFFERS[d.best], plan, s.stay));
}

const left = (o: Offer, today: number): string => (o.ends === today ? "last day today" : `${count(o.ends - today, "day")} left`);

const TICKS: Tick[] = Array.from({ length: LONGEST + 1 }, (_, m) => {
  if (m % 6 === 0) return { at: m / LONGEST, size: "l", label: m === 0 ? "" : m === LONGEST ? String(m) : `${m} months`, brief: m ? String(m) : "" };
  return { at: m / LONGEST, size: m % 3 ? "s" : "m" };
});

/** Which offer is best for each length of stay, as a band above the tape. It changes halfway between two months. */
function band(s: State, d: Deal, size: Size): string {
  if (!d.plan) return "";
  const list = stretches(s.want, s.today);
  const told = list.map(([o, a, b]) => `${a === b ? months(a) : `${a} to ${b} months`}: ${o < 0 ? "no offer" : inside(OFFERS[o])}`).join(". ");
  const parts = list.map(([o, a, b]) => {
    const from = a === 1 ? 0 : (a - 0.5) / LONGEST;
    const to = b === LONGEST ? 1 : (b + 0.5) / LONGEST;
    const room = (to - from) * size.track - 22;
    const names = o < 0 ? ["No offer"] : [OFFERS[o].name, OFFERS[o].brief];
    const fits = names.find((n) => n.length * 8.4 < room) ?? "";
    const on = s.stay >= a && s.stay <= b;
    return `<span data-k="b${o}"${on ? ' class="on"' : ""} style="left:${(100 * from).toFixed(3)}%;width:${(100 * (to - from)).toFixed(3)}%">${esc(fits)}</span>`;
  });
  return `<div class="along" data-k="along" role="img" aria-label="The best offer by length of stay. ${esc(told)}.">${parts.join("")}</div>`;
}

const tape = (s: State, d: Deal, size: Size): Tape => ({
  ticks: TICKS,
  pins: band(s, d, size),
  lift: 46,
  handles: [{ key: "stay", at: s.stay / LONGEST, flag: `Stays ${months(s.stay)}`, name: "Months the customer stays", value: s.stay, min: 0, max: LONGEST }],
});

/** The bills the customer sees. */
function pays(o: Offer, plan: Plan): string {
  if (o.feeOff) return `$0 to join, then ${money(plan.monthly)}`;
  if (o.prepaid) return `${money(o.prepaid * plan.monthly)} up front`;
  const now = plan.monthly - (plan.monthly * o.percentOff) / 100 - o.dollarsOff;
  return o.monthsOn === null ? `${money(now)} a month` : `${money(now)}, then ${money(plan.monthly)}`;
}

function sheet(s: State, d: Deal): string {
  const { plan } = d;
  const look = s.offer < 0 ? d.best : s.offer;
  const rows = OFFERS.map((o, i) => {
    const saves = d.saves[i];
    const on = i === look;
    const gone = o.ends < s.today;
    const blocks = plan && saves !== null ? pieces(o, plan, s.stay) : [];
    const bar = blocks.length ? `<span class="blocks" aria-hidden="true">${blocks.map((x) => `<i style="width:${((100 * x) / FULL).toFixed(2)}%"></i>`).join("")}</span>` : "";
    const total = saves === null ? "" : saves < 0 ? `<span class="quiet">Costs ${money(-saves)} more</span>` : `<b>${money(saves)}</b>`;
    return (
      `<tr role="row" data-k="o${i}" class="${on ? "on" : ""}${i === d.best ? " best" : ""}${gone || !plan ? " gone" : ""}"><th role="rowheader" scope="row"><button type="button" class="crit" aria-pressed="${on}" data-set="${patch({ offer: i })}">${esc(o.name)}</button></th>` +
      `<td role="cell" class="pays">${plan && !gone ? pays(o, plan) : ""}</td><td role="cell"><span class="saves">${total}${bar}</span></td>` +
      `<td role="cell" class="ends-on">${gone ? "Ended " : ""}${date(o.ends)}${gone ? "" : ` <small>${left(o, s.today)}</small>`}</td></tr>`
    );
  }).join("");
  return (
    `<table class="offers" role="table" data-k="offers"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Offer</th><th role="columnheader" scope="col">They pay</th><th role="columnheader" scope="col">Saved over ${months(s.stay)}</th><th role="columnheader" scope="col">Last day</th></tr></thead>` +
    `<tbody role="rowgroup">${rows}</tbody></table>`
  );
}

const KEY = '<span><i class="k-a"></i>Each block is one month’s saving, and a wider block is more dollars</span>';

function words(s: State, d: Deal): { title: string; text: string[] } {
  const { plan } = d;
  if (!plan) return { title: "No plan fits", text: [`Nothing here has ${WANTS[s.want]}, so the page says so. Showing the closest plan would sell them something they didn’t ask for.`] };
  if (d.best < 0) return { title: "No offers today", text: [`Every offer had ended by ${date(s.today)}. The price is ${money(plan.monthly)} a month and ${money(JOINING)} to join, with no saving to promise.`] };
  const i = s.offer < 0 ? d.best : s.offer;
  const o = OFFERS[i];
  const saves = d.saves[i];
  const top = d.saves[d.best]!;
  const full = fullPrice(plan, s.stay);
  if (saves === null) return { title: o.name, text: [`It ended on ${date(o.ends)}, so it can’t be picked.`] };
  if (saves < 0) return { title: o.name, text: [`Leaving after ${months(s.stay)} would cost them ${money(-saves)} more than paying month by month.`, `It starts to save after month ${o.prepaid}.`] };
  if (i !== d.best) {
    const short = top - saves;
    return { title: o.name, text: [short ? `It saves ${money(saves)} over ${months(s.stay)}, which is ${money(short)} less than the best one.` : `It saves ${money(saves)} over ${months(s.stay)}, the same as the best one.`] };
  }
  const [next] = OFFERS.map((x, k) => ({ x, saved: d.saves[k] })).filter(({ x, saved }) => x !== o && saved !== null).sort((a, b) => b.saved! - a.saved!);
  const behind = next ? top - next.saved! : 0;
  return {
    title: o.name,
    text: [
      `They pay ${money(full - top)} over ${months(s.stay)} instead of ${money(full)}, joining fee included.`,
      next ? (behind ? `Next is “${inside(next.x)}”, ${money(behind)} behind.` : `“${next.x.name}” saves the same.`) : "It is the only offer running.",
    ],
  };
}

const dates = (s: State): string =>
  `<label data-k="today">Date <select data-bind="today">${DATES.map((n) => `<option value="${n}"${n === s.today ? " selected" : ""}>${date(n)}</option>`).join("")}</select></label>`;

const plus = { want: CLASSES as Want, today: DATES[0], offer: -1 };
export const demo: Demo<State> = {
  id: "pricing",
  initial,
  data: "A made-up gym, with made-up plans and offers in October 2026. Nothing here comes from Telstra.",
  view(s, size) {
    const d = deal(s.want, s.stay, s.today);
    return { say: say(s, d), work: work(s, d), tape: tape(s, d, size), sheet: sheet(s, d), key: KEY, opts: wants(s) + dates(s), ...words(s, d) };
  },
  pull: (_s, _handle, value) => ({ stay: Math.min(LONGEST, Math.max(1, Math.round(value))), offer: -1 }),
  steps: [
    {
      title: "The biggest monthly saving",
      set: { stay: 3 },
      text: (s) => {
        const d = deal(s.want, s.stay, s.today);
        return `Half price takes ${money(d.plan!.monthly / 2)} off a month, more than any other offer. For a stay of three months, it is also the best one.`;
      },
    },
    {
      title: "Ask how long they’ll stay",
      set: {},
      text: (s) => {
        const { saves, best } = deal(s.want, s.stay, s.today);
        return `Over a year, paying for 10 months and getting 12 saves ${money(saves[best]!)}. Half price is stuck at ${money(saves[1]!)}, because it stops after month three.`;
      },
    },
    {
      title: "The small one can win",
      set: { stay: LONGEST },
      text: (s) => {
        const { saves, best } = deal(s.want, s.stay, s.today);
        return `$8 off is the smallest monthly discount on the list. Over two years it saves ${money(saves[best]!)}, more than any other offer.`;
      },
    },
    {
      title: "Show the risk",
      set: { stay: 6, offer: UP_FRONT },
      text: (s) => `Someone who pays for 10 months and leaves after six is ${money(-deal(s.want, s.stay, s.today).saves[UP_FRONT]!)} worse off. The customer should hear that before they sign.`,
    },
    {
      title: "Drop what has ended",
      set: { today: DATES[1] },
      text: (s) => `Paying for 10 months ended on ${date(OFFERS[UP_FRONT].ends)}. It drops out by itself and “${inside(OFFERS[deal(s.want, s.stay, s.today).best])}” takes its place, so nobody quotes an offer that has gone.`,
    },
  ],
  breaks: [
    { id: "one", label: "One month only", set: { stay: 1, offer: UP_FRONT } },
    { id: "none", label: "They want childcare", set: { want: CHILDCARE, chip: "want" } },
    { id: "ended", label: "All offers ended", set: { today: DATES[4] } },
  ],
  questions: [
    { q: "Why the total, and not the monthly saving?", a: "The biggest monthly saving can stop after three months. For this plan, half price saves $118.50 in all. $8 off every month passes that in month 15.", set: { ...plus, stay: 15, chip: "saves" } },
    { q: "What if they don’t know how long they’ll stay?", a: "Ask for a rough range and read the band above the tape. Anywhere from 2 to 11 months, the best offer is the same one.", set: { ...plus, stay: 6, chip: "stay" } },
    { q: "How do you stop someone quoting a dead offer?", a: "Every offer carries its last day, and the rule leaves out any that has passed. Nobody has to remember to take it off a list.", set: { ...plus, today: DATES[1], stay: 12, chip: "offer" } },
    { q: "Where does it fall short?", a: "It takes the length of stay as certain. If half of the people who say a year leave after six months, paying up front costs them more on average than it saves. Real cancellation figures would let it weigh that.", set: { ...plus, stay: 6, offer: UP_FRONT, chip: "saves" } },
  ],
};
