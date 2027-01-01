// The walk through the milestone, four parts in order, and the questions a panel is likely to ask.
import { num } from "../lib/html.ts";
import type { Question, Step } from "../lib/types.ts";
import { pageWords } from "./beside.ts";
import { ACT, ALL, DEATHS, DISTRESS, NT, PLACES, RATE, SPLIT_FROM } from "./data.ts";
import type { State } from "./demo.ts";
import { FIGS } from "./files.ts";
import { MODEL } from "./context.ts";
import { PEOPLE_WHO_PLAN, QUERY, TABLES_OUT } from "./flow.ts";
import { LAST, countOf, inWords, placeName, ranks, standing, start, topOf } from "./model.ts";
import { COUNT, EVERY, finding, firsts } from "./why.ts";
import { everyRow, plainSum } from "./values.ts";

const deaths = DEATHS[LAST].slice(0, ALL);
const rates = RATE[LAST].slice(0, ALL);
const byRate = topOf(rates);
/** “2nd most” and “lowest”, or what is missing. */
const rateWords = (p: number): string => (rates[p] === null ? `No rate is published for ${inWords(p)}.` : `${start(inWords(p))} has the ${standing(ranks(rates)[p]!, countOf(rates), "highest", "lowest")} of the five that publish one.`);

export const steps: Step<State>[] = [
  { title: "Where are the most deaths?", set: { part: "dashboard", page: 0, chart: 2 }, text: pageWords },
  {
    title: "Is the risk highest there too?",
    set: { part: "dashboard", page: 0, chart: 2, by: "rate" },
    text: (s) => `Per 100,000 people, ${inWords(byRate)} comes first, at ${rates[byRate]!.toFixed(1)}. ${rateWords(s.place)} The count says where the most people die, and the rate how high the risk is.`,
  },
  { title: "What stands between people and care?", set: { part: "dashboard", page: 1, chart: 5 }, text: pageWords },
  { title: "Is the gap closing?", set: { part: "dashboard", page: 2, chart: 10 }, text: pageWords },
  {
    title: "One switch, three pages",
    set: { part: "dashboard", page: 0, chart: 1, place: NT },
    text: () => `Move the tape to ${inWords(NT)}, and every chart on all three pages follows. In 2024, seven state slicers moved one chart each.`,
  },
  { title: "This is the 2024 page", set: { part: "dashboard", page: 0, chart: 2, cut: 46 }, text: () => "Right of the blue line is the page as I built it in 2024, with three state slicers. The working copy asks the same questions, redrawn around one switch." },
  { title: "Three tables of figures, five of filters", set: { part: "model", chart: 2 }, text: () => `${num(everyRow)} rows of published figures sit in three tables. All three read the same places, periods and people, so one choice narrows them together.` },
  { title: "It began as twelve", set: { part: "model", file: true, chart: 2 }, text: () => "In the 2024 file, each published table is on its own, with nothing between them. A slicer could only move the chart beside it. The star is what lets one switch reach them all." },
  {
    title: "Why not just add it up?",
    set: { part: "model", chart: 2, measure: "Suicide deaths" },
    text: (s) => {
      const plain = plainSum(PLACES[s.place].short);
      return `The periods overlap, and each death is split again by sex, age and remoteness. Add up every row for ${inWords(s.place)} and you get ${num(plain.sum)}. This measure takes one period and one split, and gives ${num(deaths[s.place])}.`;
    },
  },
  { title: "It starts as a published table", set: { part: "flow", stop: TABLES_OUT }, text: (s) => `Anyone can look up these ${num(deaths[s.place])} deaths. The work is in what comes next: six stops, from this table to someone who plans with it.` },
  { title: "Power Query gives it a place", set: { part: "flow", stop: QUERY, pq: 5 }, text: () => "Three of these steps are in the 2024 file, and three were added for this page. Together they turn twelve files into three tables." },
  { title: "DAX asks the question", set: { part: "flow", stop: MODEL, chart: FIGS[0].chart }, text: () => "The chart asks for one measure. It keeps to one period and one split, and to places instead of totals, so nobody is counted twice." },
  {
    title: "A slip never reaches the report",
    set: { part: "flow", stop: MODEL, fault: "swap", fig: 2, chart: FIGS[2].chart },
    text: () => "Here, two limits changed places on the way in. A life expectancy now sits outside its own limits, a check counts it, and the figures wait here until it is fixed.",
  },
  { title: "Then someone can act", set: { part: "flow", stop: PEOPLE_WHO_PLAN }, text: () => "Three pages, three answers for one place. When the next figures are published, the same road takes them all the way." },
  { title: "Which place needs help first?", set: { part: "why", clue: 0 }, text: () => finding(0) },
  { title: "It depends on what you ask", set: { part: "why", clue: EVERY }, text: (s) => `Seven fair questions, and ${COUNT[firsts(EVERY).length]} different places come first. Follow the blue line: where ${inWords(s.place)} stands changes with the question.` },
  { title: "One report for all of it", set: { part: "why", clue: EVERY, board: true }, text: () => "Mental-health indicators and social determinants for eight states and territories, with life expectancy beside them. That is what the real report brought together for NSW Health." },
];

const margin = (p: number): string => `${DISTRESS.share[p]}% of adults in ${inWords(p)} were in high distress, give or take ${DISTRESS.margin[p]}`;
/** The answers are about the newest five years, whichever ones were open. */
const newest = { years: LAST - SPLIT_FROM };
const report: Partial<State> = { ...newest, part: "dashboard", cut: 100, fault: "", measure: "", file: false };

export const questions: Question<State>[] = [
  {
    q: "Why not just count the deaths?",
    a: `A count says where the most people die, and a rate says how high the risk is. ${placeName(0)} is 2nd of eight by count and the lowest of the five by rate. The first page shows both, so nobody has to pick one.`,
    set: { ...report, page: 0, chart: 2, by: "rate", place: 0 },
  },
  {
    q: "Why can’t you add up the periods?",
    a: `Each one covers five years, and the next starts only a year later. A death in 2018 is in five of them. So the measure takes the newest period and never a sum.`,
    set: { ...newest, part: "model", file: false, chart: 2, measure: "Suicide deaths" },
  },
  {
    q: "How sure are these numbers?",
    a: `The surveys come with 95% margins, and the charts show them. ${margin(ACT)}, so it can’t be told apart from any other place. “Why it’s useful” marks the places that are too close to call.`,
    set: { ...report, page: 1, chart: 8, place: ACT },
  },
  {
    q: "Is this NSW Health’s own data?",
    a: `No. The Productivity Commission published every figure, and anyone can open them. No health records are on this page. These are the figures of October 2024, when I built the report. Newer ones would arrive as new rows.`,
    set: { part: "flow", stop: TABLES_OUT, fault: "" },
  },
  {
    q: "What would you do differently now?",
    a: `Join the tables first. The 2024 file kept twelve of them apart, so no slicer could move more than one chart. This page rebuilds them as a star schema, and one choice now reaches every chart.`,
    set: { part: "model", file: true, chart: 2, measure: "" },
  },
];
