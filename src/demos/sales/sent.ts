// The one sale a visitor makes, and the guards that can stop it.
import type { State } from "./demo.ts";
import type { Sale } from "./model.ts";

/** The stops on the map. A sale counts in the report once it gets that far. */
export const [SOURCES, FABRIC, MODEL, REPORT, SHAREPOINT, HUDDLE] = [0, 1, 2, 3, 4, 5];

/** The same order loaded twice, an order that was cancelled, or something that isn’t a core product. */
export type Fault = "" | "twice" | "cancelled" | "other";
/** Left out: it never reaches the model. A second copy is dropped, so that order still counts, once. */
export const held = (s: State): boolean => s.fault === "cancelled" || s.fault === "other";
/** The sale, as the visitor set it. */
export const saleOf = (s: State): Sale => ({ store: s.store, product: s.to, units: s.units });
/** The sale, once the report has it. */
export const arrived = (s: State): Sale | undefined => (s.stop >= REPORT && !held(s) ? saleOf(s) : undefined);
