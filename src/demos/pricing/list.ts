// The offer list as people keep it: one row per offer, with a few that shouldn’t reach a customer.
import { OFFERS, PLANS, dayOf, type Offer } from "./data.ts";

export interface Entry extends Omit<Offer, "ends"> {
  /** Nothing, where nobody has filled in the last day. */
  ends: number | null;
  modified: string;
}
/** The whole quarter was written down in the last week of June. */
const [EARLIER, WRITTEN] = ["2026-06-22 10:00", "2026-06-26 10:00"];
const planned = (name: string): number => PLANS.findIndex((p) => p.name === name);
const again = OFFERS.find((o) => o.code === "MOB-102")!;

/** An older copy of an offer that is still in the list, one with no last day, and one that costs more than the plan does. */
const STRAY: Entry[] = [
  { ...again, amount: 45, modified: EARLIER },
  { code: "NBN-108", plan: planned("nbn 100"), kind: "Dollars off", amount: 20, months: 12, open: "Consumer", starts: dayOf("2026-08-17"), ends: null, modified: WRITTEN },
  { code: "PHN-108", plan: planned("Phone Class C"), kind: "Set price", amount: 65, months: 12, open: "Business", starts: dayOf("2026-08-17"), ends: dayOf("2026-09-30"), modified: WRITTEN },
];
/** By code, with an older copy before the newer one. */
export const ENTRIES: Entry[] = [...STRAY, ...OFFERS.map((o) => ({ ...o, modified: WRITTEN }))].sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : a.modified < b.modified ? -1 : 1));

/** Why an entry stays off the page, or nothing. `later` is the next row of the list. */
export const reason = (e: Entry, later?: Entry): string =>
  later?.code === e.code ? "An older copy" : e.ends === null ? "No end date" : e.kind === "Set price" && e.amount >= PLANS[e.plan].price ? "Dearer than before" : "";
