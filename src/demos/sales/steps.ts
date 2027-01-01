// The walk through the milestone, four parts in order, and the questions a panel is likely to ask.
import type { Question, Step } from "../lib/types.ts";
import { some, storeWords } from "./beside.ts";
import { DAYS, JUNE, PRODUCTS, STORES } from "./data.ts";
import type { State } from "./demo.ts";
import { cohort, monthsOf, read, span, starsOf, type Reading } from "./model.ts";
import { FABRIC, HUDDLE, MODEL, SOURCES, saleOf } from "./sent.ts";
import { percent } from "./values.ts";
import { ALL, DAY, STORE, TRIO, points, reading, times } from "./why.ts";

const [SATELLITE, MOBILE, TABLETS] = TRIO;
const quarter = (day: number) => span(monthsOf(2, -1), day);
const mobile = (day: number): Reading => read(STORE, MOBILE, quarter(day));
const corner = STORES[STORE];

export const steps: Step<State>[] = [
  { title: "Where do we stand?", set: { part: "dashboard", page: 0, chart: 1 }, text: storeWords },
  { title: "Will we make it?", set: { part: "dashboard", page: 1, chart: 5 }, text: storeWords },
  { title: "Which way is it going?", set: { part: "dashboard", page: 2, chart: 7 }, text: storeWords },
  {
    title: "A new answer every morning",
    set: { part: "dashboard", page: 0, chart: 2, day: DAY - 7, product: MOBILE },
    text: () => `The report refreshed every day. On ${DAY - 7} June, ${PRODUCTS[MOBILE]} needed ${mobile(DAY - 7).need!.toFixed(1)} a day. A week later they needed ${mobile(DAY).need!.toFixed(1)}, because they had sold too slowly in between.`,
  },
  { title: "This is the real one", set: { part: "dashboard", page: 0, chart: 1, cut: 46 }, text: () => "Right of the blue line is the page as I built it, masked. The working copy follows it chart for chart, and the blue numbers work on both." },
  { title: "Two tables that never touch", set: { part: "model", chart: 1 }, text: () => "Sales has a row for each day, and Targets one for each month. They meet in the three tables they share, so one filter always narrows both." },
  {
    title: "Compared with the right stores",
    set: { part: "model", chart: 3, measure: "Cohort (%)", product: MOBILE },
    text: () => `The cohort measure lets go of ${corner} and keeps its kind: ${cohort(STORE).length} of ${STORES.length} stores. Together they are at ${percent(mobile(DAY).cohort, 0)} for ${PRODUCTS[MOBILE]}, and ${corner} is at ${percent(mobile(DAY).reach, 0)}. So it can be done.`,
  },
  { title: "Three sources, one sale", set: { part: "flow", stop: SOURCES }, text: (s) => `${corner} sells ${some(s.units, s.to)}. Salesforce has the order, Excel the target, and SharePoint what reaching it is worth. Follow the sale through all six stops.` },
  { title: "SQL counts it once", set: { part: "flow", stop: FABRIC }, text: () => "The query keeps the newest copy of each order, leaves out what shouldn’t count, and adds up each day. Press Run: it works here, on every order." },
  { title: "Not every row counts", set: { part: "flow", stop: FABRIC, fault: "cancelled", tab: "out" }, text: () => "This order was cancelled. It waits under “Left out” with its reason, and the report doesn’t change." },
  {
    title: "DAX turns it into a rate",
    set: { part: "flow", stop: MODEL, chart: 6 },
    text: (s) => `${PRODUCTS[MOBILE]} needed ${mobile(DAY).need!.toFixed(1)} a day. After this sale they need ${read(STORE, MOBILE, quarter(DAY), saleOf(s)).need!.toFixed(1)}. Blue marks every measure that moved.`,
  },
  { title: "Then someone can act", set: { part: "flow", stop: HUDDLE }, text: () => "The report opens from a SharePoint page, with no log-in. The huddle gets one number for each product, and the next day’s sales start the loop again." },
  { title: "Which product do you push?", set: { part: "why", clue: 0 }, text: () => `It is ${DAY} June in ${corner}, with ${quarter(DAY).left} days left. Three products are behind. A plain sales report says to push ${PRODUCTS[SATELLITE]}.` },
  {
    title: "The report picks one",
    set: { part: "why", clue: ALL },
    text: () => `${PRODUCTS[SATELLITE]} would have to sell ${Math.round(times(SATELLITE))} times as fast. ${PRODUCTS[TABLETS]} get there alone. ${PRODUCTS[MOBILE]} can still be caught, and they take ${corner} from ${starsOf(points())} stars to ${starsOf(points(MOBILE))}.`,
  },
  { title: "64 targets, every morning", set: { part: "why", board: true, clue: ALL }, text: () => "Each store gets its own answer, from the same measures. In August 2025 the real report helped lift the store rating from 2 stars to 3." },
];

/** How many of June’s 64 targets PACE calls right, by the end of one day. */
export const called = (day: number): number =>
  STORES.reduce(
    (n, _, store) =>
      n +
      PRODUCTS.filter((_, product) => {
        const now = read(store, product, span([JUNE], day)).way !== "down";
        return now === read(store, product, span([JUNE], DAYS[JUNE])).reached;
      }).length,
    0,
  );
const [satellite, plans] = [reading(SATELLITE), reading(MOBILE)];
const report: Partial<State> = { part: "dashboard", store: STORE, day: DAY, q: 2, m: -1, tq: 0, tm: -1, product: -1, cut: 100, stop: SOURCES, fault: "", measure: "" };

export const questions: Question<State>[] = [
  {
    q: "Why isn’t the percentage enough?",
    a: `It says how far behind a product is, and nothing about the days left. ${satellite.name} are at ${percent(satellite.reach, 0)} and ${plans.name} at ${percent(plans.reach, 0)}, but only ${plans.name} can still be caught, and they bring the next star.`,
    set: { part: "why", clue: ALL, board: false },
  },
  {
    q: "Is it the store, or everyone?",
    a: `The cohort tells them apart. ${satellite.name} are at ${percent(satellite.reach, 0)} in ${corner} and ${percent(satellite.cohort, 0)} across stores like it, so it isn’t ${corner}. ${plans.name} are at ${percent(plans.reach, 0)} here and ${percent(plans.cohort, 0)} there, so it is.`,
    set: { ...report, page: 0, chart: 3 },
  },
  {
    q: "When can PACE mislead?",
    a: `Early in a month. It treats every day alike, but Saturdays here sell about twice as much as Tuesdays. After 3 days of June it calls ${called(3)} of 64 targets right, and after the first full week ${called(7)}.`,
    set: { ...report, page: 1, chart: 5, m: JUNE, day: 3 },
  },
  {
    q: "What happens on the last day?",
    a: `No days are left, so the sum divides by 1 instead of nought, and everything still missing is due at once. A target that is already reached goes blank and drops off the chart.`,
    set: { ...report, page: 0, chart: 2, day: 30 },
  },
  {
    q: "How do you know each sale counts once?",
    a: `The query keeps only the newest copy of each order. Load one twice and the units don’t move. The checks on this page also add up June a second way, from the orders.`,
    set: { part: "flow", stop: FABRIC, fault: "twice", tab: "out", ran: "" },
  },
];
