// The draft beside its records, and a bar for each claim that covers the counts that keep it true.
import { count, esc, num, patch } from "../lib/html.ts";
import { BEST, CLAIMS, LAST, LEAST, MOST, NOW, claimsFor, counted, figures, judge, right, room, type Claim, type Result } from "./model.ts";

export interface Line {
  claim: Claim;
  result: Result;
  /** The sentence around the words that carry the claim. */
  before: string;
  words: string;
  after: string;
  /** The words that would be true, where the record has them. */
  fix: string;
  /** What the records say. */
  proof: string;
}

const one = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(1));

function proof({ line }: Claim, people: number | null): string {
  if (line === 7) return `${num(NOW.kilograms)} kilograms`;
  if (line === 8) return "No record of one";
  if (people === null) return "No count this year";
  const known = figures(people);
  if (line === 1) return count(people, "volunteer");
  if (line === 2) {
    const grew = known.get("percent more than last year")!;
    return `${LAST.volunteers} last year${grew ? `, so ${one(Math.abs(grew))}% ${grew > 0 ? "more" : "fewer"}` : " too"}`;
  }
  if (line === 3) return `${BEST.volunteers} in ${BEST.year}`;
  if (line === 4) return `${NOW.beds} beds, so ${known.get("volunteers for each bed")!.toFixed(1)} each`;
  if (line === 5) return `${num(NOW.hours)} hours, so ${known.get("hours each")!.toFixed(1)} each`;
  return `${NOW.new_volunteers} new, so ${known.get("percent new")!.toFixed(1)}%`;
}

export function read(people: number | null, exact: 0 | 1): Line[] {
  const known = figures(people);
  return claimsFor(exact).map((claim) => {
    const [before, words, after] = claim.words.split(/[{}]/);
    const result = judge(claim, known);
    return { claim, result, before, words, after, fix: result === "fixed" ? right(claim.line, people!, exact).words : "", proof: proof(claim, people) };
  });
}

const DONE: Record<Result, string> = { stays: "Stays", fixed: "Fixed", cut: "Cut" };
const LOOK: Record<Result, string> = { stays: "kept", fixed: "mended", cut: "gone" };
/** The draft as it would go out. Unchecked, every line looks as good as the next. */
export function draft(lines: Line[], checked: boolean, open: string): string {
  const row = ({ claim: { line }, result, before, words, after, fix, proof }: Line): string => {
    const said = !checked || result === "stays" ? before + words + after : result === "cut" ? `<s>${before}${words}${after}</s>` : `${before}<s>${words}</s> <ins>${fix}</ins>${after}`;
    return (
      `<tr data-k="l${line}" class="${checked ? LOOK[result] : "loose"}${open === `c${line}` ? " on" : ""}">` +
      `<td><button type="button" class="crit" data-set="${patch({ chip: `c${line}` })}" aria-expanded="${open === `c${line}`}" aria-controls="work-line" aria-label="How line ${line} is checked">${line}</button></td>` +
      `<th scope="row">${said}</th><td class="proofs">${checked ? proof : ""}</td><td class="done">${checked ? DONE[result] : "Not checked"}</td></tr>`
    );
  };
  return `<table class="draft" data-k="draft"><thead><tr><th scope="col">Line</th><th scope="col">The draft says</th><th scope="col">The records say</th><th scope="col">Result</th></tr></thead><tbody>${lines.map(row).join("")}</tbody></table>`;
}

/** The left and right edge of a count's own space on the tape, from 0 to 1. */
const SPAN = MOST - LEAST + 2;
export const at = (n: number): number => (n - LEAST + 1) / SPAN;

const SHORT = ["", "More than 40", "15% more", "Biggest yet", "About two a bed", "About 40 hours", "Almost half new"];
/** A row for each claim that rests on the count. Its bar is dark while the count is under it. */
export function bars(people: number | null, exact: 0 | 1, open: string, track: number, row: number): string {
  const small = track < 600;
  const html = claimsFor(exact)
    .filter(counted)
    .map((claim, i) => {
      const [least, most] = room(claim)!;
      const [from, to] = [at(least - 0.5), most === MOST ? 1 : at(most + 0.5)];
      const holds = people !== null && judge(claim, figures(people)) === "stays";
      const name = `<b>${claim.line}</b> ${SHORT[claim.line]}`;
      // The name goes before its bar, or after it where the tape is too short for that.
      const fits = from * track > (SHORT[claim.line].length + 2) * (small ? 6.4 : 7.8) + 8;
      const side = fits ? `right:${(100 * (1 - from)).toFixed(2)}%` : `left:${(100 * to).toFixed(2)}%`;
      const cls = `${holds ? " holds" : ""}${open === `c${claim.line}` ? " open" : ""}`;
      return (
        `<i class="room${cls}" data-k="r${claim.line}" style="left:${(100 * from).toFixed(2)}%;width:${(100 * (to - from)).toFixed(2)}%;top:${i * row + 3}px;height:${row - 6}px"></i>` +
        `<span class="room__name${cls}" data-k="n${claim.line}" style="${side};top:${i * row}px;line-height:${row}px">${name}</span>`
      );
    })
    .join("");
  return `<div class="rooms" data-k="rooms">${html}<span class="room__what" data-k="what" style="top:${row}px;line-height:${row}px">${small ? "Counts that keep it true" : "Each bar covers the counts that keep a claim true"}</span></div>`;
}

/** The claims and the records as tables. */
export function table(lines: Line[], people: number | null, years: { year: string; volunteers: number | null; new_volunteers: number; hours: number; beds: number; kilograms: number }[]): string {
  const span = (c: Claim): string => (c.below === null ? `${one(c.lowest)} or more` : `${+c.lowest.toFixed(3)} to under ${+c.below.toFixed(3)}`);
  const holds = (c: Claim): string => {
    if (!counted(c)) return c.line === 7 ? "Any" : "None";
    const [least, most] = room(c)!;
    return least === most ? `${least} only` : most === MOST ? `${least} or more` : `${least} to ${most}`;
  };
  return (
    `<thead><tr><th scope="col">Claim</th><th scope="col">Measured by</th><th scope="col">Its words allow</th><th scope="col">Holds at these counts</th><th scope="col">Result</th></tr></thead>` +
    `<tbody>${lines.map(({ claim, result, before, words, after }) => `<tr><th scope="row">${claim.line}. ${esc(before + words + after)}</th><td>${claim.measure}</td><td>${span(claim)}</td><td>${holds(claim)}</td><td>${DONE[result]}</td></tr>`).join("")}</tbody>` +
    `<tbody><tr><th scope="rowgroup" colspan="5">The garden’s records</th></tr>${years.map((y) => `<tr><th scope="row">${y.year}</th><td colspan="4">${y.volunteers === null ? "Volunteers not recorded" : `${y.volunteers} volunteers`}, ${y.new_volunteers} of them new; ${num(y.hours)} hours; ${y.beds} beds; ${num(y.kilograms)} kilograms given away</td></tr>`).join("")}</tbody>`
  );
}
export const TOTAL = CLAIMS.length;
