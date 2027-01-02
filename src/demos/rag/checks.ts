// What must hold however the guides are cut. Runs in the build, in the tests and on the page.
import type { Check, CheckSet } from "../lib/checks.ts";
import { LENGTHS, OLD_PAGES, PAGES, WORDS, chunks, cut, inside, outcome, results, span, type Page, type Share, type Span, type Way } from "./model.ts";

const SHARES: Share[] = [0, 10, 20];
const WAYS: Way[] = SHARES.flatMap((share) => ([0, 1] as const).flatMap((old) => LENGTHS.map((length) => ({ length, share, k: 3, by: "meaning" as const, other: 1 as const, old }))));
const named = (w: Way): string => `${w.length} words, ${w.share}% repeated${w.old ? ", with last year’s guides" : ""}`;
const guides = (w: Way): Page[] => [...PAGES, ...(w.old ? OLD_PAGES : [])];

/** The planted bug: the last few words of a guide, too few to fill a chunk, are dropped. */
const short = (at: Span, length: number, share: number): Span[] => cut(at, length, share).filter(([a, b]) => b - a + 1 === length);

export const checks: CheckSet = {
  title: "Checks on the cutting",
  over: `${WAYS.length} ways to cut the guides`,
  bug: "Plant a bug: drop a guide’s last chunk if it isn’t full",
  run(bug) {
    const list: Check[] = [];
    const each = (name: string, holds: (w: Way, all: Span[]) => boolean): void => {
      const bad = WAYS.filter((w) => !holds(w, bug ? guides(w).flatMap((p) => short(p.at, w.length, w.share)) : chunks(w)));
      list.push({ name, bad: bad.length, first: bad[0] ? `First failure: ${named(bad[0])}.` : "", unit: ["way", "ways"] });
    };
    /** The guide that a chunk begins in. */
    const home = (w: Way, c: Span): Page => guides(w).find((p) => inside(c[0], p.at))!;
    each("Every word of the guides is in at least one chunk", (w, all) => new Set(all.flatMap(span)).size === guides(w).at(-1)!.at[1] + 1);
    each("Each chunk repeats exactly its share of the one before", (w, all) =>
      all.every((c, i) => c[0] === home(w, c).at[0] || (i > 0 && all[i - 1][1] - c[0] + 1 === Math.round((w.length * w.share) / 100))),
    );
    each("No chunk is too long, and none runs from one guide into the next", (w, all) => all.every((c) => c[1] - c[0] < w.length && c[1] <= home(w, c).at[1]));
    each("Put back together without the repeats, the chunks give the same guides", (w, all) => {
      let next = 0;
      const text = all.flatMap(([a, b]) => {
        const part = WORDS.slice(Math.max(a, next), b + 1);
        next = b + 1;
        return part;
      });
      return text.join(" ") === guides(w).flatMap((p) => p.words).join(" ");
    });
    each("Sending more chunks never loses an answer", (w) => (w.old ? true : results(w).every((r, q) => outcome({ ...w, k: 5 }, q).found >= r.found && r.found >= outcome({ ...w, k: 1 }, q).found)));
    return list;
  },
};
