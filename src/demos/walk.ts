// The interview link. Pull the tape to the time there is, and put the demos in the order to show them.
import { DEMOS, demoFor } from "./registry.ts";
import { count, esc, mark, patch } from "./lib/html.ts";
import type { BaseState, Demo, Size, View } from "./lib/types.ts";
import type { Tick } from "./lib/tape.ts";

/** Minutes to allow for each demo. */
export const EACH = 5;

/** The demos a link names, in its order. Anything it does not recognise is left out. */
export const showing = (list: string | null): string[] => [...new Set((list ?? "").split(","))].filter((id) => demoFor(id));

/** The address that starts Present mode on the first demo and carries the rest along. */
export const opening = (ids: readonly string[], at = 0): string => {
  const d = demoFor(ids[at] ?? "");
  return d ? `/projects/${d.slug}/?present&show=${ids.join(",")}` : "";
};

/** The short link to send. */
export const shortLink = (ids: readonly string[]): string => `/present/?show=${ids.join(",")}`;

export interface WalkState extends BaseState {
  /** Every demo, in running order. */
  order: string[];
  /** How many of them are in, counted from the first. */
  n: number;
  /** One line about each project, from its own page. */
  lines: Record<string, string>;
  /** Where the site lives, so the link can be copied whole. */
  site: string;
}

const button = (key: string, label: string, name: string, set: Partial<WalkState> | null): string =>
  `<button type="button" class="btn btn--small" data-k="${key}" aria-label="${esc(`${label}: ${name}`)}"${set ? ` data-set="${patch(set)}"` : " disabled"}>${label}</button>`;

function row(s: WalkState, id: string, i: number): string {
  const d = demoFor(id)!;
  const within = i < s.n;
  const without = s.order.filter((x) => x !== id);
  const put = (at: number): string[] => [...without.slice(0, at), id, ...without.slice(at)];
  return (
    `<li data-k="w-${id}"${within ? ' class="on"' : ""}><span class="walk__n">${within ? i + 1 : ""}</span>` +
    `<div class="walk__what"><h2><a href="/projects/${d.slug}/">${esc(d.name)}</a></h2><p>${esc(s.lines[id] ?? "")}</p></div>` +
    `<div class="btns needs-js">` +
    (within
      ? button(`up-${id}`, "Move up", d.name, i ? { order: put(i - 1) } : null) + button(`in-${id}`, "Take out", d.name, s.n > 1 ? { order: put(s.n - 1), n: s.n - 1 } : null)
      : button(`in-${id}`, "Add", d.name, { order: put(s.n), n: s.n + 1 })) +
    `</div></li>`
  );
}

function view(s: WalkState, size: Size): View {
  const ids = s.order.slice(0, s.n);
  const names = ids.map((id) => demoFor(id)!.name);
  const minutes = s.n * EACH;
  const span = s.order.length * EACH;
  // On a phone the numbers would run into each other, so every second one is written.
  const written = size.track / s.order.length < 60 ? 2 * EACH : EACH;
  const ticks: Tick[] = Array.from({ length: span + 1 }, (_, m) => ({ at: m / span, size: m % EACH ? "s" : "l", label: m % written ? undefined : String(m), thin: m % EACH > 0 && size.track < 600 }));
  const link = s.site + shortLink(ids);
  return {
    say: `In ${mark(`${minutes} minutes`)}: ${names.map(esc).join(", then ")}.`,
    work: `${count(s.n, "demo")}, with ${EACH} minutes for each. Pull the red line to change how long you have.`,
    tape: {
      ticks,
      handles: [{ key: "time", at: minutes / span, flag: `${minutes} minutes`, name: "Time you have, in minutes", value: minutes, min: 0, max: span, step: EACH }],
      pins: s.order.map((id, i) => `<div class="pin${i < s.n ? "" : " quiet"}" data-k="pin-${i}" style="--at:${(i * EACH) / span}"><b>${i + 1}</b><span> ${esc(demoFor(id)!.brief)}</span></div>`).join(""),
      lift: 30,
    },
    sheet: `<ol class="walk">${s.order.map((id, i) => row(s, id, i)).join("")}</ol>`,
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
  pull: (s, _handle, value) => ({ n: Math.min(s.order.length, Math.max(1, Math.round(value / EACH))) }),
  steps: [],
  breaks: [],
  questions: [],
};
