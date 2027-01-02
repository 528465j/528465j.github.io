// Stage 6. The rules, the three chunks and the question go to the model in one message. It writes one word at a time,
// and for each word the page shows what it weighed up. Words that are also in the chunks light up there.
import { esc, patch } from "../../lib/html.ts";
import { STILL, again, cls, nth, pick, press, set, tries } from "../../lib/run.ts";
import { nothing, pieces, right, type Piece } from "../answers.ts";
import type { State } from "../demo.ts";
import { ALONE, RULES, answers, pageAt, prompt, question, reads, shelf, type Setting } from "../assistant.ts";
import { inside, pageOf, term } from "../model.ts";
import { asked, day, few, questions, setting, tile, type Scene } from "./common.ts";

/** How long it is given to write, in milliseconds, and the longest that one word may take. */
const WRITING = 8000;
const SLOWEST = 480;
const way = (s: State): Setting => setting(s, { covered: s.mode === "covered" ? 1 : 0, alone: s.mode === "alone" ? 1 : 0 });

/** When each piece is written. It starts slowly enough to follow, and lingers where the choice was close. */
function paced(list: Piece[]): number[] {
  const share = list.map((x, i) => (i < 3 ? 3 : 1) + 2 * (1 - x.chance / 100));
  const all = share.reduce((a, b) => a + b, 0);
  const one = Math.min(WRITING / all, SLOWEST / 3);
  let at = 0;
  return share.map((x) => (at += x * one) - x * one);
}
/** A whole word, a close race and a word that means something: the one to show when nothing is being written. */
function telling(list: Piece[]): number {
  const whole = list.map((x, i) => (/^ \p{L}{3,}$/u.test(x.text) && !/^[\p{L}’]/u.test(list[i + 1]?.text ?? " ") && term(x.text) && x.others.length > 1 ? x.chance : 101));
  const best = Math.min(...whole);
  return best > 100 ? Math.max(0, list.findIndex((x) => x.others.length)) : whole.indexOf(best);
}

/** Which of the words it was sent are in the answer as well, and the piece that each was written with. */
function shared(s: Setting, q: number, list: Piece[]): Map<number, number> {
  const lib = shelf(s);
  const { now } = answers(s, q);
  const sent = reads(s, q).flatMap((h) => Array.from({ length: lib.chunks[h.chunk][1] - lib.chunks[h.chunk][0] + 1 }, (_, i) => lib.chunks[h.chunk][0] + i));
  const hidden = (w: number): boolean => !!s.covered && !!now && inside(w, now);
  const open = sent.filter((w) => !hidden(w)).sort((a, b) => +!!(now && inside(b, now)) - +!!(now && inside(a, now)));
  const found = new Map<number, number>();
  let word = "";
  let from = 0;
  const look = (): void => {
    const own = term(word.trim());
    const w = own ? open.find((x) => !found.has(x) && term(lib.words[x]) === own) : undefined;
    if (w !== undefined) found.set(w, from);
  };
  list.forEach((x, i) => {
    if (x.text.startsWith(" ") && word) look(), (word = "");
    if (!word) from = i;
    word += x.text;
  });
  look();
  return found;
}

/** A chunk as it was sent, with the rule in blue, or covered up. */
function text(s: Setting, q: number, chunk: number, hits: Map<number, number>, at: number[]): string {
  const lib = shelf(s);
  const [a, b] = lib.chunks[chunk];
  const page = pageAt(lib, chunk);
  const { now } = answers(s, q);
  const word = (w: number): string => (hits.has(w) ? `<i class="hit" style="--at:${Math.round(at[hits.get(w)!])}ms">${esc(lib.words[w])}</i>` : esc(lib.words[w]));
  const run = (from: number, to: number): string => Array.from({ length: to - from + 1 }, (_, i) => word(from + i)).join(" ");
  const [x, y] = now ? [Math.max(a, now[0]), Math.min(b, now[1])] : [b + 1, b];
  const middle = x > y ? "" : s.covered ? `<span class="cover">${few(y - x + 1)} words covered up</span>` : `<mark>${run(x, y)}</mark>`;
  const parts = x > y ? [run(a, b)] : [x > a ? run(a, x - 1) : "", middle, y < b ? run(y + 1, b) : ""];
  return `${a > page.at[0] ? "… " : ""}${parts.filter(Boolean).join(" ")}${b < page.at[1] ? " …" : ""}`;
}

/** What isn’t a word goes by its name. */
const NAMED: [RegExp, string][] = [[/^$/, "the end"], [/\n/, "a new line"], [/^\s+$/, "a space"], [/^,$/, "a comma"], [/^\.$/, "a full stop"], [/^;$/, "a semicolon"], [/^:$/, "a colon"], [/^ ?\($/, "a bracket"], [/^[-\u2010]$/, "a hyphen"], [/^ ?[\u2013\u2014]/, "a dash"]];
/** The choice of one word: what it weighed up, longest bar first, with the one it took in blue. */
function race(list: Piece[], i: number): string {
  const { text: own, chance, others } = list[i];
  const rows = [{ text: own, chance, on: true }, ...others.map((x) => ({ ...x, on: false }))].sort((a, b) => b.chance - a.chance);
  return rows
    .map((x, n) => {
      const name = NAMED.find(([is]) => is.test(x.text))?.[1];
      const word = name ? `<i>${name}</i>` : esc(x.text.trim());
      return `<li class="${x.on ? "is-on" : ""}" ${nth(n)}><b>${word}</b><span><i style="--w:${x.chance / 100}"></i></span><em>${others.length ? `${x.chance}%` : "sure"}</em></li>`;
    })
    .join("");
}

export const answer: Scene = {
  stop: "Answer",
  title: "Written one word at a time",
  when: [0, 2],
  tally: (s) => `${pieces(setting(s), s.need).map((x) => x.text).join("").trim().split(/\s+/).length} words`,
  beats: [2200, 2000, WRITING + 600, 4600],
  mine: "Azure OpenAI Service, connected to the vector store and a chat interface",
  copy: () => "A recording of gpt-oss-20b, an open model from OpenAI",
  words: (s) => {
    const x = way(s);
    if (x.alone)
      return [
        "With no chunks, the same model has only what it picked up in training, and none of that is this company’s.",
        right(x, s.need) ? "This time its guess happens to be right. Nothing that it was sent says so, and a wrong one would sound just as sure." : "It answers anyway, and sounds just as sure. Nothing that it was sent backs it up.",
      ];
    if (x.covered)
      return [
        "The line with the answer is covered up. Everything around it is still there, and it would be easy to fill the gap with a good guess.",
        nothing(x, s.need)
          ? "Its rules give it a way out, and it took it: it says that the answer isn’t there. A wrong price costs the customer, and a missing one costs a phone call."
          : "Its rules give it a way out, and it didn’t take it: this is pieced together from the lines around the gap. So the search has to bring the right line, and a person has to read the answers.",
      ];
    return [
      `Azure OpenAI gets one message: the rules, the best ${few(x.k)} chunks and the question. It has never seen this company’s guides, so that message is all it has to go on.`,
      "It weighs up several words, takes the likeliest, adds it to the message and reads the lot again for the next. Lit words are in the chunks too.",
    ];
  },
  tries: (s) =>
    questions(s, "Ask something else", { word: -1, beat: again(1) }) +
    tries("What if it can’t read the answer?", pick<State>("covered", "Cover that line", s.mode === "covered", { mode: s.mode === "covered" ? "" : "covered", word: -1, beat: again(1) }) + pick<State>("alone", "Send no chunks", s.mode === "alone", { mode: s.mode === "alone" ? "" : "alone", word: -1, beat: again(1) })),
  draw: (s, beat) => {
    const x = way(s);
    const q = s.need;
    const list = pieces(x, q);
    const at = paced(list);
    const hits = beat > 1 ? shared(x, q, list) : new Map<number, number>();
    const read = reads(x, q);
    const lib = shelf(x);
    const told = prompt(x, q);
    const many = `${told.system} ${told.user}`.split(/\s+/).length;
    const rules = x.alone ? ALONE[0] : `${RULES[x.rules][1].split(/(?<=\.) /)[0]} … ${RULES[x.rules][2]}`;
    const sent =
      `<section class="sent" data-k="sent"><p class="sent__head"><b>Sent to the model</b> <span>${many} words</span></p><p class="sent__rules" data-k="rules"><b>Rules</b> ${esc(rules)}</p>` +
      `<ol data-k="l">${read.map((h, i) => `<li data-k="c${h.chunk}" ${nth(i)}>${tile(h.chunk, "is-on", beat === 2 ? " data-held" : "")} <b>${pageAt(lib, h.chunk).title}</b> ${text(x, q, h.chunk, hits, at)}</li>`).join("")}${x.alone ? '<li class="is-none" data-k="none">No chunks are sent</li>' : ""}</ol>` +
      `<p class="sent__q" data-k="q"><b>Question</b> ${esc(question(x, q))}</p></section>`;

    // While it writes, every choice has its moment. Afterwards one of them stands, and the slider goes through the rest.
    const writing = beat === 2;
    const stop = s.word >= 0 ? Math.min(s.word, list.length - 1) : telling(list);
    const choices = !list.length || beat < 2 ? "" : writing
      ? list.map((_, i) => `<ol class="race is-brief" data-k="r${i}" style="--at:${Math.round(at[i])}ms;--for:${Math.round((at[i + 1] ?? at[i] + SLOWEST) - at[i])}ms">${race(list, i)}</ol>`).join("")
      : `<ol class="race" data-k="r">${race(list, stop)}</ol>`;
    // The last few words that it had written by then, as many as the line has room for
    const sofar = list.slice(0, stop).map((p) => p.text).join("").trim();
    const before = /(?:^|\s)(\S.{0,26}|\S+)$/.exec(sofar)?.[1] ?? "";
    const slide = `<label class="steps" data-k="steps"><span>Go through its choices</span><input type="range" min="0" max="${list.length - 1}" value="${stop}" style="--at:${(stop / Math.max(1, list.length - 1)).toFixed(3)}" data-bind="word" data-with="${patch(STILL)}" aria-valuetext="${esc(list[stop]?.text.trim() ?? "")}"></label>`;
    const model =
      `<section class="${cls("gpt", beat === 1 && "is-reading", writing && "is-writing")}" data-k="gpt"><p class="gpt__name"><b>Azure OpenAI</b> <span>played here by gpt-oss-20b</span></p>` +
      `<div class="gpt__in" data-k="in"><div class="gpt__layers" data-k="layers"><i></i><span>24 layers</span></div>` +
      `<div class="gpt__next" data-k="next"><p data-k="n">${beat < 2 ? "Next word" : writing ? "Next word, and its chances" : before ? `After “${before === sofar ? "" : "… "}${esc(before)}”` : "First word"}</p>${choices}</div></div>${beat > 2 && !s.whole ? slide : '<p class="steps" data-k="steps0"></p>'}</section>`;

    const grounded = new Set(hits.values());
    let from = 0;
    const words = list
      .map((p, i) => {
        if (i === 0 || p.text.startsWith(" ")) from = i;
        const look = cls(grounded.has(from) && /[\p{L}\p{N}$]/u.test(p.text) && "is-hit", !writing && i === stop && "is-now", s.word >= 0 && i > stop && "is-next");
        const [gap, word] = [p.text.startsWith(" ") ? " " : "", esc(p.text.trimStart())];
        return `${gap}<span data-k="w${i}" class="${look}" style="--at:${Math.round(at[i])}ms">${word}</span>`;
      })
      .join("");
    const own = !x.alone && read.length ? pageAt(lib, read[0].chunk) : undefined;
    const home = answers(x, q).now && own ? pageOf(answers(x, q).now![0]) : undefined;
    const from3 = beat < 3 || nothing(x, q) ? "" : x.alone ? '<span class="from is-none">From no guide at all</span>' : x.covered ? '<span class="from is-none">From the lines around the gap</span>' : home ? `<span class="from">From <b class="name is-on">${home.title}</b> ${day(home.doc.updated)}</span>` : "";
    const vote = (v: 1 | -1, name: string): string => press(s, cls("vote", s.votes[q] === v && "is-on"), `data-k="v${v}" aria-pressed="${s.votes[q] === v}" ${set<State>({ votes: { ...s.votes, [q]: s.votes[q] === v ? 0 : v } })}`, name);
    const chat =
      `<section class="chat" data-k="chat"><p class="chat__say${beat < 2 ? " is-empty" : ""}" data-k="say${q}${s.mode}${s.formal}"${beat > 1 ? ' data-fly="a" data-rigid' : ""}>${beat < 2 ? "&nbsp;" : words}</p>` +
      `<div class="chat__end" data-k="end">${from3 || "<span></span>"}${beat > 2 && !s.mode ? `<span class="votes" data-k="votes">Helpful? ${vote(1, "Yes")} ${vote(-1, "No")}</span>` : ""}</div></section>`;
    return `<div class="${cls("answer", beat < 2 && "is-sending")}" data-k="answer">${asked(s)}<div class="answer__in" data-k="in">${sent}<div class="answer__out" data-k="out">${model}${chat}</div></div></div>`;
  },
};
