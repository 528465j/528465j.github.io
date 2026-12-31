// The star schema, row by row, filled from the published figures. The model, the flow and the checks all count these rows.
import { AGES, ALL, BY_AGE, BY_AREA, BY_SEX, COUNSELLOR, DEATHS, DISTRESS, DISTRESS_LOW, DISTRESS_LOW_NON, DISTRESS_NON, ESTIMATE, GAP, GAP_LIMITS, GP, LIFE, LIFE_NON, LIFE_PERIODS, LIFE_PLACES, MEASURED, PLACES, PREJUDICE, PREJUDICE_NON, PREJUDICE_YEARS, RATE, RATE_NON, REASONS, SEXES, SPLIT_FROM, WINDOWS, type Asked, type Missed } from "./data.ts";
import type { Cell } from "./model.ts";

export type Value = string | number | null;
export interface Column {
  name: string;
  kind: "text" | "number";
  /** The 2024 file holds this too, under one name or another. The rest was added for this page. */
  old?: boolean;
  /** The one column that tells its rows apart. */
  key?: boolean;
}
export interface Table {
  name: string;
  /** What one row is. */
  row: string;
  /** A table of figures. The others are shared by all three of these. */
  fact?: boolean;
  columns: Column[];
  rows: Value[][];
}

// ---------- The five shared tables ----------

/** “2018 to 2022” runs from 2018 to 2022, “2018-19” to 2019, and “2018” is one year. */
export function yearsOf(period: string): [number, number] {
  const first = +period.slice(0, 4);
  return [first, period.length > 7 ? +period.slice(-4) : period.length > 4 ? first + 1 : first];
}
/** Each survey, in the order it was run. Non-Indigenous adults were asked about distress a year before the others. */
const BEFORE = "2017-18";
export const SURVEY = "2018-19";
const periods = [...WINDOWS, BEFORE, SURVEY, ...PREJUDICE_YEARS, ...LIFE_PERIODS];

export const FIVE = "Five places";
export const AUSTRALIA = "Australia";
const shortOf = (p: number): string => PLACES[p].short;

/** The areas, in the fewest words that a column of the model has room for. */
export const AREAS_BRIEF = ["Major cities", "Regional", "Remote"];
/** The three groups that the Commission compares. The first is who the report is about. */
export const PEOPLE = ["Aboriginal and Torres Strait Islander people", "Non-Indigenous people", "General community"];
export const [US, THEM, EVERYONE] = [1, 2, 3];

export const [ALL_GROUPS, HIGH, LOW, MISSED_GP, MISSED_COUNSELLOR] = ["Everyone", 1, 2, 3, 3 + 1 + REASONS.length];
export const MET = MISSED_COUNSELLOR + 1 + REASONS.length;
const answers: [string, string][] = [
  ["High or very high", "Distress"],
  ["Low or moderate", "Distress"],
  ...["GP", "Counsellor"].flatMap((who): [string, string][] => ["Didn’t go", ...REASONS].map((a) => [a, `Missed a ${who === "GP" ? who : "counsellor"}`])),
  ["Met it", "Racial prejudice"],
];

const Periods: Table = {
  name: "Periods",
  row: "One row per period",
  columns: [{ name: "Period", kind: "text", old: true, key: true }, { name: "First year", kind: "number" }, { name: "Last year", kind: "number" }],
  rows: periods.map((p) => [p, ...yearsOf(p)]),
};
const Places: Table = {
  name: "Places",
  row: "One row per place",
  columns: [{ name: "Place", kind: "text", old: true, key: true }, { name: "Name", kind: "text" }, { name: "Kind", kind: "text" }],
  rows: [...PLACES.map(({ short, name }): Value[] => [short, name, "Place"]), [FIVE, "NSW, Qld, WA, SA and the NT", "Total"], [AUSTRALIA, AUSTRALIA, "Total"]],
};
const People: Table = {
  name: "People",
  row: "One row per group",
  columns: [{ name: "People ID", kind: "number", key: true }, { name: "People", kind: "text", old: true }, { name: "Role", kind: "text" }],
  rows: PEOPLE.map((name, i) => [i + 1, name, i ? "Comparison" : "Focus"]),
};
const Groups: Table = {
  name: "Groups",
  row: "One row per group",
  columns: [{ name: "Group", kind: "text", old: true, key: true }, { name: "Split", kind: "text" }, { name: "Order", kind: "number" }],
  rows: [[ALL_GROUPS, ALL_GROUPS], ...SEXES.map((n) => [n, "Sex"]), ...AGES.map((n) => [n, "Age"]), ...AREAS_BRIEF.map((n) => [n, "Remoteness"])].map((r, i) => [...r, i]),
};
const Answers: Table = {
  name: "Answers",
  row: "One row per answer",
  columns: [{ name: "Answer ID", kind: "number", key: true }, { name: "Answer", kind: "text", old: true }, { name: "Question", kind: "text" }],
  rows: answers.map(([a, q], i) => [i + 1, a, q]),
};

// ---------- The three tables of figures ----------

function deaths(): Value[][] {
  const out: Value[][] = [];
  WINDOWS.forEach((period, w) => {
    const split = w - SPLIT_FROM;
    [...PLACES.keys(), ALL].forEach((p) => {
      const place = p === ALL ? FIVE : shortOf(p);
      const add = (group: string, n: Cell, rate: Cell = null, who = US): void => void (n === null && rate === null ? 0 : out.push([period, place, who, group, n, rate]));
      add(ALL_GROUPS, DEATHS[w][p], RATE[w][p]);
      add(ALL_GROUPS, null, RATE_NON[w][p], THEM);
      if (split < 0 || p === ALL) return;
      SEXES.forEach((g, i) => add(g, BY_SEX[i][split][p]));
      AGES.forEach((g, i) => add(g, BY_AGE[i][split][p]));
      AREAS_BRIEF.forEach((g, i) => add(g, BY_AREA[i][split][p]));
    });
  });
  return out;
}
function survey(): Value[][] {
  const out: Value[][] = [];
  const add = (period: string, who: number, answer: number, share: Cell[] | null, margin: Cell[] | null, people: Cell[]): void =>
    PLACES.forEach((_, p) => people[p] === null || out.push([period, shortOf(p), who, answer, share?.[p] ?? null, margin?.[p] ?? null, people[p]]));
  const ask = (period: string, who: number, answer: number, a: Asked): void => add(period, who, answer, a.share, a.margin, a.people);
  ask(SURVEY, US, HIGH, DISTRESS);
  ask(SURVEY, US, LOW, DISTRESS_LOW);
  ask(BEFORE, THEM, HIGH, DISTRESS_NON);
  ask(BEFORE, THEM, LOW, DISTRESS_LOW_NON);
  const missed = (first: number, m: Missed): void => {
    ask(SURVEY, US, first, m);
    m.reasons.forEach((r, i) => add(SURVEY, US, first + 1 + i, null, null, r));
  };
  missed(MISSED_GP, GP);
  missed(MISSED_COUNSELLOR, COUNSELLOR);
  PREJUDICE_YEARS.forEach((y, i) => {
    ask(y, US, MET, PREJUDICE[i]);
    ask(y, EVERYONE, MET, PREJUDICE_NON[i]);
  });
  return out;
}
function life(): Value[][] {
  const out: Value[][] = [];
  LIFE_PERIODS.forEach((period, t) =>
    LIFE_PLACES.forEach((p, at) =>
      SEXES.forEach((sex, x) => {
        const key: Value[] = [period, p === ALL ? AUSTRALIA : shortOf(p)];
        const measured = t < MEASURED;
        const limits = t === MEASURED - 1 ? GAP_LIMITS[x][at] : [null, null];
        out.push([...key, US, sex, ...(measured ? LIFE[x][t][at] : [null, null, null]), measured ? GAP[x][t][at] : null, ...limits, ESTIMATE[x][t][at]]);
        if (measured) out.push([...key, THEM, sex, LIFE_NON[x][t][at], null, null, null, null, null, null]);
      }),
    ),
  );
  return out;
}

const keyTo = (name: string, kind: Column["kind"] = "text"): Column => ({ name, kind, old: kind === "text" });
const Deaths: Table = {
  name: "Deaths",
  row: "One row per period, place, people and group",
  fact: true,
  columns: [keyTo("Period"), keyTo("Place"), keyTo("People ID", "number"), keyTo("Group"), { name: "Deaths", kind: "number", old: true }, { name: "Rate", kind: "number" }],
  rows: deaths(),
};
const Survey: Table = {
  name: "Survey answers",
  row: "One row per survey, place, people and answer",
  fact: true,
  columns: [keyTo("Period"), keyTo("Place"), keyTo("People ID", "number"), keyTo("Answer ID", "number"), { name: "Share", kind: "number" }, { name: "Margin", kind: "number" }, { name: "Thousands", kind: "number", old: true }],
  rows: survey(),
};
const Life: Table = {
  name: "Life expectancy",
  row: "One row per period, place, people and sex",
  fact: true,
  columns: [
    keyTo("Period"),
    keyTo("Place"),
    keyTo("People ID", "number"),
    keyTo("Group"),
    ...["Years", "Lower", "Upper", "Gap", "Gap lower", "Gap upper", "Trend"].map((name): Column => ({ name, kind: "number", old: true })),
  ],
  rows: life(),
};

/** The shared tables in the order they stand across the model, then the tables of figures from the top down. */
export const SHARED = [Periods, Places, People, Groups, Answers];
export const FACTS = [Deaths, Survey, Life];
export const TABLES: Table[] = [...SHARED, ...FACTS];
export const tableOf = (name: string): Table => TABLES.find((t) => t.name === name)!;
export const keyOf = (t: Table): string => t.columns.find((c) => c.key)!.name;
export const at = (t: Table, column: string): number => t.columns.findIndex((c) => c.name === column);

/** One row on the left filters many on the right, and never the other way. */
export const JOINS = FACTS.flatMap((f) => SHARED.filter((t) => at(f, keyOf(t)) >= 0).map((t) => ({ one: `${t.name}[${keyOf(t)}]`, many: `${f.name}[${keyOf(t)}]` })));

/** What each shared table is narrowed to: the keys that are left in. A table that isn’t named keeps every row. */
export type Filter = Record<string, Value[]>;
export const inFilter = (t: Table, f: Filter): Value[][] =>
  t.fact ? t.rows.filter((r) => SHARED.every((d) => !f[d.name] || at(t, keyOf(d)) < 0 || f[d.name].includes(r[at(t, keyOf(d))]))) : t.rows.filter((r) => !f[t.name] || f[t.name].includes(r[at(t, keyOf(t))]));
/** The keys of the rows of a shared table that pass a test, such as every group in one split. */
export const keysWhere = (name: string, column: string, value: Value): Value[] => {
  const t = tableOf(name);
  return t.rows.filter((r) => r[at(t, column)] === value).map((r) => r[at(t, keyOf(t))]);
};

// ---------- The 2024 file ----------

/** Its twelve tables, under the names and with the row counts they have in the file, and where each one’s figures sit now. */
export const FILE_2024: { name: string; rows: number; time?: string; place?: string; chart: number; now: string }[] = [
  { name: "Suicide-rates-state-Gender-wise", rows: 80, time: "Period", place: "State", chart: 1, now: "Deaths" },
  { name: "Suicide-rates-state-wise", rows: 80, time: "Period", place: "State", chart: 2, now: "Deaths" },
  { name: "Suicide-rates-state-Age-wise", rows: 200, time: "Years", place: "State", chart: 3, now: "Deaths" },
  { name: "Suicide-rates-state-Remoteness-wise", rows: 90, time: "Years", place: "State", chart: 4, now: "Deaths" },
  { name: "No-GP-Visit", rows: 48, place: "State", chart: 5, now: "Survey answers" },
  { name: "No-counc-visit", rows: 48, place: "States", chart: 6, now: "Survey answers" },
  { name: "Racial-prej", rows: 24, time: "Year", place: "States", chart: 7, now: "Survey answers" },
  { name: "Kessler-5-Psych-distress-level", rows: 51, time: "Year", place: "State", chart: 8, now: "Survey answers" },
  { name: "Life-expectancy-difference", rows: 24, time: "Year Range", chart: 9, now: "Life expectancy" },
  { name: "Life exp - LR Estimates", rows: 4, time: "Year Range", chart: 10, now: "Life expectancy" },
  { name: "Life-expectancy-1", rows: 144, time: "Period", chart: 11, now: "Life expectancy" },
  { name: "Life-expectancy", rows: 48, time: "Period", chart: 0, now: "Life expectancy" },
];
