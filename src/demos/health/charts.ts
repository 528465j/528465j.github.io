// The eleven charts and the key numbers above them, numbered the same way everywhere on the page.
import type { MeasureName } from "./measures.ts";

export interface Page {
  name: string;
  brief: string;
  /** What the page is for, in a policymaker’s words. */
  asks: string;
}
export const PAGES: Page[] = [
  { name: "Suicide analysis", brief: "Suicide", asks: "Who is most at risk, and where?" },
  { name: "Areas of focus", brief: "Focus", asks: "What stands between people and care?" },
  { name: "Life expectancy", brief: "Life", asks: "Is the gap closing?" },
];

export interface Chart {
  /** Its blue number. */
  n: number;
  /** The page it is on. The key numbers are on all three. */
  page: number | null;
  title: string;
  /** What a reader would ask of it. */
  ask: string;
  measure: MeasureName;
  /** Other measures it shows. */
  also: MeasureName[];
  /** The columns it is split by. */
  by: string[];
  /** How to read it, where the picture alone doesn’t say. */
  how: string;
  /** How the 2024 page drew it, where this copy does something else, and why. */
  was?: string;
}

const PLACE = "Places[Place]";
const PERIOD = "Periods[Period]";
const PEOPLE = "People[People]";
const GROUP = "Groups[Group]";
const ANSWER = "Answers[Answer]";
export const CHARTS: Chart[] = [
  { n: 1, page: 0, title: "Suicide deaths by sex", ask: "Is it men or women?", measure: "Suicide deaths", also: [], by: [PERIOD, GROUP], how: "Each point covers five years, and shares four of them with the next. So follow the line, and never add the points up.", was: "Time runs left to right here. The 2024 page began with the newest period." },
  { n: 2, page: 0, title: "Suicide deaths by state and territory", ask: "Where are the most deaths, and where is the risk highest?", measure: "Suicide deaths", also: ["Rate per 100,000"], by: [PLACE], how: "A count says how much support a place needs. A rate says how high the risk is for each person there. Press a place to move the whole page to it.", was: "One scale from light to dark, in place of the 2024 map’s colour for each count." },
  { n: 3, page: 0, title: "Suicide deaths by age group", ask: "Which ages?", measure: "Suicide deaths", also: ["Share of deaths"], by: [GROUP], how: "The groups aren’t the same width: 18 to 24 covers seven years, and 25 to 34 covers ten.", was: "Bars in place of the 2024 ring, because the groups are close in size." },
  { n: 4, page: 0, title: "Suicide deaths by remoteness", ask: "City, regional or remote?", measure: "Suicide deaths", also: [], by: [GROUP, PERIOD], how: "Each kind of area has its own five periods, on one scale. The dark column is the period picked above. The published areas can add up to a few more or fewer than the published total." },
  { n: 5, page: 1, title: "Why people didn’t see a GP", ask: "What stops people seeing a doctor?", measure: "Number of people", also: [], by: [ANSWER], how: "One person can give several reasons, so the bars add up to more than the people. Too few people gave the striped ones to be sure.", was: "The 2024 chart also had everyone who went, or had no need to. This one keeps to the reasons." },
  { n: 6, page: 1, title: "Why people didn’t see a counsellor", ask: "What stops people getting support?", measure: "Number of people", also: [], by: [ANSWER], how: "The same reasons, in the same order and on the same scale as the GP chart, so the two can be read across." },
  { n: 7, page: 1, title: "Racial prejudice in the past 6 months", ask: "Is it getting better?", measure: "Share of people", also: ["Margin of error"], by: [PERIOD, PEOPLE], how: "The upright lines are 95% margins. Where two of them overlap by a lot, the survey can’t tell the figures apart." },
  { n: 8, page: 1, title: "Psychological distress", ask: "How much more common is it?", measure: "Share of people", also: ["Margin of error", "Share ratio"], by: [PEOPLE, ANSWER], how: "Both groups were asked the same five questions, called the Kessler 5. The whole bar is every adult in the group.", was: "Two bars in place of the 2024 pie, so both groups show at once." },
  { n: 9, page: 2, title: "Gap in life expectancy", ask: "Where is the gap widest?", measure: "Gap in years", also: ["Place shown"], by: [PERIOD, GROUP, PLACE], how: "The left side is one place over time. The right side is every place with figures, in 2020 to 2022, with its 95% limits." },
  { n: 10, page: 2, title: "If the line keeps going", ask: "Will the gap close in time?", measure: "Estimated gap", also: ["Gap in years"], by: [PERIOD, GROUP], how: "Dots are measured. The dashed part carries their straight line to 2030 to 2032, the way the Commission does. It is a sum, not a forecast." },
  { n: 11, page: 2, title: "Life expectancy at birth", ask: "Who is catching up with whom?", measure: "Life expectancy (years)", also: ["Lower limit", "Upper limit"], by: [PERIOD, PEOPLE], how: "The pale band is the 95% limits for Aboriginal and Torres Strait Islander people. None are published for non-Indigenous people." },
  { n: 12, page: null, title: "Key numbers", ask: "What should I know first?", measure: "Rate ratio", also: ["Rank by deaths"], by: [], how: "Four numbers for the place on the tape, before any chart. Orange always means the gap between the two groups." },
];
export const chartOf = (n: number): Chart => CHARTS[n - 1];
export const KEYS = 12;
