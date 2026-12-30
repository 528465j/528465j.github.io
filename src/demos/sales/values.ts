// What each measure gives in one filter: a store, one product or all eight, and some months. Null is a DAX blank.
import { PRODUCTS } from "./data.ts";
import type { MeasureName } from "./measures.ts";
import { cohort, pointsOf, readAll, required, sold, starsOf, targetOf, type Sale, type Span } from "./model.ts";

export function valueOf(name: MeasureName, store: number, product: number | undefined, time: Span, sale?: Sale): number | null {
  const products = product === undefined ? [...PRODUCTS.keys()] : [product];
  const add = (stores: number[], one: (s: number, p: number) => number): number => stores.reduce((n, s) => n + products.reduce((m, p) => m + one(s, p), 0), 0);
  const units = (stores: number[]): number => add(stores, (s, p) => sold(s, p, time, sale));
  const target = (stores: number[]): number => add(stores, (s, p) => targetOf(s, p, time.months));
  const rate = units([store]) / time.gone;
  const points = pointsOf(readAll(store, time, sale).filter((r) => products.includes(r.product)));
  switch (name) {
    case "Actual":
      return units([store]);
    case "Target":
      return target([store]);
    case "Target Achievement (%)":
      return units([store]) / target([store]);
    case "Cohort (%)":
      return units(cohort(store)) / target(cohort(store));
    case "Points achieved":
      return points || null;
    case "Star rating":
      return starsOf(points) || null;
    case "Days in period":
      return time.days;
    case "Days gone":
      return time.gone;
    case "Days left":
      return time.left;
    case "Current Run Rate":
      return rate;
    case "Required Run Rate":
      return required(target([store]), units([store]), time.left);
    case "Projection":
      return rate * time.days;
    default:
      return (rate * time.days) / target([store]);
  }
}

export const percent = (x: number, digits = 2): string => `${(100 * x).toFixed(digits)}%`;
/** As the report writes it: shares with two decimals, rates and projections with one, counts whole, and nothing for a blank. */
export function written(name: MeasureName, v: number | null): string {
  if (v === null) return "Blank";
  if (name.endsWith("(%)")) return percent(v);
  return name.endsWith("Rate") || name === "Projection" ? v.toFixed(1) : String(v);
}
