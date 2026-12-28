// Made-up orders from a made-up app, the five faults planted in them, and the five fixes. Pure functions, no page code.
import { poisson, random } from "../lib/random.ts";

export const MONTHS = ["January", "February", "March", "April", "May", "June"] as const;
/** What the app sells, in dollars: extra storage, then three plans. */
export const PRICES = [4, 12, 29, 79];
const DEAREST = 79;
/** How often each one is bought. */
const SHARE = [0.18, 0.4, 0.32, 0.1];

/** One line of the export, as it was loaded. */
export interface Row {
  row: number;
  /** The order number. A line loaded twice carries the same one. */
  order: number;
  store: "web" | "app" | "us";
  /** The date as typed. The US store puts the month first. */
  day: string;
  email: string;
  kind: "sale" | "refund";
  amount: number;
}
/** The same line while it is being cleaned. Its month is read day first until the date fix runs. */
export interface Line extends Row {
  month: number;
}

/** What really happened, which only made-up data can know. */
interface Event {
  month: number;
  dollars: number;
  store: Row["store"];
  tester: boolean;
}
export interface Sample {
  rows: Row[];
  events: Event[];
}

/** Orders a day in each store, January to June. The US store falls away in June. */
const PACE: Record<Row["store"], number[]> = {
  web: [8.2, 8.5, 8.7, 8.9, 9.1, 9.2],
  app: [4.1, 4.4, 4.5, 4.8, 5, 5.1],
  us: [2.2, 2.3, 2.4, 2.5, 2.6, 0.9],
};
const TESTER = "@app.example";
const two = (n: number): string => String(n).padStart(2, "0");
/** The month in a date, read day first, or read the way the store writes it. */
export const monthOf = (x: Row, asWritten: boolean): number => +(asWritten && x.store === "us" ? x.day.slice(0, 2) : x.day.slice(3, 5));
const dayOf = (x: Row): number => +(x.store === "us" ? x.day.slice(3, 5) : x.day.slice(0, 2));

function build(seed: number): Sample {
  const r = random(seed);
  const rows: Row[] = [];
  const events: Event[] = [];
  let order = 1000;
  const add = (month: number, day: number, store: Row["store"], email: string, kind: Row["kind"], price: number): void => {
    order++;
    // From 24 June, the app saves its storage add-on in cents.
    const cents = store === "app" && price === PRICES[0] && month === 6 && day >= 24;
    rows.push({ row: 0, order, store, day: `${store === "us" ? `${two(month)}/${two(day)}` : `${two(day)}/${two(month)}`}/2026`, email, kind, amount: cents ? 100 * price : price });
    events.push({ month, dollars: kind === "refund" ? -price : price, store, tester: email.endsWith(TESTER) });
  };
  const pick = (): number => {
    let x = r();
    return PRICES[SHARE.findIndex((s) => (x -= s) < 0)] ?? DEAREST;
  };
  for (let month = 1; month <= 6; month++) {
    const days = new Date(Date.UTC(2026, month, 0)).getUTCDate();
    for (let day = 1; day <= days; day++)
      for (const store of ["web", "app", "us"] as const)
        for (let n = poisson(PACE[store][month - 1], r); n > 0; n--) {
          const email = `c${1000 + Math.floor(r() * 4000)}@mail.example`;
          const price = pick();
          add(month, day, store, email, "sale", price);
          // Now and then, someone really does buy the same thing twice in a day.
          if (r() < 0.006) add(month, day, store, email, "sale", price);
          if (r() < (month === 6 ? 0.045 : 0.022)) add(month, day, store, email, "refund", price);
        }
    // One refund saved in cents, so the order of the fixes has something to trip over.
    if (month === 6) add(month, 26, "app", "c2207@mail.example", "refund", PRICES[0]);
    // Testers check each release. June had the big one.
    for (let n = 0; n < (month === 6 ? 7 : 2); n++) add(month, month === 6 ? 23 : 15, "app", `qa${n + 1}${TESTER}`, "sale", DEAREST);
  }
  // The load on 2 June failed and ran again, so two days of orders came in twice.
  const from = rows.findIndex((x) => x.day.endsWith("/06/2026") && x.store !== "us");
  const again = rows.filter((x, i) => i >= from && monthOf(x, true) === 6 && dayOf(x) <= 2);
  const to = rows.lastIndexOf(again.at(-1)!) + 1;
  rows.splice(to, 0, ...again.map((x) => ({ ...x })));
  rows.forEach((x, i) => (x.row = i + 1));
  return { rows, events };
}

/** The sample every page uses. */
export const SAMPLE = build(2379);
/** June's file loaded a second time, on top of everything else. */
export const TWICE: Row[] = [...SAMPLE.rows, ...SAMPLE.rows.filter((x) => monthOf(x, true) === 6).map((x, i) => ({ ...x, row: SAMPLE.rows.length + i + 1 }))];

export interface Fix {
  name: string;
  /** Lines out for lines in. No fix looks at what another has done, so they can run in any order. */
  run: (lines: Line[]) => Line[];
}
export const FIXES: Fix[] = [
  { name: "Copies", run: keepFirst((x) => x.order) },
  // A refund may already be below nought, so this looks at the size of the amount.
  { name: "Cents", run: (lines) => lines.map((x) => (Math.abs(x.amount) > DEAREST ? { ...x, amount: x.amount / 100 } : x)) },
  { name: "Dates", run: (lines) => lines.map((x) => (x.store === "us" ? { ...x, month: monthOf(x, true) } : x)) },
  { name: "Refunds", run: (lines) => lines.map((x) => (x.kind === "refund" ? { ...x, amount: -Math.abs(x.amount) } : x)) },
  { name: "Testers", run: (lines) => lines.filter((x) => !x.email.endsWith(TESTER)) },
];

function keepFirst(key: (x: Line) => string | number): (lines: Line[]) => Line[] {
  return (lines) => {
    const seen = new Set<string | number>();
    return lines.filter((x) => !seen.has(key(x)) && seen.add(key(x)));
  };
}
/** The planted bug: the same customer, day and amount must be the same order. */
export const byLooks: Fix = { name: "Copies", run: keepFirst((x) => `${x.email} ${x.day} ${x.amount} ${x.kind}`) };

export const read = (rows: Row[]): Line[] => rows.map((x) => ({ ...x, month: monthOf(x, false) }));
export const clean = (rows: Row[], fixes: Fix[]): Line[] => fixes.reduce((lines, fix) => fix.run(lines), read(rows));

export interface Totals {
  /** Dollars in January to June: every store, then the US store alone. */
  all: number[];
  us: number[];
  /** Dollars in a month that doesn't exist or hasn't happened yet. */
  lost: number;
  lines: number;
}
export function total(lines: Line[]): Totals {
  const t: Totals = { all: MONTHS.map(() => 0), us: MONTHS.map(() => 0), lost: 0, lines: lines.length };
  for (const x of lines) {
    if (x.month < 1 || x.month > 6) t.lost += x.amount;
    else {
      t.all[x.month - 1] += x.amount;
      if (x.store === "us") t.us[x.month - 1] += x.amount;
    }
  }
  return t;
}
/** June against May, in per cent. */
export const change = (t: Totals): number => 100 * (t.all[5] / t.all[4] - 1);
