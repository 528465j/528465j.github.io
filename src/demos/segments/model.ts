// Made-up customers, K-means, and the rule for when to stop adding groups. Pure functions, no page code.
import { random } from "../lib/random.ts";

export interface Customer {
  id: number;
  /** Worked out from a date of birth, so it has a decimal. */
  age: number;
  /** Dollars a year. */
  income: number;
  /** Dollars a week. The grouping never sees it. */
  spend: number;
  /** Which of the five kinds they were drawn from. Only made-up data can know this. */
  kind: number;
}
type Point = [number, number];

/** Five kinds of customer: how many, then the middle and the spread of each number. Incomes are in thousands. */
const KINDS: { n: number; age: Point; income: Point; spend: Point }[] = [
  { n: 400, age: [25, 4.4], income: [43, 10], spend: [72, 18] },
  { n: 380, age: [32, 5], income: [104, 16], spend: [104, 26] },
  { n: 440, age: [47, 6], income: [68, 12], spend: [188, 40] },
  { n: 340, age: [55, 6], income: [138, 19], spend: [228, 52] },
  { n: 440, age: [71, 6], income: [40, 11], spend: [96, 24] },
];
/** The most groups the tape goes to. */
export const MOST = 10;
/** Stop before the first group that explains less than this share of the differences. */
export const STOP = 0.05;

/** A number from a bell curve. Twelve even draws add up to one. */
function bell(r: () => number): number {
  let z = -6;
  for (let i = 0; i < 12; i++) z += r();
  return z;
}
function mix<T>(list: T[], r: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const within = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
const numbered = (list: Omit<Customer, "id">[]): Customer[] => list.map((x, i) => ({ id: i + 1, ...x }));

function build(seed: number): Customer[] {
  const r = random(seed);
  const list = KINDS.flatMap((k, kind) =>
    Array.from({ length: k.n }, () => ({
      age: Math.round(10 * within(k.age[0] + k.age[1] * bell(r), 18, 92)) / 10,
      income: 100 * Math.round(10 * within(k.income[0] + k.income[1] * bell(r), 18, 230)),
      spend: Math.max(15, Math.round(k.spend[0] + k.spend[1] * bell(r))),
      kind,
    })),
  );
  return numbered(mix(list, r));
}
/** As many customers, spread evenly over the same ages and incomes. There is nothing to find in them. */
function spread(seed: number): Customer[] {
  const r = random(seed);
  return numbered(Array.from({ length: 2000 }, () => ({ age: Math.round(200 + 650 * r()) / 10, income: 100 * Math.round(200 + 1500 * r()), spend: Math.max(15, Math.round(130 + 45 * bell(r))), kind: 0 })));
}

export const CUSTOMERS = build(2000);
const EVEN = spread(2000);
/** Ten customers at random, whose income was typed with an extra zero. */
const TYPED = new Set(mix(CUSTOMERS.map((x) => x.id), random(10)).slice(0, 10));
const ZEROS = CUSTOMERS.map((x) => (TYPED.has(x.id) ? { ...x, income: 10 * x.income } : x));

/** Which customers: the sample, the same ones with ten typing mistakes, or evenly spread ones. */
export const SETS = [CUSTOMERS, ZEROS, EVEN] as const;
export type Which = 0 | 1 | 2;

const average = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length;
/** The usual distance from the average: the standard deviation. */
export function typical(a: number[]): number {
  const m = average(a);
  return Math.sqrt(average(a.map((x) => (x - m) ** 2)));
}

export interface Fit {
  /** The middle of each group, youngest first, in the units K-means worked in. */
  centres: Point[];
  /** Which group each customer is in, counted from 0. */
  group: Int32Array;
  /** The share of all squared distance from the average that these groups remove. */
  explained: number;
}
export interface Work {
  x: Float64Array;
  y: Float64Array;
  /** One unit of x and of y, in years and in dollars. */
  unit: Point;
  /** The average customer. */
  middle: Point;
}

/** Years and dollars on one scale: each is counted in its own typical distance from the average. */
export function scale(list: Customer[], on = true): Work {
  const ages = list.map((c) => c.age);
  const incomes = list.map((c) => c.income);
  const middle: Point = [average(ages), average(incomes)];
  const unit: Point = on ? [typical(ages), typical(incomes)] : [1, 1];
  return { x: Float64Array.from(ages, (a) => (a - middle[0]) / unit[0]), y: Float64Array.from(incomes, (a) => (a - middle[1]) / unit[1]), unit, middle };
}

/** K-means: everyone joins the nearest centre, each centre moves to the middle of its group, until nothing moves. */
function settle({ x, y }: Work, start: Point[], passes = Infinity): { centres: Point[]; group: Int32Array; near: Float64Array } {
  const group = new Int32Array(x.length);
  const near = new Float64Array(x.length);
  let centres = start;
  for (let pass = 1; ; pass++) {
    const sums = centres.map(() => [0, 0, 0]);
    for (let i = 0; i < x.length; i++) {
      near[i] = Infinity;
      for (let c = 0; c < centres.length; c++) {
        const d = (x[i] - centres[c][0]) ** 2 + (y[i] - centres[c][1]) ** 2;
        if (d < near[i]) {
          near[i] = d;
          group[i] = c;
        }
      }
      const s = sums[group[i]];
      s[0] += x[i];
      s[1] += y[i];
      s[2]++;
    }
    const moved = sums.map(([a, b, n]): Point => [a / n, b / n]);
    if (pass >= passes || moved.every((m, c) => m[0] === centres[c][0] && m[1] === centres[c][1])) return { centres, group, near };
    centres = moved;
  }
}

/** A new group starts at the customer who would cut the distances most. Every fifth customer is tried, so nothing is left to luck. */
function helpsMost({ x, y }: Work, near: Float64Array): Point {
  let most = -1;
  let best: Point = [0, 0];
  for (let j = 0; j < x.length; j += 5) {
    let gain = 0;
    for (let i = 0; i < x.length; i++) {
      const less = near[i] - (x[i] - x[j]) ** 2 - (y[i] - y[j]) ** 2;
      if (less > 0) gain += less;
    }
    if (gain > most) {
      most = gain;
      best = [x[j], y[j]];
    }
  }
  return best;
}

/** One group, then two, and so on up to ten. Groups are numbered from the youngest. */
export function segment(work: Work, passes = Infinity): Fit[] {
  const fits: Fit[] = [];
  let now = settle(work, [[work.x[0], work.y[0]]]);
  const sum = (a: Float64Array): number => a.reduce((p, q) => p + q, 0);
  const all = sum(now.near);
  for (;;) {
    const order = now.centres.map((_, c) => c).sort((a, b) => now.centres[a][0] - now.centres[b][0]);
    const place = order.map((_, c) => order.indexOf(c));
    fits.push({ centres: order.map((c) => now.centres[c]), group: now.group.map((c) => place[c]), explained: 1 - sum(now.near) / all });
    if (fits.length === MOST) return fits;
    now = settle(work, [...now.centres, helpsMost(work, now.near)], passes);
  }
}

/** The rule: the last number of groups before one more explains too little. */
export function stopAt(fits: Fit[], line = STOP): number {
  const small = fits.findIndex((f, i) => i > 0 && f.explained - fits[i - 1].explained < line);
  return small < 0 ? fits.length : small;
}

/** The same customers with their incomes dealt out again, so any link between age and income is gone. */
export function shuffled(list: Customer[]): Customer[] {
  const incomes = mix(list.map((c) => c.income), random(7));
  return list.map((c, i) => ({ ...c, income: incomes[i] }));
}

/** Everything the page needs for one set of customers, worked out once. */
const done = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  if (!done.has(key)) done.set(key, make());
  return done.get(key) as T;
}
export const worked = (which: Which, on: boolean): Work => once(`work ${which} ${on}`, () => scale(SETS[which], on));
export const fitted = (which: Which, on: boolean): Fit[] => once(`fit ${which} ${on}`, () => segment(worked(which, on)));
export const byChance = (which: Which): Fit[] => once(`chance ${which}`, () => segment(scale(shuffled(SETS[which]))));

export interface Group {
  n: number;
  /** The average customer in it. */
  age: number;
  income: number;
  spend: number;
  /** The middle eight in ten: from, to. */
  ages: Point;
  incomes: Point;
  /** Its share of customers, and of all spending. */
  size: number;
  money: number;
  /** The customer closest to its centre. */
  heart: number;
}
export const groups = (which: Which, on: boolean, k: number): Group[] =>
  once(`groups ${which} ${on} ${k}`, () => {
    const list = SETS[which];
    const { centres, group } = fitted(which, on)[k - 1];
    const { x, y } = worked(which, on);
    const total = list.reduce((sum, c) => sum + c.spend, 0);
    return centres.map(([a, b], g) => {
      const at = list.map((_, i) => i).filter((i) => group[i] === g);
      const of = (pick: (c: Customer) => number): number[] => at.map((i) => pick(list[i])).sort((p, q) => p - q);
      const eight = (sorted: number[]): Point => [sorted[Math.floor(0.1 * sorted.length)], sorted[Math.ceil(0.9 * sorted.length) - 1]];
      const [ages, incomes, spends] = [of((c) => c.age), of((c) => c.income), of((c) => c.spend)];
      const far = (i: number): number => (x[i] - a) ** 2 + (y[i] - b) ** 2;
      return {
        n: at.length,
        age: average(ages),
        income: average(incomes),
        spend: average(spends),
        ages: eight(ages),
        incomes: eight(incomes),
        size: at.length / list.length,
        money: spends.reduce((p, q) => p + q, 0) / total,
        heart: at.reduce((p, q) => (far(q) < far(p) ? q : p)),
      };
    });
  });

/** The words a report would use for a group. */
export const nameOf = (g: { age: number; income: number }): string =>
  `${g.age < 37 ? "Younger" : g.age < 60 ? "Middle-aged" : "Older"}, ${g.income < 56e3 ? "lower" : g.income < 92e3 ? "middle" : "higher"} income`;
