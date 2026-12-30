// The tape: one day of June at a time. The real report refreshed every day, so moving the day shows the page as it stood each morning.
import { count } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { Mounted } from "../lib/frame.ts";
import { DAYS, JUNE, weekday } from "./data.ts";
import type { State } from "./demo.ts";

const LAST = DAYS[JUNE];
const at = (day: number): number => (day - 1) / (LAST - 1);

/** Each week starts with a long mark, on the Monday. */
const TICKS: Tick[] = Array.from({ length: LAST }, (_, i) => {
  const day = i + 1;
  if (weekday(JUNE, day) !== 1) return { at: at(day), size: weekday(JUNE, day) === 6 ? "m" : "s" };
  // The last Monday has no room for the month beside it
  return at(day) > 0.9 ? { at: at(day), size: "l", label: String(day), thin: "label" } : { at: at(day), size: "l", label: `${day} June`, brief: String(day) };
});

export function dayTape(s: State): Tape {
  const left = LAST - s.day;
  const flag = `Data up to ${s.day} June, ${left ? `${count(left, "day")} left` : "the last day"}`;
  return { ticks: TICKS, handles: [{ key: "day", at: at(s.day), flag, name: "The last day of sales in the report", value: s.day, min: 1, max: LAST }] };
}

/** Plays June one morning at a time, until the month ends or the visitor takes over. */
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
    live.change({ play: true, day, cut: 100, q: 2, m: -1 });
    timer = setInterval(() => {
      const now = live.get();
      if (!now.play || now.day !== day || day === LAST) return stop();
      live.change({ day: ++day }, false);
    }, 420) as unknown as number;
  });
}
