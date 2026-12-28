// What must hold however the handbook is cut. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { LENGTHS, OLD_PAGES, PAGES, SIZE, WORDS, cut, outcome, passages, results, span, type Share, type Span, type Way } from "./model.ts";

const SHARES: Share[] = [0, 10, 20];
const WAYS: Way[] = SHARES.flatMap((share) => ([0, 1] as const).flatMap((old) => LENGTHS.map((length) => ({ length, share, k: 3, by: "meaning" as const, other: 0 as const, old }))));
const named = (w: Way): string => `${w.length} words, ${w.share}% repeated${w.old ? ", with last year’s pages" : ""}`;

/** The planted bug: the last few words, too few to fill a passage, are dropped. */
const short = ([first, last]: Span, length: number, share: number): Span[] => cut([first, last], length, share).filter(([a, b]) => b - a + 1 === length);

export const checks: CheckSet = {
  title: "Checks on the cutting",
  over: `${WAYS.length} ways to cut the handbook`,
  bug: "Plant a bug: drop the last passage if it isn’t full",
  run(bug) {
    const list: Check[] = [];
    const each = (name: string, holds: (w: Way, all: Span[]) => boolean): void => {
      const bad = WAYS.filter((w) => !holds(w, bug ? [...short([0, SIZE - 1], w.length, w.share), ...(w.old ? short([SIZE, WORDS.length - 1], w.length, w.share) : [])] : passages(w)));
      list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${named(bad[0])}.` : "", unit: ["way", "ways"] });
    };
    const last = (w: Way): number => (w.old ? WORDS.length : SIZE);
    each("Every word of the handbook is in at least one passage", (w, all) => new Set(all.flatMap(span)).size === last(w));
    each("Each passage repeats exactly its share of the one before", (w, all) =>
      all.every(([a], i) => !i || a === SIZE || all[i - 1][1] - a + 1 === Math.round((w.length * w.share) / 100)),
    );
    each("No passage is too long, and none runs from this year’s pages into last year’s", (w, all) => all.every(([a, b]) => b - a < w.length && (b < SIZE || a >= SIZE)));
    each("Put back together without the repeats, the passages give the same text", (w, all) => {
      let next = 0;
      const text = all.flatMap(([a, b]) => {
        const part = WORDS.slice(Math.max(a, next), b + 1);
        next = b + 1;
        return part;
      });
      const pages = [...PAGES, ...(w.old ? OLD_PAGES : [])].flatMap((p) => p.words);
      return text.join(" ") === pages.join(" ");
    });
    each("Reading more passages never loses an answer", (w) => (w.old ? true : results(w).every((r, q) => outcome({ ...w, k: 5 }, q).found >= r.found && r.found >= outcome({ ...w, k: 1 }, q).found)));
    return list;
  },
};
