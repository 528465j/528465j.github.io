// The walk through the milestone, four parts in order, and the questions a panel is likely to ask.
import type { Question, Step } from "../lib/types.ts";
import { PLANS, longDate } from "./data.ts";
import type { State } from "./demo.ts";
import { filtered } from "./model.ts";
import { FABRIC, LATE, MODEL, REPORT, SOURCES, TALK, mine } from "./sent.ts";
import { BUSINESS, MOBILE, asks, capital, money, said } from "./talk.ts";
import { CUSTOMERS, DAY, bestOf, choicesOf, sums } from "./why.ts";

const today = { who: BUSINESS, product: MOBILE, plan: -1, status: "Active", day: DAY } as const;
const mobiles = choicesOf(CUSTOMERS[0]);
const [credit, louder] = [bestOf(mobiles), bestOf(mobiles, "saves")];
const both = mobiles.filter((r) => r.open === "Both").length;
/** What each of the six questions sets, on the page as it opens. */
const set = (n: number, s: State): Partial<State> => ({ ...asks({ ...s, ...today, offer: "", sort: "before", down: false } as State)[n].set, talk: n });

export const stepsFrom = (initial: State): Step<State>[] => [
  { title: "A customer walks in", set: { part: "dashboard", ...set(0, initial) }, text: () => `“What’s on for business mobiles?” Two slicers, and the page has ${said(mobiles.length)} offers. No other system to open, and nothing to add up.` },
  { title: "What would I pay?", set: { part: "dashboard", ...set(1, initial) }, text: () => `Sort by the price after the offer. The page also shows the price before it, so the customer hears both: what they pay now, and what it goes back to.` },
  { title: "Which saves me the most?", set: { part: "dashboard", ...set(2, initial) }, text: () => `“${louder.what}” takes off the most each month, ${money(louder.saves)}. But the credit saves ${money(credit.total)} in all, against ${money(louder.total)}. The page shows both, so nobody sells the wrong one.` },
  { title: "Can I think about it?", set: { part: "dashboard", ...set(3, initial) }, text: () => `Days Remaining answers that too. The credit is on until ${longDate(credit.ends)}, so they have ${said(credit.days!)} days. Pull the tape, and the page is right on any day.` },
  { title: "This is the real one", set: { part: "dashboard", ...set(0, initial), cut: 46 }, text: () => "Right of the blue line is the page as I built it, masked. The working copy follows it: four slicers, ten columns, and the same order." },
  { title: "One row for each offer", set: { part: "model", ...today, look: "saves" }, text: () => "Offers are written four ways. Savings (Mo) reads the type, and turns each one into dollars a month. The normal price comes from Plans, so two offers on one plan can’t disagree." },
  {
    title: "Open to both",
    set: { part: "model", ...today, look: "before", bridge: false },
    text: () => `${capital(said(both))} of the ${said(mobiles.length)} offers for businesses are open to consumers too. Without the bridge in Customers they go missing, and nobody in the store would know.`,
  },
  {
    title: "Status is a column. The days aren’t.",
    set: { part: "model", ...today, look: "status" },
    text: () => "A slicer can’t hold a measure, so Status is worked out as the list loads. Days Remaining is a measure, worked out as the page opens. That is why the page shows when it last loaded.",
  },
  { title: "Somebody writes an offer", set: { part: "flow", stop: SOURCES }, text: (s) => `${mine(s).code} goes into the offer list. In this copy that is a SharePoint list, with the prices in Excel. Follow it through all six stops.` },
  { title: "SQL keeps out the bad ones", set: { part: "flow", stop: FABRIC, fault: "dear", tab: "out" }, text: (s) => `This one asks ${money(mine(s).amount)} for a plan that costs ${money(PLANS[s.to].price)}. It waits under “Left out” with its reason, instead of turning up in front of a customer.` },
  { title: "DAX does the sums", set: { part: "flow", stop: MODEL, look: "saves" }, text: () => "One measure for all four kinds of offer. Write this one as a credit or a set price, and the page still shows the same saving." },
  { title: "Miss a refresh", set: { part: "flow", stop: REPORT, fault: "late" }, text: (s) => `The list is ${LATE} days old. ${mine(s).code} still says Active, but it ended yesterday. The empty Days Remaining and the red stamp give it away.` },
  { title: "Then the customer hears it", set: { part: "flow", stop: TALK }, text: () => "The page opens from SharePoint with no log-in. One row answers what they pay, what they save, and how long they have." },
  { title: "Now try it without the page", set: { part: "why", guess: "?" }, text: () => `${capital(said(mobiles.length))} offers, and a customer waiting. Which one saves them the most?` },
  { title: `${capital(said(sums(mobiles)))} sums, before anyone asks`, set: { part: "why" }, text: () => `The credit saves ${money(credit.total)} in all, and it is easy to miss. The page has done every sum before the customer finishes asking.` },
  { title: "Any product, either customer", set: { part: "why", board: true }, text: () => "The same page covers eight products for consumers and businesses. The real one helped consultants exceed their KPIs by about 16%." },
];

const every = filtered({ who: -1, product: -1, plan: -1, status: "" }, DAY).length;
const bridge = { part: "model", ...today, look: "before", sort: "before", down: false, bridge: false, offer: "" } as const;
export const questions: Question<State>[] = [
  {
    q: "Why not sort by the monthly saving?",
    a: `Because it can mislead. “${louder.what}” takes ${money(louder.saves)} off each month, but it stops after ${louder.months}. That is ${money(louder.total)} in all. The credit takes off ${money(credit.saves)}, for ${credit.months} months: ${money(credit.total)}.`,
    set: { part: "dashboard", ...today, sort: "saves", down: true, look: "saves", offer: "", talk: -1, cut: 100, stop: SOURCES, fault: "" },
  },
  {
    q: "Why is Status a column, not a measure?",
    a: "Because people filter by it, and a slicer can’t hold a measure. So it is worked out as the list loads, and it is only as fresh as the last refresh. Days Remaining is a measure, so it is always worked out for today.",
    set: { part: "model", ...today, look: "status", bridge: true, stop: SOURCES, fault: "" },
  },
  {
    q: "What happens when a refresh is missed?",
    a: `Status goes stale. An offer that ended yesterday still says Active, but its Days Remaining is blank and the stamp shows an old date. Fixing the refresh fixes both. Nobody has to touch the page.`,
    set: { part: "flow", stop: REPORT, fault: "late" },
  },
  {
    q: "Does TODAY() know it’s Sydney?",
    a: "No. The Power BI service runs on UTC, so at 9 in the morning in Sydney TODAY() still gives yesterday. This copy adds ten hours to UTCNOW() first. In summer Sydney is eleven hours ahead, but ten is enough by the time a store opens.",
    set: { part: "model", ...today, look: "today", bridge: true, stop: SOURCES, fault: "" },
  },
  {
    q: "What about an offer that is open to everyone?",
    a: `It has to show up for consumers and for businesses. Customers pairs each choice with every kind of offer it should find. Take that out, and businesses lose ${said(both)} of their ${said(mobiles.length)} offers today.`,
    set: { ...bridge },
  },
  {
    q: "How do you know the sums are right?",
    a: `They are done twice. The SQL under “Check the page” works out the same rows without the DAX, and Run compares them. The checks further down go through all ${every} offers on every day of the quarter.`,
    set: { part: "flow", stop: FABRIC, fault: "", tab: "lookup", ran: "", who: BUSINESS, product: MOBILE },
  },
];

