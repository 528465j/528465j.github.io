// The walk through the project, four parts in order, and the questions a panel is likely to ask.
import { count, num } from "../lib/html.ts";
import type { Question, Step } from "../lib/types.ts";
import { storeWords, whole } from "./beside.ts";
import { SURVEYS, TEAM } from "./data.ts";
import type { State } from "./demo.ts";
import { NAMES } from "./measures.ts";
import { course, monthsOf, read, tally } from "./model.ts";
import { FABRIC, INPUTS, MODEL, PEOPLE, REPORT, sentStaff, sentSurvey } from "./sent.ts";
import { CLUES, PAIR } from "./why.ts";

const [D, K] = PAIR;
const [F, I, L] = [TEAM.indexOf("F"), TEAM.indexOf("I"), TEAM.indexOf("L")];
const JUNE = [5];
const after = (s: State) => read(JUNE, s.to, sentSurvey(s));

export const steps: Step<State>[] = [
  { title: "Where are we?", set: { part: "dashboard", page: 0, chart: 1 }, text: storeWords },
  { title: "Where are we heading?", set: { part: "dashboard", page: 1, chart: 4 }, text: storeWords },
  { title: "What do we do next?", set: { part: "dashboard", page: 2, chart: 7 }, text: storeWords },
  { title: "This is the real one", set: { part: "dashboard", page: 0, chart: 1, cut: 46 }, text: () => "Right of the red line is the page as I built it, masked. The working copy follows it chart for chart." },
  { title: "One model, nine charts", set: { part: "model", chart: 1 }, text: () => `Nine charts, ${NAMES.length} measures and one table of surveys. Each number is defined once, so two charts can’t disagree.` },
  {
    title: "Follow one number",
    set: { part: "model", chart: 9, page: 2, who: K },
    text: () => `Pick June and K, and ${tally(JUNE, K).n} of ${num(SURVEYS.length)} surveys are left. The measures turn those into ${count(read(JUNE, K).need[2]!, "advocate")} from 5 stars.`,
  },
  { title: "From three inputs to a huddle", set: { part: "flow", stop: INPUTS }, text: (s) => `One customer gives ${TEAM[s.to]} a ${s.answer}. Follow that answer through all six stops.` },
  { title: "SQL counts it once", set: { part: "flow", stop: FABRIC }, text: () => "The query keeps the newest copy, checks the answer and the person, and adds one label. Press Run: it works here, on every survey." },
  { title: "Bad rows wait outside", set: { part: "flow", stop: FABRIC, fault: "stranger", tab: "held" }, text: (s) => `Nobody on the team list is ${sentStaff(s)}. The row is held back with its reason, and the report doesn’t change.` },
  { title: "DAX counts the labels", set: { part: "flow", stop: MODEL }, text: (s) => `One more advocate takes ${TEAM[s.to]} from ${whole(read(JUNE, s.to).score!)} to ${whole(after(s).score!)}. Every measure that uses the survey moves with it.` },
  { title: "Then someone can act", set: { part: "flow", stop: PEOPLE }, text: (s) => `The report opens from a SharePoint page, with no log-in. ${TEAM[s.to]}’s next step is a number: ${count(after(s).need[1]!, "advocate")} to 4 stars.` },
  { title: "Same score. Who first?", set: { part: "why", clue: 0 }, text: () => `${TEAM[D]} and ${TEAM[K]} both scored ${whole(read(JUNE, K).score!)} in June. A plain NPS report says they need the same help.` },
  { title: "The report tells them apart", set: { part: "why", clue: CLUES.length + 1 }, text: () => `${TEAM[K]} has slid for five months, and June rests on ${tally(JUNE, K).n} surveys. ${TEAM[D]} is climbing, and June rests on ${tally(JUNE, D).n}. Coach ${TEAM[K]} first.` },
  { title: "Nine questions, one report", set: { part: "why", nine: true, clue: CLUES.length + 1 }, text: () => "Three pages, for three questions: where are we, where are we heading, and what do we do next?" },
];

const alone = read(JUNE, F);
const climb = course(monthsOf(0, -1), I);
const worse = (100 * (alone.a - alone.d - 1)) / (alone.n + 1);
export const questions: Question<State>[] = [
  {
    q: "Why isn’t the score enough?",
    a: `Two people can share a score and need different help. ${TEAM[K]} is sliding on ${read(JUNE, K).n} surveys, and ${TEAM[D]} is climbing on ${read(JUNE, D).n}.`,
    set: { part: "why", clue: CLUES.length + 1, nine: false },
  },
  {
    q: "What if someone has only a few surveys?",
    a: `The volume sits beside the score, so it shows. F’s 100 rests on ${alone.n} surveys. One detractor tomorrow would take it to ${whole(worse)}.`,
    set: { part: "dashboard", page: 0, q: 2, m: 5, who: F, chart: 2, cut: 100, stop: INPUTS, fault: "" },
  },
  {
    q: "Why advocates instead of points?",
    a: `A manager can plan for ${read(JUNE, K).need[2]} good surveys. Nobody can plan for 20 points. It is the least it could take, because each passive or detractor along the way adds to it.`,
    set: { part: "dashboard", page: 2, q: 2, m: 5, who: K, chart: 9, cut: 100, stop: INPUTS, fault: "" },
  },
  {
    q: "What can the volatility indicator get wrong?",
    a: `It can’t tell a climb from a wobble. Consultant ${TEAM[I]} rose every month, from ${whole(climb.path[0][1])} to ${whole(climb.path.at(-1)![1])}, and still shows as the least steady. The trend beside it settles that.`,
    set: { part: "dashboard", page: 1, tq: 0, tm: -1, who: I, chart: 6, sort: "swing", cut: 100, stop: INPUTS, fault: "" },
  },
  {
    q: "What happens when nobody surveys someone?",
    a: `That month counts as 0 in the trend, so ${TEAM[L]} shows as falling after a month away. Check the volume before reading the colour.`,
    set: { part: "dashboard", page: 1, tq: 0, tm: -1, who: L, chart: 4, cut: 100, stop: INPUTS, fault: "" },
  },
];
/** Used by the tests: a step that shows the report must have the survey in it. */
export const HAS_REPORT = REPORT;
