// Made-up sample data and the rating rule for the GA4 demo. Pure functions, no page code.

/** 1 July to 30 September 2026. */
export const DAYS = 92;
export const START = Date.UTC(2026, 6, 1);

/** Page title, sessions a day, true engaged share, true clicks a session, weekend factor, event [from, to, multiplier]. */
type PageSpec = [string, number, number, number, number, [number, number, number]?];

export const PAGES: PageSpec[] = [
  ["Opening hours", 148, 0.36, 0.09, 1.25],
  ["Search the catalogue", 72, 0.66, 0.58, 0.95],
  ["Renew a loan", 57, 0.62, 0.46, 0.85],
  ["Book a study room", 33, 0.68, 0.52, 0.55],
  ["Join the library", 26, 0.57, 0.49, 0.9],
  ["E-books and audiobooks", 22, 0.47, 0.31, 1.1],
  ["Print and scan prices", 19, 0.33, 0.06, 0.6],
  ["Find a branch", 18, 0.37, 0.18, 1.2],
  ["School holiday program", 12, 0.65, 0.44, 1, [2, 17, 3.6]],
  ["Lost card", 11.5, 0.44, 0.29, 0.8],
  ["Homework help", 10, 0.59, 0.27, 0.5],
  ["Story time for under fives", 9, 0.74, 0.36, 0.7],
  ["Fees and fines", 8.6, 0.3, 0.05, 0.7],
  ["Wi-Fi and computers", 7.2, 0.34, 0.08, 0.8],
  ["Local history photos", 6.2, 0.8, 0.47, 1.3],
  ["Citizenship test practice", 5.6, 0.76, 0.33, 0.9],
  ["Suggest a purchase", 4.4, 0.53, 0.38, 0.8],
  ["Community languages", 3.6, 0.7, 0.41, 1.2],
  ["Volunteer with us", 3.1, 0.54, 0.35, 0.8],
  ["Room hire for groups", 3.2, 0.43, 0.22, 0.4],
  ["Family history guide", 2.4, 0.82, 0.5, 1.3],
  ["Book club kits", 2.1, 0.67, 0.4, 0.9],
  ["Accessibility", 1.8, 0.51, 0.16, 0.9],
  ["Crime writers in person", 1.3, 0.62, 0.55, 1.1, [38, 52, 7]],
  ["Privacy statement", 1.5, 0.22, 0.02, 0.9],
  ["Donate books", 1.15, 0.48, 0.12, 1.1],
  ["Seed library", 0.92, 0.77, 0.3, 1.2],
  ["Annual report", 0.66, 0.4, 0.2, 0.3],
  ["Maker space induction", 0.3, 0.58, 0.45, 0.9],
  ["Zine collection", 0.2, 0.55, 0.5, 1.1],
  ["Media enquiries", 0.16, 0.45, 0.1, 0.2],
  ["Map room by appointment", 0.12, 0.6, 0.5, 0.8],
  ["Tender documents", 0.09, 0.4, 0.1, 0.3],
  ["Bookbinding workshop", 0.07, 0.55, 0.6, 1.2],
  ["Poetry reading group", 0.06, 0.55, 0.4, 1.1],
  ["Job vacancies archive", 0.06, 0.3, 0.05, 0.6],
];

/** One row per page per day: page, day, sessions that started on the page, engaged sessions, clicks. */
export type Row = [number, number, number, number, number];

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poisson(mean: number, r: () => number): number {
  if (mean > 40) {
    const u = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    return Math.max(0, Math.round(mean + u * Math.sqrt(mean)));
  }
  const limit = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= r();
  } while (p > limit);
  return k - 1;
}

function draws(n: number, p: number, r: () => number): number {
  let k = 0;
  for (let i = 0; i < n; i++) if (r() < p) k++;
  return k;
}

function buildRows(seed: number): Row[] {
  const r = random(seed);
  const rows: Row[] = [];
  PAGES.forEach(([, base, engaged, clicks, weekend, event], page) => {
    for (let d = 0; d < DAYS; d++) {
      const day = new Date(START + d * 864e5).getUTCDay();
      const factor = day === 0 || day === 6 ? weekend : 1;
      const boost = event && d >= event[0] && d <= event[1] ? event[2] : 1;
      const s = poisson(base * factor * boost, r);
      rows.push([page, d, s, draws(s, engaged, r), draws(s, clicks, r)]);
    }
  });
  return rows;
}

export const ROWS: Row[] = buildRows(30);

/** Running totals for each page, so any date range takes one subtraction. */
const TOTALS: Int32Array[][] = PAGES.map(() => [0, 1, 2].map(() => new Int32Array(DAYS + 1)));
for (const [p, d, ...v] of ROWS) for (let k = 0; k < 3; k++) TOTALS[p][k][d + 1] = TOTALS[p][k][d] + v[k];

export type Group = "keep" | "promote" | "fix" | "review" | "none";

export interface Page {
  id: number;
  name: string;
  /** Sessions, engaged sessions, clicks. */
  s: number;
  e: number;
  c: number;
  /** Engagement rate, clicks a session. */
  er: number;
  cps: number;
  rated: boolean;
  group: Group;
}

export interface Spike {
  page: number;
  day: number;
  s: number;
  e: number;
  c: number;
}

export interface Options {
  minSessions?: number;
  share?: number;
  weighted?: boolean;
  useFloor?: boolean;
  spike?: Spike | null;
}

export interface Rated {
  pages: Page[];
  total: number;
  engaged: number;
  clicks: number;
  floor: number;
  bar: number;
  barWeighted: number;
  barSimple: number;
  cps: number;
  median: number;
  rated: number;
  seen: number;
}

/** The rule. Every threshold is worked out again from the days selected. */
export function rate(from: number, to: number, options: Options = {}): Rated {
  const { minSessions = 10, share = 0.001, weighted = true, useFloor = true, spike = null } = options;
  const pages: Page[] = PAGES.map(([name], id) => {
    const [s, e, c] = TOTALS[id].map((t) => t[to + 1] - t[from]);
    return { id, name, s, e, c, er: 0, cps: 0, rated: false, group: "none" };
  });
  if (spike && spike.day >= from && spike.day <= to) {
    const q = pages[spike.page];
    q.s += spike.s;
    q.e += spike.e;
    q.c += spike.c;
  }
  const total = pages.reduce((a, q) => a + q.s, 0);
  const engaged = pages.reduce((a, q) => a + q.e, 0);
  const clicks = pages.reduce((a, q) => a + q.c, 0);
  const floor = useFloor ? Math.max(minSessions, share * total) : 0;
  const seen = pages.filter((q) => q.s > 0);
  for (const q of seen) {
    q.er = q.e / q.s;
    q.cps = q.c / q.s;
  }
  const barWeighted = total ? engaged / total : 0;
  const barSimple = seen.length ? seen.reduce((a, q) => a + q.er, 0) / seen.length : 0;
  const bar = weighted ? barWeighted : barSimple;
  const cps = total ? clicks / total : 0;
  const sorted = seen
    .filter((q) => q.s >= floor)
    .map((q) => q.s)
    .sort((a, b) => a - b);
  const m = sorted.length >> 1;
  const median = !sorted.length ? 0 : sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
  for (const q of pages) {
    q.rated = q.s > 0 && q.s >= floor;
    if (!q.rated) q.group = "none";
    else if (q.er >= bar) q.group = q.s >= median ? "keep" : "promote";
    else q.group = q.s >= median ? "fix" : "review";
  }
  return { pages, total, engaged, clicks, floor, bar, barWeighted, barSimple, cps, median, rated: sorted.length, seen: seen.length };
}

/** 95% Wilson interval for an engagement rate. */
export function wilson(k: number, n: number): [number, number] {
  const z = 1.96;
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const date = (d: number): Date => new Date(START + d * 864e5);
export const iso = (d: number): string => date(d).toISOString().slice(0, 10);
export const dayName = (d: number): string => `${date(d).getUTCDate()} ${MONTHS[date(d).getUTCMonth()]}`;
export const monthName = (d: number): string => MONTHS[date(d).getUTCMonth()];
export const span = (a: number, b: number): string =>
  a === b ? dayName(a) : date(a).getUTCMonth() === date(b).getUTCMonth() ? `${date(a).getUTCDate()} to ${dayName(b)}` : `${dayName(a)} to ${dayName(b)}`;
