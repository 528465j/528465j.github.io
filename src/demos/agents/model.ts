// A made-up garden's yearly report, drafted by a model, and the rule that lets each of its claims stay or not.
// Pure functions, no page code. The claims are the ones shown on the page.
import list from "./claims.json" with { type: "json" };

/** What one line of the draft claims, the measure that proves it, and the range its words allow. */
export interface Claim {
  line: number;
  /** The words that carry the claim are in braces. */
  words: string;
  measure: string;
  lowest: number;
  /** Up to, but not including. None where any higher figure is fine. */
  below: number | null;
}
export const CLAIMS: Claim[] = list;

export interface Year {
  year: string;
  /** Null when nobody recorded it. */
  volunteers: number | null;
  new_volunteers: number;
  hours: number;
  beds: number;
  kilograms: number;
}
export const YEAR = "2025-26";
/** The volunteers on record when the draft was written, and the ends of the tape. */
export const [WRITTEN, LEAST, MOST] = [46, 28, 72];
export const COUNTS = Array.from({ length: MOST - LEAST + 1 }, (_, i) => LEAST + i);
export const EARLIER: (Year & { volunteers: number })[] = [
  { year: "2022-23", volunteers: 31, new_volunteers: 31, hours: 1180, beds: 16, kilograms: 140 },
  { year: "2023-24", volunteers: 52, new_volunteers: 29, hours: 1930, beds: 20, kilograms: 265 },
  { year: "2024-25", volunteers: 40, new_volunteers: 11, hours: 1610, beds: 24, kilograms: 280 },
];
export const LAST = EARLIER.at(-1)!;
export const BEST = EARLIER.reduce((a, b) => (b.volunteers > a.volunteers ? b : a));
export const NOW: Year = { year: YEAR, volunteers: WRITTEN, new_volunteers: 21, hours: 1840, beds: 24, kilograms: 310 };

export type Figures = Map<string, number>;
/** What the records say, in the claims' own measures. A measure with no record is left out. */
export function figures(volunteers: number | null): Figures {
  const known: Figures = new Map([["kilograms given away", NOW.kilograms]]);
  if (volunteers === null) return known;
  return known
    .set("volunteers", volunteers)
    .set("percent more than last year", (100 * (volunteers - LAST.volunteers)) / LAST.volunteers)
    .set("volunteers above the best year before", volunteers - BEST.volunteers)
    .set("volunteers for each bed", volunteers / NOW.beds)
    .set("hours each", NOW.hours / volunteers)
    .set("percent new", (100 * NOW.new_volunteers) / volunteers);
}

/** The figure each claim names, for a check that allows no rounding. The others name none. */
const NAMED: Record<number, number> = { 2: 15, 4: 2, 5: 40, 6: 50, 7: 310 };
const HAIR = 0.005;
/** The same claims, with no room to round. */
export const EXACT: Claim[] = CLAIMS.map((c) => (c.line in NAMED ? { ...c, lowest: NAMED[c.line] - HAIR, below: NAMED[c.line] + HAIR } : c));
export const claimsFor = (exact: 0 | 1): Claim[] => (exact ? EXACT : CLAIMS);

export const within = (figure: number, { lowest, below }: Pick<Claim, "lowest" | "below">): boolean => figure >= lowest && (below === null || figure < below);

export type Result = "stays" | "fixed" | "cut";
/** The rule: no record, no claim. The right record but the wrong figure goes back to be fixed. */
export function judge(claim: Claim, known: Figures): Result {
  const figure = known.get(claim.measure);
  if (figure === undefined) return "cut";
  return within(figure, claim) ? "stays" : "fixed";
}

const NTH = ["", "biggest", "second-biggest", "third-biggest", "smallest"];
/** The words that would be true, and the range they allow. */
export function right(line: number, people: number, exact: 0 | 1): { words: string; lowest: number; below: number | null } {
  const known = figures(people);
  const near = (middle: number, half: number): { lowest: number; below: number } => ({ lowest: middle - half, below: middle + half });
  if (line === 1) return { words: String(people), ...near(people, 0.5) };
  if (line === 2) {
    const grew = known.get("percent more than last year")!;
    const whole = Math.round(grew);
    return { words: whole ? `${Math.abs(whole)}% ${whole > 0 ? "more" : "fewer"}` : "no more", ...near(whole, 0.5) };
  }
  if (line === 3) {
    const more = EARLIER.filter((y) => y.volunteers > people).length;
    const level = EARLIER.some((y) => y.volunteers === people) ? "equal " : "";
    const above = EARLIER.map((y) => y.volunteers).sort((a, b) => b - a);
    // Between the next smaller year and the next bigger one, counted from the best.
    return { words: `${level}${NTH[more + 1]} year${more === EARLIER.length ? " yet" : ""}`, lowest: (above[more] ?? 0) - BEST.volunteers, below: more ? above[more - 1] - BEST.volunteers : null };
  }
  if (line === 4) {
    const each = known.get("volunteers for each bed")!;
    if (exact) return { words: `${each.toFixed(1)} people`, ...near(+each.toFixed(1), 0.05) };
    const whole = Math.round(each);
    return { words: `about ${["no", "one", "two", "three"][whole]} ${whole === 1 ? "person" : "people"}`, ...near(whole, 0.5) };
  }
  if (line === 5) {
    const each = known.get("hours each")!;
    if (exact) return { words: `${each.toFixed(1)} hours`, ...near(+each.toFixed(1), 0.05) };
    const ten = 10 * Math.round(each / 10);
    return { words: `about ${ten} hours`, ...near(ten, 5) };
  }
  const share = Math.round(known.get("percent new")!);
  return { words: `${share}%`, ...near(share, 0.5) };
}

/** The counts of volunteers that keep a claim true, or nothing if none does. */
export function room(claim: Claim): [least: number, most: number] | null {
  const good = COUNTS.filter((n) => judge(claim, figures(n)) === "stays");
  return good.length ? [good[0], good.at(-1)!] : null;
}
/** Does the volunteer count decide this claim? The food bank's kilograms and the award don't need it. */
export const counted = (claim: Claim): boolean => !figures(null).has(claim.measure) && figures(WRITTEN).has(claim.measure);
