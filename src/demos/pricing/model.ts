// The rules behind the page, in one place. The report, the model, the code and the questions all read from here.
import { OFFERS, PLANS, describe, type Offer, type Open } from "./data.ts";

export type Status = "Active" | "Upcoming" | "Ended";
/** The choices in the first slicer, as the masked picture names them. −1 is all of them. */
export const CHOICES = ["Consumer", "Business", "Both"] as const;

/** Whatever way an offer is written, this is what it takes off a month. */
export function monthly({ kind, amount, months }: Pick<Offer, "kind" | "amount" | "months">, price: number): number {
  switch (kind) {
    case "Dollars off":
      return amount;
    case "Percent off":
      return (price * amount) / 100;
    case "Credit":
      return amount / months;
    case "Set price":
      return price - amount;
  }
}

/** An offer counts on its first day, its last day and every day between. */
export const statusOn = (o: Pick<Offer, "starts" | "ends">, day: number): Status => (day < o.starts ? "Upcoming" : day > o.ends ? "Ended" : "Active");
/** Days still to go after today. Nought on the last day, and nothing for an offer that isn’t running. */
export const daysLeft = (o: Pick<Offer, "starts" | "ends">, day: number): number | null => (statusOn(o, day) === "Active" ? o.ends - day : null);

/** The offers that one choice in the first slicer finds. An offer open to both belongs to consumers and to businesses. */
export const finds = (who: number, bridge = true): Open[] => (who < 0 ? ["Consumer", "Business", "Both"] : bridge && who < 2 ? [CHOICES[who], "Both"] : [CHOICES[who]]);

/** One row of the report, with every column worked out. */
export interface Reading extends Offer {
  what: string;
  status: Status;
  /** Dollars a month before and after the offer, what it saves a month, and what it saves in all. */
  before: number;
  after: number;
  saves: number;
  total: number;
  days: number | null;
}
/** What the page says about one offer on one day. Status is as fresh as the last load, and the days are counted as the page opens. */
export function read(o: Offer, day: number, loaded = day): Reading {
  const before = PLANS[o.plan].price;
  const saves = monthly(o, before);
  return { ...o, what: describe(o), status: statusOn(o, loaded), before, after: before - saves, saves, total: saves * o.months, days: daysLeft(o, day) };
}

/** The ten columns of the page, by a short name for each. */
export type Field = "status" | "code" | "plan" | "what" | "before" | "after" | "saves" | "total" | "ends" | "days";
const valueIn = (r: Reading, by: Field): string | number => (by === "plan" ? PLANS[r.plan].name : by === "days" ? (r.days ?? -1) : r[by]);
/** Text sorts by its letters, as Power BI sorts it. Two offers that tie stay in the order of their codes. */
export function sorted(rows: Reading[], by: Field, down: boolean): Reading[] {
  const turn = down ? -1 : 1;
  const compare = (a: Reading, b: Reading): number => {
    const [x, y] = [valueIn(a, by), valueIn(b, by)];
    return typeof x === "number" ? x - (y as number) : x < (y as string) ? -1 : x > (y as string) ? 1 : 0;
  };
  return [...rows].sort((a, b) => turn * compare(a, b) || (a.code < b.code ? -1 : 1));
}

export interface Filter {
  /** A place in CHOICES, or −1 for all. */
  who: number;
  product: number;
  plan: number;
  status: "" | Status;
}
/** The offers four slicers leave in. A plan from another product counts as no plan at all. */
export function filtered({ who, product, plan, status }: Filter, day: number, more: { loaded?: number; bridge?: boolean; list?: Offer[] } = {}): Reading[] {
  const open = finds(who, more.bridge);
  const one = plan >= 0 && (product < 0 || PLANS[plan].product === product);
  return (more.list ?? OFFERS)
    .filter((o) => open.includes(o.open) && (product < 0 || PLANS[o.plan].product === product) && (!one || o.plan === plan))
    .map((o) => read(o, day, more.loaded))
    .filter((r) => !status || r.status === status);
}
