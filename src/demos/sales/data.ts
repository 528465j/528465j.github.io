// Made-up sales for eight made-up stores over six months. The products are ones anyone can see for sale on telstra.com.au.
// The report’s own product list is confidential, so it is not used here, and no figure comes from Telstra.
import { random } from "../lib/random.ts";

export const MONTHS = ["January", "February", "March", "April", "May", "June"] as const;
export const YEAR = 2026;
export const DAYS = [31, 28, 31, 30, 31, 30];
/** The month that is still running. The tape moves through its days. */
export const JUNE = 5;
/** The quarter each month falls in: 1 for January to March, 2 for April to June. */
export const quarterOf = (month: number): number => Math.floor(month / 3) + 1;

export const STORES = ["Arcade", "Bridge", "Corner", "Depot", "Esplanade", "Ferry", "Gateway", "Harbour"] as const;
export const COHORTS = ["City", "Regional"] as const;
/** The stores take turns: Arcade is a city store, Bridge a regional one. */
export const cohortOf = (store: number): number => store % 2;
/** S03 for Corner: the ID each system knows a store by. */
export const storeId = (store: number): string => `S0${store + 1}`;
/** How big each store is beside Corner. */
const SIZE = [1.2, 0.7, 1, 0.6, 1.3, 0.5, 1.1, 0.8];

/** Each product in name order, as the report sorts them: its points, Corner’s target for each month, and how much of its target each store tends to sell. */
const RANGE: [string, number, number[], number[]][] = [
  ["Accessories", 10, [70, 72, 74, 80, 80, 80], [1.11, 1.11, 1.16, 0.9, 1.13, 1.15, 1.1, 1.11]],
  ["Mobile plans", 20, [52, 52, 54, 60, 60, 60], [1.12, 0.92, 0.945, 0.75, 1.14, 1.12, 1.1, 1.12]],
  ["nbn plans", 15, [30, 32, 34, 40, 40, 40], [1.09, 1.12, 1.12, 0.92, 1.1, 1.02, 1.08, 1.16]],
  ["Phones", 15, [56, 54, 50, 50, 50, 50], [1.12, 0.85, 1.28, 1.15, 1.12, 0.95, 1.2, 1.12]],
  ["Pre-Paid plans", 10, [60, 64, 60, 70, 70, 70], [1.11, 0.95, 1.12, 0.97, 1.16, 1.13, 1.02, 1.12]],
  ["Satellite plans", 10, [7, 7, 7, 8, 8, 8], [0.6, 0.7, 0.62, 1.2, 0.7, 0.9, 0.55, 1.12]],
  ["Smartwatches", 10, [26, 26, 28, 30, 30, 30], [0.98, 1.13, 1.2, 1.14, 1.11, 0.8, 1.13, 1.11]],
  ["Tablets", 10, [28, 28, 30, 34, 34, 34], [1.01, 0.9, 1.02, 0.8, 1.13, 0.99, 0.98, 1.12]],
];
export const PRODUCTS = RANGE.map(([name]) => name);
/** A name with a place to break its longest word, for a narrow column. */
export const soft = (name: string): string => name.replace(/^(Acces)(?=sories)|^(Smart)(?=watches)/, "$&\u00ad");
export const POINTS = RANGE.map(([, points]) => points);
/** Star rating and the points it takes. The cut-offs are made up. */
export const STARS: [number, number][] = [[1, 20], [2, 40], [3, 60], [4, 85], [5, 100]];

/** Units to sell: store, product, month. */
export const TARGETS: number[][][] = SIZE.map((size) => RANGE.map(([, , corner]) => corner.map((n) => Math.round(n * size))));

/** Better and worse months. April to June always average 1, so a quarter still lands where it should. */
const WAVES = [
  [0.8, 0.88, 0.96, 0.96, 1.01, 1.03],
  [1.06, 1.02, 0.94, 0.95, 1, 1.05],
  [0.92, 1.08, 0.9, 1, 1.04, 0.96],
  [0.86, 0.9, 0.98, 1.03, 1, 0.97],
  [1.02, 0.9, 1.04, 1.04, 0.95, 1.01],
];
/** How busy each day of the week is, Sunday first. */
const BUSY = [1.4, 0.8, 0.75, 0.8, 0.9, 1, 1.5];
export const weekday = (month: number, day: number): number => new Date(Date.UTC(YEAR, month, day)).getUTCDay();

/** Units sold in a month by the end of each day: store, product, month, day. Day 0 is nought. */
export const SOLD: number[][][][] = build(7);

function build(seed: number): number[][][][] {
  const r = random(seed);
  return STORES.map((_, store) =>
    RANGE.map(([, , , pull], product) =>
      DAYS.map((days, month) => {
        const total = TARGETS[store][product][month] * pull[store] * WAVES[(store + 2 * product + 1) % WAVES.length][month];
        const weights = Array.from({ length: days }, (_, i) => BUSY[weekday(month, i + 1)] * (0.6 + 0.8 * r()));
        const all = weights.reduce((a, b) => a + b);
        let soFar = 0;
        return [0, ...weights.map((w) => Math.round((total * (soFar += w)) / all))];
      }),
    ),
  );
}
