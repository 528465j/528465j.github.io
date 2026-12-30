// The conversation the page is for: what a customer asks, and what a consultant can say from the row in front of them.
import { PLANS, PRODUCTS, longDate, plain } from "./data.ts";
import type { Look } from "./columns.ts";
import type { State } from "./demo.ts";
import { filtered, sorted, type Reading } from "./model.ts";
import { LATE, loadedOn, offersOn } from "./sent.ts";

export const [CONSUMER, BUSINESS] = [0, 1];
export const [MOBILE, NBN, PHONES] = [PRODUCTS.indexOf("Mobile plans"), PRODUCTS.indexOf("nbn plans"), PRODUCTS.indexOf("Phones")];

/** $39, or $22.50 where there are cents. */
export const money = (x: number): string => `$${x.toLocaleString("en-AU", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 })}`;
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const said = (n: number): string => WORDS[n] ?? String(n);
export const capital = (text: string): string => text[0].toUpperCase() + text.slice(1);
export const daysWords = (n: number): string => (n === 1 ? "1 day" : `${n} days`);

/** The rows on the page: what the slicers leave in, in the order of the column it is sorted by. */
export const rowsOn = (s: State): Reading[] => sorted(filtered(s, s.day, { loaded: loadedOn(s), list: offersOn(s) }), s.sort, s.down);
/** The offer being talked about: the one picked, or the one on top. */
export const chosen = (s: State, rows = rowsOn(s)): Reading | undefined => rows.find((r) => r.code === s.offer) ?? rows[0];
const most = (rows: Reading[], by: "total" | "saves"): Reading => rows.reduce((a, b) => (b[by] > a[by] ? b : a));

/** What the slicers are set to, as a consultant would call it. */
export function goods(s: Pick<State, "who" | "product" | "plan">): string {
  const one = s.plan >= 0 && (s.product < 0 || PLANS[s.plan].product === s.product);
  const name = one ? PLANS[s.plan].name : s.product < 0 ? "all we sell" : plain(s.product);
  if (s.who === 2) return `${name}, for home and business alike`;
  return s.who !== BUSINESS ? name : one || s.product < 0 ? `${name}, for business` : `business ${name}`;
}
const offers = (n: number): string => `${capital(said(n))} ${n === 1 ? "offer" : "offers"}`;

/** Nothing on today. The next one to start is worth more to a customer than a shrug. */
function none(s: State): [string, string] {
  if (s.status === "Active") {
    const next = filtered({ ...s, status: "Upcoming" }, s.day, { list: offersOn(s) }).sort((a, b) => a.starts - b.starts)[0];
    return [`Nothing is on today for ${goods(s)}.${next ? ` The next offer starts on ${longDate(next.starts)}.` : ""}`, "An empty page is an answer too, and it takes as long to find as a full one."];
  }
  return [`Nothing here for ${goods(s)}.`, "Set Status back to Active to see what is on today."];
}

function overview(s: State, rows: Reading[]): [string, string] {
  const prices = rows.map((r) => r.before);
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const verb = rows.length === 1 ? "is" : "are";
  const first = s.status === "Active" ? `${offers(rows.length)} ${verb} on today for ${goods(s)}` : s.status === "Upcoming" ? `${offers(rows.length)} ${verb} still to come for ${goods(s)}` : s.status === "Ended" ? `${offers(rows.length)} for ${goods(s)} ${rows.length === 1 ? "has" : "have"} ended` : `${offers(rows.length)} in the list for ${goods(s)}, on today or not`;
  return [`${first}. Without one, ${low === high ? `you’d pay ${money(low)}` : `you’d pay ${money(low)} to ${money(high)}`} a month.`, "Two slicers, and every offer that fits is in front of the consultant."];
}

const ended = (r: Reading): boolean => r.status === "Ended" || (r.status === "Active" && r.days === null);
/** Whether an offer can still be had, in a consultant’s words. */
function still(r: Reading): string {
  if (ended(r)) return `Sorry, that one ended on ${longDate(r.ends)}.`;
  if (r.status === "Upcoming") return `Not yet. It starts on ${longDate(r.starts)}, and runs until ${longDate(r.ends)}.`;
  return r.days ? `Yes, until ${longDate(r.ends)}. You have ${daysWords(r.days)}.` : "Only until tonight. Today is its last day.";
}

type Answer = (r: Reading, s: State, rows: Reading[]) => [say: string, note: string];
/** What the customer asks for each column, and what the page lets the consultant answer. */
const TALK: Record<Look, [ask: string, answer: Answer]> = {
  status: ["Is it still on?", (r) => [still(r), "Only offers marked Active can be promised."]],
  code: ["I’ll take it.", (r) => [`Great, I’ll put code ${r.code} on your order.`, `${r.what}, on ${PLANS[r.plan].name}.`]],
  plan: ["Which plan is that on?", (r) => [`That one is for ${PLANS[r.plan].name}.`, `${r.code}: ${r.what}.`]],
  what: ["What’s the offer?", (r) => [`${r.what}, on ${PLANS[r.plan].name}.`, `Its code is ${r.code}.`]],
  before: ["What does it cost without an offer?", (r) => [`${PLANS[r.plan].name} is ${money(r.before)} a month.`, "The price comes from the price list, not from the offer."]],
  after: ["What would I pay?", (r) => [`${money(r.after)} a month for ${r.months} months, on ${PLANS[r.plan].name}. After that it’s ${money(r.before)}.`, `${money(r.before)} − ${money(r.saves)} = ${money(r.after)}`]],
  saves: ["What do I save each month?", (r, _, rows) => {
    const top = most(rows, "total");
    return [`${money(r.saves)} a month for ${r.months} months, on ${PLANS[r.plan].name}.`, top.total > r.total ? `That is ${money(r.total)} in all. ${top.code} saves ${money(top.saves)} a month, but ${money(top.total)} in all.` : `That is ${money(r.total)} in all.`];
  }],
  total: ["Which saves me the most?", (r, _, rows) => {
    const top = most(rows, "saves");
    return [`${r.what}, on ${PLANS[r.plan].name}. That saves you ${money(r.total)} in all.`, top.total < r.total && top.saves > r.saves ? `${top.code} takes off more each month, ${money(top.saves)}, but only ${money(top.total)} in all.` : `${money(r.saves)} × ${r.months} months = ${money(r.total)}`];
  }],
  ends: ["When does it end?", (r) => [ended(r) ? `It ended on ${longDate(r.ends)}.` : `${longDate(r.ends)} is the last day.`, `${r.code}: ${r.what}.`]],
  days: ["Can I think about it?", (r, _, rows) => {
    const first = rows.filter((x) => x.days !== null && r.days !== null && x.days < r.days).sort((a, b) => a.days! - b.days!)[0];
    return [still(r), first ? `${first.code} goes first, on ${longDate(first.ends)}.` : `${r.code}: ${r.what}.`];
  }],
  stamp: ["Is this up to date?", (_, s) => (loadedOn(s) === s.day ? ["Yes, it loaded this morning.", "The stamp is there so nobody has to guess."] : [`It’s ${LATE} days old, so let me check first.`, "The stamp says when Status was last worked out."])],
  banner: ["Is anything about to end?", (_, __, rows) => {
    const soon = rows.filter((r) => r.days !== null && r.days <= 7).length;
    return [soon ? `Yes, ${said(soon)} of these ${soon === 1 ? "ends" : "end"} within a week.` : "No, nothing here ends within a week.", "The banner counts them as the page opens."];
  }],
  today: ["How long have I got?", (r) => [still(r), "Counted from the date in Sydney."]],
};

/** The customer’s question, what the consultant can say, and what is behind it. */
export function talk(s: State): { ask: string; say: string; note: string } {
  const rows = rowsOn(s);
  const r = chosen(s, rows);
  const [question, answer] = TALK[s.look];
  const ask = s.look === "before" && !s.offer ? "What’s on today?" : question;
  const [say, note] = !r ? none(s) : s.look === "before" && !s.offer ? overview(s, rows) : answer(r, s, rows);
  return { ask, say, note };
}

/** Six questions in the order a conversation tends to run. The first and the last also choose the customer and the product. */
export function asks(s: State): { q: string; set: Partial<State> }[] {
  const best = sorted(rowsOn({ ...s, status: "Active" }), "total", true)[0]?.code ?? "";
  const page = { status: "Active", plan: -1 } as const;
  return [
    { q: "What’s on for business mobiles?", set: { ...page, who: BUSINESS, product: MOBILE, sort: "before", down: false, look: "before", offer: "" } },
    { q: "What would I pay?", set: { status: "Active", sort: "after", down: false, look: "after", offer: "" } },
    { q: "Which saves me the most?", set: { status: "Active", sort: "total", down: true, look: "total", offer: "" } },
    { q: "Can I think about it?", set: { status: "Active", sort: "days", down: false, look: "days", offer: best } },
    { q: "I’ll take it.", set: { status: "Active", sort: "total", down: true, look: "code", offer: best } },
    { q: "And nbn at home?", set: { ...page, who: CONSUMER, product: NBN, sort: "total", down: true, look: "total", offer: "" } },
  ];
}
/** Which of the six is on show. A slicer moved since then can take it off. */
export const askOn = (s: State): number => (asks(s)[s.talk] && Object.entries(asks(s)[s.talk].set).every(([k, v]) => s[k as keyof State] === v) ? s.talk : -1);
