// Made-up house sales, each with the day it sold and the day it went on record, and the rule for a price that
// stays the same whenever the report is run again. Pure functions, no page code.
import { bell, random } from "../lib/random.ts";

/** Days are counted from 1 October 2025. The report can be dated from 1 January to today, 30 June 2026. */
export const [FROM, TODAY] = [92, 272];
/** The fewest sales that make a price. */
export const LEAST = 5;
export const WINDOWS = [30, 60, 90] as const;

const ZERO = Date.UTC(2025, 9, 1);
const when = (day: number): Date => new Date(ZERO + 864e5 * day);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 14 March */
export const date = (day: number): string => `${when(day).getUTCDate()} ${MONTHS[when(day).getUTCMonth()]}`;
/** 2026-03-14 */
export const iso = (day: number): string => when(day).toISOString().slice(0, 10);
/** The first day of each month there is, with its name. */
export const STARTS: { day: number; name: string }[] = Array.from({ length: 11 }, (_, i) => ({ day: Math.round((Date.UTC(2025, 9 + i, 1) - ZERO) / 864e5), name: MONTHS[(9 + i) % 12] })).filter((m) => m.day <= TODAY + 1);

export interface Sale {
  id: number;
  sold: number;
  /** The day it went on record, some weeks later. */
  recorded: number;
  price: number;
}

function make(seed: number): Sale[] {
  const r = random(seed);
  const list: Sale[] = [];
  for (let day = 1 + Math.floor(4 * r()); day <= TODAY; day += 2 + Math.floor(6.8 * r() + 0.5)) {
    const price = 1000 * Math.round(612 + 0.3 * day + 21 * bell(r));
    const wait = Math.round(16 + 58 * r() ** 1.35);
    list.push({ id: list.length + 1, sold: day, recorded: day + wait, price });
  }
  return list;
}
export const SALES = make(1705);

export interface Ask {
  /** The date on the report. */
  day: number;
  /** How far back it looks, in days. */
  days: number;
  /** One price typed with a nought too many (1). */
  typo: 0 | 1;
}
/** The sale that gets the extra nought. */
export const SLIP = 25;
const TYPED = SALES.map((s) => (s.id === SLIP ? { ...s, price: 10 * s.price } : s));
export const book = (typo: 0 | 1): Sale[] => (typo ? TYPED : SALES);

/** Every sale in the days before the report's date, on record or not. */
export const sold = ({ day, days, typo }: Ask): Sale[] => book(typo).filter((s) => s.sold > day - days && s.sold <= day);

/** The rule: only the sales that were on record by a given day. By default, the day on the report. */
export const known = (ask: Ask, by = ask.day): Sale[] => sold(ask).filter((s) => s.recorded <= by);

export interface Answer {
  sales: number;
  /** Null when there are too few sales to say. */
  middle: number | null;
  average: number | null;
}
export function answer(list: Sale[]): Answer {
  const prices = list.map((s) => s.price).sort((a, b) => a - b);
  const n = prices.length;
  if (n < LEAST) return { sales: n, middle: null, average: null };
  return { sales: n, middle: (prices[(n - 1) >> 1] + prices[n >> 1]) / 2, average: prices.reduce((a, b) => a + b, 0) / n };
}
export const report = (ask: Ask, by = ask.day): Answer => answer(known(ask, by));

export const DAYS = Array.from({ length: TODAY - FROM + 1 }, (_, i) => FROM + i);
