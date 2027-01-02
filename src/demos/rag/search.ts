// Below the run: the search on its own, tested with twelve questions whose answers are known.
import { chip, esc, num, patch, pct, tie } from "../lib/html.ts";
import { cls, pick } from "../lib/run.ts";
import { guide } from "../lib/side.ts";
import type { Demo, Size, Step } from "../lib/types.ts";
import { map } from "./chart.ts";
import type { State } from "./demo.ts";
import { LENGTHS, PAGES, QUESTIONS, SIZE, TESTS, WORDS, chunks, hits, outcome, pageOf, results, shortest, type Outcome, type Share, type Span, type Way } from "./model.ts";

const BEST = 60;
/** The questions that show what each change does: a price that went up, an alarm asked about without the word, a stolen number, and a red light. */
const [BALI, ALARM, STOLEN, RED] = [0, 7, 8, 9];
/** The question that no guide answers. */
const CRUISE = TESTS;
export const start = { length: BEST, share: 20 as Share, k: 3, by: "meaning" as const, other: 1 as const, old: 0 as const, q: RED };

const SAID: Record<number, string> = { 1: "one", 2: "two", 3: "three", 5: "five" };
/** The most the model can be given to read: its chunks at their longest. */
export const most = (way: Way): number => chunks(way).map(([a, b]) => b - a + 1).sort((a, b) => b - a).slice(0, way.k).reduce((a, b) => a + b, 0);
const place = (n: number): string => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

function say(s: State, n: number): string {
  const words = most(s);
  const all = s.old ? WORDS.length : SIZE;
  return (
    `Cut the guides${s.old ? ", and last year’s," : ""} into chunks of ${chip("length", `${s.length} words`, s.chip)} and send the best ${SAID[s.k]}${s.by === "words" ? " by keyword" : ""}, ` +
    `at most ${chip("read", `${num(words)} words`, s.chip)} of ${num(all)}${words > all ? " with the repeats" : ""}. ${chip("found", `${n} of ${TESTS}`, s.chip)} questions${s.other ? "" : " in the guides’ words"} get their whole answer.`
  );
}

function work(s: State): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  if (s.chip === "found") {
    const all = results(s);
    const of = (kind: Outcome["kind"]): number => all.filter((r) => r.kind === kind).length;
    return line(`Answered in full: ${of("whole")}. In part: ${of("part")}. Not at all: ${of("none")}.${s.old ? ` Last year’s rule first: ${of("old")}.` : ""} An answer counts only if every word of it is sent to the model.`);
  }
  if (s.chip === "read") return line(`${s.k === 1 ? "One chunk" : `${SAID[s.k][0].toUpperCase()}${SAID[s.k].slice(1)} chunks`} of ${s.length} words. That is ${pct(most(s) / SIZE, 0)} of the guides for every question, and every word costs time and money.`);
  const least = shortest(s);
  const shared = Math.round((s.length * s.share) / 100);
  return line(
    `${chunks(s).length} chunks. ${shared ? `Each repeats the last ${shared} words of the one before.` : "None of them repeats any of the one before."} ` +
      (least === null ? `No length answers all ${TESTS} in full.` : least === s.length ? `No shorter chunk answers all ${TESTS} in full.` : `The shortest that answers all ${TESTS} in full is ${least} words.`),
  );
}

/** How many test questions each length answers in full, as a row of bars with a flag to drag along them. */
function lengths(s: State): string {
  const n = LENGTHS.length;
  const at = LENGTHS.indexOf(s.length);
  const bars = LENGTHS.map((length, i) => {
    const got = hits({ ...s, length });
    return `<i class="${cls(got === TESTS && "is-all", i === at && "is-now")}" data-k="b${length}" style="--h:${(got / TESTS).toFixed(4)}"><b>${got}</b><small>${length % 50 === 0 || length === 20 ? length : ""}</small></i>`;
  }).join("");
  return (
    `<div class="lengths" data-k="lengths" style="--many:${n};--at:${at}"><p class="lengths__name" data-k="name">Questions answered in full, of ${TESTS}, by the number of words in a chunk</p>` +
    `<div class="lengths__row" data-k="row"><div class="lengths__bars" data-k="bars" aria-hidden="true">${bars}</div><p class="lengths__flag" data-k="flag">${s.length} words</p>` +
    `<input type="range" data-k="pull" data-pull="length" min="${LENGTHS[0]}" max="${LENGTHS.at(-1)}" step="10" value="${s.length}" aria-label="Words in a chunk" aria-valuetext="${s.length} words in a chunk. ${hits(s)} of ${TESTS} questions are answered in full."></div></div>`
  );
}
export const pullTo = (value: number): Partial<State> => ({ length: 10 * Math.round(value / 10) });

/** An answer in the guide's own words, with the part that the model never gets struck out. */
function quote([first, last]: Span, s: State, read: number[]): string {
  const list = chunks(s);
  let text = "";
  let struck = false;
  for (let i = first; i <= last; i++) {
    const seen = read.some((p) => i >= list[p][0] && i <= list[p][1]);
    if (i > first) text += " ";
    if (seen === struck) text += seen ? "</s>" : "<s>";
    struck = !seen;
    text += esc(WORDS[i]);
  }
  return `“${text}${struck ? "</s>" : ""}”`.replace(/ <\/s>/g, "</s> ");
}

function reply(s: State, r: Outcome): { a: string; from: string } {
  const { answer, old } = QUESTIONS[s.q];
  const many = chunks(s).length;
  const all = s.k === 1 ? "Only the best one is sent" : `Only the best ${SAID[s.k]} are sent`;
  if (!answer) return { a: "No guide covers this.", from: r.read.length ? `The best chunk still scores ${r.best.toFixed(2)}, and the model still gets ${s.k === 1 ? "it" : `the best ${SAID[s.k]}`}.` : "No chunk shares a keyword with this question." };
  const page = `<b>${pageOf(answer[0]).title}</b>`;
  if (r.kind === "old") return { a: quote(old!, s, r.read), from: `Last year’s rule, from an old copy of ${page}. It came ${place(r.oldPlace!)}. This year’s came ${r.place ? place(r.place) : "nowhere"}.` };
  if (!r.place) return { a: quote(answer, s, r.read), from: `From ${page}, which shares no keyword with the question.` };
  const came = `which came ${place(r.place)} of ${many} chunks`;
  if (r.kind === "whole") return { a: quote(answer, s, r.read), from: `From ${page}, ${came}.` };
  if (r.kind === "part") return { a: quote(answer, s, r.read), from: `From ${page}. The struck-out words are in no chunk that is sent.` };
  return { a: quote(answer, s, r.read), from: `From ${page}, ${came}. ${all}.` };
}

const asks = (s: State, q = s.q): string => QUESTIONS[q][s.other ? "other" : "ask"];

function sheet(s: State, r: Outcome, size: Size): string {
  const { a, from } = reply(s, r);
  return (
    `<div class="probe" data-k="probe"><div class="probe__words" data-k="words"><p class="probe__q" data-k="q">${asks(s)}</p>` +
    `<p class="probe__a" data-k="a">${a}</p><p class="probe__from" data-k="from">${from}</p></div><div class="probe__map" data-k="map">${map(s, s.q, size)}</div></div>`
  );
}

function words(s: State, n: number): { title: string; text: string[] } {
  const least = shortest(s);
  const wrong = TESTS - n;
  if (s.q === CRUISE) {
    const found = results(s).filter((r) => r.kind === "whole");
    const low = Math.min(...found.map((r) => r.best));
    const best = outcome(s, CRUISE).best;
    return {
      title: "No guide covers it",
      text: [
        best > low ? `Its best chunk scores ${best.toFixed(2)}. A question that gets its whole answer scores only ${low.toFixed(2)}. So a score can’t tell you that an answer is missing.` : "The search always hands over its best chunks, even when none of them has the answer.",
        "The rules have to say it: answer from these chunks, or say that you can’t find it.",
      ],
    };
  }
  if (s.old) {
    const late = results(s).filter((r) => r.kind === "old").length;
    return { title: "The old rule still matches", text: [`${late} of ${TESTS} questions now get last year’s rule first. The match can’t tell which is out of date.`, "So clean first: one copy of each guide, with a date and an owner."] };
  }
  if (s.by === "words") {
    const other = hits({ ...s, by: "meaning" });
    return s.other
      ? { title: "Keywords need the right words", text: [`Asked the way staff talk, keywords answer ${n} of ${TESTS} in full. Nobody at a counter says “medical alarm”. They say there’s a button round her neck.`, `Matching by meaning answers ${other}.`] }
      : { title: "Fine, if you know the words", text: [`Asked in the guides’ own words, keywords answer ${n} of ${TESTS} in full. Matching by meaning answers ${other}.`, "With a customer waiting, nobody stops to think of the guides’ words. Ask the way staff talk, and watch."] };
  }
  if (least === null) return { title: "No length finds them all", text: [`At ${s.length} words, ${n} of ${TESTS} questions get their whole answer. No other length gets all ${TESTS} either.`, "Send the model more chunks, or let each one repeat more of the last."] };
  if (s.length === least) {
    const bare = shortest({ ...s, share: 0 });
    return {
      title: "The shortest that works",
      text: ["Any shorter, and a question loses part of its answer. Any longer, and the model reads more than it needs.", s.share && bare && bare > least ? `Without the repeated words, it would take ${bare}.` : "This is how I’d choose the length: by testing it."],
    };
  }
  if (!s.share && s.length < least) {
    const shared = shortest({ ...s, share: 20 });
    return { title: "A cut through a rule", text: ["Chunks no longer repeat the end of the one before. A rule that sits across a cut is split, and half of it can go missing.", `It now takes ${least} words to answer all ${TESTS} in full.${shared && shared < least ? ` Repeating 20% brings that down to ${shared}.` : ""}`] };
  }
  if (s.length < least) return { title: "Too short", text: [`${wrong} of ${TESTS} ${wrong === 1 ? "questions loses part of its answer" : "questions lose some or all of their answer"}. A short chunk can’t hold a rule and its steps.`, `${least} words is the shortest that finds them all.`] };
  if (!wrong) return { title: "It works, and reads more", text: [`${least} words does the same job. At ${s.length}, the model reads up to ${num(most(s))} words for every question, not ${num(most({ ...s, length: least }))}.`, "More to read costs more, and gives it more to get wrong."] };
  return { title: "Longer isn’t safer", text: [`${wrong === 1 ? "One question misses" : `${wrong} questions miss`} out here. The cuts land in new places, and a long chunk mixes several subjects.`, `${least} words finds all ${TESTS}.`] };
}

const choose = (name: string, value: string | number, list: [string | number, string][]): string =>
  `<select data-bind="${name}">${list.map(([v, label]) => `<option value="${v}"${v === value ? " selected" : ""}>${label}</option>`).join("")}</select>`;
const options = (s: State, present: boolean): string =>
  `<label data-k="q"><span>Question</span> ${choose("q", s.q, QUESTIONS.map((_, q) => [q, asks(s, q)]))}</label>` +
  `<label data-k="other">Asked in ${choose("other", s.other, [[1, "everyday words"], [0, "the guides’ words"]])}</label>` +
  `<label data-k="by">Match by ${choose("by", s.by, [["meaning", "meaning"], ["words", "keyword"]])}</label>` +
  `<label data-k="k">Send the best ${choose("k", s.k, [1, 2, 3, 5].map((k) => [k, String(k)]))}</label>` +
  // A button does the same while presenting, where there is room for one row.
  (present ? "" : `<label data-k="share">Repeat ${choose("share", s.share, [[0, "nothing"], [10, "10%"], [20, "20%"]])}</label>`);

const RESULT: Record<Outcome["kind"], string> = { whole: "In full", part: "In part", none: "No", old: "Last year’s rule first", absent: "Not in any guide" };
function table(s: State): string {
  const rows = QUESTIONS.map((question, q) => {
    const r = outcome(s, q);
    return `<tr${q === s.q ? ' class="on"' : ""}><th scope="row">${asks(s, q)}</th><td>${RESULT[r.kind]}</td><td>${question.answer ? pageOf(question.answer[0]).title : ""}</td><td class="n">${r.place ?? ""}</td><td class="n">${r.best ? r.best.toFixed(2) : ""}</td></tr>`;
  });
  return (
    `<thead><tr><th scope="col">Question</th><th scope="col">Answered</th><th scope="col">Guide</th><th scope="col" class="n">Its place</th><th scope="col" class="n">Best score</th></tr></thead><tbody>${rows.join("")}</tbody>` +
    `<tbody><tr><th scope="rowgroup" colspan="5">The guides</th></tr>${PAGES.map((p) => `<tr><th scope="row">${p.title}</th><td colspan="4">${esc(p.words.join(" "))}</td></tr>`).join("")}</tbody>`
  );
}

/** How an answer begins, as far as it is sent. */
const begins = (s: State, q: number): string => {
  const { read } = outcome(s, q);
  const list = chunks(s);
  let w = QUESTIONS[q].answer![0];
  const from = w;
  while (read.some((c) => w >= list[c][0] && w <= list[c][1])) w++;
  return esc(WORDS.slice(from, w).join(" "));
};
export const steps: Step<State>[] = [
  {
    title: "Big pieces find everything",
    set: { part: "search", ...start, length: 150, q: STOLEN, chip: "read" },
    text: (s) => `These are the ${PAGES.length} guides, with a bar for each of their ${num(SIZE)} words. At 150 words a chunk, every guide stays in one piece and all ${hits(s)} test questions find their answer. But the model reads up to ${num(most(s))} words each time, most of them about something else.`,
  },
  {
    title: "Small pieces lose the steps",
    set: { part: "search", ...start, length: 30, q: STOLEN, chip: "found" },
    text: (s) => `Cut into 30s, there is far less to read. But this answer stops after “${begins(s, STOLEN)}”. Somebody whose number has been stolen needs the rest of it.`,
  },
  {
    title: "Find the shortest that works",
    set: { part: "search", ...start, q: STOLEN, chip: "length" },
    text: (s) => `At ${BEST} words, every test question gets its whole answer, and the model reads ${num(most(s))} words, not ${num(most({ ...s, length: 150 }))}. That is how I’d choose the length: by testing it.`,
  },
  {
    title: "Repeat a little",
    set: { part: "search", ...start, share: 0, chip: "length" },
    text: (s) => `A cut can land in the middle of a rule, as it does here. So each chunk repeats the last ${Math.round((BEST * start.share) / 100)} words of the one before. Take that away, and the shortest length that works goes from ${BEST} words to ${shortest(s)}.`,
  },
  {
    title: "Match keywords instead",
    set: { part: "search", ...start, by: "words", q: ALARM, chip: "found" },
    text: (s) => `Nobody at the counter said “medical alarm”, so a keyword search never finds the rule. Keywords answer ${hits(s)} of ${TESTS} in full. Matching by meaning answers ${hits({ ...s, by: "meaning" })}. That is what the embeddings are for.`,
  },
];

/** The sentence, with the working behind its numbers. */
export const over = (s: State): string => `<p class="say" data-k="say">${tie(say(s, hits(s)))}</p><div class="work-line" id="work-line" data-k="work" aria-live="polite">${work(s)}</div>`;

/** The lengths to choose from, the question and its answer, the guides as a map, and every question as a table. */
export function board(s: State, size: Size): string {
  const r = outcome(s, s.q);
  const { answer } = QUESTIONS[s.q];
  const all = r.kind === "whole" || (r.kind === "old" && !!answer && r.found === answer[1] - answer[0] + 1);
  const key =
    `<span><i class="k-word"></i>A word</span><span><i class="k-word k-read"></i>One the model reads</span>` +
    (answer ? `<span><i class="k-word k-answer"></i>The answer</span>${all ? "" : `<span><i class="k-lost"></i>The answer, not read</span>`}` : "") +
    `<span><i class="k-cut"></i>A cut</span>`;
  return (
    `<div class="sheet" data-k="sheet">${lengths(s)}${sheet(s, r, size)}<div class="key" data-k="key">${key}</div></div><div class="opts" data-k="opts">${options(s, size.present)}</div>` +
    `<details class="more" data-k="more"><summary>Every question, and the guides</summary><div class="scroll" tabindex="0" role="region" aria-label="Every question, and the guides"><table>${table(s)}</table></div></details>`
  );
}

const BREAKS: [id: string, label: string, set: Partial<State>][] = [
  ["bare", "Repeat nothing", { share: 0, chip: "length" }],
  ["old", "Add last year’s", { old: 1, q: BALI, chip: "found" }],
  ["by", "Use keywords", { by: "words", q: ALARM, chip: "found" }],
];
export function beside(demo: Demo<State>, s: State): string {
  const said = s.part === "search" ? guide(demo, s, "h3") : "";
  if (said) return said;
  const { title, text } = words(s, hits(s));
  const on = (set: Partial<State>): boolean => Object.entries(set).every(([k, v]) => k === "chip" || s[k as keyof State] === v);
  const moved = Object.entries(start).some(([k, v]) => s[k as keyof State] !== v);
  return (
    `<h3 data-k="h">${title}</h3>${text.map((t, i) => `<p data-k="p${i}">${t}</p>`).join("")}` +
    `<button type="button" class="btn btn--main" data-k="b-walk" data-step="${demo.steps.findIndex((x) => x.set.part === "search") + 1}">Walk through it</button>` +
    `<div class="tries" data-k="tries"><p data-k="tl">Try to break it</p><div class="tries__row" data-k="tr">${BREAKS.map(([id, label, set]) => pick<State>(id, label, on(set), on(set) ? start : { ...start, ...set })).join("")}` +
    `${moved ? `<button type="button" class="btn btn--small" data-k="t-reset" data-set="${patch({ ...start, chip: "length" })}">Reset</button>` : ""}</div></div>`
  );
}

export const questions: Demo<State>["questions"] = [
  { q: "How do I know it works?", a: "I test the search before the writing. Each test question has a known answer, so I can count how often all of it reaches the model. If it isn’t there, no prompt can fix it. Then I score what it writes against answers that a person checked.", set: { part: "search", ...start, chip: "found" } },
  { q: "How do I stop it making things up?", a: "Not with a score. No guide answers this question, yet its best chunk scores higher than some that hold an answer. So the rules say: answer from these chunks, or say you can’t find it. The log keeps each miss, and that shows which guide to write.", set: { part: "search", ...start, q: CRUISE, chip: "found" } },
  { q: "Is keyword search enough?", a: "Often, for codes and product names. Not for questions in people’s own words, as this run shows. I’d run both and merge the two lists, which Azure AI Search calls hybrid search.", set: { part: "search", ...start, by: "words", q: ALARM, chip: "found" } },
  { q: "What about out-of-date guides?", a: "I’d fix those first. Here last year’s guides were left in, and last year’s price comes out on top. The match can’t tell old from new, so keep one copy of each guide, with a date and an owner.", set: { part: "search", ...start, old: 1, q: BALI, chip: "found" } },
];
