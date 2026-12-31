// The tape: one switch for the state or territory, in place of the seven the 2024 page had. It can also run through all eight.
import type { Mounted } from "../lib/frame.ts";
import type { Tape } from "../lib/tape.ts";
import { PLACES } from "./data.ts";
import type { State } from "./demo.ts";

const END = PLACES.length - 1;
export const placeTape = (s: State): Tape => ({
  wordy: true,
  // The last name stands left of its mark, so on a phone the one before it has no room
  ticks: PLACES.map(({ short }, i) => ({ at: i / END, size: "l", label: short, thin: i === END - 1 ? "label" : false })),
  handles: [{ key: "place", at: s.place / END, flag: PLACES[s.place].name, name: "State or territory, for every page", value: s.place, min: 0, max: END }],
});

/** Moves through every place once, until it is back where it began or the visitor takes over. */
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
    const home = live.get().place;
    let place = home;
    live.change({ play: true, cut: 100 });
    timer = setInterval(() => {
      const now = live.get();
      if (!now.play || now.place !== place) return stop();
      place = (place + 1) % PLACES.length;
      live.change({ place }, false);
      if (place === home) stop();
    }, 1100) as unknown as number;
  });
}
