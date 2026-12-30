import { esc, patch } from "../lib/html.ts";
import { guide } from "../lib/side.ts";
import type { BaseState, Demo } from "../lib/types.ts";
import { dashboardSide } from "./beside.ts";
import type { Look } from "./columns.ts";
import { DAYS, PLANS, type Kind } from "./data.ts";
import { dayTape } from "./day.ts";
import { flow, flowSide, map } from "./flow.ts";
import type { Field, Status } from "./model.ts";
import type { Query } from "./query.ts";
import { report } from "./report.ts";
import { model, modelSide } from "./semantic.ts";
import { FABRIC, type Fault } from "./sent.ts";
import { questions, stepsFrom } from "./steps.ts";
import { BUSINESS, MOBILE, askOn, asks, talk } from "./talk.ts";
import { DAY, board, why, whySide } from "./why.ts";

export type PartId = "dashboard" | "model" | "flow" | "why";

export interface State extends BaseState {
  part: PartId;
  /** Today, counted from 1 July, and whether the days are playing. */
  day: number;
  play: boolean;
  /** The four slicers. The first three count from 0, and −1 is every one. */
  who: number;
  product: number;
  plan: number;
  status: "" | Status;
  /** The column the page is sorted by, which way, and what is being explained. */
  sort: Field;
  down: boolean;
  look: Look;
  /** The offer picked, by its code. */
  offer: string;
  /** Which of the six questions was asked, or −1. */
  talk: number;
  /** How much of the working copy shows, from the left. The real page, masked, shows in the rest. */
  cut: number;
  /** Whether an offer open to both can be found under either choice. */
  bridge: boolean;
  /** How far along the map the visitor’s offer is, the plan it is for, how it is written, and what is wrong with it. */
  stop: number;
  to: number;
  way: Kind;
  fault: Fault;
  /** The query on show at Fabric, and what running it said. */
  tab: Query;
  ran: string;
  /** Whose question it is in “Try it without the page”: nothing picked, “?” while the sums are hidden, or the offer picked. */
  customer: number;
  guess: string;
  took: number;
  /** Present mode shows every product on a screen of its own. */
  board: boolean;
  /** The masked screenshot. The build fills it in. */
  real: { src: string; alt: string }[];
  /** Draw every stop, for a page without a script. */
  whole: boolean;
}

const initial: State = { step: 0, chip: "", ask: 0, part: "dashboard", day: DAY, play: false, who: BUSINESS, product: MOBILE, plan: -1, status: "Active", sort: "before", down: false, look: "before", offer: "", talk: 0, cut: 100, bridge: true, stop: FABRIC, to: PLANS.findIndex((p) => p.name === "Mobile Large"), way: "Percent off", fault: "", tab: "offers", ran: "", customer: 0, guess: "", took: 0, board: false, real: [], whole: false };

/** The customer’s questions, the page they are answered from, and what the consultant can say. */
function dashboard(s: State): string {
  const [real] = s.real;
  const under = s.cut < 100;
  const on = askOn(s);
  const picture = (cls: string, key: string): string => `<img class="${cls}" data-k="${key}" src="${real.src}" alt="${esc(real.alt)}" width="1920" height="1080">`;
  const { ask, say, note } = talk(s);
  const six = asks(s);
  return (
    `<div class="talk needs-js" data-k="talk"><p>A customer asks</p><div role="group" aria-label="A customer asks">${six.map(({ q, set }, i) => `<button type="button" class="talk__ask" data-k="a${i}" aria-pressed="${i === on}" data-set="${patch({ ...set, talk: i })}">${q}</button>`).join("")}</div></div>` +
    `<div class="twin twin--wide${under ? " twin--open" : ""}" data-k="twin" style="--cut:${s.cut / 100}"><div class="rep rep--pricing" data-k="rep"><h3 class="sr" data-k="h">The working copy</h3><div class="rep__page" data-k="page" role="group" aria-label="Promo lookup page">${report(s)}</div>${real && under ? `<div class="twin__real" data-k="real">${picture("", "pic")}</div>` : ""}</div>` +
    (real
      ? `<input class="twin__pull needs-js" type="range" data-k="pull" data-bind="cut" min="0" max="100" value="${s.cut}" aria-label="Uncover the real page, masked" aria-valuetext="${100 - s.cut}% uncovered">` +
        `<div class="twin__line needs-js" data-k="line"><span>${under ? "Real page, masked" : "Pull to see the real page, masked"}</span></div>`
      : "") +
    `</div>` +
    `<div class="reply" data-k="reply" aria-live="polite"><p class="says says--ask"><span class="sr">The customer: </span>${six[on]?.q ?? ask}</p><p class="says"><span class="sr">You can say: </span>${say}</p><p class="reply__note">${note}</p></div>` +
    (real ? `<button type="button" class="btn btn--small twin__swap needs-js" data-k="swap" data-set="${patch({ cut: under ? 100 : 0 })}">${under ? "Back to the working copy" : "Show the real page, masked"}</button>` : "") +
    // Without a script there is no line to pull, so the real page follows in full.
    (s.whole && real ? `<div class="twin__all" data-k="all"><h3>The real page, masked</h3>${picture("", "all0").replace("<img", '<img loading="lazy"')}</div>` : "")
  );
}

export const demo: Demo<State> = {
  id: "pricing",
  initial,
  data: "50 made-up offers on eight products from Telstra’s public website. Every plan, class, price, code and date is made up.",
  parts: [
    { id: "dashboard", name: "Dashboard", title: "The dashboard", lede: "A working copy of the real page, on made-up offers. The customer asks, and the consultant reads the answer from one screen.", how: "Press a question, or use the slicers and headings yourself. The tape is today’s date, so pulling it starts and ends offers." },
    { id: "model", name: "Semantic model", title: "The semantic model", lede: "One row for each offer, with its price, its customers and today’s date around it, rebuilt from the masked picture." },
    { id: "flow", name: "Data flow", title: "The data flow", lede: "One offer, from the list it is written in to the customer who hears about it.", how: "Write an offer, and send it on." },
    { id: "why", name: "Why it’s useful", title: "Why it’s useful", lede: "A sales report looks back. This page is open while the customer is still talking." },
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
  pull: (_, __, day) => ({ day: Math.min(DAYS, Math.max(1, day)) }),
  steps: stepsFrom(initial),
  breaks: [],
  questions,
};
