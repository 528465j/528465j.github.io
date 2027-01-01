// Plays the run: one beat after another, and on to the next stage when the whole run was asked for.
// Nothing moves until someone presses something. With motion turned off, each stage opens finished.
import { moves } from "../lib/fly.ts";
import type { Mounted } from "../lib/frame.ts";
import type { State } from "./demo.ts";
import { SCENES, everyone, last, now } from "./run.ts";

export function play(stage: HTMLElement, live: Mounted<State>): void {
  let timer = 0;
  let seen = "";
  let waiting = false;

  /** Opens a stage and carries on from it. Only a press may bring the picture into view: a run that goes on by itself leaves the page still. */
  const open = (n: number, pressed = false): void => {
    live.toStep(n, !pressed);
    live.change({ auto: true }, false);
  };

  function next(): void {
    const s = live.get();
    const at = [s.part, s.step, s.scene, s.beat, s.auto, s.held, everyone(s)].join();
    if (at === seen) return;
    seen = at;
    clearTimeout(timer);
    if (s.beat === 0) stage.classList.add("is-live");
    if (s.held || s.part !== "run") return;
    const { beats } = SCENES[s.scene - 1];
    const beat = now(s);
    // The last approval sets a waiting run going. On a phone that button is under the picture, so the picture comes back into view.
    if (waiting && everyone(s)) live.show();
    waiting = s.auto && s.scene === 3 && !everyone(s);
    if (beat < last(s.scene)) timer = window.setTimeout(() => live.change({ beat: beat + 1 }, false), beats[beat]);
    else if (s.auto && (s.scene !== 3 || everyone(s))) {
      // A stage that opened finished still needs time to be read
      const rest = moves() ? beats[beat] : beats.reduce((a, b) => a + b, 0);
      timer = window.setTimeout(() => (s.scene < SCENES.length ? open(s.scene + 1) : live.change({ auto: false }, false)), rest);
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
      if (how === "start") open(1, true);
      else if (how === "next") open(live.get().scene + 1, true);
      else live.change({ held: how === "hold" }, false);
    },
    true,
  );
  // The briefing above has its own way in. Without a script it is a plain link.
  for (const way of document.querySelectorAll("[data-watch]"))
    way.addEventListener("click", (e) => {
      e.preventDefault();
      open(1, true);
    });
  next();
}
