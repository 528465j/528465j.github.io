// Stage 8. Every question leaves a line in the log. The one that nobody could answer becomes a guide, the guide becomes
// one more chunk, and the same question is asked again.
import { esc } from "../../lib/html.ts";
import { cls, nth, press, set } from "../../lib/run.ts";
import { cited, said } from "../answers.ts";
import type { State } from "../demo.ts";
import { BEST, MISSING, VECTORS, pageAt, question, shelf } from "../assistant.ts";
import { QUESTIONS } from "../model.ts";
import { choose, day, few, marked, quick, sentences, setting, tile, type Scene } from "./common.ts";

const ALL = [...QUESTIONS.keys()];
/** The question that no guide covers. */
export const GAP = QUESTIONS.findIndex((q) => !q.answer);
/** The chunk that the new guide becomes. */
const NEW = VECTORS.length - 1;
/** How many chunks its container holds before that. */
const HELD = shelf(BEST).chunks.filter((_, c) => pageAt(shelf(BEST), c).doc.kind === MISSING.kind).length;
const LINES = MISSING.text.split(" ");

export const learn: Scene = {
  stop: "Learn",
  title: "The gap becomes the next guide",
  when: [0, 2],
  tally: () => "1 gap filled",
  beats: [2600, 1800, 3800, 2200, 5200],
  mine: "Usage analytics and feedback logging, to track quality and show which content to write next",
  copy: () => `The log holds this page’s own ${few(ALL.length)} questions, and your votes`,
  words: () => [
    "Every question leaves a line in the log: what was asked, what was found, and whether it helped. That shows how the assistant is used, and where the guides fall short.",
    "Nobody had written about ships, and the assistant said so instead of guessing. Someone who knows writes it, it goes through the same steps, and the same question now gets an answer.",
  ],
  tries: (s) => choose("one", "Open a line of the log", s.one, [{ value: -1, name: "The one with no answer" }, ...ALL.filter((q) => q !== GAP).map((q) => ({ value: q, name: `${q + 1}. ${question(setting(s), q)}` }))]),
  draw: (s, beat) => {
    const x = setting(s);
    const y = setting(s, { grown: 1 });
    const done = beat > 3;
    const row = (q: number): string => {
      const own = q === GAP ? (done ? MISSING.title : "") : cited(x, q);
      const vote = s.votes[q];
      const look = cls("log__row", q === GAP && beat > 0 && "is-gap", q === GAP && done && "is-filled", (s.one < 0 ? q === GAP && beat > 0 : q === s.one) && "is-open");
      return `<li class="${look}" data-k="q${q}" ${nth(q)}${quick(s, { one: q === GAP ? -1 : q } as Partial<State>)}><b class="ask" data-fly="q:${q}" data-rigid ${nth(3 * q)}>${q + 1}</b><span${q === s.need ? ' data-fly="q" data-rigid' : ""}>${esc(question(x, q))}</span><i class="${cls("name", !own && "is-out", q === GAP && done && "is-on")}" data-k="in${own}">${own || "Nothing found"}</i><small>${vote ? (vote > 0 ? "Yes" : "No") : ""}</small></li>`;
    };
    const log = `<section class="log" data-k="log"><p class="log__head"><b>The log</b><span>Found in</span><small>Helped?</small></p><ol data-k="l">${ALL.map(row).join("")}</ol></section>`;

    const q = s.one;
    const vote = (v: 1 | -1, name: string): string => press(s, cls("vote", s.votes[q] === v && "is-on"), `data-k="v${v}" aria-pressed="${s.votes[q] === v}" ${set<State>({ votes: { ...s.votes, [q]: s.votes[q] === v ? 0 : v } })}`, name);
    const opened = (): string =>
      `<section class="gap" data-k="open${q}"><p class="gap__head"><b class="ask">${q + 1}</b> <b>${esc(question(x, q))}</b></p><p class="chat__say gap__say">${esc(said(x, q))}</p><p class="gap__from">From <b class="name is-on">${cited(x, q)}</b></p><p class="gap__votes">Did it help? ${vote(1, "Yes")} ${vote(-1, "No")}</p></section>`;
    const words = beat === 2 ? LINES.map((w, i) => `<span style="--at:${Math.round((i * 3000) / LINES.length)}ms">${esc(w)}</span>`).join(" ") : marked(MISSING.text, [sentences(MISSING.text)[0], ...sentences(MISSING.text).slice(2)]);
    const story =
      `<section class="gap" data-k="gap"><div class="holds" data-k="top">` +
      (beat > 1 ? `<div class="gap__guide" data-k="guide"><p>${beat === 2 ? tile(NEW, "is-on") : ""}<b>${MISSING.title}</b> <small>${MISSING.kind} | ${MISSING.owner} | ${day(MISSING.updated)}</small></p><p data-k="t${beat === 2}">${words}</p></div>` : `<p class="gap__none" data-k="none">${beat ? "<b>No guide covers this</b>" : ""}</p>`) +
      `</div><div class="${cls("box gap__box", beat > 2 && "is-open")}" data-k="box"><p><code>products</code> <em data-k="n${beat > 2}">${HELD + +(beat > 2)}</em></p><div class="box__in" data-k="in">${beat > 2 ? tile(NEW, "is-on") : ""}</div></div>` +
      (done ? `<div class="chat gap__again" data-k="again"><p class="gap__q"><b>Asked again</b></p><p class="chat__say" data-k="say">${esc(said(y, GAP))}</p></div>` : "") +
      `</section>`;
    return `<div class="learn" data-k="learn">${log}${q >= 0 ? opened() : story}</div>`;
  },
};
