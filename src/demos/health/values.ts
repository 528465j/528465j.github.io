// What each measure gives under a filter, worked out from the rows of the star the way its DAX does. Null is a DAX blank.
import { num } from "../lib/html.ts";
import type { MeasureName } from "./measures.ts";
import { fit } from "./model.ts";
import { ALL_GROUPS, AUSTRALIA, FIVE, FACTS, PEOPLE, SHARED, at, inFilter, keysWhere, tableOf, type Filter, type Table, type Value } from "./tables.ts";

const Periods = tableOf("Periods");
const last = new Map(Periods.rows.map((r) => [r[0], r[2] as number]));
const splitOf = new Map(tableOf("Groups").rows.map((r) => [r[0], r[1]]));
const roleOf = new Map(tableOf("People").rows.map((r) => [r[0], r[2]]));
const nameOf = new Map(tableOf("Places").rows.map((r) => [r[0], r[1]]));

/** SELECTEDVALUE: the one value that is left, or nothing when there are none or several. */
const one = (list: Value[]): Value => (new Set(list).size === 1 ? list[0] : null);
/** The keys still allowed, once another condition is added on top. */
const both = (now: Value[] | undefined, more: Value[]): Value[] => (now ? now.filter((k) => more.includes(k)) : more);
const role = (which: string): Value[] => keysWhere("People", "Role", which);
/** CALCULATE with a condition that takes the place of the one before. */
const set = (f: Filter, change: Filter): Filter => ({ ...f, ...change });
const without = (f: Filter, table: string): Filter => Object.fromEntries(Object.entries(f).filter(([k]) => k !== table));

/** LASTNONBLANKVALUE over Periods[Last year]: the newest period for which the expression gives something. */
function newest(rows: Value[][], give: (rows: Value[][]) => number | null): number | null {
  const years = [...new Set(rows.map((r) => last.get(r[0])!))].sort((a, b) => b - a);
  for (const y of years) {
    const v = give(rows.filter((r) => last.get(r[0]) === y));
    if (v !== null) return v;
  }
  return null;
}
const read = (rows: Value[][], column: number): number | null => one(rows.map((r) => r[column])) as number | null;
const add = (rows: Value[][], column: number): number | null => {
  const list = rows.map((r) => r[column]).filter((v) => v !== null) as number[];
  return list.length ? list.reduce((a, b) => a + b, 0) : null;
};
const over = (a: number | null, b: number | null): number | null => (a === null || !b ? null : a / b);
const asNumber = (v: Value): number | null => v as number | null;

/** SELECTEDVALUE ( Groups[Split], "Everyone" ) */
const splitIn = (f: Filter): Value => (f.Groups ? (one(f.Groups.map((g) => splitOf.get(g)!)) ?? ALL_GROUPS) : ALL_GROUPS);

/** `facts` stands in for the three tables of figures when one of their rows has gone wrong on the way in. */
export function valueOf(name: MeasureName, f: Filter, facts: Table[] = FACTS): Value {
  const [Deaths, Survey, Life] = facts;
  const v = (m: MeasureName, g: Filter = f): number | null => asNumber(valueOf(m, g, facts));
  const as = (which: string): Filter => set(f, { People: both(f.People, role(which)) });
  /** A life-expectancy column for the place shown, which can be Australia. */
  const life = (column: string, g: Filter = f): number | null => {
    const shown = valueOf("Place shown", g, facts);
    const places = [...nameOf].filter(([, n]) => n === shown).map(([k]) => k);
    return newest(inFilter(Life, set(g, { Places: places })), (rows) => read(rows, at(Life, column)));
  };
  switch (name) {
    case "Suicide deaths": {
      const groups = both(f.Groups, keysWhere("Groups", "Split", splitIn(f)));
      return newest(inFilter(Deaths, set(f, { Groups: groups, Places: both(f.Places, keysWhere("Places", "Kind", "Place")) })), (rows) => add(rows, at(Deaths, "Deaths")));
    }
    case "Share of deaths":
      return over(v("Suicide deaths"), v("Suicide deaths", set(f, { Groups: keysWhere("Groups", "Split", splitIn(f)) })));
    case "Rank by deaths": {
      if (f.Places?.length !== 1) return null;
      const all = keysWhere("Places", "Kind", "Place").map((p) => v("Suicide deaths", set(f, { Places: [p] })) ?? 0);
      return 1 + all.filter((n) => n > (v("Suicide deaths") ?? 0)).length;
    }
    case "Rate per 100,000": {
      const who = f.People ? (one(f.People.map((p) => roleOf.get(p)!)) ?? "Focus") : "Focus";
      return newest(inFilter(Deaths, set(f, { Groups: both(f.Groups, [ALL_GROUPS]), People: both(f.People, role(who as string)) })), (rows) => read(rows, at(Deaths, "Rate")));
    }
    case "Rate shown":
      return v("Rate per 100,000") ?? v("Rate per 100,000", set(f, { Places: [FIVE] }));
    case "Rate ratio":
      return over(v("Rate shown", as("Focus")), v("Rate shown", as("Comparison")));
    case "Number of people": {
      const n = read(inFilter(Survey, f), at(Survey, "Thousands"));
      return n === null ? null : 1000 * n;
    }
    case "Share of people":
      return read(inFilter(Survey, f), at(Survey, "Share"));
    case "Margin of error":
      return read(inFilter(Survey, f), at(Survey, "Margin"));
    case "Share ratio":
      return over(v("Share of people", as("Focus")), v("Share of people", as("Comparison")));
    case "Place shown":
      return inFilter(Life, f).length ? (f.Places?.length === 1 ? nameOf.get(f.Places[0])! : null) : AUSTRALIA;
    case "Life expectancy (years)":
      return life("Years");
    case "Lower limit":
      return life("Lower");
    case "Upper limit":
      return life("Upper");
    case "Gap in years":
      return life("Gap", as("Focus"));
    case "Estimated gap":
      return life("Trend", as("Focus"));
    case "Straight-line gap": {
      // Every period with a measured gap. They are five years apart, so counting them is the same as using their years.
      const measured = Periods.rows.map((r) => ({ year: r[2] as number, gap: v("Gap in years", set(f, { Periods: [r[0]] })) })).filter((p) => p.gap !== null);
      const line = fit(measured.map((p) => p.gap!));
      const year = Math.max(...inFilter(Periods, f).map((r) => r[2] as number));
      return line((year - measured[0].year) / 5);
    }
    case "Limits out of order":
      return inFilter(Life, f).filter((r) => {
        const [years, low, high] = ["Years", "Lower", "Upper"].map((c) => r[at(Life, c)] as number);
        return high > 0 && (years < low || years > high);
      }).length;
    case "Off the published total": {
      const rated = [...new Set(Deaths.rows.filter((r) => r[at(Deaths, "Rate")] !== null && nameOf.has(r[1]) && r[1] !== FIVE).map((r) => r[1]))];
      return inFilter(Periods, f).reduce((n, [period]) => {
        const g = set(f, { Periods: [period], Places: rated });
        return n + Math.abs((v("Suicide deaths", g) ?? 0) - (add(inFilter(Deaths, set(g, { Places: [FIVE] })), at(Deaths, "Deaths")) ?? 0));
      }, 0);
    }
    case "Rows with no place":
      return facts.reduce((n, t) => n + inFilter(t, without(f, "Places")).filter((r) => !nameOf.has(r[at(t, "Place")])).length, 0);
  }
}

/** As the report writes it. */
export function shownAs(name: MeasureName, v: Value): string {
  if (v === null) return "Blank";
  if (typeof v === "string") return v;
  switch (name) {
    case "Suicide deaths":
    case "Rank by deaths":
    case "Number of people":
    case "Limits out of order":
    case "Off the published total":
    case "Rows with no place":
      return num(v);
    case "Share of deaths":
      return `${Math.round(100 * v)}%`;
    case "Share of people":
      return `${v}%`;
    case "Margin of error":
      return `± ${v}`;
    default:
      return v.toFixed(1);
  }
}
/** What a plain sum of the Deaths column would say of one place, with every period and every split added together. */
export function plainSum(place: string): { rows: number; sum: number } {
  const [Deaths] = FACTS;
  const rows = Deaths.rows.filter((r) => r[1] === place && r[at(Deaths, "Deaths")] !== null);
  return { rows: rows.length, sum: add(rows, at(Deaths, "Deaths"))! };
}
export const focusName = PEOPLE[0];
export const everyRow = FACTS.reduce((n, t) => n + t.rows.length, 0);
export const sharedCount = SHARED.length;
