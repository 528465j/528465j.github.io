// The rules behind the report, in one place. The charts, the model, the code and the questions all read from here.
import { DAYS, JUNE, MONTHS, POINTS, PRODUCTS, SOLD, STARS, STORES, TARGETS, YEAR, cohortOf, quarterOf } from "./data.ts";

/** A sale made on the page. It lands on the last day in the data. */
export interface Sale {
  store: number;
  product: number;
  units: number;
}
/** The time one filter covers: its months, how many days they hold, how many have gone and how many are left. */
export interface Span {
  months: number[];
  /** The last day of June with sales in it. */
  day: number;
  days: number;
  gone: number;
  left: number;
}
const add = (list: number[]): number => list.reduce((a, b) => a + b, 0);

/** How far into a month the sales go. Every month but June is over. */
const upTo = (month: number, day: number): number => (month === JUNE ? day : DAYS[month]);
export function span(months: number[], day: number): Span {
  const days = add(months.map((m) => DAYS[m]));
  const gone = add(months.map((m) => upTo(m, day)));
  return { months, day, days, gone, left: days - gone };
}
/** The months a pair of slicers leaves in. Quarter 0 is both, and a month outside the quarter means all of it. */
export function monthsOf(quarter: number, month: number): number[] {
  const all = [...MONTHS.keys()].filter((m) => !quarter || quarterOf(m) === quarter);
  return all.includes(month) ? [month] : all;
}
export const monthsName = (months: readonly number[]): string => (months.length === 1 ? MONTHS[months[0]] : `${MONTHS[months[0]]} to ${MONTHS[months.at(-1)!]}`);
export const periodName = (months: readonly number[]): string => `${monthsName(months)} ${YEAR}`;

export function sold(store: number, product: number, time: Span, sale?: Sale): number {
  const mine = sale && sale.store === store && sale.product === product && time.months.includes(JUNE) ? sale.units : 0;
  return add(time.months.map((m) => SOLD[store][product][m][upTo(m, time.day)])) + mine;
}
export const targetOf = (store: number, product: number, months: readonly number[]): number => add(months.map((m) => TARGETS[store][product][m]));
/** The stores of the same kind, this one included. */
export const cohort = (store: number): number[] => [...STORES.keys()].filter((s) => cohortOf(s) === cohortOf(store));

/** Everything the report shows about one product in one store. */
export interface Reading {
  store: number;
  product: number;
  name: string;
  sold: number;
  target: number;
  /** Sold as a share of the target, here and across the cohort. 1 is all of it. */
  reach: number;
  cohort: number;
  reached: boolean;
  /** Units a day so far, and units a day from here to reach the target. Null once it is reached. */
  rate: number;
  need: number | null;
  /** Where the rate so far ends up, and that as a share of the target. */
  projection: number;
  pace: number;
  /** How the pace compares with the target. Whole numbers decide it, so it can’t be out by a hair. */
  way: "up" | "level" | "down";
}
export function read(store: number, product: number, time: Span, sale?: Sale): Reading {
  const units = sold(store, product, time, sale);
  const target = targetOf(store, product, time.months);
  const others = cohort(store);
  const rate = units / time.gone;
  const ahead = units * time.days - target * time.gone;
  return {
    store,
    product,
    name: PRODUCTS[product],
    sold: units,
    target,
    reach: units / target,
    cohort: add(others.map((s) => sold(s, product, time, sale))) / add(others.map((s) => targetOf(s, product, time.months))),
    reached: units >= target,
    rate,
    need: required(target, units, time.left),
    projection: rate * time.days,
    pace: (rate * time.days) / target,
    way: ahead > 0 ? "up" : ahead < 0 ? "down" : "level",
  };
}
/** The units still needed, shared over the days left. After the last day all of them are due at once, so it never divides by nought. */
export const required = (target: number, units: number, left: number): number | null => (units >= target ? null : (target - units) / Math.max(left, 1));

/** All eight products in one store, in name order. */
export const readAll = (store: number, time: Span, sale?: Sale): Reading[] => PRODUCTS.map((_, product) => read(store, product, time, sale));
/** A product gives its points once it reaches its target. */
export const pointsOf = (list: Reading[]): number => add(list.filter((r) => r.reached).map((r) => POINTS[r.product]));
/** The highest star rating the points reach. */
export const starsOf = (points: number): number => STARS.reduce((best, [n, cut]) => (points >= cut ? n : best), 0);

/** One month of one product: what was sold, against what was asked. */
export interface Month {
  month: number;
  sold: number;
  target: number;
}
export const course = (store: number, product: number, time: Span, sale?: Sale): Month[] =>
  time.months.map((month) => ({ month, sold: sold(store, product, span([month], time.day), sale), target: TARGETS[store][product][month] }));
