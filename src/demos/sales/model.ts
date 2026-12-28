// Made-up sales for eight garden centres and eight products, and the run-rate rule. Pure functions, no page code.
import { poisson, random } from "../lib/random.ts";

/** October 2026. The 1st is a Thursday. */
export const DAYS = 31;
export const STORES = ["Arcade", "Bridge", "Corner", "Depot", "Esplanade", "Ferry", "Gateway", "Harbour"] as const;
/** How big each store is beside Bridge. */
const SIZE = [0.8, 1, 0.7, 1.3, 0.9, 1.1, 1.2, 1];

/** Product, Bridge's target for the month, and how well each store tends to sell it against its own target. */
const RANGE: [string, number, number[]][] = [
  ["Herb pots", 260, [1.05, 1.12, 0.98, 1.1, 1.04, 1.15, 0.95, 1.08]],
  ["Fruit trees", 110, [0.8, 0.84, 0.78, 0.88, 1.08, 0.82, 0.85, 1.1]],
  ["Planters", 150, [1.1, 1.05, 0.93, 1, 1.12, 0.9, 1.06, 1.02]],
  ["Hoses", 95, [1.12, 0.72, 1.1, 1.16, 1.09, 1.15, 1.12, 1.18]],
  ["Garden forks", 80, [0.95, 0.97, 1.05, 1.12, 0.9, 1.02, 1.1, 0.94]],
  ["Raised beds", 60, [1.1, 0.93, 0.88, 1.05, 1.15, 0.97, 1, 1.08]],
  ["Compost bins", 50, [0.9, 1.16, 1.05, 0.95, 1, 1.1, 0.92, 1.12]],
  ["Gift cards", 120, [1, 1.2, 1.08, 0.96, 1.1, 1.05, 1.14, 0.98]],
];
export const PRODUCTS = RANGE.map(([name]) => name);

/** How busy each day of the week is, Sunday first. */
const BUSY = [1.65, 0.62, 0.6, 0.66, 0.78, 0.98, 1.95];
export const weekday = (day: number): number => new Date(Date.UTC(2026, 9, day)).getUTCDay();
const TYPICAL = Array.from({ length: DAYS }, (_, i) => BUSY[weekday(i + 1)]).reduce((a, b) => a + b) / DAYS;

/** Each store's target for each product, to the nearest five. */
export const TARGETS: number[][] = SIZE.map((size) => RANGE.map(([, target]) => 5 * Math.round((target * size) / 5)));

/** Units sold: store, product, day. The month has no day 0, so that place stays at nought. */
export const UNITS: number[][][] = build(338);

function build(seed: number): number[][][] {
  const r = random(seed);
  return SIZE.map((_, store) =>
    RANGE.map(([, , pull], product) => {
      const usual = (TARGETS[store][product] * pull[store]) / DAYS;
      return [0, ...Array.from({ length: DAYS }, (_, i) => poisson((usual * BUSY[weekday(i + 1)]) / TYPICAL, r))];
    }),
  );
}

const [BRIDGE, PLANTERS, GIFT_CARDS] = [1, 2, 7];
/** One customer brings back a van load. Used by a "Try to break it" button. */
export const RETURN = { store: BRIDGE, product: PLANTERS, day: 13, units: 25 };
/** A target someone forgot to enter. Used by another. */
export const UNSET = { store: BRIDGE, product: GIFT_CARDS };

export interface Options {
  /** Include the big return. */
  back?: boolean;
  /** Leave one target out. */
  unset?: boolean;
  /** Days counted as still to come beyond the real number. A planted bug uses 1. */
  late?: number;
}

/** Units sold on one day. A return comes off the day it happens. */
export const units = (store: number, product: number, day: number, o: Options = {}): number =>
  UNITS[store][product][day] - (o.back && store === RETURN.store && product === RETURN.product && day === RETURN.day ? RETURN.units : 0);

export interface Pace {
  sold: number;
  /** Null when nobody has set one. */
  target: number | null;
  /** Days still to come. */
  left: number;
  /** Units a day so far. */
  rate: number;
  /** Units a day still needed. Nought once the target is reached, and null when there is no day or no target to work with. */
  need: number | null;
  /** Units at the end of the month if the rate holds. */
  end: number;
  /** The same as a share of target, in per cent. */
  share: number | null;
  behind: boolean;
}

/** The rule: one product in one store, at the end of a day. */
export function pace(store: number, product: number, day: number, o: Options = {}): Pace {
  let sold = 0;
  for (let d = 1; d <= day; d++) sold += units(store, product, d, o);
  const target = o.unset && store === UNSET.store && product === UNSET.product ? null : TARGETS[store][product];
  const left = DAYS - day + (o.late ?? 0);
  const need = target === null ? null : sold >= target ? 0 : left ? (target - sold) / left : null;
  const share = target === null ? null : (100 * sold * DAYS) / (day * target);
  return { sold, target, left, rate: sold / day, need, end: (sold * DAYS) / day, share, behind: share !== null && share < 100 };
}
