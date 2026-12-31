// What a chart, or a measure on its own, asks the model for: the filters that reach it, and what it gives under them.
import { AGES, BY_AGE, COUNSELLOR, GP, LIFE_NON, LIFE_PERIODS, MEASURED, PLACES, PREJUDICE_YEARS, REASONS, SEXES, SPLIT_FROM, WINDOWS } from "./data.ts";
import { CHARTS, chartOf } from "./charts.ts";
import type { State } from "./demo.ts";
import { factsFor } from "./faults.ts";
import { JOINS, tableOf, ALL_GROUPS, AUSTRALIA, HIGH, MET, MISSED_COUNSELLOR, MISSED_GP, US, inFilter, keysWhere, type Filter, type Table, type Value } from "./tables.ts";
import { MEASURES, chain, type MeasureName } from "./measures.ts";
import { inWords, lifeFor, placeName, start } from "./model.ts";
import { REASON_SAYS, topReason, windowOf } from "./report.ts";
import { plainSum, shownAs, valueOf } from "./values.ts";

/** The stop of the data flow where the model stands. */
export const MODEL = 3;

/** The measure on show: the one pressed, or the one behind the chart. */
export const measureOf = (s: State): MeasureName => (MEASURES[s.measure as MeasureName] ? (s.measure as MeasureName) : chartOf(s.chart).measure);

const tableIn = (column: string): string => column.slice(0, column.indexOf("["));
/** What a chart or a measure reads: its measures, their columns and the tables those sit in. */
export function reads(s: State): { measures: Set<string>; columns: Set<string>; tables: Set<string> } {
  const c = chartOf(s.chart);
  const alone = s.measure !== "";
  const measures = new Set((alone ? [measureOf(s)] : [c.measure, ...c.also]).flatMap(chain));
  const columns = new Set([...(alone ? [] : c.by), ...[...measures].flatMap((m) => MEASURES[m].columns)]);
  // This one counts the rows of all three tables, whatever they hold
  if (measures.has("Rows with no place")) for (const t of ["Deaths", "Survey answers", "Life expectancy"]) columns.add(`${t}[Place]`);
  if (measures.has("Place shown")) columns.add("Life expectancy[Place]");
  const tables = new Set([...columns].map(tableIn));
  // The filters reach the tables of figures through the ones they share
  for (const j of JOINS)
    if (tables.has(tableIn(j.many))) {
      tables.add(tableIn(j.one));
      columns.add(j.one).add(j.many);
    }
  return { measures, columns, tables };
}

const NEWEST_LIFE = LIFE_PERIODS[MEASURED - 1];
export const LAST_LIFE = LIFE_PERIODS[LIFE_PERIODS.length - 1];
const split = (name: string): Value[] => keysWhere("Groups", "Split", name);
const run = (first: number, n: number): number[] => Array.from({ length: n }, (_, i) => first + i);
const lifeKey = (s: State): string => (lifeFor(s.place).own ? PLACES[s.place].short : AUSTRALIA);
/** The largest age group of the place on the tape. */
const topAge = (s: State): number => AGES.reduce((best, _, i) => (BY_AGE[i][s.years][s.place] > BY_AGE[best][s.years][s.place] ? i : best), 0);

/** Three charts share a measure with another one. While one of them is traced, the example is its own. */
const [COUNSELLING, MEETING] = [6, 7];
const traced = (s: State): number => (s.measure ? 0 : s.chart);
const missed = (s: State): [typeof GP, number] => (traced(s) === COUNSELLING ? [COUNSELLOR, MISSED_COUNSELLOR] : [GP, MISSED_GP]);

/** One measure on its own, as a card would ask for it. */
function alone(name: MeasureName, s: State): Filter {
  const now = { Periods: [WINDOWS[windowOf(s)]], Places: [PLACES[s.place].short] };
  const [Places, People] = [now.Places, [US]];
  const life = { Places: [lifeKey(s)], People, Groups: [SEXES[s.sex]] };
  switch (name) {
    case "Share of deaths":
      return { ...now, People, Groups: [AGES[topAge(s)]] };
    case "Rate ratio":
      return { ...now, Groups: [ALL_GROUPS] };
    case "Number of people": {
      const [asked, first] = missed(s);
      return { Places, People, Answers: [first + 1 + topReason(asked, s.place)] };
    }
    case "Share of people":
    case "Margin of error":
      return traced(s) === MEETING ? { Periods: PREJUDICE_YEARS.slice(-1), Places, People, Answers: [MET] } : { Places, People, Answers: [HIGH] };
    case "Share ratio":
      return { Places, Answers: [HIGH] };
    case "Place shown":
      return { Places };
    case "Life expectancy (years)":
    case "Lower limit":
    case "Upper limit":
    case "Gap in years":
      return { Periods: [NEWEST_LIFE], ...life };
    case "Estimated gap":
    case "Straight-line gap":
      return { Periods: [LAST_LIFE], ...life };
    case "Limits out of order":
    case "Off the published total":
    case "Rows with no place":
      return {};
    default:
      return { ...now, People, Groups: [ALL_GROUPS] };
  }
}
/** The filters behind what is on show: every bar or point of the open chart, or one measure on its own. */
export function filterOf(s: State): Filter {
  if (s.measure) return alone(measureOf(s), s);
  const five = WINDOWS.slice(SPLIT_FROM);
  const now = [WINDOWS[windowOf(s)]];
  const Places = [PLACES[s.place].short];
  const People = [US];
  const measured = LIFE_PERIODS.slice(0, MEASURED);
  switch (s.chart) {
    case 1:
      return { Periods: five, Places, People, Groups: split("Sex") };
    case 2:
      return { Periods: now, Places: keysWhere("Places", "Kind", "Place"), People, Groups: [ALL_GROUPS] };
    case 3:
      return { Periods: now, Places, People, Groups: split("Age") };
    case 4:
      return { Periods: five, Places, People, Groups: split("Remoteness") };
    case 5:
      return { Places, People, Answers: run(MISSED_GP + 1, REASONS.length) };
    case 6:
      return { Places, People, Answers: run(MISSED_COUNSELLOR + 1, REASONS.length) };
    case 7:
      return { Places, Answers: [MET] };
    case 8:
      return { Places, Answers: [HIGH] };
    case 9:
      return { Periods: measured, Places: [lifeKey(s)], People, Groups: split("Sex") };
    case 10:
      return { Periods: LIFE_PERIODS, Places: [lifeKey(s)], People, Groups: split("Sex") };
    case 11:
      return { Periods: measured, Places: [lifeKey(s)], Groups: [SEXES[s.sex]] };
    default:
      return { Periods: now, Places, Groups: [ALL_GROUPS] };
  }
}

/** The measure under the filter of one card, with any fault in the rows. */
export const valueHere = (name: MeasureName, s: State): Value => valueOf(name, alone(name, s), factsFor(s));

/** Which charts a measure ends up in. */
export const feeds = (name: MeasureName): number[] => CHARTS.filter((c) => [c.measure, ...c.also].some((m) => chain(m).includes(name))).map((c) => c.n);

/** Where and when the worked example is. */
export function contextOf(name: MeasureName, s: State): string {
  const f = alone(name, s);
  const { place } = lifeFor(s.place);
  if (!f.Places) return "The whole model";
  const where = MEASURES[name].folder < 2 || name === "Place shown" ? placeName(s.place) : placeName(place);
  const when = f.Periods ? `, ${f.Periods[0]}` : "";
  const who = MEASURES[name].folder > 1 && f.Groups ? `, ${f.Groups[0]}`.toLowerCase() : "";
  return `${where}${when}${who}`;
}

/** The measure worked out by hand, on the rows its filter leaves in. */
export function worked(name: MeasureName, s: State): string {
  const f = alone(name, s);
  const v = (m: MeasureName, g: Filter = f): Value => valueOf(m, g, factsFor(s));
  const n = (m: MeasureName, g: Filter = f): number => v(m, g) as number;
  const said = `<b>${shownAs(name, v(name))}</b>`;
  const short = PLACES[s.place].short;
  const here = start(inWords(s.place));
  const all = { ...f, Groups: [ALL_GROUPS] };
  switch (name) {
    case "Suicide deaths": {
      const plain = plainSum(short);
      return `Add up all ${plain.rows} rows for ${inWords(s.place)} and you get ${shownAs(name, plain.sum)}. One period and one split give ${said}`;
    }
    case "Share of deaths": {
      const group = f.Groups[0] as string;
      const whole = AGES.reduce((sum, _, i) => sum + BY_AGE[i][s.years][s.place], 0);
      return `Ages ${group}: ${n("Suicide deaths")} ÷ ${whole} = ${said}`;
    }
    case "Rank by deaths": {
      const more = n(name) - 1;
      return `${more ? `${more} ${more === 1 ? "place has" : "places have"}` : "No place has"} more than ${shownAs("Suicide deaths", n("Suicide deaths"))}, so ${said}`;
    }
    case "Rate per 100,000":
      return v(name) === null ? `No rate is published for ${inWords(s.place)}. ${said}` : `${said}, read from one row`;
    case "Rate shown":
      return v("Rate per 100,000") === null ? `Nothing is published for ${inWords(s.place)}, so the five places stand in: ${said}` : `${here} has a rate of its own: ${said}`;
    case "Rate ratio": {
      const [a, b] = ["Focus", "Comparison"].map((r) => n("Rate shown", { ...all, People: keysWhere("People", "Role", r) }));
      return `${a.toFixed(1)} ÷ ${b.toFixed(1)} = ${said}`;
    }
    case "Number of people":
      return `1,000 × ${n(name) / 1000} = ${said} people. The top named reason was ${REASON_SAYS[topReason(missed(s)[0], s.place)]}`;
    case "Share of people":
      return `${said} ${traced(s) === MEETING ? "met racial prejudice in six months" : "in high distress"}, read from one row`;
    case "Margin of error":
      return `${said}, so between ${(n("Share of people") - n(name)).toFixed(1)}% and ${(n("Share of people") + n(name)).toFixed(1)}%`;
    case "Share ratio": {
      const [a, b] = ["Focus", "Comparison"].map((r) => n("Share of people", { ...f, People: keysWhere("People", "Role", r) }));
      return `${a} ÷ ${b} = ${said}`;
    }
    case "Place shown":
      return lifeFor(s.place).own ? `It has figures of its own: ${said}` : `It has no rows in Life expectancy: ${said}`;
    case "Life expectancy (years)":
      return `${said} years, read from one row`;
    case "Lower limit":
    case "Upper limit":
      return `${said}, for a life expectancy of ${n("Life expectancy (years)").toFixed(1)}`;
    case "Gap in years": {
      const [us, them] = [n("Life expectancy (years)"), LIFE_NON[s.sex][MEASURED - 1][lifeFor(s.place).at]];
      return `Published as ${said}. The two charts say ${them.toFixed(1)} − ${us.toFixed(1)} = ${(them - us).toFixed(1)}`;
    }
    case "Estimated gap":
      return `${said} years, if the straight line holds`;
    case "Straight-line gap":
      return `The line through the four measured gaps reaches ${said}. The Commission says ${shownAs(name, n("Estimated gap"))}`;
    case "Limits out of order":
      return `${said} of ${tableOf("Life expectancy").rows.length} rows${n(name) ? ". Two limits have changed places" : ""}`;
    case "Off the published total":
      return `Five places over ten periods: ${said} off`;
    case "Rows with no place":
      return `${said} of ${factsFor(s).reduce((sum, t) => sum + t.rows.length, 0)} rows`;
  }
}

/** A check passes when nothing is wrong. The straight line passes within 0.1 of a year of the Commission’s. */
export function passes(name: MeasureName, s: State): boolean {
  const v = valueHere(name, s) as number;
  if (name !== "Straight-line gap") return v === 0;
  return Math.abs(v - (valueOf("Estimated gap", alone(name, s), factsFor(s)) as number)) < 0.1;
}

/** The rows a filter leaves in, the newest period and the place on the tape first. */
export function rowsOf(t: Table, f: Filter, s: State): Value[][] {
  const order = new Map(tableOf("Periods").rows.map((r) => [r[0], r[2] as number]));
  const mine = PLACES[s.place].short;
  return inFilter(t, f)
    .map((r, i): [Value[], number] => [r, i])
    .sort(([a, i], [b, j]) => order.get(b[0])! - order.get(a[0])! || +(b[1] === mine) - +(a[1] === mine) || i - j)
    .map(([r]) => r);
}
