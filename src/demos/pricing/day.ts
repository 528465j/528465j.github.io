// The tape: today’s date. Over it, one line for each offer, from its first day to its last. The marker crosses the ones that are on.
import type { Mounted } from "../lib/frame.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import { DAYS, dayOf, longDate, type Offer } from "./data.ts";
import type { State } from "./demo.ts";
import { filtered, statusOn } from "./model.ts";
import { offersOn } from "./sent.ts";

const at = (day: number): number => (day - 1) / (DAYS - 1);
const [JULY, AUGUST, SEPTEMBER] = ["2026-07-01", "2026-08-01", "2026-09-01"].map(dayOf);
/** A long mark for each month, a middle one for each Monday. 1 July 2026 is a Wednesday. */
const TICKS: Tick[] = Array.from({ length: DAYS }, (_, i): Tick => {
  const day = i + 1;
  const month = day === JULY ? "July" : day === AUGUST ? "August" : day === SEPTEMBER ? "September" : "";
  return month ? { at: at(day), size: "l", label: month } : { at: at(day), size: (day + 1) % 7 ? "s" : "m" };
});

/** Every offer the slicers would leave in on some day. Status is left out, because the date decides it. */
const inPlay = (s: State): Offer[] => filtered({ ...s, status: "" }, s.day, { list: offersOn(s) });
export function tally(s: State): Record<"Active" | "Upcoming" | "Ended", number> {
  const out = { Active: 0, Upcoming: 0, Ended: 0 };
  for (const o of inPlay(s)) out[statusOn(o, s.day)]++;
  return out;
}

/** The lines share as few levels as they can without touching. Two that follow one another can share one. */
function levels(list: Offer[]): Map<string, number> {
  const ends: number[] = [];
  const out = new Map<string, number>();
  for (const o of [...list].sort((a, b) => a.starts - b.starts || a.ends - b.ends)) {
    let level = ends.findIndex((end) => end + 2 < o.starts);
    if (level < 0) level = ends.length;
    ends[level] = o.ends;
    out.set(o.code, level);
  }
  return out;
}
const ROOM = 58;
function runs(s: State): [string, number] {
  const list = inPlay(s);
  const place = levels(list);
  const most = Math.max(...place.values(), 0) + 1;
  const step = Math.min(11, ROOM / most);
  const lines = list.map((o) => {
    // An offer that runs past the quarter runs off the end of the tape
    const [a, b] = [Math.max(0, at(o.starts)), Math.min(1, at(o.ends))];
    return `<i data-k="${o.code}" class="${statusOn(o, s.day).toLowerCase()}${o.code === s.offer ? " picked" : ""}" style="left:${(100 * a).toFixed(2)}%;width:${(100 * (b - a)).toFixed(2)}%;bottom:${((place.get(o.code)! + 0.5) * step).toFixed(1)}px"></i>`;
  });
  return [`<div class="spans" data-k="spans" style="--thick:${Math.min(5, step * 0.55).toFixed(1)}px" aria-hidden="true">${lines.join("")}</div>`, Math.round(most * step + 6)];
}

export function dayTape(s: State): Tape {
  const [pins, lift] = runs(s);
  return { ticks: TICKS, pins, lift, handles: [{ key: "day", at: at(s.day), flag: `Today: ${longDate(s.day)}`, name: "Today’s date", value: s.day, min: 1, max: DAYS }] };
}

/** Plays the quarter a day at a time, until it ends or the visitor takes over. */
export function wirePlay(live: Mounted<State>): void {
  let timer = 0;
  const stop = (): void => {
    clearInterval(timer);
    timer = 0;
    live.change({ play: false }, false);
  };
  document.addEventListener("click", (e) => {
    if (!(e.target as Element).closest("[data-play]")) return;
    if (timer) return stop();
    let day = 1;
    live.change({ play: true, day, cut: 100 });
    timer = setInterval(() => {
      const now = live.get();
      if (!now.play || now.day !== day || day === DAYS) return stop();
      live.change({ day: ++day }, false);
    }, 150) as unknown as number;
  });
}
