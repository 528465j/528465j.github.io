// A made-up cinema's takings for two years, and the rule that splits a change between two weeks into reasons that
// add up to it exactly. Pure functions, no page code.
import { bell, random } from "../lib/random.ts";

/** Weeks start on a Monday. The tape covers 52 of them, and the 52 before are there to compare with. */
export const WEEKS = 52;
const FIRST = Date.UTC(2024, 6, 1);
const DAY = 864e5;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const when = (week: number, day = 0): Date => new Date(FIRST + DAY * (7 * (week + WEEKS) + day));
/** 6 April */
export const date = (week: number, day = 0): string => `${when(week, day).getUTCDate()} ${MONTHS[when(week, day).getUTCMonth()]}`;
/** 2026-04-06 */
export const iso = (week: number, day = 0): string => when(week, day).toISOString().slice(0, 10);
/** The month a week ends in. */
export const month = (week: number): string => MONTHS[when(week, 6).getUTCMonth()];
export const year = (week: number): number => when(week).getUTCFullYear();

export const TICKETS = ["Adult", "Child", "Concession"] as const;
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
/** The first week of the dearer adult ticket, 2 March 2026. */
export const RISE = 35;
export const price = (week: number, ticket: number): number => (ticket === 0 ? (week >= RISE ? 20 : 18) : ticket === 1 ? 12 : 14);
/** School holidays bring more people, and more of them are children. */
const HOLIDAYS = new Set([1, 2, 13, 14, 25, 26, 27, 28, 29, 40, 41]);

export interface Day {
  week: number;
  day: number;
  /** Tickets sold, by type. */
  sold: number[];
  /** What the snack counter took, in dollars. */
  snacks: number;
}

function make(seed: number): Day[] {
  const r = random(seed);
  const near = (middle: number, spread: number): number => middle + spread * bell(r);
  const list: Day[] = [];
  for (let week = -WEEKS; week < WEEKS; week++) {
    const of = ((week % WEEKS) + WEEKS) % WEEKS;
    const holiday = HOLIDAYS.has(of);
    const drift = week < 0 ? 1 : week < 26 ? 0.97 : 0.89;
    const people = near(1420, 75) * drift * (holiday ? near(1.62, 0.07) : 1);
    const child = holiday ? near(0.44, 0.02) : near(0.2, 0.015);
    const concession = holiday ? near(0.13, 0.01) : near(0.19, 0.012);
    const each = near(week < 0 ? 5.4 : 5.7, 0.2) + (holiday ? 1.1 : 0);
    [0.07, 0.1, 0.09, 0.1, 0.17, 0.26, 0.21].forEach((share, day) => {
      const visitors = people * near(share, share * 0.06);
      const sold = [1 - child - concession, child, concession].map((s) => Math.round(visitors * near(s, s * 0.05)));
      list.push({ week, day, sold, snacks: Math.round(sold.reduce((a, b) => a + b, 0) * near(each, 0.25)) });
    });
  }
  return list;
}
export const DATA = make(7);

export interface Week {
  /** How many of its seven days have figures. */
  days: number;
  sold: number[];
  price: number[];
  snacks: number;
  visitors: number;
  takings: number;
}
export const SATURDAY = 5;
/** Adds up one week. A day can be missing. */
export function total(week: number, lost = -1): Week {
  // Seven rows to a week, in order.
  const first = 7 * (week + WEEKS);
  const days = DATA.slice(first, first + 7).filter((d) => d.day !== lost);
  const sold = TICKETS.map((_, t) => days.reduce((n, d) => n + d.sold[t], 0));
  const prices = TICKETS.map((_, t) => price(week, t));
  const snacks = days.reduce((n, d) => n + d.snacks, 0);
  return { days: days.length, sold, price: prices, snacks, visitors: sold.reduce((a, b) => a + b, 0), takings: sold.reduce((n, x, t) => n + x * prices[t], 0) + snacks };
}

export interface Reasons {
  /** More people or fewer, each worth what a visitor was worth before. */
  visitors: number;
  /** Who they were: a different share of adults, children and concessions. */
  tickets: number;
  prices: number;
  /** What each of them spent at the counter. */
  snacks: number;
}
/** The rule: every dollar of the change has one reason. Count the visitors first, or the prices. */
export function reasons(now: Week, was: Week, pricesFirst: 0 | 1 = 0): Reasons {
  const grew = now.visitors / was.visitors;
  const worth = pricesFirst ? now.price : was.price;
  const repriced = pricesFirst ? was.sold : now.sold;
  const sum = (f: (t: number) => number): number => TICKETS.reduce((n, _, t) => n + f(t), 0);
  return {
    visitors: (grew - 1) * (sum((t) => was.sold[t] * worth[t]) + was.snacks),
    tickets: sum((t) => (now.sold[t] - grew * was.sold[t]) * worth[t]),
    prices: sum((t) => repriced[t] * (now.price[t] - was.price[t])),
    snacks: now.snacks - grew * was.snacks,
  };
}

/** Rounds to whole dollars that still add up. No amount moves by a dollar or more. */
export function whole(amounts: number[]): number[] {
  const down = amounts.map((x) => Math.floor(x));
  const short = Math.round(amounts.reduce((a, b) => a + b, 0)) - down.reduce((a, b) => a + b, 0);
  const up = new Set(amounts.map((x, i) => [x - down[i], i]).sort((a, b) => b[0] - a[0]).slice(0, short).map(([, i]) => i));
  return down.map((x, i) => x + (up.has(i) ? 1 : 0));
}
