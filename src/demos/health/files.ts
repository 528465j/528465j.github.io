// The three figures that can be followed, and what each one looks like in its file and at every step of Power Query.
import { DEATHS, DISTRESS, DISTRESS_LOW, LIFE, LIFE_PERIODS, MEASURED, PLACES, SEXES, WINDOWS } from "./data.ts";
import type { State } from "./demo.ts";
import { factsFor } from "./faults.ts";
import { lifeFor } from "./model.ts";
import { windowOf } from "./report.ts";
import { ALL_GROUPS, AUSTRALIA, FACTS, FILE_2024, HIGH, LOW, US, at, type Table, type Value } from "./tables.ts";

export interface Fig {
  name: string;
  /** The box it leaves from, on the map. */
  source: string;
  /** The published table, where its number is known. */
  table: string;
  /** Its file in 2024. */
  file: string;
  /** Which table of figures it ends up in. */
  fact: number;
  chart: number;
}
export const FIGS: Fig[] = [
  { name: "Suicide deaths", source: "Suicide deaths", table: "CtG14A.2", file: "Suicide-rates-state-wise", fact: 0, chart: 2 },
  { name: "High distress", source: "Health surveys", table: "SE14d.1", file: "Kessler-5-Psych-distress-level", fact: 1, chart: 8 },
  { name: "Life expectancy", source: "Life expectancy", table: "", file: "Life-expectancy", fact: 2, chart: 11 },
];
export const figOf = (s: State): Fig => FIGS[s.fig];
export const fileOf = (f: Fig): (typeof FILE_2024)[number] => FILE_2024.find((t) => t.name === f.file)!;
export const factOf = (s: State): Table => FACTS[figOf(s).fact];

/** The figure itself, as it was published. */
export function published(s: State): string {
  if (s.fig === 0) return String(DEATHS[windowOf(s)][s.place]);
  if (s.fig === 1) return `${DISTRESS.share[s.place]}%`;
  return `${LIFE[s.sex][MEASURED - 1][lifeFor(s.place).at][0].toFixed(1)} years`;
}

type Kind = "any" | "text" | "whole" | "decimal";
export interface Column {
  name: string;
  kind: Kind;
  /** Not in the 2024 file: added for this page. */
  made?: boolean;
}
export interface Row {
  cells: Value[];
  mine?: boolean;
  /** Belongs to the followed row: the two limits of a life expectancy. */
  near?: boolean;
}
export interface Grid {
  columns: Column[];
  rows: Row[];
  /** The number of the first row on show. */
  first: number;
  /** How many rows there are in all, where the 2024 file says. */
  size?: number;
}

const SHOWN = 12;
const column = (name: string, kind: Kind = "text", made = false): Column => ({ name, kind, made });
/** As many rows as there is room for, scrolled to the one that is followed. */
function scrolled(g: Grid): Grid {
  const from = Math.max(0, Math.min(g.rows.length - SHOWN, g.rows.findIndex((r) => r.mine) - 1));
  return { ...g, first: g.first + from, rows: g.rows.slice(from, from + SHOWN) };
}
const lifePlace = (s: State): string => (lifeFor(s.place).own ? PLACES[s.place].short : AUSTRALIA);
/** The 2024 file on life expectancy held New South Wales only. */
export const wasThere = (s: State): boolean => s.fig !== 2 || s.place === 0;

/** The followed row in its file, with the columns and the order it had in 2024. */
export function raw(s: State): Grid {
  const { rows: size } = fileOf(figOf(s));
  const now = factsFor(s)[figOf(s).fact].rows;
  const been = FACTS[figOf(s).fact].rows;
  if (s.fig === 0) {
    const rows = PLACES.flatMap(({ short }, p) => {
      const own = been.flatMap((r, i) => (r[1] === short && r[2] === US && r[3] === ALL_GROUPS ? [now[i]] : []));
      return own.map((r, w) => ({ cells: [String(r[0]).replace(" to ", "-"), r[1], r[4], r[5]], mine: p === s.place && w === windowOf(s) })).reverse();
    });
    return scrolled({ columns: [column("Period"), column("State"), column("Count", "whole"), column("Rate", "decimal", true)], rows, first: 1, size });
  }
  if (s.fig === 1) {
    // The file ends with 2018-19, the low scores before the high ones, and a total after each
    const names = [...PLACES.map((p) => p.short), "Total"];
    const rows = [DISTRESS_LOW, DISTRESS].flatMap((a, high) =>
      names.map((place, p) => ({ cells: ["2018-19", place, high ? "High/very high distress level" : "Low/moderate distress", a.people[p], a.share[p], a.margin[p]], mine: !!high && p === s.place })),
    );
    return scrolled({ columns: [column("Year"), column("State"), column("Level of Distress"), column("Number ('000)", "decimal"), column("Share", "decimal", true), column("Margin", "decimal", true)], rows, first: size - rows.length + 1, size });
  }
  const own = been.flatMap((r, i) => (r[1] === lifePlace(s) && r[2] === US && r[3] === SEXES[s.sex] && r[4] !== null ? [now[i]] : []));
  const rows = ([["Lower Limit", 5], ["Actuals", 4], ["Upper Limit", 6]] as const).flatMap(([limit, at]) =>
    own.map((r, t): Row => {
      const newest = t === MEASURED - 1;
      return { cells: [String(r[0]).replace(/ to \d\d/, "-"), SEXES[s.sex].slice(0, -1), limit, "Indigenous", r[at], r[1]], mine: newest && at === 4, near: newest && at !== 4 };
    }),
  );
  // Each sex takes 24 rows, the other people first
  return { columns: [column("Period"), column("Gender"), column("Limit"), column("Indigenous/Non-Indigenous"), column("Age", "decimal"), column("Place", "text", true)], rows, first: 24 * s.sex + 12 + 1, size: wasThere(s) ? size : undefined };
}

// ---------- Power Query ----------

export interface PqStep {
  name: string;
  /** The 2024 file had this step. */
  seen?: boolean;
  says: string;
}
const START: PqStep[] = [
  { name: "Source", seen: true, says: "The file opens as plain text, and its headings are just one more row." },
  { name: "Promoted Headers", seen: true, says: "That first row becomes the names of the columns." },
  { name: "Changed Type", seen: true, says: "Numbers become numbers, so they can be counted. The 2024 file stopped here, and loaded twelve tables." },
];
export const PQ: PqStep[][] = [
  [
    ...START,
    { name: "Renamed Columns", says: "“State” becomes Place, “Count” becomes Deaths, and every period is written the same way." },
    { name: "Added Keys", says: "Each row now says whom it counts: which people, and which group of them." },
    { name: "Appended Query", says: "The files on sex, age and remoteness go underneath. Four tables are now one." },
  ],
  [
    ...START,
    { name: "Renamed Columns", says: "“Year” becomes Period and “State” becomes Place, as in every other table." },
    { name: "Added Keys", says: "Each row now says who was asked, and which answer it counts." },
    { name: "Appended Query", says: "The surveys on GPs, counsellors and racial prejudice go underneath. Four tables are now one." },
  ],
  [
    ...START,
    { name: "Renamed Columns", says: "“Gender” becomes Group, the people get a key, and every period is written the same way." },
    { name: "Pivoted Column", says: "A figure and its two limits took three rows. Now they share one, so a limit can’t lose its figure." },
    { name: "Merged Queries", says: "The gap and the trend join the same rows, and the other places go underneath. Four tables are now one." },
  ],
];

/** The followed row in its table of figures, among the others about the same place. */
function loaded(s: State): Grid {
  const fact = factOf(s);
  const now = factsFor(s)[figOf(s).fact].rows;
  const sexNow = SEXES[s.sex];
  const newest = (r: Value[]): number => -LIFE_PERIODS.indexOf(r[0] as string);
  const wanted = [
    (r: Value[]): boolean => r[0] === WINDOWS[windowOf(s)] && r[1] === PLACES[s.place].short,
    (r: Value[]): boolean => r[0] === "2018-19" && r[1] === PLACES[s.place].short,
    (r: Value[]): boolean => r[1] === lifePlace(s) && r[3] === sexNow && LIFE_PERIODS.indexOf(r[0] as string) < MEASURED,
  ][s.fig];
  const rows = fact.rows.flatMap((r, i) => (wanted(r) ? [now[i]] : []));
  if (s.fig === 2) rows.sort((a, b) => newest(a) - newest(b) || (a[2] as number) - (b[2] as number));
  // Power Query keeps a file’s own columns in front, and puts each new one after them
  const order = s.fig === 0 ? [0, 1, 4, 5, 2, 3] : s.fig === 1 ? [0, 1, 6, 4, 5, 2, 3] : [0, 3, 2, 1, 4, 5, 6, 7, 8, 9, 10];
  const kind = (name: string): Kind => (/ID$|^Deaths$/.test(name) ? "whole" : fact.columns[at(fact, name)].kind === "number" ? "decimal" : "text");
  return { columns: order.map((i) => column(fact.columns[i].name, kind(fact.columns[i].name))), rows: rows.slice(0, SHOWN).map((r, i) => ({ cells: order.map((k) => r[k]), mine: !i })), first: 1, size: fact.rows.length };
}

/** The table as it stands after one step. */
export function stepGrid(s: State, step: number): Grid {
  const g = raw(s);
  const { columns, rows, size } = g;
  const change = (now: Column[], cells: (c: Value[]) => Value[]): Grid => ({ ...g, columns: now, rows: rows.map((r) => ({ ...r, cells: cells(r.cells) })) });
  if (step === 0) {
    // One row further down, because the headings still count as one
    const all = { ...g, columns: columns.map((_, i) => column(`Column${i + 1}`)), size: size && size + 1 };
    return g.first === 1 ? { ...all, rows: [{ cells: columns.map((c) => c.name) }, ...rows.slice(0, SHOWN - 1)] } : { ...all, first: g.first + 1 };
  }
  if (step === 1) return { ...g, columns: columns.map((c) => ({ ...c, kind: "any" })) };
  if (step === 2) return g;
  if (step === 5) return loaded(s);
  // From here on, in the model’s own words
  const [Period, Place] = [column("Period"), column("Place")];
  const [PeopleID, Rate] = [column("People ID", "whole"), column("Rate", "decimal")];
  if (s.fig === 0) {
    const named = [Period, Place, column("Deaths", "whole"), Rate];
    const period = (v: Value): string => String(v).replace("-", " to ");
    return step === 3 ? change(named, ([p, ...rest]) => [period(p), ...rest]) : change([...named, PeopleID, column("Group")], ([p, ...rest]) => [period(p), ...rest, US, ALL_GROUPS]);
  }
  if (s.fig === 1) {
    const named = [column("Thousands", "decimal"), column("Share", "decimal"), column("Margin", "decimal")];
    return step === 3
      ? change([Period, Place, column("Answer"), ...named], (c) => c)
      : change([Period, Place, ...named, PeopleID, column("Answer ID", "whole")], ([p, place, level, ...rest]) => [p, place, ...rest, US, String(level).startsWith("High") ? HIGH : LOW]);
  }
  const period = (v: Value): string => String(v).replace(/^(\d\d)(\d\d)-/, "$1$2 to $1");
  if (step === 3) return change([Period, column("Group"), column("Limit"), PeopleID, column("Age", "decimal"), Place], ([p, sex, limit, , age, place]) => [period(p), `${sex}s`, limit, US, age, place]);
  const all = loaded(s);
  return { columns: all.columns.slice(0, 7), rows: all.rows.map((r) => ({ ...r, cells: r.cells.slice(0, 7) })), first: 1, size: size && size / 3 };
}
