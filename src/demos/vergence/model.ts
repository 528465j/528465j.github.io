// What Vergence reported, recorded by checks/vergence.py. Nothing here works out a difference:
// the page only counts them, places them on a scale of dollars and sorts them either side of the line.
import data from "./runs.json" with { type: "json" };

export type RunName = keyof typeof data.runs;

export interface Found {
  check: string;
  value: number;
  /** The mistake that set it off. */
  cause: string;
  /** The journal or account it is in. Empty when it is about the whole file. */
  at: string;
  /** Vergence's own words. */
  says: string;
}

export interface Run {
  received: number;
  accepted: number;
  /** Rows set aside because they broke a rule. */
  aside: number;
  /** Lines in the general ledger. */
  ledger: number;
  found: Found[];
  setAside: string[];
}

export const COMMIT = data.commit;
export const GATE = data.gate;
export const LINE = 1000;

export const RUNS = Object.fromEntries(
  Object.entries(data.runs).map(([name, r]) => [
    name,
    {
      received: r.received,
      accepted: r.accepted,
      aside: r.aside,
      ledger: r.ledger,
      found: r.found.map((x) => ({ ...x, value: Number(x.value) })),
      setAside: r.set_aside.map((x: any) => `Row ${x.row_number} of ${x.source_file}, ${x.field}: ${x.detail}`),
    },
  ]),
) as Record<RunName, Run>;

/** The checks, in the order a row lists them. */
export const CHECKS: Record<string, string> = {
  DEDUPE: "duplicates",
  C1: "journal balance",
  C2: "ledger to trial balance",
  C3: "account completeness",
  C4: "period cutoff",
  C6: "trial balance total",
};

export interface Cause {
  id: string;
  name: string;
  where: string;
  /** The size of a mistake that no check found. */
  missed?: number;
}

export const PLANTED: Cause[] = [
  { id: "D5", name: "An account in one ledger only", where: "Account 1500" },
  { id: "D4", name: "A posting dated outside the year", where: "Journal J-1003" },
  { id: "D3", name: "A closing balance changed", where: "Account 4100" },
  { id: "D2", name: "One line copied", where: "Journal J-1015" },
  { id: "D1", name: "A line with no matching credit", where: "Journal J-1042" },
];

/** What each "Try to break it" button adds. */
export const ADDED: Record<RunName, Cause | null> = {
  asis: null,
  journal: { id: "journal", name: "A whole journal copied", where: "Journal J-1010" },
  garble: { id: "garble", name: "A letter typed in an amount", where: "Journal J-1007" },
  both: { id: "both", name: "A sale missing from both ledgers", where: "Journal J-1004", missed: 44000 },
};

export const of = (run: Run, cause: string): Found[] =>
  run.found.filter((x) => x.cause === cause).sort((a, b) => Object.keys(CHECKS).indexOf(a.check) - Object.keys(CHECKS).indexOf(b.check));

/** Vergence's own rule: a difference is material when it is larger than the line. */
export const above = (x: Found, line: number): boolean => x.value > line;

export function split(run: Run, line: number): { above: Found[]; below: Found[] } {
  return { above: run.found.filter((x) => above(x, line)), below: run.found.filter((x) => !above(x, line)) };
}

// The scale: each tenfold rise in dollars is the same length.
export const LOW = 100;
export const HIGH = 200_000;
const LENGTH = Math.log10(HIGH / LOW);
export const at = (value: number): number => Math.min(1, Math.max(0, Math.log10(Math.max(value, 1) / LOW) / LENGTH));

/** Amounts the line can rest on: two figures, then zeros. */
export const STOPS: number[] = [100, 1000, 10_000].flatMap((unit) => Array.from({ length: 90 }, (_, i) => ((i + 10) * unit) / 10));
for (let v = 100_000; v <= HIGH; v += 10_000) STOPS.push(v);

/** The slider counts evenly along the scale, from 0 to this. */
export const SLIDE = 1000;
export const slot = (line: number): number => Math.round(at(line) * SLIDE);

/** One press of an arrow key moves to the next amount. A drag lands on the nearest one. */
export function pullTo(line: number, value: number): number {
  const by = value - slot(line);
  if (by === 1) return STOPS.find((s) => s > line) ?? HIGH;
  if (by === -1) return STOPS.findLast((s) => s < line) ?? LOW;
  if (!by) return line;
  const exact = LOW * 10 ** ((value / SLIDE) * LENGTH);
  return STOPS.reduce((best, s) => (Math.abs(Math.log(s / exact)) < Math.abs(Math.log(best / exact)) ? s : best));
}
