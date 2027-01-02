import type { Mounted } from "../lib/frame.ts";
import { play } from "../lib/player.ts";
import { FRESH, type State } from "./demo.ts";
import { SCENES } from "./run.ts";
import { turning } from "./space.ts";

export function wire(live: Mounted<State>): void {
  const stage = document.querySelector<HTMLElement>("[data-demo]")!;
  turning(stage);
  play(stage, live, { beats: SCENES.map((x) => x.beats), fresh: FRESH });
}
