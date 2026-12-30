// The nine charts, numbered the same way everywhere on the page: in the report, the model, the code and the questions.
import type { MeasureName } from "./measures.ts";

export interface Page {
  name: string;
  title: string;
  /** What the page is for, in a manager's words. */
  asks: string;
}
export const PAGES: Page[] = [
  { name: "Overview", title: "SURVEY OVERVIEW", asks: "Where are we?" },
  { name: "Trend", title: "NPS Trend", asks: "Where are we heading?" },
  { name: "Adv Required", title: "Advocates Required", asks: "What do we do next?" },
];

export interface Chart {
  /** Its yellow number. */
  n: number;
  page: number;
  title: string;
  /** What a manager would ask. */
  ask: string;
  measure: MeasureName;
  /** Other measures it shows or colours by. */
  also: MeasureName[];
  /** The columns it is split by. */
  by: string[];
  /** How to read it, where the picture alone doesn't say. */
  how: string;
  /** The part of that which the pictures suggest but can’t prove. */
  guess?: string;
}
/** Not yet confirmed. The page can’t go live while any of these are on it. */
export const unsure = (): string => `<span class="unsure">To confirm</span>`;

const NAME = "Consultants[Consultant Name]";
const MONTH = "Calendar[Month]";
export const CHARTS: Chart[] = [
  { n: 1, page: 0, title: "Score (%)", ask: "Who needs help, and who can give it?", measure: "Score (%)", also: ["Stars"], by: [NAME], how: "Advocates less detractors, as a share of all surveys.", guess: "Colour is the star rating the score reaches." },
  { n: 2, page: 0, title: "Volume", ask: "How much is behind each score?", measure: "Volume", also: [], by: [NAME], how: "Each person’s share of the store’s surveys. A score from four surveys can swing on one answer." },
  { n: 3, page: 0, title: "Advocates/Passives/Detractors", ask: "What is holding a score down?", measure: "Number of Advocates", also: ["Number of Passives", "Number of Detractors"], by: [NAME], how: "Advocates answer 9 or 10, passives 7 or 8, and detractors 0 to 6." },
  { n: 4, page: 1, title: "Score Trend by Consultant", ask: "Who is slipping?", measure: "Score", also: ["Trend"], by: [NAME, MONTH], how: "Green if the last month beats the first, red if it falls short, grey if they match. A month with no surveys counts as 0." },
  { n: 5, page: 1, title: "Store Average Score Trend", ask: "Is the whole store getting better?", measure: "Store Average Score", also: [], by: [MONTH], how: "One score for the whole store, month by month.", guess: "It counts every survey once, whoever it was for." },
  { n: 6, page: 1, title: "Volatility by Consultant", ask: "Whose score can’t be relied on yet?", measure: "Volatility", also: ["Avg Score"], by: [NAME], how: "How steady each score is from month to month.", guess: "It is how far the monthly scores typically sit from their average. Dark green is high and steady, and red swings widely." },
  { n: 7, page: 2, title: "Advocates required to reach 3 stars", ask: "What gets everyone to 3 stars?", measure: "Advocates required to reach 3 stars", also: [], by: [NAME], how: "The fewest advocates in a row that lift the score to 40. Anyone already there drops off.", guess: "Pink is 10 or more." },
  { n: 8, page: 2, title: "Advocates required to reach 4 stars", ask: "What gets everyone to 4 stars?", measure: "Advocates required to reach 4 stars", also: [], by: [NAME], how: "The fewest advocates in a row that lift the score to 55. Anyone already there drops off.", guess: "Pink is 10 or more." },
  { n: 9, page: 2, title: "Advocates required to reach 5 stars", ask: "What gets everyone to 5 stars?", measure: "Advocates required to reach 5 stars", also: [], by: [NAME], how: "The fewest advocates in a row that lift the score to 70. Anyone already there drops off.", guess: "Pink is 10 or more." },
];
export const chartOf = (n: number): Chart => CHARTS[n - 1];
