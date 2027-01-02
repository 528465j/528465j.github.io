// Plays a run: one beat after another, and on to the next stage when the whole run was asked for.
// Nothing moves until someone presses something. With motion turned off, each stage opens finished.
import { moves } from "./fly.ts";
import type { Mounted } from "./frame.ts";
import type { Running } from "./run.ts";
import type { BaseState } from "./types.ts";

export interface Script<S> {
  /** How long each beat of each stage is held, in milliseconds. The last beat of a stage is the pause before the next. */
  beats: number[][];
  /** The run can't go on from here without the visitor. */
  waits?: (s: S) => boolean;
  /** What a run from the start puts back as it was. */
  fresh?: Partial<S>;
}

export function play<S extends BaseState & Running>(stage: HTMLElement, live: Mounted<S>, { beats, waits = () => false, fresh = {} }: Script<S>): void {
  let timer = 0;
  let seen = "";
  let waiting = false;
  const change = (set: Partial<Running>, more: Partial<S> = {}): void => live.change({ ...more, ...set } as Partial<S>, false);

  /** Opens a stage and carries on from it. Only a press may bring the picture into view: a run that goes on by itself leaves the page still. */
  const open = (n: number, pressed = false, more?: Partial<S>): void => {
    live.toStep(n, !pressed);
    change({ auto: true }, more);
  };
  const begin = (): void => open(1, true, fresh);

  function next(): void {
    const s = live.get();
    const stuck = waits(s);
    const at = [s.part, s.step, s.scene, s.beat, s.auto, s.held, stuck].join();
    if (at === seen) return;
    seen = at;
    clearTimeout(timer);
    const holds = beats[s.scene - 1];
    const last = holds.length - 1;
    const beat = Math.min(s.beat, last);
    if (beat < last) stage.classList.add("is-live");
    if (s.held || s.part !== "run") return;
    // The visitor's own press sets a waiting run going. On a phone that button is under the picture, so the picture comes back into view.
    if (waiting && !stuck) live.show();
    waiting = s.auto && stuck;
    if (beat < last) timer = window.setTimeout(() => change({ beat: beat + 1 }), holds[beat]);
    else if (s.auto && !stuck) {
      // A stage that opened finished still needs time to be read
      const rest = moves() ? holds[beat] : holds.reduce((a, b) => a + b, 0);
      timer = window.setTimeout(() => (s.scene < beats.length ? open(s.scene + 1) : change({ auto: false })), rest);
    }
  }

  stage.addEventListener("demo:draw", next);
  // On the way down, and no further: a button can turn into the next one while its own press is still on the way up
  stage.addEventListener(
    "click",
    (e) => {
      const how = (e.target as Element).closest<HTMLElement>("[data-play]")?.dataset.play;
      if (!how) return;
      e.stopPropagation();
      if (how === "start") begin();
      else if (how === "next") open(live.get().scene + 1, true);
      else change({ held: how === "hold" });
    },
    true,
  );
  // What a visitor changed can play the picture again. On a small screen the button is under it, so the picture comes back into view.
  const again = (e: Event): void => {
    const s = live.get();
    if ((e.target as Element).closest("[data-set], select[data-bind]") && s.part === "run" && !s.auto && s.beat < beats[s.scene - 1].length - 1) live.show();
  };
  stage.addEventListener("click", again);
  stage.addEventListener("input", again);
  // The briefing above has its own way in. Without a script it is a plain link.
  for (const way of document.querySelectorAll("[data-watch]"))
    way.addEventListener("click", (e) => {
      e.preventDefault();
      begin();
    });
  next();
}
