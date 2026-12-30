// The one offer a visitor writes, and what can go wrong with it on its way to a customer.
import { OFFERS, PLANS, dateOf, nextCode, type Kind, type Offer } from "./data.ts";
import type { State } from "./demo.ts";
import type { Entry } from "./list.ts";

/** The stops on the map. An offer is on the page once it gets to the report. */
export const [SOURCES, FABRIC, MODEL, REPORT, SHAREPOINT, TALK] = [0, 1, 2, 3, 4, 5];

/** Listed twice, no last day, a price above the plan’s own, or a refresh that never ran. */
export type Fault = "" | "twice" | "noend" | "dear" | "late";
/** Left out: it never reaches the model. */
export const held = (s: State): boolean => s.fault === "noend" || s.fault === "dear";
/** How many days behind the list is when its refresh is missed. */
export const LATE = 3;
const [FIFTH, MONTHS] = [0.2, 24];

/** The same saving, a fifth of the price, whichever way it is written. */
export function amountOf(kind: Kind, price: number, months = MONTHS): number {
  const off = price * FIFTH;
  return kind === "Dollars off" ? off : kind === "Percent off" ? 100 * FIFTH : kind === "Credit" ? off * months : price - off;
}
/** The offer the visitor wrote. It starts today and runs for two weeks, unless it is the one that ended while nobody refreshed the page. */
export function mine(s: State): Offer {
  const { price } = PLANS[s.to];
  const kind = s.fault === "dear" ? "Set price" : s.way;
  const [starts, ends] = s.fault === "late" ? [s.day - 14, s.day - 1] : [s.day, s.day + 13];
  return { code: nextCode(s.to), plan: s.to, kind, amount: s.fault === "dear" ? price + 9 : amountOf(kind, price), months: MONTHS, open: "Both", starts, ends };
}
/** The same offer as it stands in the list: one row, or two when somebody lists it twice. The older one ran for half as long. */
export function listed(s: State): Entry[] {
  const offer = mine(s);
  const wrote = dateOf(s.fault === "late" ? s.day - 15 : s.day - 1);
  const now: Entry = { ...offer, ends: s.fault === "noend" ? null : offer.ends, modified: `${wrote} 16:30` };
  if (s.fault !== "twice") return [now];
  return [{ ...now, months: MONTHS / 2, amount: amountOf(offer.kind, PLANS[s.to].price, MONTHS / 2), modified: `${wrote} 16:10` }, now];
}

/** Whether the visitor’s offer has reached the page. */
export const arrived = (s: State): boolean => s.stop >= REPORT && !held(s);
/** Every offer the page holds. */
export const offersOn = (s: State): Offer[] => (arrived(s) ? [...OFFERS, mine(s)] : OFFERS);
/** The day the list was last loaded. Every day, unless a refresh was missed. */
export const loadedOn = (s: State): number => (arrived(s) && s.fault === "late" ? s.day - LATE : s.day);
/** When in the morning the list loads. */
export const [LOAD_TIME, LOAD_WORDS] = ["06:05", "6:05 am"];
