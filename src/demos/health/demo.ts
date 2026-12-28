import { chip, num } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { END, chart, figure, positions } from "./chart.ts";
import { AVERAGE, CARE, MISSED, NT, PEOPLE, PLACES, SHARE, SURVEYS, WA, answers, tooClose, type Answer } from "./model.ts";
import { AIHW, NOW, USED } from "./published.ts";

export interface State extends BaseState {
  /** The question on show, by its stop on the tape. */
  q: number;
  /** The place to follow, by its position in the list. -1 goes back to the Northern Territory. */
  pick: number;
  /** 1 uses the survey before, and the Medicare records of that year. */
  before: number;
  /** 1 leaves out adults who had no distress score. */
  drop: number;
  /** 1 hides the margins. */
  bare: number;
}

const initial: State = { step: 0, chip: "comes", ask: 0, q: CARE, pick: NT, before: 0, drop: 0, bare: 0 };

const surveyOf = (s: State) => SURVEYS[s.before];
const all = (s: State): Answer[][] => answers(surveyOf(s), !!s.drop);
export const placeOf = (s: State): number => (s.pick < 0 ? NT : s.pick);
const the = (i: number): string => (i === NT ? "the " : "") + PLACES[i].name;
const start = (words: string): string => words[0].toUpperCase() + words.slice(1);

/** 5th, last, joint last. */
export function standing(list: Answer[], i: number): string {
  const { comes } = list[i];
  const same = list.filter((a) => a.comes === comes).length;
  const place = comes + same - 1 === list.length ? "last" : comes === 1 ? "first" : comes === 2 ? "2nd" : comes === 3 ? "3rd" : `${comes}th`;
  return (same > 1 ? "joint " : "") + place;
}
const others = (i: number): number[] => [...PLACES.keys()].filter((j) => j !== i);
/** The places the survey can't tell apart from this one. */
const close = (list: Answer[], i: number): number[] => (list[i].margin ? others(i).filter((j) => tooClose(list[i], list[j])) : []);
const leads = (list: Answer[]): number => list.findIndex((a) => a.comes === 1);
const ofSix = (n: number): string => (n === 6 ? "all six others are" : `${["none", "one", "two", "three", "four", "five"][n]} of the six others ${n < 2 ? "is" : "are"}`);

const ASK = ["how many adults were in distress", "what share of adults were in distress", "who Medicare reached least", "who needed a counsellor and didn’t go"];
const UNIT = ["adults", "of adults", "of people", "of adults"];

function say(s: State): string {
  const list = all(s)[s.q];
  const me = placeOf(s);
  const comes = `${the(me)} comes ${chip("comes", `${standing(list, me)} of ${PLACES.length}`, s.chip)}`;
  if (s.q === AVERAGE) return `Average all four${s.before ? " in 2018-19" : ""}, and ${comes}.`;
  const near = s.bare ? [] : close(list, me);
  const tail = near.length === 0 ? "" : near.length === 1 ? ` ${chip("close", start(the(near[0])), s.chip)} is too close to call.` : ` ${chip("close", `${near.length} others`, s.chip)} are too close to call.`;
  return `Ask ${ASK[s.q]}${s.before ? " in 2018-19" : ""}, and ${comes}.${tail}`;
}

function work(s: State): string {
  const line = (text: string): string => `<span data-k="w">${text}</span>`;
  const every = all(s);
  const list = every[s.q];
  const me = placeOf(s);
  if (s.q === AVERAGE) {
    const four = every.slice(0, AVERAGE).map((l) => l[me].comes);
    return line(`${start(the(me))} comes ${path(every, me)}: (${four.join(" + ")}) ÷ 4 = ${+list[me].value.toFixed(2)}.`);
  }
  const near = s.bare ? [] : close(list, me);
  if (s.chip === "close" && near.length) {
    const far = near.reduce((a, b) => (Math.abs(list[b].value - list[me].value) > Math.abs(list[a].value - list[me].value) ? b : a));
    const [a, b] = [list[me], list[far]];
    const as = (n: number): string => (s.q === PEOPLE ? num(100 * Math.round(n / 100)) : n.toFixed(1));
    return line(`${start(the(far))} is ${as(Math.abs(a.value - b.value))}${s.q === PEOPLE ? "" : " points"} away. To be sure, it would have to be more than √(${as(a.margin)}² + ${as(b.margin)}²) = ${as(Math.hypot(a.margin, b.margin))}.`);
  }
  const mine = list[me];
  const margin = s.bare || !mine.margin ? "" : `, give or take ${s.q === PEOPLE ? num(100 * Math.round(mine.margin / 100)) : `${mine.margin.toFixed(1)} points`}`;
  const lead = leads(list);
  const next = others(me).reduce((a, b) => (list[b].comes < list[a].comes ? b : a));
  const beside = lead === me ? `Next is ${the(next)}, at ${figure(s.q, list[next].value)}.` : `${start(the(lead))} comes first, at ${figure(s.q, list[lead].value)}.`;
  return line(`${start(the(me))}: ${figure(s.q, mine.value)} ${UNIT[s.q]}${margin}. ${beside}`);
}

/** A place's four positions in words: 5th, last, first and last. */
const path = (every: Answer[][], i: number): string => {
  const four = every.slice(0, AVERAGE).map((l) => standing(l, i));
  return `${four.slice(0, -1).join(", ")} and ${four.at(-1)}`;
};

const NAMES: [string, string][] = [["How many", "Number"], ["What share", "Share"], ["Medicare", "Medicare"], ["Missed out", "Missed"], ["Average", "Average"]];
const ticks: Tick[] = NAMES.map(([label, brief], i) => ({ at: i / END, size: "l", label, brief }));

function tape(s: State, size: Size): Tape {
  const lift = size.present ? 112 : 126;
  const me = placeOf(s);
  const every = all(s);
  const told = `${start(the(me))} comes ${path(every, me)} on the four questions, and ${standing(every[AVERAGE], me)} on average.`;
  return {
    ticks,
    wordy: true,
    pins: positions(every, s.q, me, told, size.track, lift),
    lift,
    handles: [{ key: "q", at: s.q / END, flag: s.q === AVERAGE ? "All four" : `Question ${s.q + 1}`, says: s.q === AVERAGE ? "The average of all four" : `Question ${s.q + 1}: ${ASK[s.q]}`, name: "Which question to ask", value: s.q + 1, min: 1, max: END + 1 }],
  };
}

function side(s: State): { title: string; text: string[] } {
  const every = all(s);
  const list = every[s.q];
  const me = placeOf(s);
  if (s.bare) {
    // The place next above the Northern Territory, in the survey on show.
    const shares = every[SHARE];
    const next = others(NT).reduce((a, b) => (shares[b].value < shares[a].value ? b : a));
    return {
      title: "It looks certain now",
      text: [
        `Without margins this reads like a league table: ${figure(SHARE, shares[NT].value)} in distress looks lower than ${figure(SHARE, shares[next].value)}.`,
        s.q === CARE ? "Medicare’s figures are counts of records, so they had no margin to hide." : s.q === AVERAGE ? "The average hides them too." : `The survey can’t tell those two apart. On this question ${ofSix(close(list, me).length)} too close to ${the(me)} to call.`,
      ],
    };
  }
  if (s.drop) {
    const kept = answers(surveyOf(s), false)[SHARE].every((a, i) => a.comes === every[SHARE][i].comes);
    return {
      title: `${Math.round(NOW.share[WA])}% or ${AIHW.wa}%?`,
      text: [
        `Two official reports${s.before ? ` on the ${NOW.year} survey` : ""} put Western Australia at ${Math.round(NOW.share[WA])}% and ${AIHW.wa}%, from the same ${num(1000 * NOW.high[WA])} adults. Drop the ${NOW.blank[WA]}% with no score, and one becomes the other.`,
        `${kept ? "" : "In this survey the order changes too. "}Before you join two reports, check what each one divides by.`,
      ],
    };
  }
  if (s.before) {
    const [now, then] = [answers(NOW, false), every].map((e) => leads(e[SHARE]));
    return {
      title: "The survey before",
      text: [
        `In 2018-19 ${the(then)} came first for its share in distress, not ${the(now)}. The top of a survey ranking moves easily.`,
        `The Northern Territory’s positions didn’t move at all: ${path(every, NT)}, both times.`,
      ],
    };
  }
  if (s.q === PEOPLE)
    return { title: "Big states come first", text: [`Count people and ${the(leads(list))} leads, because more people live there. That’s the right question when you plan how many staff to hire.`, "It says nothing about whether care is short."] };
  if (s.q === SHARE) {
    return { title: "Fairer, but not sure", text: ["A share lets a small place stand beside a big one.", `But a survey has a margin. ${start(ofSix(close(list, me).length))} too close to ${the(me)} to call, so I wouldn’t print this as a league table.`] };
  }
  if (s.q === CARE)
    return {
      title: "Where care is thin",
      text: [`Medicare reached ${figure(CARE, NOW.care[NT])} of Aboriginal and Torres Strait Islander people in the Northern Territory, the lowest share in every year since 2015-16.`, "These are counts of records, so there is no survey margin. The upright marks show how many adults were in distress, for scale."],
    };
  if (s.q === MISSED)
    return { title: "What people say", text: ["The Northern Territory comes last again. Where there are few services to miss, fewer people may say they missed one.", "Victoria is the mirror image: the most care, and the most people who went without."] };
  return { title: "One score hides it", text: [`The Northern Territory comes ${path(every, NT)}. Average those and it lands ${standing(list, NT)}.`, "An average looks fair, and buries the place Medicare reaches least."] };
}

function key(s: State): string {
  if (s.q === CARE) return '<span><i></i>Had care through Medicare</span><span><i class="w"></i>In high distress, for scale</span>';
  if (s.q === AVERAGE) return '<span><i></i>The average</span><span><i class="w"></i>Its position on each question</span>';
  if (s.bare) return "";
  return `<span><i></i>Clearly apart from ${the(placeOf(s))}</span><span><i class="n"></i>Too close to call</span><span><i class="k-l"></i>95% margin</span>`;
}

function options(s: State): string {
  const me = placeOf(s);
  return (
    `<label data-k="pick">Follow <select data-bind="pick">${PLACES.map((p, i) => `<option value="${i}"${i === me ? " selected" : ""}>${p.name}</option>`).join("")}</select></label>` +
    `<label data-k="before">Survey <select data-bind="before">${SURVEYS.map((y, i) => `<option value="${i}"${i === s.before ? " selected" : ""}>${y.year}</option>`).join("")}</select></label>`
  );
}

function table(s: State): string {
  const every = all(s);
  const me = placeOf(s);
  const heads = ["In high distress", "Share of adults", "Had Medicare care", "Needed a counsellor, didn’t go", "Average position"];
  return (
    `<thead><tr><th scope="col">Place</th>${heads.map((h) => `<th scope="col" class="n">${h}</th>`).join("")}</tr></thead><tbody>` +
    `${PLACES.map((p, i) => `<tr${i === me ? ' class="on"' : ""}><th scope="row">${p.name}</th>${every.map((l, q) => `<td class="n">${figure(q, l[i].value)}${q === AVERAGE ? "" : ` (${standing(l, i)})`}</td>`).join("")}</tr>`).join("")}</tbody>`
  );
}

const nation = (s: State): number | null => {
  const y = surveyOf(s).all;
  if (s.q === SHARE) return s.drop ? (100 * y.share) / (100 - y.blank) : y.share;
  return s.q === CARE ? y.care : s.q === MISSED ? y.missed : null;
};

const now = answers(NOW, false);
const top = (q: number): number => leads(now[q]);
const said = (q: number, i: number): string => figure(q, now[q][i].value);
const plain = { pick: NT, before: 0, drop: 0, bare: 0 };

export const demo: Demo<State> = {
  id: "health",
  initial,
  label: "Published figures.",
  data: "Aboriginal and Torres Strait Islander people in seven states and territories: the ABS health survey, and Medicare records. Source: based on Productivity Commission data. The ACT’s survey figures for 2022-23 aren’t published.",
  tableName: "Every answer, place by place",
  paper: 205,
  breaksTitle: "See what changes the answer",
  view(s, size) {
    const me = placeOf(s);
    return { say: say(s), work: work(s), tape: tape(s, size), sheet: chart(all(s), surveyOf(s), s.q, me, !!s.bare, nation(s), size), key: key(s), opts: options(s), table: table(s), ...side(s) };
  },
  pull: (_s, _handle, value) => ({ q: Math.min(AVERAGE, Math.max(0, Math.round(value) - 1)) }),
  steps: [
    {
      title: "Count people",
      set: { ...plain, q: PEOPLE, chip: "comes" },
      text: () => `${PLACES[top(PEOPLE)].name} comes first, with ${said(PEOPLE, top(PEOPLE))} Aboriginal and Torres Strait Islander adults in high distress. Big states come first whenever you count people. The Northern Territory comes ${standing(now[PEOPLE], NT)}.`,
    },
    {
      title: "Use a share instead",
      set: { ...plain, q: SHARE, chip: "comes" },
      text: () => `Now ${PLACES[top(SHARE)].name} comes first, at ${said(SHARE, top(SHARE))}, and the Northern Territory drops to ${standing(now[SHARE], NT)}, at ${said(SHARE, NT)}. Stop here, and help goes somewhere else.`,
    },
    {
      title: "Look at who gets care",
      set: { ...plain, q: CARE, chip: "comes" },
      text: () => `Medicare’s records turn the order over. Its mental health care reached ${said(CARE, 1)} of people in Victoria, and ${said(CARE, NT)} in the Northern Territory.`,
    },
    {
      title: "Ask people directly",
      set: { ...plain, q: MISSED, chip: "comes" },
      text: () => `Only ${said(MISSED, NT)} of adults in the Northern Territory said they needed a counsellor and didn’t go, the lowest again. Where there are few services to miss, fewer people may say they missed one.`,
    },
    {
      title: "Don’t average them",
      set: { ...plain, q: AVERAGE, chip: "comes" },
      text: () => `An average puts the Northern Territory ${standing(now[AVERAGE], NT)}, and buries the place Medicare reaches least. I’d show all four answers, say how sure each one is, and ask Aboriginal health services there before anyone moves money.`,
    },
  ],
  breaks: [
    { id: "before", label: "Use the survey before", set: { before: 1, q: SHARE, chip: "comes" } },
    { id: "blanks", label: "Drop blanks", set: { drop: 1, q: SHARE, pick: WA, chip: "comes" } },
    { id: "bare", label: "Hide margins", set: { bare: 1, q: SHARE, chip: "comes" } },
  ],
  questions: [
    {
      q: "How sure is the survey?",
      a: `Every share comes with a 95% margin. I call two places different only when they’re further apart than both margins allow together. On distress, that leaves ${others(NT).filter((i) => !close(now[SHARE], NT).includes(i)).map((i) => PLACES[i].name).join(" and ")} as the only place clearly above the Northern Territory.`,
      set: { ...plain, q: SHARE, chip: "close" },
    },
    {
      q: "Does Medicare miss any care?",
      a: `Yes, anything not billed to it. So I checked two other counts. In the Northern Territory, ${USED[NT]}% of people aged 15 and over said they’d used a health service for their mental health, the lowest of the seven. The territory’s own services reached ${NOW.teams[NT]}%, second lowest after Tasmania.`,
      set: { ...plain, q: CARE, chip: "comes" },
    },
    {
      q: "Where do social determinants come in?",
      a: "The dashboard set them beside the health measures. A published example: 46% of adults who’d run out of money for basics that year were in high distress, against 19% of the rest.",
      set: { ...plain, q: SHARE, chip: "comes" },
    },
    {
      q: "Where does it fall short?",
      a: "A state is too big to plan for: 31% of adults outside remote areas were in high distress, and 24% in remote ones. Finer figures belong to the communities they describe, so I’d first agree with them how to use those.",
      set: { ...plain, q: SHARE, chip: "comes" },
    },
  ],
};
