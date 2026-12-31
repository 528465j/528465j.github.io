import type { Mounted } from "../lib/frame.ts";
import type { State } from "./demo.ts";
import { wirePlay } from "./tape.ts";

export { demo } from "./demo.ts";
export { checks } from "./checks.ts";
export const wire = (live: Mounted<State>): void => wirePlay(live);
