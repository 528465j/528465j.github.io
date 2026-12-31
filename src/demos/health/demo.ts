import { esc, patch } from "../lib/html.ts";
import { guide } from "../lib/side.ts";
import type { BaseState, Demo } from "../lib/types.ts";
import { dashboardSide } from "./beside.ts";
import { flow, flowSide, map } from "./flow.ts";
import { report } from "./report.ts";
import { model, modelSide } from "./semantic.ts";
import { questions, steps } from "./steps.ts";
import { table } from "./table.ts";
import { placeTape } from "./tape.ts";
import { EVERY, board, why, whySide } from "./why.ts";

export type PartId = "dashboard" | "model" | "flow" | "why";
/** What can go wrong between a published table and the model: two limits swapped, a count mistyped, or a state misspelt. */
export type Fault = "" | "swap" | "typo" | "name";

export interface State extends BaseState {
  part: PartId;
  /** The open page of the report. */
  page: number;
  /** The state or territory on the tape, for all three pages and the other three parts. */
  place: number;
  /** The five-year period of the first page, among the newest five. */
  years: number;
  /** Whether the map counts deaths or compares rates. */
  by: "count" | "rate";
  /** The sex on the last page. */
  sex: number;
  /** The tape is moving through every place. */
  play: boolean;
  /** The chart whose working is open. */
  chart: number;
  /** A measure pressed on its own in the model, or nothing for the chart’s. */
  measure: string;
  /** How much of the working copy shows, from the left. The 2024 page shows in the rest. */
  cut: number;
  /** The model draws the 2024 file in place of the star schema. */
  file: boolean;
  /** How far along the map the followed figure is, which figure it is, the step open in Power Query, and what is wrong. */
  stop: number;
  fig: number;
  pq: number;
  fault: Fault;
  /** How many answers are out in “Which place needs help first?”. */
  clue: number;
  /** Present mode shows the board of every place on a screen of its own. */
  board: boolean;
  /** The 2024 screenshots, in page order. The build fills these in. */
  real: { src: string; alt: string }[];
  /** Draw every page and every stop, for a page without a script. */
  whole: boolean;
}

const initial: State = { step: 0, chip: "", ask: 0, part: "dashboard", page: 0, place: 0, years: 4, by: "count", sex: 0, play: false, chart: 2, measure: "", cut: 100, file: false, stop: 0, fig: 0, pq: 5, fault: "", clue: EVERY, board: false, real: [], whole: false };

/** The working copy, with a line to pull across it that uncovers the page as it was in 2024. */
function dashboard(s: State): string {
  const real = s.real[s.page];
  const picture = (r: State["real"][number], cls: string, key: string): string => `<img class="${cls}" data-k="${key}" src="${r.src}" alt="${esc(r.alt)}" width="1920" height="1080">`;
  const under = !!real && s.cut < 100;
  return (
    `<div class="twin${under ? " twin--open" : ""}" data-k="twin" style="--cut:${under ? s.cut / 100 : 1}"><div class="rep rep--health" data-k="rep">${report(real ? s : { ...s, cut: 100 })}${under ? picture(real, "twin__real", `real${s.page}`) : ""}</div>` +
    (real
      ? `<input class="twin__pull needs-js" type="range" data-k="pull" data-bind="cut" min="0" max="100" value="${s.cut}" aria-label="Uncover the 2024 page" aria-valuetext="${100 - s.cut}% uncovered">` +
        `<div class="twin__line needs-js" data-k="line"><span>${under ? "The 2024 page" : "Pull to see the 2024 page"}</span></div>`
      : "") +
    `</div>` +
    (real ? `<button type="button" class="btn btn--small twin__swap needs-js" data-k="swap" data-set="${patch({ cut: under ? 100 : 0 })}">${under ? "Back to the working copy" : "Show the 2024 page"}</button>` : "") +
    // Without a script there is no line to pull, so the 2024 pages follow in full.
    (s.whole && s.real.length ? `<div class="twin__all" data-k="all"><h3>The 2024 pages</h3>${s.real.map((r, i) => picture(r, "", `all${i}`).replace("<img", '<img loading="lazy"')).join("")}</div>` : "")
  );
}

export const demo: Demo<State> = {
  id: "health",
  initial,
  label: "Published data:",
  data: "Based on Productivity Commission data, from its Closing the Gap Information Repository as it stood in October 2024 (CC BY 4.0).",
  parts: [
    { id: "dashboard", name: "Dashboard", title: "The dashboard", lede: "A working copy of my 2024 Power BI report, redrawn around one switch.", how: "The tape picks a state or territory for all three pages. Press a blue number to see how that chart works." },
    { id: "model", name: "Semantic model", title: "The semantic model", lede: "Three tables of figures share five tables of filters, so one choice narrows all of them. Rebuilt for this page as a star schema." },
    { id: "flow", name: "Data flow", title: "The data flow", lede: "One published figure, from the Productivity Commission’s tables to the people who plan with it.", how: "Pick a figure, and send it on." },
    { id: "why", name: "Why it’s useful", title: "Why it’s useful", lede: "Which place needs help first? It depends on what you ask, and one table never shows that." },
  ],
  view(s, { present }) {
    const words = guide(demo, s, "h3");
    const beside = (part: PartId, own: string): string => (s.part === part && words ? words : own);
    return {
      tape: placeTape(s),
      parts: {
        "dashboard-tape": "",
        dashboard: dashboard(s),
        "dashboard-side": beside("dashboard", dashboardSide(s)),
        "dashboard-under": table(s),
        model: model(s),
        "model-side": beside("model", modelSide(s)),
        "flow-over": map(s),
        flow: flow(s, present),
        "flow-side": beside("flow", flowSide(s)),
        why: why(s),
        "why-side": beside("why", whySide(s, present)),
        "why-under": board(s),
      },
    };
  },
  pull: (_, __, place) => ({ place }),
  steps,
  breaks: [],
  questions,
};
