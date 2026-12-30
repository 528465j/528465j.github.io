import type { Mounted } from "../lib/frame.ts";
import { wirePlay } from "./day.ts";
import type { State } from "./demo.ts";
import { wireRun } from "./run.ts";
import { clock } from "./why.ts";

export { demo } from "./demo.ts";
export { checks } from "./checks.ts";
export const wire = (live: Mounted<State>): void => {
  wirePlay(live);
  wireRun(live);
  clock((set) => live.change(set, false));
};
