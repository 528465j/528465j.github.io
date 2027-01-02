// Stage 2. The guides pass four gates. Copies and last year's are set aside, and the rest go on three shelves with the same labels.
import { esc } from "../../lib/html.ts";
import { cls, nth, pick, tries } from "../../lib/run.ts";
import { said } from "../answers.ts";
import type { State } from "../demo.ts";
import { COPIES, GUIDES, KEPT, KINDS, OLD, PLACES, type Guide } from "../extract.ts";
import { QUESTIONS, TESTS, WORDS, outcome } from "../model.ts";
import { asked, big, day, few, marked, rule, sentences, setting, type Scene } from "./common.ts";

const GATES: [name: string, how: string][] = [
  ["One format", "Everything becomes plain text"],
  ["One copy", "The same words twice? Keep one"],
  ["Newest version", "An older date? Set it aside"],
  ["Same labels", "Kind, owner and date on each"],
];
/** The label a guide came with, before every one was written the same way. */
const label = (g: Guide): string => {
  const own = PLACES.find((p) => p.id === g.place)!.blocks.filter((b) => b.guide === g.i && b.as === "label");
  return own.map((b) => b.text).join(" | ");
};
/** The guide that shows why: the one with the answer, if it was in more than one place, and otherwise the travel pass. */
function example(s: State): Guide[] {
  const all = (title?: string): Guide[] => GUIDES.filter((g) => g.title === title);
  const own = all(rule(s.need)?.title);
  return own.length > 1 ? own : all("Travel pass");
}
/** How many test questions find last year's rule first, once it is left in. */
const misled = (s: State): number => QUESTIONS.slice(0, TESTS).filter((_, q) => outcome(setting(s, { old: 1 }), q).kind === "old").length;

export const clean: Scene = {
  stop: "Clean",
  title: "One clean copy of each guide",
  when: [0, 4],
  tally: (s) => `${KEPT.length + (s.keepOld ? OLD.length : 0)} kept`,
  beats: [1700, 1900, 1900, 2300, 5200],
  mine: "Standard formats, no duplicates and aligned metadata: one source of truth",
  copy: () => "The same jobs, done by a short set of rules",
  words: (s) => {
    const places = example(s);
    if (s.keepOld)
      return [
        `Last year’s ${few(OLD.length)} guides went in with this year’s. They look just as good to a search, and nothing in their words says that they are out of date.`,
        `Now ${few(misled(s))} of ${TESTS} test questions find last year’s rule first. Asked about ${s.need ? "this" : "Bali"}, the assistant says: “${esc(said(setting(s, { old: 1 }), s.need))}”`,
      ];
    const old = places.some((g) => g.aside === "old");
    return [
      `Every guide goes through four gates. ${big(few(COPIES.length))} are copies and ${few(OLD.length)} are last year’s, so ${few(COPIES.length + OLD.length)} are set aside. The other ${few(KEPT.length)} get the same three labels.`,
      `“${places[0].title}” was in ${few(places.length)} places${old ? ", and one of them still had last year’s rule" : ""}. With one clean copy there is one answer to find.`,
    ];
  },
  tries: (s) => tries("What if the old ones stay?", pick<State>("old", "Leave last year’s guides in", !!s.keepOld, { keepOld: s.keepOld ? 0 : 1 })),
  draw: (s, beat) => {
    const own = rule(s.need);
    const stays = (g: Guide): boolean => !g.aside || (g.aside === "old" && !!s.keepOld);
    /** Where a guide is by now: in the crowd, set aside, or on a shelf. */
    const at = (g: Guide): string => (!stays(g) && beat >= (g.aside === "copy" ? 1 : 2) ? "aside" : stays(g) && beat > 2 ? g.kind : "in");
    const name = (g: Guide): string => {
      const old = g.aside === "old" && beat > 1;
      const look = cls("name", g.title === own?.title && "is-on", at(g) === "aside" && "is-out", old && !!s.keepOld && beat > 2 && "is-late");
      return `<li class="${look}" data-k="g${g.i}" data-fly="g:${g.i}" data-rigid ${nth(g.i)}>${g.title}${old ? ` <small>${g.updated.slice(0, 4)}</small>` : ""}</li>`;
    };
    const group = (id: string, title: string, list: Guide[], look = ""): string =>
      `<section class="${cls("shelf", look)}" data-k="${id}"><p><b>${title}</b> <em data-k="n${list.length}">${list.length}</em></p><ul class="names" data-k="u">${list.map(name).join("")}</ul></section>`;
    const is = (where: string): Guide[] => GUIDES.filter((g) => at(g) === where);
    const lit = [[], [0, 1], [2], [3], []][Math.min(beat, 4)];
    const gates = GATES.map(([title, how], i) => `<li class="${cls("gate", lit.includes(i) && "is-lit")}" data-k="g${i}" ${nth(lit.indexOf(i))}><b>${title}</b><small>${how}</small></li>`).join("");

    const places = example(s);
    const kept = places.find((g) => !g.aside)!;
    const q = QUESTIONS.findIndex((x, i) => rule(i)?.title === kept.title && (i === s.need || x.old));
    const text = rule(q < 0 ? s.need : q)?.text ?? "";
    const late = QUESTIONS[q]?.old;
    const line = (g: Guide): string => {
      const all = g.aside === "old" && late ? WORDS.slice(late[0], late[1] + 1).join(" ") : text;
      return g.aside === "copy" ? "The same, word for word." : `“${marked(sentences(all)[0], g.aside ? [] : sentences(text))}”`;
    };
    const card = (g: Guide, i: number): string =>
      `<li class="${cls("place", g.aside ? (g.aside === "old" && s.keepOld ? "is-late" : "is-out") : "is-kept")}" data-k="p${g.i}" ${nth(i)}><p><b>${PLACES.find((p) => p.id === g.place)!.name}</b> <em>${g.aside === "copy" ? "A copy" : g.aside === "old" ? (s.keepOld ? "Last year’s, left in" : "Last year’s") : "Kept"}</em></p>` +
      `<p class="place__line">${line(g)}</p><p class="place__label"><s>${esc(label(g))}</s> <span>${g.kind} | ${g.owner} | ${day(g.updated)}</span></p></li>`;
    const crowd = beat > 3 ? `<section class="found" data-k="found"><p><b>“${kept.title}”</b>, as it was found</p><ul data-k="u">${places.map(card).join("")}</ul></section>` : group("in", "Lifted out", is("in"), "shelf--in");
    return (
      `<div class="clean" data-k="clean">${asked(s)}<div class="sift" data-k="sift"><div class="holds" data-k="crowd">${crowd}</div><ol class="gates" data-k="gates">${gates}</ol>` +
      `<div class="shelves" data-k="shelves">${KINDS.map(([kind, title]) => group(kind, title, is(kind))).join("")}${group("aside", "Set aside", is("aside"), "shelf--aside")}</div></div></div>`
    );
  },
};
