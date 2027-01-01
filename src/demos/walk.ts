// The interview link. Pull the tape to the time there is, and put the demos in the order to show them.
import { DEMOS, demoFor } from "./registry.ts";
import { count, esc, mark, patch } from "./lib/html.ts";
import type { BaseState, Demo, Size, View } from "./lib/types.ts";
import type { Tick } from "./lib/tape.ts";

/** Minutes to allow for each demo. */
export const EACH = 5;
/** Half an hour is as much of an interview as a walkthrough should take. */
export const MOST = 6;

/** The demos a link names, in its order. Anything it does not recognise is left out. */
export const showing = (list: string | null): string[] => [...new Set((list ?? "").split(","))].filter((id) => demoFor(id));

/** The address that starts Present mode on the first demo and carries the rest along. */
export const opening = (ids: readonly string[], at = 0): string => {
  const d = demoFor(ids[at] ?? "");
  return d ? `/milestones/${d.slug}/?present&show=${ids.join(",")}` : "";
};

/** The short link to send. */
export const shortLink = (ids: readonly string[]): string => `/present/?show=${ids.join(",")}`;

export interface WalkState extends BaseState {
  /** Every demo on offer. The first ones are in, in running order. */
  order: string[];
  /** How many of them are in. */
  n: number;
  /** One line about each milestone, from its own page. */
  lines: Record<string, string>;
  /** Where the site lives, so the link can be copied whole. */
  site: string;
}

const button = (key: string, label: string, name: string, set: Partial<WalkState> | null): string =>
  `<button type="button" class="btn btn--small" data-k="${key}" aria-label="${esc(`${label}: ${name}`)}"${set ? ` data-set="${patch(set)}"` : " disabled"}>${label}</button>`;

function row(s: WalkState, id: string, i: number): string {
  const d = demoFor(id)!;
  const without = s.order.filter((x) => x !== id);
  const put = (at: number): string[] => [...without.slice(0, at), id, ...without.slice(at)];
  const within = i < s.n;
  const buttons = within
    ? button(`up-${id}`, "Move up", d.name, i ? { order: put(i - 1) } : null) + button(`in-${id}`, "Take out", d.name, s.n > 1 ? { order: put(s.n - 1), n: s.n - 1 } : null)
    : button(`in-${id}`, "Add", d.name, s.n < MOST ? { order: put(s.n), n: s.n + 1 } : null);
  return (
    `<li data-k="w-${id}">${within ? `<span class="walk__n">${i + 1}</span>` : ""}` +
    `<div><h3><a href="/milestones/${d.slug}/">${esc(d.name)}</a></h3><p>${esc(s.lines[id] ?? "")}</p></div><div class="btns needs-js">${buttons}</div></li>`
  );
}

function view(s: WalkState, size: Size): View {
  const ids = s.order.slice(0, s.n);
  const minutes = s.n * EACH;
  const span = MOST * EACH;
  const ticks: Tick[] = Array.from({ length: span + 1 }, (_, m) => (m % EACH ? { at: m / span, size: "s" } : { at: m / span, size: "l", label: String(m), thin: m % (2 * EACH) ? "label" : false }));
  const link = s.site + shortLink(ids);
  const rows = s.order.map((id, i) => row(s, id, i));
  return {
    say: `In ${mark(`${minutes} minutes`)}: ${ids.map((id) => esc(demoFor(id)!.name)).join(", then ")}.`,
    work: `${count(s.n, "demo")}, with ${EACH} minutes for each. Pull the marker to change how long you have.`,
    tape: {
      ticks,
      handles: [{ key: "time", at: minutes / span, flag: `${minutes} minutes`, name: "Time you have, in minutes", value: minutes, min: 0, max: span, step: EACH }],
      pins: s.order
        .slice(0, MOST)
        .map((id, i) => `<div class="pin${i < s.n ? "" : " quiet"}" data-k="pin-${i}" style="--at:${(i * EACH) / span}"><b>${i + 1}</b><span> ${esc(demoFor(id)!.brief)}</span></div>`)
        .join(""),
      lift: 30,
    },
    sheet:
      `<h2 class="walk__head">In this order</h2><ol class="walk">${rows.slice(0, s.n).join("")}</ol>` +
      `<h2 class="walk__head">Add another</h2><p class="walk__full" data-k="full">${s.n < MOST ? "It goes to the end. Then move it up." : `${MOST} demos fill ${span} minutes. Take one out to add another.`}</p>` +
      `<ul class="walk walk--more">${rows.slice(s.n).join("")}</ul>`,
    opts:
      `<p class="walk__link">${esc(link)}</p>` +
      `<div class="btns"><a class="btn btn--main" data-k="start" href="${esc(opening(ids))}">Start</a><button type="button" class="btn" data-k="copy" data-copy="${esc(link)}">Copy link</button></div>`,
    title: "",
    text: [],
  };
}

export const walk: Demo<WalkState> = {
  id: "walk",
  initial: { step: 0, chip: "", ask: 0, order: DEMOS.map((d) => d.id), n: 3, lines: {}, site: "" },
  data: "",
  view,
  pull: (_s, _handle, value) => ({ n: Math.min(MOST, Math.max(1, Math.round(value / EACH))) }),
  steps: [],
  breaks: [],
  questions: [],
};
