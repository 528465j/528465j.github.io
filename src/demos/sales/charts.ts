// The eight charts, numbered the same way everywhere on the page: in the report, the model, the code and the questions.
import type { MeasureName } from "./measures.ts";

export interface Page {
  name: string;
  /** What the page is for, in a store leader’s words. */
  asks: string;
}
export const PAGES: Page[] = [
  { name: "Targets | Cohort", asks: "Where do we stand?" },
  { name: "Pace | Runrate", asks: "Will we make it?" },
  { name: "Trend", asks: "Which way is it going?" },
];

export interface Chart {
  /** Its yellow number. */
  n: number;
  /** The page it is on. The star rating is on all three. */
  page: number | null;
  title: string;
  /** A second line in its title band. */
  under?: string;
  /** What a store leader would ask. */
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

const PRODUCT = "Products[Core Product]";
const MONTH = "Calendar[Months]";
export const CHARTS: Chart[] = [
  { n: 1, page: 0, title: "Target Achievement (%)", ask: "Which targets have we reached?", measure: "Target Achievement (%)", also: [], by: [PRODUCT], how: "Units sold as a share of the target. Light green runs up to 100%, and dark green is everything past it. Red hasn’t reached its target yet." },
  { n: 2, page: 0, title: "Product Required Daily Run Rate", under: "Focus on highest", ask: "What do we push today?", measure: "Required Run Rate", also: [], by: [PRODUCT], how: "The units still needed, shared over the days left. The biggest block needs the most each day, and a product that reaches its target drops off." },
  { n: 3, page: 0, title: "Target achievement (%) & Cohort (%)", ask: "Is it us, or everyone?", measure: "Target Achievement (%)", also: ["Cohort (%)"], by: [PRODUCT], how: "The bar is this store, and the black mark is its cohort. Green is ahead of the cohort, and red is behind it.", guess: "The cohort is every store of the same kind, added together." },
  { n: 4, page: 0, title: "Points achieved", under: "by Core Product", ask: "What has it earned us?", measure: "Points achieved", also: [], by: [PRODUCT], how: "Each product is worth a set number of points. It gives them all once it reaches its target, and none before." },
  { n: 5, page: 1, title: "PACE Analysis", ask: "Will we get there at this rate?", measure: "PACE (%)", also: ["Projection", "Target"], by: [PRODUCT], how: "The projection carries the daily rate so far to the end of the period. PACE is that projection as a share of the target, which is the blue line." },
  { n: 6, page: 1, title: "Current Run Rate vs Required Run Rate", ask: "Are we selling fast enough?", measure: "Current Run Rate", also: ["Required Run Rate"], by: [PRODUCT], how: "Light green is the rate the target still needs, and dark green is the rate above that. All dark green has reached its target. Red is too slow to get there." },
  { n: 7, page: 2, title: "Trend - Actual vs Target", ask: "Is it getting better?", measure: "Actual", also: ["Target"], by: [PRODUCT, MONTH], how: "The green line is what the store sold each month, and the red dots are what it was asked for. This copy draws both on one scale." },
  { n: 8, page: null, title: "Star rating", ask: "How many stars is that?", measure: "Star rating", also: [], by: [], how: "One rating for the whole store, on every page.", guess: "It follows the points." },
];
export const chartOf = (n: number): Chart => CHARTS[n - 1];
