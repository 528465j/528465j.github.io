import { chip, esc, num, pct } from "../lib/html.ts";
import type { Tape, Tick } from "../lib/tape.ts";
import type { BaseState, Demo, Size } from "../lib/types.ts";
import { bars, map } from "./chart.ts";
import { LENGTHS, PAGES, QUESTIONS, SIZE, TESTS, WORDS, hits, outcome, pageOf, passages, results, shortest, type Outcome, type Share, type Span, type Way } from "./model.ts";

export interface State extends BaseState, Way {
  /** The question on show. The last one isn't in the handbook. */
  q: number;
}

const BEST = 60;
/** “Can I tell someone what a member has borrowed?” Its answer has an exception. */
const TELL = 10;
const PRICE = 3;
const STAMPS = TESTS;
const start = { length: BEST, share: 20 as Share, k: 3, by: "meaning" as const, other: 0 as const, old: 0 as const, q: TELL };
const initial: State = { step: 0, chip: "length", ask: 0, ...start };

const SAID: Record<number, string> = { 1: "one", 2: "two", 3: "three", 5: "five" };
/** The most the assistant can be given to read: its passages at their longest. */
export const most = (way: Way): number => passages(way).map(([a, b]) => b - a + 1).sort((a, b) => b - a).slice(0, way.k).reduce((a, b) => a + b, 0);
const place = (n: number): string => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

function say(s: State, n: number): string {
  const words = most(s);
  const all = s.old ? WORDS.length : SIZE;
  return (
    `Cut the handbook${s.old ? " and last year’s pages" : ""} into passages of ${chip("length", `${s.length} words`, s.chip)} and read the best ${SAID[s.k]}${s.by === "words" ? " by keyword" : ""}, ` +
    `at most ${chip("read", `${num(words)} words`, s.chip)} of ${num(all)}${words > all ? " with the repeats" : ""}. ${chip("found", `${n} of ${TESTS}`, s.chip)} questions${s.other ? " in other words" : ""} get their whole answer.`
  );
}

function work(s: State): string {
  const line = (words: string): string => `<span data-k="w">${words}</span>`;
  if (s.chip === "found") {
    const all = results(s);
    const of = (kind: Outcome["kind"]): number => all.filter((r) => r.kind === kind).length;
    return line(`Answered in full: ${of("whole")}. In part: ${of("part")}. Not at all: ${of("none")}.${s.old ? ` Last year’s rule first: ${of("old")}.` : ""} An answer counts only if every word of it is read.`);
  }
  if (s.chip === "read") return line(`${s.k === 1 ? "One passage" : `${SAID[s.k][0].toUpperCase()}${SAID[s.k].slice(1)} passages`} of ${s.length} words. That is ${pct(most(s) / SIZE, 0)} of the handbook for every question, and every word costs time and money.`);
  const least = shortest(s);
  const shared = Math.round((s.length * s.share) / 100);
  return line(
    `${passages(s).length} passages. ${shared ? `Each repeats the last ${shared} words of the one before.` : "None of them repeats any of the one before."} ` +
      (least === null ? `No length answers all ${TESTS} in full.` : least === s.length ? `No shorter passage answers all ${TESTS} in full.` : `The shortest that answers all ${TESTS} in full is ${least} words.`),
  );
}

const FROM = 10;
const at = (length: number): number => (length - FROM) / 200;
const ticks: Tick[] = LENGTHS.map((v) => (v % 50 === 0 ? { at: at(v), size: "l", label: String(v), thin: v === 150 && "label" } : v === 20 ? { at: at(v), size: "m", label: "20" } : { at: at(v), size: "s" }));

function tape(s: State, size: Size): Tape {
  // Shorter bars on a shared screen and on paper.
  const lift = size.present || size.h < 250 ? 92 : 116;
  return {
    ticks,
    lift,
    pins: bars(s, lift, at),
    handles: [{ key: "length", at: at(s.length), flag: `${s.length} words`, name: "Words in a passage", value: s.length, min: LENGTHS[0], max: LENGTHS.at(-1)!, step: 10 }],
  };
}

/** An answer in the handbook's own words, with the part the assistant never reads struck out. */
function quote([first, last]: Span, s: State, read: number[]): string {
  const list = passages(s);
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
  const many = passages(s).length;
  const all = s.k === 1 ? "Only the best one is read" : `Only the best ${SAID[s.k]} are read`;
  if (!answer) return { a: "The handbook doesn’t say.", from: r.read.length ? `The best passage still scores ${r.best.toFixed(2)}, and the assistant still gets ${s.k === 1 ? "it" : `the best ${SAID[s.k]}`} to read.` : "No passage shares a keyword with this question." };
  const page = `<b>${pageOf(answer[0]).title}</b>`;
  if (r.kind === "old") return { a: quote(old!, s, r.read), from: `Last year’s rule, from an old copy of ${page}. It came ${place(r.oldPlace!)}. This year’s came ${r.place ? place(r.place) : "nowhere"}.` };
  if (!r.place) return { a: quote(answer, s, r.read), from: `From ${page}, which shares no keyword with the question.` };
  const came = `which came ${place(r.place)} of ${many} passages`;
  if (r.kind === "whole") return { a: quote(answer, s, r.read), from: `From ${page}, ${came}.` };
  if (r.kind === "part") return { a: quote(answer, s, r.read), from: `From ${page}. The struck-out words are in no passage that the assistant reads.` };
  return { a: quote(answer, s, r.read), from: `From ${page}, ${came}. ${all}.` };
}

const asks = (s: State, q = s.q): string => QUESTIONS[q][s.other ? "other" : "ask"];

function sheet(s: State, r: Outcome, size: Size): string {
  const { a, from } = reply(s, r);
  return (
    `<div class="asked" data-k="asked"><div class="asked__words" data-k="words"><p class="asked__q" data-k="q">${asks(s)}</p>` +
    `<p class="asked__a" data-k="a">${a}</p><p class="asked__from" data-k="from">${from}</p></div><div class="asked__map" data-k="map">${map(s, s.q, size)}</div></div>`
  );
}

function words(s: State, n: number): { title: string; text: string[] } {
  const least = shortest(s);
  const wrong = TESTS - n;
  if (s.q === STAMPS) {
    const found = results(s).filter((r) => r.kind === "whole");
    const low = Math.min(...found.map((r) => r.best));
    const best = outcome(s, STAMPS).best;
    return {
      title: "It isn’t in there",
      text: [
        best > low ? `Its best passage scores ${best.toFixed(2)}. A question that gets its whole answer scores only ${low.toFixed(2)}. So a score can’t tell you that an answer is missing.` : "The search always returns its best passages, even when none of them has the answer.",
        "The prompt has to say it: answer from these passages, or say you can’t find it.",
      ],
    };
  }
  if (s.old) {
    const late = results(s).filter((r) => r.kind === "old").length;
    return { title: "The old rule still matches", text: [`${late} of ${TESTS} questions now get last year’s rule first. The match can’t tell which is out of date.`, "So clean first: one copy of each page, with a date and an owner."] };
  }
  if (s.by === "words") {
    const other = hits({ ...s, by: "meaning" });
    return s.other
      ? { title: "Keywords need the right words", text: [`Keywords answer ${n} of ${TESTS} in full. “Husband” and “wife” aren’t in the handbook.`, `Matching by meaning answers ${other}.`] }
      : { title: "Fine, if you know the words", text: [`Asked in the handbook’s own words, keywords answer ${n} of ${TESTS} in full. Matching by meaning answers ${other}.`, "New staff don’t know the handbook’s words yet. Ask in other words and watch."] };
  }
  if (least === null) return { title: "No length finds them all", text: [`At ${s.length} words, ${n} of ${TESTS} questions get their whole answer. No other length gets all ${TESTS} either.`, "Give the assistant more passages to read, or let each one repeat more of the last."] };
  if (s.length === least) {
    const bare = shortest({ ...s, share: 0 });
    return {
      title: "The shortest that works",
      text: ["Any shorter, and a question loses part of its answer. Any longer, and the assistant reads more than it needs.", s.share && bare && bare > least ? `Without the repeated words, it would take ${bare}.` : "This is how I’d choose the length: by testing it."],
    };
  }
  if (!s.share && s.length < least) {
    const shared = shortest({ ...s, share: 20 });
    return { title: "A cut through a rule", text: ["Passages no longer repeat the end of the one before. A rule that sits across a cut is split, and half of it can go missing.", `It now takes ${least} words to answer all ${TESTS} in full.${shared && shared < least ? ` Repeating 20% brings that down to ${shared}.` : ""}`] };
  }
  if (s.length < least) return { title: "Too short", text: [`${wrong} of ${TESTS} ${wrong === 1 ? "questions loses part of its answer" : "questions lose some or all of their answer"}. A short passage can’t hold a rule and its exception.`, `${least} words is the shortest that finds them all.`] };
  if (!wrong) return { title: "It works, and reads more", text: [`${least} words does the same job. At ${s.length}, the assistant reads up to ${num(most(s))} words for every question, not ${num(most({ ...s, length: least }))}.`, "More to read costs more, and gives it more to get wrong."] };
  return { title: "Longer isn’t safer", text: [`${wrong === 1 ? "One question misses" : `${wrong} questions miss`} out here. The cuts land in new places, and a long passage mixes several subjects.`, `${least} words finds all ${TESTS}.`] };
}

const pick = (name: string, value: string | number, list: [string | number, string][]): string =>
  `<select data-bind="${name}">${list.map(([v, label]) => `<option value="${v}"${v === value ? " selected" : ""}>${label}</option>`).join("")}</select>`;
const options = (s: State, present: boolean): string =>
  `<label data-k="q">Question ${pick("q", s.q, QUESTIONS.map((_, q) => [q, asks(s, q)]))}</label>` +
  `<label data-k="other">Asked in ${pick("other", s.other, [[0, "handbook words"], [1, "other words"]])}</label>` +
  `<label data-k="by">Match by ${pick("by", s.by, [["meaning", "meaning"], ["words", "keyword"]])}</label>` +
  `<label data-k="k">Read the best ${pick("k", s.k, [1, 2, 3, 5].map((k) => [k, String(k)]))}</label>` +
  // A button does the same while presenting, where there is room for one row.
  (present ? "" : `<label data-k="share">Repeat ${pick("share", s.share, [[0, "nothing"], [10, "10%"], [20, "20%"]])}</label>`);

const RESULT: Record<Outcome["kind"], string> = { whole: "In full", part: "In part", none: "No", old: "Last year’s rule first", absent: "Not in the handbook" };
function table(s: State): string {
  const rows = QUESTIONS.map((question, q) => {
    const r = outcome(s, q);
    return `<tr${q === s.q ? ' class="on"' : ""}><th scope="row">${asks(s, q)}</th><td>${RESULT[r.kind]}</td><td>${question.answer ? pageOf(question.answer[0]).title : ""}</td><td class="n">${r.place ?? ""}</td><td class="n">${r.best ? r.best.toFixed(2) : ""}</td></tr>`;
  });
  return (
    `<thead><tr><th scope="col">Question</th><th scope="col">Answered</th><th scope="col">Page</th><th scope="col" class="n">Its place</th><th scope="col" class="n">Best score</th></tr></thead><tbody>${rows.join("")}</tbody>` +
    `<tbody><tr><th scope="rowgroup" colspan="5">The handbook</th></tr>${PAGES.map((p) => `<tr><th scope="row">${p.title}</th><td colspan="4">${p.words.join(" ").slice(p.title.length + 2)}</td></tr>`).join("")}</tbody>`
  );
}

export const demo: Demo<State> = {
  id: "rag",
  initial,
  data: "A made-up library, its handbook and its questions. An open embedding model, all-MiniLM-L6-v2, scored the passages once, and this page replays the scores. No language model runs here: the words in quotes are the handbook’s own.",
  tableName: "Every question, and the handbook",
  paper: 164,
  view(s, size) {
    const n = hits(s);
    const r = outcome(s, s.q);
    const { answer } = QUESTIONS[s.q];
    return {
      say: say(s, n),
      work: work(s),
      tape: tape(s, size),
      sheet: sheet(s, r, size),
      key:
        `<span><i class="k-word"></i>A word</span><span><i class="k-word k-read"></i>One the assistant reads</span>` +
        (answer ? `<span><i class="k-word k-answer"></i>The answer</span>${r.kind === "whole" || (r.kind === "old" && r.found === answer[1] - answer[0] + 1) ? "" : `<span><i class="k-lost"></i>The answer, not read</span>`}` : "") +
        `<span><i class="k-cut"></i>A cut</span>`,
      opts: options(s, size.present),
      table: table(s),
      ...words(s, n),
    };
  },
  pull: (_s, _handle, value) => ({ length: 10 * Math.round(value / 10) }),
  steps: [
    {
      title: "Big pieces find everything",
      set: { ...start, length: 200, chip: "read" },
      text: (s) => `This is a library’s staff handbook: ${PAGES.length} pages, with a bar for each of its ${num(SIZE)} words. Cut into 200s, it answers all ${hits(s)} test questions. But for each one the assistant reads up to ${num(most(s))} words, most of them about something else.`,
    },
    {
      title: "Small pieces lose the exception",
      set: { ...start, length: 30, chip: "found" },
      text: () => "Cut into 30s, there is far less to read. But this answer stops after “The one”. The exception for a child’s parent is lost, so the assistant would get it wrong.",
    },
    {
      title: "Find the shortest that works",
      set: { ...start, chip: "length" },
      text: (s) => `At ${BEST} words, every test question gets its whole answer, and the assistant reads ${num(most(s))} words, not ${num(most({ ...s, length: 200 }))}. That is how I’d choose the length: by testing it.`,
    },
    {
      title: "Repeat a little",
      set: { ...start, share: 0, chip: "length" },
      text: (s) => `A cut can land in the middle of a rule. So each passage repeats the last ${Math.round((BEST * start.share) / 100)} words of the one before. Take that away, as here, and the shortest length that works goes from ${BEST} words to ${shortest(s)}.`,
    },
    {
      title: "Now ask the way people talk",
      set: { ...start, other: 1, chip: "found" },
      text: (s) => `This question shares no word with its answer. Matching by meaning still finds it, and answers ${hits(s)} of ${TESTS} in full. Matching by keyword answers ${hits({ ...s, by: "words" })}. That is what the embeddings are for.`,
    },
  ],
  breaks: [
    { id: "bare", label: "Repeat nothing", set: { share: 0, chip: "length" } },
    { id: "old", label: "Add old pages", set: { old: 1, q: PRICE, chip: "found" } },
    { id: "words", label: "Use keywords", set: { by: "words", other: 1, chip: "found" } },
  ],
  questions: [
    { q: "How do you know it works?", a: "I’d test the search before the writing. Each test question has a known answer, so I can count how often all of it is in what the assistant reads. If it isn’t there, no prompt can fix it.", set: { ...start, chip: "found" } },
    { q: "How do you stop it making things up?", a: "Not with a score. The handbook never mentions stamps, yet its best passage beats one that holds an answer. So tell the model to answer from these passages or say it can’t, and log each miss. That shows which page to write.", set: { ...start, q: STAMPS, chip: "found" } },
    { q: "Is keyword search enough?", a: "Often, for codes and product names. Not for questions in people’s own words, as this run shows. I’d run both and merge the two lists, which Azure AI Search calls hybrid search.", set: { ...start, by: "words", other: 1, chip: "found" } },
    { q: "What about out-of-date pages?", a: "I’d fix those first. Here last year’s pages were left in, and the old price comes out on top. The match can’t tell old from new, so keep one copy of each page, with a date and an owner.", set: { ...start, old: 1, q: PRICE, chip: "found" } },
  ],
};
