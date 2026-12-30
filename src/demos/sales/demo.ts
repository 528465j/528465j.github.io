import { esc, patch } from "../lib/html.ts";
import { guide } from "../lib/side.ts";
import type { BaseState, Demo } from "../lib/types.ts";
import { dashboardSide } from "./beside.ts";
import { PRODUCTS, STORES } from "./data.ts";
import { dayTape } from "./day.ts";
import { flow, flowSide, map } from "./flow.ts";
import { report } from "./report.ts";
import { model, modelSide } from "./semantic.ts";
import { FABRIC, type Fault } from "./sent.ts";
import { questions, steps } from "./steps.ts";
import { table } from "./table.ts";
import { ALL, board, why, whySide } from "./why.ts";

export type PartId = "dashboard" | "model" | "flow" | "why";

export interface State extends BaseState {
  part: PartId;
  /** The open page of the report, and the store it is for. */
  page: number;
  store: number;
  /** The slicers on the first two pages: quarter 0 is both, and month −1 is every one. Trend keeps its own. */
  q: number;
  m: number;
  tq: number;
  tm: number;
  /** The last day of June with sales in the report, and whether the days are playing. */
  day: number;
  play: boolean;
  /** The product picked, or −1 for all eight. */
  product: number;
  /** The chart whose working is open. */
  chart: number;
  /** A measure pressed on its own in the model, or nothing for the chart’s. */
  measure: string;
  /** How much of the working copy shows, from the left. The real page, masked, shows in the rest. */
  cut: number;
  /** How far along the map the visitor's sale is, what it is, how many, and what is wrong with it. */
  stop: number;
  to: number;
  units: number;
  fault: Fault;
  /** The query on show at Fabric, and what running it said. */
  tab: string;
  ran: string;
  /** How many clues are out in “Which product do you push today?”. */
  clue: number;
  /** Present mode shows the board of every store on a screen of its own. */
  board: boolean;
  /** The masked screenshots, in page order. The build fills these in. */
  real: { src: string; alt: string }[];
  /** Draw every page and every stop, for a page without a script. */
  whole: boolean;
}

const [CORNER, MOBILE] = [STORES.indexOf("Corner"), PRODUCTS.indexOf("Mobile plans")];
const initial: State = { step: 0, chip: "", ask: 0, part: "dashboard", page: 0, store: CORNER, q: 2, m: -1, tq: 0, tm: -1, day: 24, play: false, product: -1, chart: 1, measure: "", cut: 100, stop: FABRIC, to: MOBILE, units: 2, fault: "", tab: "daily", ran: "", clue: ALL, board: false, real: [], whole: false };

/** The working copy, with a line to pull across it that uncovers the real page. */
function dashboard(s: State): string {
  const real = s.real[s.page];
  const picture = (r: State["real"][number], cls: string, key: string): string => `<img class="${cls}" data-k="${key}" src="${r.src}" alt="${esc(r.alt)}" width="1920" height="1080">`;
  const under = s.cut < 100;
  return (
    `<div class="twin${under ? " twin--open" : ""}" data-k="twin" style="--cut:${s.cut / 100}"><div class="rep rep--sales" data-k="rep">${report(s)}${real && under ? picture(real, "twin__real", `real${s.page}`) : ""}</div>` +
    (real
      ? `<input class="twin__pull needs-js" type="range" data-k="pull" data-bind="cut" min="0" max="100" value="${s.cut}" aria-label="Uncover the real page, masked" aria-valuetext="${100 - s.cut}% uncovered">` +
        `<div class="twin__line needs-js" data-k="line"><span>${under ? "Real page, masked" : "Pull to see the real page, masked"}</span></div>`
      : "") +
    `</div>` +
    (real ? `<button type="button" class="btn btn--small twin__swap needs-js" data-k="swap" data-set="${patch({ cut: under ? 100 : 0 })}">${under ? "Back to the working copy" : "Show the real page, masked"}</button>` : "") +
    // Without a script there is no line to pull, so the real pages follow in full.
    (s.whole && s.real.length ? `<div class="twin__all" data-k="all"><h3>The real pages, masked</h3>${s.real.map((r, i) => picture(r, "", `all${i}`).replace("<img", '<img loading="lazy"')).join("")}</div>` : "")
  );
}

export const demo: Demo<State> = {
  id: "sales",
  initial,
  data: "eight made-up stores, and eight products from Telstra’s public website. Every sale, target and star cut-off is made up.",
  parts: [
    { id: "dashboard", name: "Dashboard", title: "The dashboard", lede: "A working copy of the real report, on made-up stores and made-up sales.", how: "It refreshed every day, so the tape moves it one morning at a time. Press a blue number to see how that chart works." },
    { id: "model", name: "Semantic model", title: "The semantic model", lede: "Sales and targets sit in two tables that never touch. They meet in the three tables they share, rebuilt from the masked pictures." },
    { id: "flow", name: "Data flow", title: "The data flow", lede: "One sale, from Salesforce to the huddle that plans the next one.", how: "Make a sale, and send it on." },
    { id: "why", name: "Why it’s useful", title: "Why it’s useful", lede: "A percentage says how far behind a product is. It doesn’t say whether to push it today." },
  ],
  view(s) {
    const words = guide(demo, s, "h3");
    const beside = (part: PartId, own: string): string => (s.part === part && words ? words : own);
    return {
      tape: dayTape(s),
      parts: {
        "dashboard-tape": "",
        dashboard: dashboard(s),
        "dashboard-side": beside("dashboard", dashboardSide(s)),
        "dashboard-under": table(s),
        model: model(s),
        "model-side": beside("model", modelSide(s)),
        "flow-over": map(s),
        flow: flow(s),
        "flow-side": beside("flow", flowSide(s)),
        why: why(s),
        "why-side": beside("why", whySide(s)),
        "why-under": board(s),
      },
    };
  },
  pull: (_, __, day) => ({ day }),
  steps,
  breaks: [],
  questions,
};
