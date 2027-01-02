// Stage 3. One guide is cut into chunks that overlap, word by word. Then every guide is cut the same way.
import { esc } from "../../lib/html.ts";
import { again, cls, nth, pick, tries } from "../../lib/run.ts";
import { said } from "../answers.ts";
import type { State } from "../demo.ts";
import { GUIDES, KEPT } from "../extract.ts";
import { BEST, answers, type Setting } from "../assistant.ts";
import { PAGES, TESTS, WORDS, chunks, inside, results, type Span } from "../model.ts";
import { asked, big, choose, few, rule, sentences, setting, tile, type Scene } from "./common.ts";

const { length: LENGTH, share: SHARE } = setting({ formal: 0 });
export const REPEATED = Math.round((LENGTH * SHARE) / 100);
const WAY = { length: LENGTH, share: SHARE, old: 0 } as const;
const LAPPED = chunks(WAY);
const APART = chunks({ ...WAY, share: 0 });
/** The guide that is cut in front of the visitor: the one they picked, or the one with the answer. */
const shown = (s: State): number => (s.page >= 0 ? s.page : Math.max(0, PAGES.findIndex((p) => p.title === (rule(s.need)?.title ?? "Travel pass"))));
/** The chunks of one guide, by number. */
const of = (page: number, all: Span[]): number[] => all.flatMap((c, i) => (inside(c[0], PAGES[page].at) ? [i] : []));
/** The chunk that holds all of the rule, if one does. */
const whole = (all: Span[], at?: Span): number => (at ? all.findIndex(([a, b]) => a <= at[0] && b >= at[1]) : -1);
/** What happens when nothing is repeated, in everyday words. */
const BARE: Setting = { ...BEST, share: 0 };
/** The questions that lose part of their rule altogether, because the search brings back only one half. */
export const TORN = results(BARE).flatMap((r, q) => (r.kind === "whole" ? [] : [q]));
/** The two chunks that the rule for Bali is split between. */
const [BALI, PRICE] = answers({ old: 0, grown: 0 }, 0).now!.map((w) => APART.findIndex((c) => inside(w, c)) + 1);

export const chunk: Scene = {
  stop: "Chunk",
  title: "Cut into pieces that overlap",
  when: [0, 2],
  tally: () => `${LAPPED.length} chunks`,
  beats: [2200, 3000, 3600, 3800],
  mine: "Chunks with an overlap, both tuned over review cycles",
  copy: (s) => `${LENGTH} words a chunk, ${s.bare ? "with nothing repeated" : `repeating ${REPEATED}: the shortest that finds all ${TESTS} test answers`}`,
  words: (s) => {
    const page = PAGES[shown(s)];
    const { now } = answers({ old: 0, grown: 0 }, s.need);
    const own = now && inside(now[0], page.at) ? now : undefined;
    const first = `A whole guide holds a dozen rules, so it is a little close to every question. Cut into chunks of ${LENGTH} words, each piece says one or two things, and the right one stands out.`;
    if (s.bare) {
      return [
        `With nothing repeated, a rule that falls on a cut is split. Zone 2 is now in chunk ${BALI}, and its price in chunk ${PRICE}. The model was sent both, and still answered “${esc(sentences(said(BARE, 0))[0])}” That is the price of Zone 1.`,
        `${big(few(TORN.length))} more of the ${TESTS} test questions lose part of their rule altogether, because the search brings back only one half.`,
      ];
    }
    const split = own && whole(APART, own) < 0;
    const held = whole(LAPPED, own);
    return [
      first,
      split && held >= 0
        ? `A cut can land in the middle of a rule, as the first one did here. So each chunk repeats the last ${REPEATED} words of the one before. Now chunk ${held + 1} has the whole rule, in blue.`
        : `A cut can land in the middle of a rule. So each chunk repeats the last ${REPEATED} words of the one before${held >= 0 ? `. Chunk ${held + 1} has the whole rule, in blue` : ""}.`,
    ];
  },
  tries: (s) =>
    choose("page", "Cut another guide", shown(s), KEPT.map((d, value) => ({ value, name: d.title })), { beat: again(0) }) +
    tries("What if nothing is repeated?", pick<State>("bare", "No overlap", !!s.bare, { bare: s.bare ? 0 : 1 })),
  draw: (s, beat) => {
    const n = shown(s);
    const page = PAGES[n];
    const lapped = beat > 1 && !s.bare;
    const all = lapped ? LAPPED : APART;
    const cards = beat > 0 ? of(n, all) : [];
    const { now } = answers({ old: 0, grown: 0 }, s.need);
    const word = (w: number, look = ""): string => `<span data-k="w${w}" data-fly="w:${w}" ${nth(w - page.at[0])} class="${cls(now && inside(w, now) && "is-on", look)}">${esc(WORDS[w])}</span>`;
    const text = ([a, b]: Span, i = -1): string => {
      // What the chunk before has already said, and what the next one will say again
      const start = i >= 0 && lapped && a > page.at[0] ? a + REPEATED : a;
      const end = i >= 0 && lapped && b < page.at[1] ? b - REPEATED : b;
      return Array.from({ length: b - a + 1 }, (_, k) => word(a + k, a + k < start ? "is-again" : a + k > end ? "is-next" : "")).join(" ");
    };
    const body = cards.length
      ? cards.map((i) => `<li class="piece" data-k="p${i}"><p class="piece__no" data-k="n">${tile(i, i === whole(all, now) ? "is-on" : "")} <span>${all[i][1] - all[i][0] + 1} words</span></p><p class="piece__text" data-k="t">${text(all[i], i)}</p></li>`).join("")
      : `<li class="piece piece--all" data-k="whole"><p class="piece__no" data-k="n"><b class="name">${page.title}</b> <span>${page.words.length} words, as one page</span></p><p class="piece__text" data-k="t">${text(page.at)}</p></li>`;
    const group = (d: (typeof KEPT)[number], i: number): string =>
      `<li data-k="g${i}" class="${i === n ? "is-open" : ""}"><p data-fly="g:${GUIDES.findIndex((g) => !g.aside && g.title === d.title)}" data-rigid ${nth(2 * i)}>${d.title}</p><div data-k="t">${beat > 2 ? of(i, all).map((c) => tile(c, c === whole(all, now) ? "is-on" : "is-pale")).join("") : ""}</div></li>`;
    return (
      `<div class="${cls("cutting", beat === 1 && "is-cut")}" data-k="cutting" data-page="${n}">${asked(s)}<ul class="pieces" data-k="pieces" style="--many:${Math.max(1, cards.length)}">${body}</ul>` +
      `<p class="lap" data-k="lap">${beat > 1 ? (s.bare ? "Nothing is repeated, so each cut lands wherever it lands." : `<i></i> The last ${REPEATED} words of one chunk are the first ${REPEATED} of the next.`) : beat ? `Cut after every ${LENGTH} words.` : ""}</p>` +
      `<ol class="guides" data-k="guides">${KEPT.map(group).join("")}</ol></div>`
    );
  },
};
