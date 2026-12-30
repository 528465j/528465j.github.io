import { esc } from "../lib/html.ts";
import { guide } from "../lib/side.ts";
import type { BaseState, Demo } from "../lib/types.ts";
import { dashboardSide } from "./beside.ts";
import { report } from "./report.ts";
import { model, modelSide } from "./semantic.ts";
import type { Fault } from "./sent.ts";

export type PartId = "dashboard" | "model" | "flow" | "why";

export interface State extends BaseState {
  part: PartId;
  /** The open page of the report. */
  page: number;
  /** The slicers on Overview and Adv Required: 0 is both quarters, and −1 is every month. Trend keeps its own. */
  q: number;
  m: number;
  tq: number;
  tm: number;
  /** The person picked, or −1. */
  who: number;
  /** The chart whose working is open. */
  chart: number;
  /** A measure pressed on its own in the model, or nothing for the chart’s. */
  measure: string;
  /** What the volatility table is sorted by. */
  sort: string;
  /** How much of the working copy shows, from the left. The real page, masked, shows in the rest. */
  cut: number;
  /** How far along the tape the visitor's survey is, whose it is, its answer, and what is wrong with it. */
  stop: number;
  to: number;
  answer: number;
  fault: Fault;
  /** How many clues are out in “Same score, different story”. */
  clue: number;
  /** The masked screenshots, in page order. The build fills these in. */
  real: { src: string; alt: string }[];
}

const initial: State = { step: 0, chip: "", ask: 0, part: "dashboard", page: 0, q: 2, m: 5, tq: 0, tm: -1, who: -1, chart: 1, measure: "", sort: "name", cut: 100, stop: 0, to: 10, answer: 9, fault: "", clue: 0, real: [] };

/** The working copy, with a line to pull across it that uncovers the real page. */
function dashboard(s: State): string {
  const real = s.real[s.page];
  return (
    `<div class="twin" data-k="twin" style="--cut:${s.cut / 100}"><div class="rep" data-k="rep">${report(s)}</div>` +
    (real && s.cut < 100 ? `<img class="twin__real" data-k="real${s.page}" src="${real.src}" alt="${esc(real.alt)}" width="1920" height="1080">` : "") +
    (real
      ? `<input class="twin__pull needs-js" type="range" data-k="pull" data-bind="cut" min="0" max="100" value="${s.cut}" aria-label="Uncover the real page, masked" aria-valuetext="${100 - s.cut}% uncovered">` +
        `<div class="twin__line needs-js" data-k="line"><span>${s.cut < 100 ? "Real page, masked" : "Pull to see the real page, masked"}</span></div>`
      : "") +
    `</div>`
  );
}

export const demo: Demo<State> = {
  id: "nps",
  initial,
  data: "18 made-up people, 1,782 made-up surveys and made-up star cut-offs. Nothing here comes from Telstra.",
  parts: [
    { id: "dashboard", name: "Dashboard", title: "The dashboard", lede: "A working copy of the real report, on made-up people and surveys. Press a yellow number to see how that chart works." },
    { id: "model", name: "Semantic model", title: "The semantic model", lede: "One set of tables and measures behind all nine charts, rebuilt from the masked pictures." },
    { id: "flow", name: "Data flow", title: "The data flow", lede: "" },
    { id: "why", name: "Why it’s useful", title: "Why it’s useful", lede: "" },
  ],
  view(s) {
    const words = guide(demo, s, "h3");
    const beside = (part: PartId, own: string): string => (s.part === part && words ? words : own);
    return { parts: { dashboard: dashboard(s), "dashboard-side": beside("dashboard", dashboardSide(s)), model: model(s), "model-side": beside("model", modelSide(s)) } };
  },
  pull: (s) => s,
  steps: [],
  breaks: [],
  questions: [],
};
