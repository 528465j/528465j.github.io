// What each stage of one real run saw and said, recorded by checks/vergence.py from the public code.
// Nothing here is worked out by the page: it only reads the record.
import data from "./trace.json" with { type: "json" };

export type FileName = keyof typeof data.files;

export interface File {
  name: string;
  client: string;
  bytes: number;
  sha256: string;
  encoding: string;
  /** How many rows came in. Only the first row of the second provider's file is kept. */
  count: number;
  headers: string[];
  rows: string[][];
}

/** How one column name was settled. */
export interface Name {
  from: string;
  to: string;
  /** 1 on record, 2 a known name, 3 proposed by the model. */
  tier: number;
  sure: number;
  why: string;
  /** It needs a person before anything can run. */
  waits: boolean;
}

export const FILES = data.files as Record<FileName, File>;
export const NUDGE = data.nudge;
/** The first run, when nothing is on record. */
export const COLD = data.names.cold as Record<FileName, { columns: Name[]; calls: number }>;
/** Why each waiting name got no proposal when no model was attached. */
export const BARE = data.names.bare as Record<FileName, Record<string, string>>;
/** The second run, after a person approved the names. */
export const WARM = data.warm;
export const SETTINGS = data.settings;
export const PAPERS = data.papers;
export const YEAR = data.year as [string, string];
export const DATES = data.dates;
export const COPIES = data.copies;
export const CLOSING = data.closing;

export interface Check {
  id: string;
  ran: boolean;
  /** How many rows it tested. */
  rows: number;
  found: number;
  why: string | null;
}
export const CHECKED = data.checks as Check[];

/** A column of the ledger or the trial balance, by the field it was matched to. */
const place = (file: FileName, field: string): number => COLD[file].columns.findIndex((c) => c.to === field);

/** Each journal's debits and credits, and each account's balances: where it opened, where the ledger says it closed, and where the trial balance does. */
export const JOURNALS = data.journals.map(([id, debits, credits]) => ({ id, debits: +debits, credits: +credits }));
const opened = new Map(FILES.tb.rows.map((r) => [r[place("tb", "account_code")], +r[place("tb", "opening_balance")]]));
export const ACCOUNTS = data.accounts.map((a) => ({ ...a, opening: opened.get(a.code)!, ledger: +a.ledger, balance: +a.balance }));

export interface Line {
  /** Its place in the file, from 0. */
  i: number;
  journal: string;
  line: string;
  account: string;
  name: string;
  words: string;
  date: string;
  debit: number;
  credit: number;
}
const gl = Object.fromEntries(["journal_id", "line_no", "account_code", "account_name", "description", "debit", "credit"].map((f) => [f, place("gl", f)]));
export const LINES: Line[] = FILES.gl.rows.map((r, i) => ({
  i,
  journal: r[gl.journal_id],
  line: r[gl.line_no],
  account: r[gl.account_code],
  name: r[gl.account_name],
  words: r[gl.description],
  date: DATES[i],
  debit: +r[gl.debit],
  credit: +r[gl.credit],
}));

/** Every name that waits, once each, with the files it is in. */
export const WAITING = (["gl", "tb"] as const)
  .flatMap((file) => COLD[file].columns.filter((c) => c.waits).map((c) => ({ ...c, file })))
  .reduce<(Name & { files: number })[]>((all, c) => {
    const same = all.find((x) => x.from === c.from && x.to === c.to);
    if (same) same.files++;
    else all.push({ ...c, files: 1 });
    return all;
  }, []);

const every = [...COLD.gl.columns, ...COLD.tb.columns];
export const NAMES = {
  /** Column names in the two files. */
  all: every.length,
  ruled: every.filter((c) => !c.waits).length,
  waiting: every.filter((c) => c.waits).length,
  calls: COLD.gl.calls + COLD.tb.calls,
};
