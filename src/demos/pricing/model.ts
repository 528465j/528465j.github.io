// A made-up gym's price list, and the rule that picks a plan and an offer. Pure functions, no page code.

export interface Plan {
  name: string;
  /** Dollars a month. */
  monthly: number;
  has: Want[];
}
/** What a customer can ask for. No plan has childcare, on purpose. */
export const WANTS = ["the gym off-peak", "the gym at any time", "classes", "the pool", "childcare"] as const;
export type Want = 0 | 1 | 2 | 3 | 4;
export const PLANS: Plan[] = [
  { name: "Off-peak", monthly: 44, has: [0] },
  { name: "Standard", monthly: 62, has: [0, 1] },
  { name: "Plus", monthly: 79, has: [0, 1, 2] },
  { name: "All clubs", monthly: 95, has: [0, 1, 2, 3] },
];
export const JOINING = 60;
/** The longest stay on the tape, in months. */
export const LONGEST = 24;

export interface Offer {
  name: string;
  /** A shorter name, for narrow places. */
  brief: string;
  /** Dollars off the joining fee. */
  feeOff: number;
  /** Percent and dollars off each month. */
  percentOff: number;
  dollarsOff: number;
  /** How many months the discount runs. Null means for as long as they stay. */
  monthsOn: number | null;
  /** Months paid up front, and the months that covers. */
  prepaid: number;
  covers: number;
  /** The last day of the offer, counted from 1 October 2026. */
  ends: number;
}
const NOTHING = { feeOff: 0, percentOff: 0, dollarsOff: 0, monthsOn: 0, prepaid: 0, covers: 0 };
export const OFFERS: Offer[] = [
  { ...NOTHING, name: "No joining fee", brief: "No fee", feeOff: JOINING, ends: 31 },
  { ...NOTHING, name: "Half price for 3 months", brief: "Half price", percentOff: 50, monthsOn: 3, ends: 92 },
  { ...NOTHING, name: "$10 off a month for a year", brief: "$10 off", dollarsOff: 10, monthsOn: 12, ends: 61 },
  { ...NOTHING, name: "Pay for 10 months, get 12", brief: "Pay for 10", prepaid: 10, covers: 12, ends: 18 },
  { ...NOTHING, name: "$8 off every month", brief: "$8 off", dollarsOff: 8, monthsOn: null, ends: 92 },
];

const day = (n: number): Date => new Date(Date.UTC(2026, 9, n));
/** 18 becomes 18 October */
export const date = (n: number): string => day(n).toLocaleDateString("en-AU", { day: "numeric", month: "long", timeZone: "UTC" });
/** 18 becomes 2026-10-18 */
export const iso = (n: number): string => day(n).toISOString().slice(0, 10);

/** The cheapest plan that has what they want. */
export const planFor = (want: Want): Plan | undefined => PLANS.filter((p) => p.has.includes(want)).sort((a, b) => a.monthly - b.monthly)[0];

/** What an offer saves over the whole stay. Below nought means it costs more, such as paying for ten months and leaving after six. */
export function saving(o: Offer, plan: Plan, stay: number): number {
  const months = Math.min(stay, o.monthsOn ?? stay);
  return o.feeOff + months * ((plan.monthly * o.percentOff) / 100 + o.dollarsOff) + plan.monthly * (Math.min(stay, o.covers) - o.prepaid);
}

/** The same saving, one piece for each month it lands in. */
export function pieces(o: Offer, plan: Plan, stay: number): number[] {
  if (o.feeOff) return [o.feeOff];
  if (o.prepaid) return Array.from({ length: Math.max(0, Math.min(stay, o.covers) - o.prepaid) }, () => plan.monthly);
  return Array.from({ length: Math.min(stay, o.monthsOn ?? stay) }, () => (plan.monthly * o.percentOff) / 100 + o.dollarsOff);
}

/** What an offer takes off a month while it runs. A planted bug ranks by this instead of the total. */
const eachMonth = (o: Offer, plan: Plan): number => (plan.monthly * o.percentOff) / 100 + o.dollarsOff + (o.covers ? (plan.monthly * (o.covers - o.prepaid)) / o.covers : 0);

export interface Deal {
  plan: Plan | undefined;
  /** What each offer saves, in the order of the list. Null once it has ended. */
  saves: (number | null)[];
  /** The offer that saves the most, or -1 with none running. */
  best: number;
}

/** The rule: the cheapest plan that fits, then the running offer that saves the most over the stay. */
export function deal(want: Want, stay: number, today: number, byMonth = false): Deal {
  const plan = planFor(want);
  if (!plan) return { plan, saves: OFFERS.map(() => null), best: -1 };
  const saves = OFFERS.map((o) => (o.ends < today ? null : saving(o, plan, stay)));
  const rank = byMonth ? saves.map((s, i) => (s === null ? null : eachMonth(OFFERS[i], plan))) : saves;
  const best = rank.reduce<number>((top, x, i) => (x !== null && (top < 0 || x > rank[top]!) ? i : top), -1);
  return { plan, saves, best };
}

/** Months in a row with the same best offer: [offer, first month, last month]. */
export function stretches(want: Want, today: number): [number, number, number][] {
  const list: [number, number, number][] = [];
  for (let m = 1; m <= LONGEST; m++) {
    const { best } = deal(want, m, today);
    const last = list.at(-1);
    if (last && last[0] === best) last[2] = m;
    else list.push([best, m, m]);
  }
  return list;
}
