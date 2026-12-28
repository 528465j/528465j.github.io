import { chip, count, mark } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { money, path, sales, table, type Use } from "./chart.ts";
import { DAYS, FROM, LEAST, SALES, SLIP, STARTS, TODAY, WINDOWS, date, known, report, sold, type Answer, type Ask } from "./model.ts";

export interface State extends BaseState, Ask {
  /** Which records count: the ones there were that day (0), or every one there is today (1). */
  late: 0 | 1;
  use: Use;
}

/** 14 March */
const MARCH = 164;
const start = { day: MARCH, days: 90, late: 0 as const, use: "middle" as const, typo: 0 as const };
const initial: State = { step: 0, chip: "sales", ask: 0, ...start };
/** The last day a record can have come in and still count. */
export const by = (s: State): number => (s.late ? TODAY : s.day);

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const big = (text: string): string => text[0].toUpperCase() + text.slice(1);
const about = (s: State): string => (s.use === "middle" ? "the middle" : "the average");

function say(s: State, a: Answer): string {
  const from = `As at ${chip("day", date(s.day), s.chip)}${s.late ? ", but with today’s records" : ""}`;
  const span = chip("days", `${s.days} days`, s.chip);
  const price = a[s.use];
  if (price === null) return `${from}, only ${chip("sales", count(a.sales, "sale"), s.chip)} in ${span} ${a.sales === 1 ? "is" : "are"} on record, so the report gives ${chip("price", "no price", s.chip)}.`;
  const first = `${from}, a ${s.late ? "" : "three-bedroom "}house sells for about ${chip("price", money(price), s.chip)}: ${about(s)} of ${chip("sales", count(a.sales, "sale"), s.chip)} in ${span}.`;
  if (!s.late) return `${first} Run it again any day, and it says the same.`;
  const then = report(s)[s.use];
  return then === null ? `${first} The report that day gave ${mark("no price")}.` : `${first} The report that day said ${mark(money(then))}.`;
}

function work(s: State, a: Answer): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  const all = sold(s);
  const wait = all.length - known(s).length;
  if (s.chip === "sales") return line(`${count(all.length, "house")} sold in that time. ${wait ? `${big(WORDS[wait])} of those sales ${wait === 1 ? "wasn’t" : "weren’t"} on record by ${date(s.day)}, ${s.late ? `but ${wait === 1 ? "it is" : "they are"} today` : `so ${wait === 1 ? "it doesn’t" : "they don’t"} count`}.` : "Every sale was on record."}`);
  if (s.chip === "days") return line(`From ${date(s.day - s.days + 1)} to ${date(s.day)}. A price needs at least ${WORDS[LEAST]} sales.`);
  if (s.chip === "day") return line(s.day === TODAY ? "Today. Every record there is came in by now, so both lines meet." : s.late ? `Sold by ${date(s.day)}, and on record by today, ${date(TODAY)}.` : `Sold by ${date(s.day)}, and on record by ${date(s.day)}. Nothing that came in later can change it.`);
  const price = a[s.use];
  if (price === null) return line(`It needs at least ${WORDS[LEAST]} sales, and has ${WORDS[a.sales]}.`);
  if (s.use === "average") return line(`The ${WORDS[a.sales]} prices added up, and divided by ${a.sales}.`);
  const half = Math.floor(a.sales / 2);
  return line(`${big(WORDS[a.sales])} prices in order: ${a.sales % 2 ? `this is the one in the middle, with ${WORDS[half]} on each side` : `this is halfway between the two in the middle, with ${WORDS[half - 1]} on each side of them`}.`);
}

const at = (day: number): number => (day - FROM + 0.5) / DAYS.length;
const ticks: Tick[] = [
  ...DAYS.filter((day) => !STARTS.some((m) => m.day === day) && (day - FROM) % 7 === 0).map((day): Tick => ({ at: at(day), size: "s" })),
  ...STARTS.filter((m) => m.day >= FROM && m.day <= TODAY).map((m): Tick => ({ at: at(m.day), size: "l", label: m.name, brief: m.name.slice(0, 3) })),
];

function tape(s: State, size: Size): Tape {
  const lift = size.present ? (size.track > 1700 ? 86 : 80) : size.h < 250 ? 100 : 124;
  return {
    ticks,
    lift,
    pins: path(s, by(s), s.use, size.track, lift, at),
    handles: [{ key: "day", at: at(s.day), flag: s.day === TODAY ? "Today" : date(s.day), name: "The date on the report", value: s.day, min: FROM, max: TODAY }],
  };
}

function words(s: State, a: Answer): { title: string; text: string[] } {
  const price = a[s.use];
  if (price === null)
    return {
      title: "Too few to say",
      text: [`${a.sales ? `${count(a.sales, "sale")} ${a.sales === 1 ? "is" : "are"}` : "No sale is"} on record in those ${s.days} days, because a sale takes weeks to get there. ${a.sales ? "That is one buyer’s luck, not a price." : ""}`.replace("one buyer’s luck", a.sales === 1 ? "one buyer’s luck" : "a few buyers’ luck").trim(), "So the report leaves the price out, and says why."],
    };
  if (s.typo && known(s, by(s)).some((x) => x.id === SLIP)) {
    const right = report({ ...s, typo: 0 }, by(s));
    const moved = Math.abs(a.middle! - right.middle!);
    return {
      title: "One price has an extra nought",
      text: [
        `Typed as ${money(10 * SALES[SLIP - 1].price)}, it ${s.use === "middle" ? `${moved ? `moves the middle by ${money(moved)}` : "doesn’t move the middle"}. The average would say ${money(a.average!)}` : `takes the average to ${money(a.average!)}. The middle would move by ${money(moved)}`}.`,
        "It still needs fixing, but it doesn’t wreck the report while it waits.",
      ],
    };
  }
  const then = report(s)[s.use];
  const wait = sold(s).length - known(s).length;
  if (s.late) {
    if (then === null) return { title: "The report has changed", text: ["That day there were too few sales on record for a price. Today’s records give one, so the same report now says something else.", "An auditor would ask what the decision was really based on."] };
    if (!wait || then === price) return { title: "Nothing has changed here", text: [`${wait ? "The late sales didn’t move the price." : "Every sale was already on record that day."} Pull the tape back to a date where the two lines are apart.`] };
    return { title: "The report has changed", text: [`Nobody touched it, but ${date(s.day)} went from ${money(then)} to ${money(price)}, because ${WORDS[wait]} late ${wait === 1 ? "sale has" : "sales have"} come in.`, "An auditor would ask what the decision was really based on."] };
  }
  if (s.use === "average") return { title: "The average works, until it doesn’t", text: [`It says ${money(price)}, and the middle says ${money(a.middle!)}. Both are fair while every price is right.`, "Type one price wrong and watch them part."] };
  return {
    title: "Same date, same answer",
    text: [wait ? `By ${date(s.day)}, ${WORDS[wait]} ${wait === 1 ? "sale" : "sales"} had happened but ${wait === 1 ? "wasn’t" : "weren’t"} on record. The report can’t use what nobody knew yet.` : "Every sale up to this date was on record.", `So whenever anyone runs it again, it says ${money(price)}.`],
  };
}

const pick = (name: string, value: string | number, list: [string | number, string][]): string => `<select data-bind="${name}">${list.map(([v, label]) => `<option value="${v}"${v === value ? " selected" : ""}>${label}</option>`).join("")}</select>`;
const options = (s: State): string =>
  `<label data-k="late">Use the records from ${pick("late", s.late, [[0, "that day"], [1, "today"]])}</label>` +
  `<label data-k="days">Look back ${pick("days", s.days, WINDOWS.map((d) => [d, `${d} days`]))}</label>` +
  `<label data-k="use">Give the ${pick("use", s.use, [["middle", "middle price"], ["average", "average price"]])}</label>`;

export const demo: Demo<State> = {
  id: "market",
  initial,
  data: `${SALES.length} sales of three-bedroom houses in one suburb, from October 2025 to June 2026. “Today” is ${date(TODAY)} 2026.`,
  tableName: "Every sale, used or not",
  view(s, size) {
    const a = report(s, by(s));
    return {
      say: say(s, a),
      work: work(s, a),
      tape: tape(s, size),
      sheet: sales(s, by(s), s.use, size),
      key: `<span><i></i>Used</span><span><i class="n"></i>Sold, not on record yet</span><span><i class="k-wait"></i>The wait until it was</span><span><i class="k-one"></i>Too old to use</span>`,
      opts: options(s),
      table: table(s, by(s)),
      ...words(s, a),
    };
  },
  pull: (_s, _handle, day) => ({ day }),
  steps: [
    {
      title: "What is a house worth on 14 March?",
      set: { ...start, chip: "price" },
      text: (s) => `Each dot is a sale of a similar house in a made-up suburb. The report takes the ones from the last ${s.days} days and gives the price in the middle, ${money(report(s).middle!)}.`,
    },
    {
      title: "A sale takes weeks to show up",
      set: { ...start, chip: "sales" },
      text: (s) => `Each tail is the wait until the sale went on record. By 14 March, ${WORDS[sold(s).length - known(s).length]} of these sales had happened, but nobody could see them yet. So the report leaves them out.`,
    },
    {
      title: "Ask again in June, and it changes",
      set: { ...start, late: 1, chip: "price" },
      text: (s) => `Many reports read whatever is on record now. Run this one again in June, and March says ${money(report(s, TODAY).middle!)}, not ${money(report(s).middle!)}. Nobody touched it, but nobody can check the March decision any more.`,
    },
    {
      title: "Print the date, keep the answer",
      set: { ...start, chip: "day" },
      text: () => "So the report asks what was on record on its own date. The dark line above the tape is what it said each day. Late sales move the grey line, but never the dark one.",
    },
    {
      title: "Both lines meet at today",
      set: { ...start, day: TODAY, chip: "day" },
      text: (s) => `For a decision today, date the report today. It then uses every record there is, and says ${money(report(s).middle!)}. The March report still says what it said in March.`,
    },
  ],
  breaks: [
    { id: "late", label: "Use today’s records", set: { late: 1, chip: "sales" } },
    { id: "typo", label: "Type a price wrong", set: { typo: 1, chip: "price" } },
    { id: "short", label: "Look back 30 days", set: { days: 30, chip: "sales" } },
  ],
  questions: [
    { q: "Aren’t the latest records better?", a: "For a decision today, yes, so date the report today. But the March report has to keep saying what it said in March, or nobody can check the decision that was made from it.", set: { ...start, late: 1, chip: "price" } },
    { q: "Why the middle, not the average?", a: "One wrong or unusual price drags an average a long way. The middle hardly moves. Here one price has an extra nought, and the average would nearly double.", set: { ...start, typo: 1, chip: "price" } },
    { q: "How would you set this up?", a: "Keep two dates for every sale: when it happened, and when it went on record. Never overwrite a row. Then a report needs only its own date, and anyone can run it again.", set: { ...start, chip: "day" } },
    { q: "What if there are too few sales?", a: "Then the report gives no price and says why. It could look back further, but it would have to say that it did. A blank is easier to defend than a guess.", set: { ...start, days: 30, chip: "sales" } },
  ],
};
