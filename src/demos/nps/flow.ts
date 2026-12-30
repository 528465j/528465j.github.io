// The whole flow, seen by one survey. The visitor pulls it along the tape, from the inputs to the people who act on it.
import { editor, play, sheet } from "../lib/editor.ts";
import { count, esc, num, patch } from "../lib/html.ts";
import { daxHtml, sqlHtml } from "../lib/microsoft.ts";
import type { Tape } from "../lib/tape.ts";
import { personWords, whole } from "./beside.ts";
import { PAGES, chartOf, unsure } from "./charts.ts";
import { MONTHS, STARS, SURVEYS, TEAM, staffId } from "./data.ts";
import type { State } from "./demo.ts";
import { MEASURES, down, written as typed } from "./measures.ts";
import { kindOf, read } from "./model.ts";
import { QUERIES, inputs, type Query } from "./query.ts";
import { reportPage } from "./report.ts";
import { tags } from "./semantic.ts";
import { FABRIC, INPUTS, MODEL, PEOPLE, REPORT, SHAREPOINT, held, sentId, sentStaff, sentSurvey } from "./sent.ts";
import { valueOf, written } from "./values.ts";

export const STOPS = [
  { name: "Three inputs", brief: "Inputs" },
  { name: "Microsoft Fabric", brief: "Fabric" },
  { name: "Semantic model", brief: "Model" },
  { name: "Power BI report", brief: "Report" },
  { name: "SharePoint page", brief: "Page" },
  { name: "Huddles and reviews", brief: "Huddle" },
];

const JUNE = 5;
const last = (s: State): number => (held(s) ? FABRIC : PEOPLE);
export const pullTo = (s: State, stop: number): Partial<State> => ({ stop: Math.max(INPUTS, Math.min(last(s), stop)) });

/** The person’s numbers for June, without the survey and with it. */
const around = (s: State) => ({ was: read([JUNE], s.to), now: read([JUNE], s.to, held(s) ? undefined : sentSurvey(s)) });
/** How many more advocates to the next star rating, in words. */
function next(s: State): string {
  const need = around(s).now.need;
  const i = need.findIndex((x) => x);
  return i < 0 ? "At 5 stars" : `${need[i]} more to ${STARS[i][0]} stars`;
}

export function flowTape(s: State): Tape {
  const who = held(s) && s.fault === "stranger" ? sentStaff(s) : TEAM[s.to];
  const flag = `${who} gets ${article(sentSurvey(s).score)} ${sentSurvey(s).score}`;
  return {
    wordy: true,
    ticks: STOPS.flatMap((x, i) => [
      { at: i / 6, size: "l" as const, label: x.name, brief: x.brief },
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => ({ at: (i + n / 8) / 6, size: n === 4 ? ("m" as const) : ("s" as const), thin: true })),
    ]),
    handles: [{ key: "stop", at: s.stop / 6, flag, says: `${STOPS[s.stop].name}: ${flag}`, name: "How far the survey has come", value: s.stop, min: 0, max: 6 }],
  };
}
const article = (n: number): string => (n === 8 || n === 11 ? "an" : "a");

/** What the survey has turned into at each stop. */
export function forms(s: State): string {
  const { was, now } = around(s);
  const x = sentSurvey(s);
  const kind = kindOf(x.score);
  const group = kind === "Advocate" ? now.a : kind === "Passive" ? now.p : now.d;
  const list = held(s)
    ? [["One row", `${sentStaff(s)}, ${x.score}`], ["Held back", s.fault === "range" ? "not an answer" : "not on the list"], ["No change", ""], ["No change", ""], ["No change", ""], ["No change", ""]]
    : [
        [s.fault === "twice" ? "Two rows" : "One row", `${sentStaff(s)}, ${x.score}`],
        [kind, "counted once"],
        [`${group} of ${now.n}`, `are ${kind.toLowerCase()}s`],
        [was.n ? `${whole(was.score!)} to ${whole(now.score!)}` : whole(now.score!), `${TEAM[s.to]}’s score`],
        ["One click", "no log-in"],
        [next(s).split(" more ")[0] + (next(s).includes(" more ") ? " more" : ""), next(s).split(" more ")[1] ?? ""],
      ];
  return `<ol class="forms">${list
    .map(([big, small], i) => `<li data-k="${i}"${i === s.stop ? ' class="here"' : i > s.stop ? ' class="ahead"' : ""}><button type="button" data-set="${patch(pullTo(s, i))}" aria-label="${esc(`${STOPS[i].name}: ${big} ${small}`)}"${i > last(s) ? " disabled" : ""}><b>${big}</b> ${small}</button></li>`)
    .join("")}</ol>`;
}

// ---------- What each stop shows ----------

function grid(name: string, note: string, columns: string[], rows: { cells: (string | number)[]; mine?: boolean; lit?: boolean }[], more: string): string {
  return (
    `<section class="tbl on file"><h3>${name}</h3><table><thead><tr>${columns.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((r, i) => `<tr data-k="${i}"${r.mine ? ' class="mine"' : r.lit ? ' class="lit"' : ""}>${r.cells.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") +
    `</tbody></table><p>${more}</p></section>` + (note ? `<p class="note">${note}</p>` : "")
  );
}
function threeInputs(s: State): string {
  const [survey, team, stars] = inputs(s);
  const id = sentStaff(s);
  const tail = survey.rows.slice(-6).map((r) => ({ cells: r.slice(0, 4) as (string | number)[], mine: r[0] === sentId }));
  const near = Math.min(TEAM.length - 5, Math.max(0, s.to - 2));
  const people = team.rows.slice(near, near + 5).map((r) => ({ cells: r as string[], lit: r[0] === id }));
  return (
    `<div class="files"><div>${grid(`Survey export ${unsure()}`, "", ["SurveyID", "SurveyDate", "ConsultantID", "Score"], tail, `The last ${tail.length} of ${num(survey.rows.length)} rows`)}</div>` +
    `<div>${grid(`Team list ${unsure()}`, "", ["ConsultantID", "ConsultantName"], people, `${people.length} of ${team.rows.length} people`)}</div>` +
    `<div>${grid(`Star targets ${unsure()}`, "", ["Stars", "ScoreNeeded"], stars.rows.map((r) => ({ cells: r as number[] })), "Made-up cut-offs")}</div></div>`
  );
}

function sqlWindow(s: State): string {
  const tab: Query = QUERIES[s.tab as Query] ? (s.tab as Query) : "clean";
  const x = sentSurvey(s);
  const tabs = (Object.keys(QUERIES) as Query[])
    .map((k) => `<button type="button" class="ed__file" data-k="q-${k}" aria-pressed="${k === tab}" data-set="${patch({ tab: k, ran: "" })}">${sheet}${QUERIES[k].name}</button>`)
    .join("");
  const total = SURVEYS.length + (held(s) ? 0 : 1);
  const day = (iso: string): string => iso;
  const kept = [...SURVEYS.slice(-7).map((r) => ({ cells: [r.id, day(r.date), staffId(r.who), r.score, kindOf(r.score)] })), ...(held(s) ? [] : [{ cells: [x.id, x.date, sentStaff(s), x.score, kindOf(x.score)], mine: true }])].reverse().slice(0, 7);
  const reason = s.fault === "twice" ? "An older copy" : s.fault === "stranger" ? "Not on the team list" : "Not an answer from 0 to 10";
  const out = s.fault ? [{ cells: [x.id, sentStaff(s), x.score, reason], mine: true }] : [];
  const rows = tab === "clean" ? kept : out;
  const columns = tab === "clean" ? ["SurveyID", "SurveyDate", "ConsultantID", "Score", "Category"] : ["SurveyID", "ConsultantID", "Score", "Reason"];
  return editor({
    lang: "sql",
    name: `${QUERIES[tab].name}, SQL`,
    tools: `<div class="ed__files" role="group" aria-label="Queries">${tabs}</div><button type="button" class="ed__run needs-js" data-k="run" data-query="${tab}">${play}Run</button>`,
    code: sqlHtml(QUERIES[tab].sql),
    heading: "Results",
    columns,
    rows,
    counted: 1,
    empty: "Nothing is held back.",
    status: esc(s.ran) || '<span class="needs-js">Press Run: the SQL works here, in your browser.</span>',
    size: `Columns: ${columns.length} Rows: ${num(tab === "clean" ? total : out.length)}`,
  });
}

/** A note above a measure, in lines no longer than the code. */
function comment(note = ""): string {
  let out = "";
  let line = "--";
  for (const word of note.split(" ").filter(Boolean)) {
    if (line.length + word.length > 48) {
      out += `${line}\n`;
      line = "--";
    }
    line += ` ${word}`;
  }
  return note ? `${out}${line}\n` : "";
}
/** The months a chart reads when the survey lands: June, or all six for a trend. */
const span = (page: number): number[] => (page === 1 ? [...MONTHS.keys()] : [JUNE]);
function daxWindow(s: State): string {
  const c = chartOf(s.chart);
  const names = down([c.measure, ...c.also]);
  const months = span(c.page);
  const sent = held(s) ? undefined : sentSurvey(s);
  const code = names.map((n) => comment(MEASURES[n].note) + typed(n)).join("\n\n");
  return editor({
    lang: "dax",
    name: `Chart ${c.n}, ${c.title}`,
    tools: `${tags(c.n, "Show the code behind a chart")}<b>${esc(c.title)}</b>`,
    code: daxHtml(code),
    heading: "Before and after",
    columns: ["Measure", "Before", "After"],
    rows: names.map((n) => {
      const [a, b] = [valueOf(n, months, s.to), valueOf(n, months, s.to, sent)].map(written);
      return { cells: [n, a, b], moved: a !== b };
    }),
    right: [1, 2],
    empty: "",
    status: `${TEAM[s.to]}, ${months.length > 1 ? "January to June" : "June"}. Blue marks what this survey changed.`,
  });
}

/** The report as a picture of itself: it shows the survey, but its buttons rest. */
function still(s: State): string {
  const { page } = chartOf(s.chart);
  const set: State = { ...s, page, q: 2, m: JUNE, tq: 0, tm: -1, who: s.to };
  return `<div class="rep rep--still" data-k="still" inert><div class="rep__page rep__page--${page + 1}" data-k="p${page}">${reportPage(set, page)}</div></div>`;
}
function sharePoint(s: State): string {
  return (
    `<div class="sp" data-k="sp"><div class="sp__top"><i></i><span>SharePoint</span></div><div class="sp__site"><b>S</b><div><h3>Store performance</h3><p>Home <span>Documents</span> <span>NPS report</span></p></div></div>` +
    `<div class="sp__page"><p class="sp__name">NPS report</p>${still(s)}</div></div>`
  );
}
function people(s: State): string {
  const set: State = { ...s, who: s.to, q: 2, m: JUNE, tq: 0, tm: -1 };
  return `<div class="says3">${PAGES.map((p, i) => `<section class="tbl on" data-k="${i}"><h3>${p.asks}</h3><p>${personWords({ ...set, page: i })}</p></section>`).join("")}</div>`;
}
const BOARDS = [threeInputs, sqlWindow, daxWindow, still, sharePoint, people];

/** Only the open stop is drawn, unless there is no script to move between them. */
export const flow = (s: State): string =>
  BOARDS.map((board, i) => (s.whole || i === s.stop ? `<div class="stop" data-k="stop${i}"${i === s.stop ? "" : " data-off"}><h3 class="stop__name">${i + 1}. ${STOPS[i].name}</h3>${board(s)}</div>` : "")).join("");

// ---------- The words beside it ----------

function words(s: State): [string, string] {
  const { was, now } = around(s);
  const x = sentSurvey(s);
  const who = TEAM[s.to];
  const kind = kindOf(x.score).toLowerCase();
  if (s.stop === FABRIC && held(s))
    return ["The survey is held back", s.fault === "range" ? `Answers run from 0 to 10, so ${x.score} can’t be right. The report doesn’t change, and the row waits under “Held back” with its reason.` : `Nobody on the team list is ${sentStaff(s)}. The report doesn’t change, and the row waits under “Held back” with its reason.`];
  switch (s.stop) {
    case INPUTS:
      return ["A survey comes in", `A customer gives ${s.fault === "stranger" ? sentStaff(s) : who} ${article(x.score)} ${x.score} out of 10. It arrives as one more row. Two more inputs give it meaning: who is on the team, and what each star rating takes.`];
    case FABRIC:
      return ["Each survey counts once", s.fault === "twice" ? `The same survey arrived twice. Only the newest copy goes on, so ${who} isn’t counted twice.` : `The SQL keeps the newest copy of each survey, checks the answer and the person, and labels it. ${x.score === 10 ? "A 10" : `${article(x.score) === "an" ? "An" : "A"} ${x.score}`} is ${article2(kind)} ${kind}.`];
    case MODEL:
      return ["The measures count the labels", `Nobody types a score. All nine charts call these measures, so one survey changes every chart it belongs to.`];
    case REPORT:
      return ["The report has moved", was.n ? `${who} goes from ${whole(was.score!)} to ${whole(now.score!)}, on ${count(now.n, "survey")}.` : `${who} now has a score: ${whole(now.score!)}, on ${count(now.n, "survey")}.`];
    case SHAREPOINT:
      return ["One click, no log-in", "The report sits inside a SharePoint page. Store leaders and area managers open it from there."];
    default:
      return ["Someone acts on it", "The report is read in huddles, weekly performance reviews and the performance-management cadence."];
  }
}
const article2 = (word: string): string => (/^[aeiou]/.test(word) ? "an" : "a");

export function flowSide(s: State): string {
  const [title, text] = words(s);
  const answers = Array.from({ length: 11 }, (_, i) => 10 - i);
  const fault = (id: State["fault"], name: string): string => `<button type="button" class="btn btn--small" data-k="f-${id}" aria-pressed="${s.fault === id}" data-set="${patch({ fault: s.fault === id ? "" : id, stop: s.fault === id ? INPUTS : FABRIC, tab: s.fault === id ? "clean" : "held", ran: "" })}">${name}</button>`;
  const on = held(s) && s.stop === FABRIC;
  const onward = on ? `<button type="button" class="btn btn--main" data-k="on" data-set="${patch({ fault: "", tab: "clean", ran: "" })}">Fix it</button>` : s.stop < PEOPLE ? `<button type="button" class="btn btn--main" data-k="on" data-set="${patch({ stop: s.stop + 1, tab: "clean", ran: "" })}">Send it on</button>` : `<button type="button" class="btn btn--main" data-k="on" data-set="${patch({ stop: INPUTS, fault: "", tab: "clean", ran: "" })}">Send another</button>`;
  return (
    `<h3 data-k="h">${title}${s.stop === FABRIC && !s.fault ? ` ${unsure()}` : ""}</h3><p data-k="p">${text}</p>` +
    `<div class="send needs-js" data-k="send"><label>Person <select data-bind="to">${TEAM.map((t, w) => `<option value="${w}"${w === s.to ? " selected" : ""}>${t}</option>`).join("")}</select></label>` +
    `<label>Answer <select data-bind="answer"${s.fault === "range" ? " disabled" : ""}>${answers.map((n) => `<option value="${n}"${n === s.answer ? " selected" : ""}>${n}</option>`).join("")}</select></label></div>` +
    `<div class="btns needs-js" data-k="b">${onward}</div>` +
    `<div class="breaks needs-js" data-k="br"><h4>Try to break it ${unsure()}</h4><div class="btns">${fault("twice", "Send it twice")}${fault("range", "Answer 11")}${fault("stranger", "Someone not on the list")}</div></div>`
  );
}
