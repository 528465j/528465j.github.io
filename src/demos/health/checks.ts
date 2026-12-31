// What must hold for every published figure once it has gone through the star schema. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { num } from "../lib/html.ts";
import { AGES, ALL, BY_AGE, BY_AREA, BY_SEX, COUNSELLOR, DEATHS, DISTRESS, DISTRESS_NON, ESTIMATE, GAP, GP, LIFE, LIFE_NON, LIFE_PERIODS, LIFE_PLACES, MEASURED, PLACES, PREJUDICE, PREJUDICE_NON, PREJUDICE_YEARS, RATE, RATE_NON, SEXES, SPLIT_FROM, WINDOWS } from "./data.ts";
import type { MeasureName } from "./measures.ts";
import { onLine, placeName, totalOff } from "./model.ts";
import { ALL_GROUPS, AREAS_BRIEF, AUSTRALIA, EVERYONE, HIGH, MET, MISSED_COUNSELLOR, MISSED_GP, THEM, US, type Filter } from "./tables.ts";
import { valueOf } from "./values.ts";

/** One published figure, and how the model is asked for it. */
export interface Case {
  measure: MeasureName;
  filter: Filter;
  published: number;
  about: string;
}
function every(): Case[] {
  const out: Case[] = [];
  const add = (measure: MeasureName, filter: Filter, published: number | null, about: string): void => void (published === null || out.push({ measure, filter, published, about }));
  const short = (p: number): string => (p === ALL ? AUSTRALIA : PLACES[p].short);
  WINDOWS.forEach((period, w) =>
    PLACES.forEach((place, p) => {
      const here = { Periods: [period], Places: [place.short] };
      const about = `${place.name}, ${period}`;
      add("Suicide deaths", { ...here, People: [US], Groups: [ALL_GROUPS] }, DEATHS[w][p], about);
      add("Rate per 100,000", { ...here, People: [US], Groups: [ALL_GROUPS] }, RATE[w][p], about);
      add("Rate per 100,000", { ...here, People: [THEM], Groups: [ALL_GROUPS] }, RATE_NON[w][p], about);
      const split = w - SPLIT_FROM;
      if (split < 0) return;
      const groups: [readonly string[], (number | null)[][][]][] = [[SEXES, BY_SEX], [AGES, BY_AGE], [AREAS_BRIEF, BY_AREA]];
      for (const [names, rows] of groups) names.forEach((group, i) => add("Suicide deaths", { ...here, People: [US], Groups: [group] }, rows[i][split][p], `${group}, ${about}`));
    }),
  );
  PLACES.forEach((place, p) => {
    const here = { Places: [place.short] };
    add("Share of people", { ...here, People: [US], Answers: [HIGH] }, DISTRESS.share[p], `High distress, ${place.name}`);
    add("Share of people", { ...here, People: [THEM], Answers: [HIGH] }, DISTRESS_NON.share[p], `High distress, ${place.name}`);
    add("Share of people", { ...here, People: [US], Answers: [MISSED_GP] }, GP.share[p], `Missed a GP, ${place.name}`);
    add("Share of people", { ...here, People: [US], Answers: [MISSED_COUNSELLOR] }, COUNSELLOR.share[p], `Missed a counsellor, ${place.name}`);
    PREJUDICE_YEARS.forEach((year, i) => {
      add("Share of people", { ...here, Periods: [year], People: [US], Answers: [MET] }, PREJUDICE[i].share[p], `Racial prejudice, ${place.name}, ${year}`);
      add("Share of people", { ...here, Periods: [year], People: [EVERYONE], Answers: [MET] }, PREJUDICE_NON[i].share[p], `Racial prejudice, ${place.name}, ${year}`);
    });
  });
  LIFE_PERIODS.forEach((period, t) =>
    LIFE_PLACES.forEach((p, at) =>
      SEXES.forEach((sex, x) => {
        const here = { Periods: [period], Places: [short(p)], Groups: [sex] };
        const about = `${sex}, ${placeName(p)}, ${period}`;
        add("Estimated gap", { ...here, People: [US] }, ESTIMATE[x][t][at], about);
        if (t >= MEASURED) return;
        add("Life expectancy (years)", { ...here, People: [US] }, LIFE[x][t][at][0], about);
        add("Life expectancy (years)", { ...here, People: [THEM] }, LIFE_NON[x][t][at], about);
        add("Gap in years", { ...here, People: [US] }, GAP[x][t][at], about);
      }),
    ),
  );
  return out;
}
export const CASES = every();

/** What a plain sum gives: every period that has started so far, on top of each other. */
const plain = (c: Case): number => {
  const last = WINDOWS.indexOf(c.filter.Periods?.[0] as string);
  return WINDOWS.slice(0, last + 1).reduce((n, period) => n + ((valueOf(c.measure, { ...c.filter, Periods: [period] }) as number | null) ?? 0), 0);
};

const check = (name: string, broken: string[], unit: [string, string]): Check => ({ name, bad: broken.length, first: broken.length ? `First failure: ${broken[0]}` : "", unit });

export const checks: CheckSet = {
  title: "Checks on every figure",
  over: `${num(CASES.length)} published figures, each one asked of the star schema`,
  bug: "Plant a bug: add up the periods that overlap",
  run(bug) {
    const given = CASES.map((c) => (bug && c.measure === "Suicide deaths" ? plain(c) : (valueOf(c.measure, c.filter) as number | null)));
    const apart = CASES.flatMap((c, i) => (given[i] === c.published ? [] : [`${c.about}. The model gives ${given[i] === null ? "nothing" : num(given[i]!)}, and ${num(c.published)} was published.`]));
    const totals = WINDOWS.flatMap((period, w) => (totalOff(DEATHS[w]) ? [`${period} is ${Math.abs(totalOff(DEATHS[w]))} off.`] : []));
    const cells = SEXES.flatMap((sex, x) => LIFE_PLACES.flatMap((p, at) => LIFE_PERIODS.map((period, t) => ({ x, at, t, about: `${sex}, ${placeName(p)}, ${period}` }))));
    const outside = cells.filter(({ x, at, t }) => t < MEASURED && (LIFE[x][t][at][0] < LIFE[x][t][at][1] || LIFE[x][t][at][0] > LIFE[x][t][at][2])).map((c) => `${c.about}.`);
    const line = cells.filter(({ x, at, t }) => Math.abs(onLine(x, at, t) - ESTIMATE[x][t][at]) >= 0.1).map((c) => `${c.about}.`);
    return [
      check("The model gives back every figure as it was published", apart, ["figure", "figures"]),
      check("Five places add up to the total published with them, in all ten periods", totals, ["period", "periods"]),
      check("Every life expectancy sits between its two limits", outside, ["figure", "figures"]),
      check("The straight line stays within 0.1 of a year of the Commission’s own", line, ["point", "points"]),
    ];
  },
};
