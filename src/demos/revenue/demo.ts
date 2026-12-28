import { chip, mark, num, pct } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { bridge, cents, money, signed, weeks, type Block, type Key } from "./chart.ts";
import { DATA, SATURDAY, WEEKS, date, month, reasons, total, whole, year, type Week } from "./model.ts";

export interface State extends BaseState {
  week: number;
  /** Compare with the week before (0), or with the same week last year (1). */
  back: 0 | 1;
  /** Look at prices by ticket type (0), or as one average (1). */
  average: 0 | 1;
  /** Count the visitors first (0), or the prices (1). */
  order: 0 | 1;
  /** Saturday's figures have not arrived. */
  lost: 0 | 1;
}

/** The week of 6 April */
const APRIL = 40;
const start = { week: APRIL, back: 0 as const, average: 0 as const, order: 0 as const, lost: 0 as const };
const initial: State = { step: 0, chip: "change", ask: 0, ...start };

export const against = (s: State): number => (s.back ? s.week - WEEKS : s.week - 1);
/** One average has no prices of its own to count first. */
export const order = (s: State): 0 | 1 => (s.average ? 0 : s.order);
const big = (text: string): string => text[0].toUpperCase() + text.slice(1);
const then = (s: State): string => (s.back ? "the same week last year" : "the week before");

const share = (w: Week, kind: number): number => w.sold[kind] / w.visitors;
const ticket = (w: Week): number => (w.takings - w.snacks) / w.visitors;

export interface Result {
  now: Week;
  was: Week;
  change: number;
  list: Block[];
}
export function read(s: State): Result {
  const now = total(s.week, s.lost ? SATURDAY : -1);
  const was = total(against(s));
  const r = reasons(now, was, order(s));
  const more = now.visitors - was.visitors;
  const child = Math.round(100 * share(now, 1)) - Math.round(100 * share(was, 1));
  const list: Block[] = [
    { key: "visitors", name: "Visitors", brief: "Visitors", amount: r.visitors, note: more ? `${num(Math.abs(more))} ${more < 0 ? "fewer" : "more"}` : "no change" },
    { key: "tickets", name: "Ticket mix", brief: "Mix", amount: r.tickets, note: child ? `${child < 0 ? "fewer" : "more"} children` : "much the same" },
    { key: "prices", name: "Prices", brief: "Prices", amount: r.prices, note: now.price[0] === was.price[0] ? "none changed" : `adults $${now.price[0] - was.price[0]} more` },
    { key: "snacks", name: "Snacks", brief: "Snacks", amount: r.snacks, note: `${cents(now.snacks / now.visitors)} each` },
  ];
  if (s.average) list.splice(1, 2, { key: "average", name: "Average price", brief: "Average", amount: r.tickets + r.prices, note: `${cents(ticket(was))} to ${cents(ticket(now))}` });
  whole(list.map((b) => b.amount)).forEach((x, i) => (list[i].amount = x));
  return { now, was, change: now.takings - was.takings, list };
}

/** The reason that did most, then the strongest pull the other way. If nothing pulls back, the next in line. */
export function two({ list, change }: Result): [Block, Block] {
  const way = change < 0 ? -1 : 1;
  const [first, ...rest] = [...list].sort((a, b) => way * (b.amount - a.amount));
  return [first, way * rest.at(-1)!.amount < 0 ? rest.at(-1)! : rest[0]];
}

const REASON: Record<Key, [string, string]> = {
  visitors: ["more visitors", "fewer visitors"],
  tickets: ["a dearer mix of tickets", "a cheaper mix of tickets"],
  prices: ["higher prices", "lower prices"],
  average: ["a higher average price", "a lower average price"],
  snacks: ["snacks", "snacks"],
};

/** The number whose working is open. A number can leave the sentence when the week changes. */
const opened = (s: State, r: Result): string => (s.lost ? (s.chip === "week" ? "week" : "days") : ["week", "against"].includes(s.chip) || r.list.some((b) => b.key === s.chip) ? s.chip : "change");

function say(s: State, r: Result): string {
  const open = opened(s, r);
  const week = chip("week", date(s.week), open);
  if (s.lost) return `The week of ${week} has figures for ${chip("days", `${r.now.days} of 7 days`, open)}, so the report is ${mark("held back")}.`;
  const [first, second] = two(r);
  const reason = (b: Block): string => `${REASON[b.key][b.amount < 0 ? 1 : 0]} ${b.amount < 0 ? "took away" : "added"} ${chip(b.key, money(b.amount), open)}`;
  const joined = first.amount * second.amount < 0 ? "but" : "and";
  return `In the week of ${week}, takings ${r.change < 0 ? "fell" : "rose"} ${chip("change", money(r.change), open)} on ${chip("against", then(s), open)}. ${big(reason(first))}, ${joined} ${reason(second)}.`;
}

/** 6 to 12 April, or 30 March to 5 April */
const span = (week: number): string => (month(week) === date(week).split(" ")[1] ? `${date(week).split(" ")[0]} to ${date(week, 6)}` : `${date(week)} to ${date(week, 6)}`);
const busy = DATA.reduce((n, d) => n + (d.day === SATURDAY ? d.sold.reduce((a, b) => a + b, 0) : 0), 0) / DATA.reduce((n, d) => n + d.sold.reduce((a, b) => a + b, 0), 0);

function work(s: State, r: Result): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  const { now, was } = r;
  const amount = (key: Key): number => r.list.find((b) => b.key === key)!.amount;
  const people = `${num(now.visitors)} visitors`;
  const each = (x: number, y: number): string => (cents(x) === cents(y) ? `the same as ${then(s)}` : `${x > y ? "up" : "down"} from ${cents(y)} ${then(s)}`);
  switch (opened(s, r)) {
    case "days":
      return line(`Saturday’s figures haven’t arrived. Saturday is the busiest day, with about ${pct(busy, 0)} of a week’s visitors.`);
    case "week":
      return line(`Monday to Sunday, ${span(s.week)}: ${people}, and ${money(now.takings)} from tickets and snacks${s.lost ? " so far" : ""}.`);
    case "against":
      return line(s.back ? `${span(against(s))} ${year(against(s))}: exactly 52 weeks earlier, so both weeks run from Monday to Sunday.` : `Monday to Sunday, ${span(against(s))}: ${num(was.visitors)} visitors, and ${money(was.takings)}.`);
    case "visitors": {
      const more = now.visitors - was.visitors;
      if (!more) return line(`${people} in both weeks, so visitors explain none of it.`);
      const worth = order(s) ? now.price : was.price;
      const spent = (was.sold.reduce((n, x, t) => n + x * worth[t], 0) + was.snacks) / was.visitors;
      return line(`${num(Math.abs(more))} ${more < 0 ? "fewer" : "more"} visitors, each worth ${cents(spent)}: what one spent ${then(s)}${order(s) ? ", at this week’s prices" : ""}.`);
    }
    case "tickets": {
      const worth = order(s) ? now.price : was.price;
      const brings = now.sold.reduce((n, x, t) => n + x * worth[t], 0);
      return line(`With the mix of ${then(s)}, ${num(now.visitors)} tickets would bring ${money(brings - amount("tickets"))}. This mix brings ${money(brings)} at the same prices.`);
    }
    case "prices": {
      const rise = now.price[0] - was.price[0];
      const adults = (order(s) ? was : now).sold[0];
      return line(rise ? `An adult ticket went from $${was.price[0]} to $${now.price[0]}. ${order(s) ? `At $${rise} more, the ${num(adults)} adults of ${then(s)} would have paid` : `${num(adults)} adults paid $${rise} more each, which is`} ${money(amount("prices"))}${order(s) ? " extra" : ""}.` : "No price changed between these two weeks, so prices explain none of it.");
    }
    case "snacks":
      return line(`${people} spent ${cents(now.snacks / now.visitors)} each on snacks, ${each(now.snacks / now.visitors, was.snacks / was.visitors)}.`);
    case "average":
      return line(`${people} paid ${cents(ticket(now))} each for a ticket, ${each(ticket(now), ticket(was))}.`);
    default:
      return line(`${money(was.takings)} ${then(s)}, and ${money(now.takings)} this week. The reasons add up to the difference exactly.`);
  }
}

const at = (week: number): number => (week + 0.5) / WEEKS;
const ticks: Tick[] = Array.from({ length: WEEKS }, (_, i): Tick => (i && month(i) === month(i - 1) ? { at: at(i), size: "s" } : { at: at(i), size: "l", label: month(i).slice(0, 3), brief: month(i)[0] }));

function tape(s: State, r: Result, size: Size): Tape {
  const lift = size.present ? (size.track > 1700 ? 92 : 80) : size.h < 250 ? 92 : 118;
  return {
    ticks,
    lift,
    pins: weeks(s.week, r.now.takings, s.back, size.track, lift),
    handles: [{ key: "week", at: at(s.week), flag: date(s.week), says: `The week of ${date(s.week)}`, name: "The week in the report", value: s.week, min: 0, max: WEEKS - 1 }],
  };
}

function words(s: State, r: Result): { title: string; text: string[] } {
  const { now, was } = r;
  const rise = now.price[0] - was.price[0];
  if (s.lost)
    return {
      title: "Held back",
      text: [`Without Saturday the week looks ${money(total(s.week).takings - now.takings)} smaller than it was, and the reasons would blame visitors who did come.`, "So the report waits, and says what it is waiting for."],
    };
  if (s.average)
    return {
      title: rise ? "Two reasons in one number" : "It blames the prices",
      text: [
        `The average ticket went from ${cents(ticket(was))} to ${cents(ticket(now))}${rise ? ". Part of that is the dearer adult ticket, and part is who came" : ", but no price changed. Different people came"}.`,
        "One average mixes what you charge with who came. Ticket by ticket, the two come apart.",
      ],
    };
  if (s.order) {
    const other = read({ ...s, order: 0 }).list.find((b) => b.key === "prices")!.amount;
    return rise
      ? { title: "Same total, another split", text: [`Count the prices first, and they add ${money(r.list[2].amount)} instead of ${money(other)}. The visitors make up the difference.`, "Neither order is wrong. Pick one, write it down, and use it every week."] }
      : { title: "The order makes no difference here", text: ["No price changed between these two weeks, so there is nothing to count first.", "Compare with last year, after the price rise in March, to see it matter."] };
  }
  const [first, second] = two(r);
  const pulls = first.amount * second.amount < 0 && Math.abs(second.amount) > 0.15 * Math.abs(first.amount);
  return {
    title: `Why takings ${r.change < 0 ? "fell" : "rose"}`,
    text: [
      pulls ? "Two reasons pull against each other here, and the total alone hides it." : "One reason does nearly all of it here. The small ones still show, so nothing is left over.",
      "The longest block is the question to ask next. Pull the tape to another week and it may be a different one.",
    ],
  };
}

const pick = (name: string, value: number, list: [number, string][]): string => `<select data-bind="${name}">${list.map(([v, label]) => `<option value="${v}"${v === value ? " selected" : ""}>${label}</option>`).join("")}</select>`;
const options = (s: State): string =>
  `<label data-k="back">Compare with ${pick("back", s.back, [[0, "the week before"], [1, "the same week last year"]])}</label>` +
  `<label data-k="average">Look at prices by ${pick("average", s.average, [[0, "ticket type"], [1, "one average"]])}</label>` +
  (s.average ? "" : `<label data-k="order">Count first the ${pick("order", s.order, [[0, "visitors"], [1, "prices"]])}</label>`);

function table(s: State): string {
  const all = Array.from({ length: WEEKS }, (_, week) => read({ ...s, week, lost: 0 }));
  const head = ["Takings", "Change", ...all[0].list.map((b) => b.name)].map((name) => `<th scope="col" class="n">${name}</th>`).join("");
  const rows = all.map((r, i) => `<tr${i === s.week ? ' class="on"' : ""}><th scope="row">${date(i)}</th>${[money(r.now.takings), signed(r.change), ...r.list.map((b) => signed(b.amount))].map((x) => `<td class="n">${x}</td>`).join("")}</tr>`);
  return `<thead><tr><th scope="col">Week of</th>${head}</tr></thead><tbody>${rows.join("")}</tbody>`;
}

const amount = (s: State, key: Key): string => money(read(s).list.find((b) => b.key === key)!.amount);

export const demo: Demo<State> = {
  id: "revenue",
  initial,
  data: "Two years of takings at one cinema: tickets sold each day by type, and snacks. School holidays fall in the same weeks both years.",
  tableName: "Every week’s change, and its reasons",
  view(s, size) {
    const r = read(s);
    return {
      say: say(s, r),
      work: work(s, r),
      tape: tape(s, r, size),
      sheet: bridge(r.was, r.now, r.list, s.back ? "Last year" : "Week before", opened(s, r), !!s.lost, size),
      key: s.lost ? '<span><i class="k-o"></i>What the reasons would have said</span>' : '<span><i class="k-a"></i>Added</span><span><i class="k-p"></i>Took away</span><span><i class="k-l"></i>A week’s takings</span>',
      opts: options(s),
      table: table(s),
      ...words(s, r),
    };
  },
  pull: (_s, _handle, week) => ({ week }),
  steps: [
    {
      title: "Takings jumped. Why?",
      set: { ...start, chip: "change" },
      text: (s) => `Each bar above the tape is a week at a made-up cinema. In the week of ${date(s.week)} it took ${money(read(s).change)} more than the week before. A report that stops there leaves the meeting to guess why.`,
    },
    {
      title: "Count the visitors first",
      set: { ...start, chip: "visitors" },
      text: (s) => `${num(read(s).now.visitors - read(s).was.visitors)} more people came, because it was the school holidays. Had each one spent what a visitor spent the week before, takings would be up ${amount(s, "visitors")}. That is the first reason.`,
    },
    {
      title: "Then who they were",
      set: { ...start, chip: "tickets" },
      text: (s) => `Children bought ${pct(share(read(s).now, 1), 0)} of the tickets, up from ${pct(share(read(s).was, 1), 0)}, and theirs cost $${read(s).now.price[0] - read(s).now.price[1]} less than an adult’s. That took away ${amount(s, "tickets")}, which the total alone would never show.`,
    },
    {
      title: "Nothing is left over",
      set: { ...start, chip: "snacks" },
      text: (s) => `Snacks added ${amount(s, "snacks")}, and prices added nothing, because none changed. The four reasons make ${money(read(s).change)} exactly. There is no “other” for anyone to argue about.`,
    },
    {
      title: "Change what you compare with",
      set: { ...start, back: 1, chip: "against" },
      text: (s) => `Against last year, the same week fell ${money(read(s).change)}. ${num(read(s).was.visitors - read(s).now.visitors)} fewer people came, and a dearer adult ticket hid ${amount(s, "prices")} of the loss. Both answers are right, so the report must say which week it used.`,
    },
  ],
  breaks: [
    { id: "lost", label: "Lose Saturday", set: { lost: 1, chip: "days" } },
    { id: "average", label: "Use the average price", set: { average: 1, chip: "average" } },
    { id: "order", label: "Swap the order", set: { back: 1, order: 1, chip: "prices" } },
  ],
  questions: [
    { q: "Why count the visitors first?", a: "It is the first thing anyone asks, and the other reasons then describe the people who came. Counting prices first moves a little between the reasons, so agree on one order, write it down and keep it.", set: { ...start, back: 1, order: 1, chip: "visitors" } },
    { q: "Does this prove why people came?", a: "No. It shows where the money came from, not what brought people in. Here I know it was the school holidays, because I made the data that way. In real work, that is the next question to ask.", set: { ...start, chip: "visitors" } },
    { q: "What if the holidays move?", a: "Then the same week last year is the wrong week to use. I’d keep a calendar table that marks each holiday, and compare a holiday week with a holiday week.", set: { ...start, back: 1, chip: "against" } },
    { q: "How do you send it on time?", a: "Run it as soon as the last day lands. Check that all seven days are there and that the reasons add up, then send it. If a check fails, say so before the meeting, not after it.", set: { ...start, lost: 1, chip: "days" } },
  ],
};
