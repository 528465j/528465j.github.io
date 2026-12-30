// Made-up offers for one quarter. The product families are ones anyone can see for sale on telstra.com.au.
// Every plan, class, price, code and date is made up, so nothing here is a Telstra offer or a Telstra price.

/** Day 1 is 1 July 2026, and day 92 is 30 September. An offer can start before the quarter or end after it. */
export const DAYS = 92;
const FIRST = Date.UTC(2026, 6, 1);
export const dayOf = (date: string): number => (Date.parse(date) - FIRST) / 864e5 + 1;
/** 2026-08-24 for day 55, as a database writes it. */
export const dateOf = (day: number): string => new Date(FIRST + (day - 1) * 864e5).toISOString().slice(0, 10);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parts = (day: number): [number, string] => [+dateOf(day).slice(8), MONTHS[+dateOf(day).slice(5, 7) - 1]];
/** “24 August”, or “24 Aug” where there is less room. */
export const longDate = (day: number): string => parts(day).join(" ");
export const shortDate = (day: number): string => `${parts(day)[0]} ${parts(day)[1].slice(0, 3)}`;

/** The two kinds of customer an offer can be for, or both. */
export type Open = "Consumer" | "Business" | "Both";
/** The four ways an offer is written. */
export const KINDS = ["Dollars off", "Percent off", "Credit", "Set price"] as const;
export type Kind = (typeof KINDS)[number];

export interface Offer {
  code: string;
  /** Its place in PLANS. */
  plan: number;
  kind: Kind;
  /** Dollars off a month, a percentage, the whole credit, or the price to pay. */
  amount: number;
  /** How long a customer gets it for. */
  months: number;
  open: Open;
  /** Its first and last day. */
  starts: number;
  ends: number;
}

type Row = [plan: number, kind: 0 | 1 | 2 | 3, amount: number, months: number, open: Open, starts: string, ends: string];
/** Each product in name order: the letters its codes start with, its plans or classes with their price a month, and its offers. */
const RANGE: [string, string, [string, number][], Row[]][] = [
  ["5G internet", "5GI", [["5G Standard", 80], ["5G Plus", 100]], [
    [0, 0, 10, 12, "Both", "07-01", "09-13"],
    [1, 1, 25, 6, "Consumer", "08-01", "08-31"],
    [1, 2, 180, 12, "Business", "08-01", "09-30"],
    [0, 3, 65, 6, "Consumer", "07-01", "08-16"],
    [1, 0, 20, 12, "Both", "09-01", "10-31"],
    [0, 1, 20, 6, "Business", "08-17", "08-31"],
  ]],
  ["Data plans", "DAT", [["Data Small", 15], ["Data Medium", 30], ["Data Large", 60]], [
    [0, 0, 5, 12, "Both", "07-01", "09-30"],
    [1, 1, 20, 12, "Business", "08-01", "09-13"],
    [2, 2, 240, 24, "Business", "08-17", "09-30"],
    [2, 3, 45, 6, "Consumer", "08-01", "08-31"],
    [1, 0, 10, 6, "Consumer", "07-01", "07-31"],
    [2, 1, 25, 12, "Both", "09-01", "10-31"],
  ]],
  ["Mobile plans", "MOB", [["Mobile Small", 50], ["Mobile Medium", 70], ["Mobile Large", 90]], [
    [0, 0, 10, 12, "Both", "07-01", "09-30"],
    [0, 3, 39, 6, "Business", "08-03", "08-28"],
    [1, 1, 20, 12, "Business", "08-01", "09-13"],
    [1, 2, 240, 24, "Both", "07-01", "08-31"],
    [2, 1, 30, 6, "Business", "08-17", "09-27"],
    [0, 1, 20, 6, "Consumer", "07-01", "07-31"],
    [2, 0, 25, 12, "Consumer", "08-01", "09-06"],
    [1, 3, 55, 12, "Consumer", "08-17", "09-13"],
    [2, 2, 360, 24, "Business", "09-01", "09-30"],
    [2, 0, 15, 12, "Business", "07-01", "07-31"],
  ]],
  ["nbn plans", "NBN", [["nbn 50", 90], ["nbn 100", 110], ["nbn 250", 130]], [
    [0, 0, 15, 6, "Consumer", "07-01", "08-31"],
    [1, 1, 20, 6, "Both", "08-01", "09-30"],
    [1, 3, 85, 12, "Consumer", "08-17", "09-13"],
    [2, 2, 240, 12, "Consumer", "08-01", "08-31"],
    [2, 0, 30, 6, "Business", "07-01", "09-30"],
    [0, 1, 10, 12, "Business", "07-01", "08-09"],
    [2, 0, 25, 12, "Both", "09-01", "10-31"],
  ]],
  ["Phones", "PHN", [["Phone Class A", 30], ["Phone Class B", 45], ["Phone Class C", 60]], [
    [0, 2, 120, 24, "Both", "07-01", "08-31"],
    [1, 0, 20, 24, "Consumer", "08-01", "09-13"],
    [2, 2, 360, 24, "Both", "08-17", "09-30"],
    [2, 1, 30, 12, "Business", "08-01", "08-31"],
    [1, 1, 20, 12, "Business", "07-01", "08-09"],
    [0, 3, 20, 24, "Consumer", "08-17", "09-13"],
    [2, 0, 25, 24, "Both", "09-14", "10-31"],
  ]],
  ["Satellite plans", "SAT", [["Satellite Standard", 120], ["Satellite Plus", 150]], [
    [0, 0, 30, 6, "Consumer", "07-01", "09-13"],
    [1, 1, 20, 12, "Consumer", "08-01", "08-31"],
    [0, 2, 240, 12, "Business", "07-01", "08-16"],
    [1, 0, 25, 12, "Business", "09-01", "10-31"],
  ]],
  ["Smartwatches", "WCH", [["Watch Class A", 15], ["Watch Class B", 25]], [
    [0, 0, 5, 12, "Both", "07-01", "09-30"],
    [1, 1, 20, 24, "Both", "08-01", "08-31"],
    [1, 2, 240, 24, "Consumer", "08-17", "09-13"],
    [0, 3, 9, 12, "Consumer", "07-01", "07-31"],
    [1, 0, 10, 12, "Business", "09-01", "09-30"],
  ]],
  ["Tablets", "TAB", [["Tablet Class A", 20], ["Tablet Class B", 35]], [
    [0, 0, 5, 24, "Both", "07-01", "08-31"],
    [1, 1, 20, 12, "Business", "08-01", "09-30"],
    [1, 2, 240, 24, "Consumer", "08-17", "09-13"],
    [0, 3, 12, 12, "Business", "07-01", "08-09"],
    [1, 0, 10, 24, "Both", "09-14", "10-31"],
  ]],
];

export const PRODUCTS = RANGE.map(([name]) => name);
/** The same name inside a sentence. nbn and 5G keep the letters they are known by. */
export const plain = (product: number): string => PRODUCTS[product].replace(/^[A-Z](?=[a-z])/, (first) => first.toLowerCase());

export interface Plan {
  name: string;
  product: number;
  /** Dollars a month without an offer. */
  price: number;
}
export const PLANS: Plan[] = RANGE.flatMap(([, , plans], product) => plans.map(([name, price]) => ({ name, product, price })));
export const plansOf = (product: number): number[] => [...PLANS.keys()].filter((i) => PLANS[i].product === product);

export const OFFERS: Offer[] = RANGE.flatMap(([, letters, , offers], product) =>
  offers.map(([plan, kind, amount, months, open, starts, ends], i) => ({
    code: `${letters}-${101 + i}`,
    plan: plansOf(product)[plan],
    kind: KINDS[kind],
    amount,
    months,
    open,
    starts: dayOf(`2026-${starts}`),
    ends: dayOf(`2026-${ends}`),
  })),
);
/** The code a new offer on a plan would get. */
export const nextCode = (plan: number): string => `${RANGE[PLANS[plan].product][1]}-201`;

/** The offer as a consultant would read it out. It never runs past 34 characters, so it fits its column. */
export function describe({ kind, amount, months }: Pick<Offer, "kind" | "amount" | "months">): string {
  switch (kind) {
    case "Dollars off":
      return `$${amount} off each month for ${months} months`;
    case "Percent off":
      return `${amount}% off for ${months} months`;
    case "Credit":
      return `$${amount} credit over ${months} months`;
    case "Set price":
      return `$${amount} a month for ${months} months`;
  }
}
