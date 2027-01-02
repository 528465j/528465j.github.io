// What the assistant does with a question, for any way of setting it up: what it reads, exactly what it is told,
// and the fingerprint that its recorded answer is kept under.
import type { Doc } from "./extract.ts";
import { OLD_PAGES, PAGES, QUESTIONS, WORDS, chunks, cut, inside, lay, search, type Hit, type Page, type Span, type Way } from "./model.ts";
import asked from "./questions.json" with { type: "json" };
import numbers from "./numbers.json" with { type: "json" };

/** Everything that can be tuned, and everything a visitor can break on purpose. */
export interface Setting extends Way {
  /** Which of the three sets of rules it is given. */
  rules: 0 | 1 | 2;
  /** The guide that was missing has been written. */
  grown: 0 | 1;
  /** It is asked with no chunks at all. */
  alone: 0 | 1;
  /** The line with the answer is covered up in every chunk. */
  covered: 0 | 1;
}
/** What the three rounds of tuning came to. */
export const BEST: Setting = { length: 60, share: 20, k: 3, by: "meaning", other: 1, old: 0, rules: 2, grown: 0, alone: 0, covered: 0 };

/** The rounds, and what was tried in each. Every round starts from what the one before kept. */
export const ROUNDS: { name: string; of: "chunks" | "retrieval" | "prompt"; tried: Partial<Setting>[] }[] = [
  { name: "Chunks", of: "chunks", tried: [{ length: 30, share: 0 }, { length: 60, share: 0 }, { length: 60, share: 20 }] },
  { name: "Retrieval", of: "retrieval", tried: [{ k: 1 }, { k: 3 }, { k: 5 }] },
  { name: "Prompt", of: "prompt", tried: [{ rules: 0 }, { rules: 1 }, { rules: 2 }] },
];
/** Where the tuning began. */
export const FIRST: Setting = { ...BEST, length: 30, share: 0, k: 1, rules: 0 };
/** One setting of one round, with what the rounds before it had kept. */
export function trial(round: number, i: number): Setting {
  const kept: Partial<Setting>[] = [{ length: BEST.length, share: BEST.share }, { k: BEST.k }];
  return { ...Object.assign({}, FIRST, ...kept.slice(0, round)), ...ROUNDS[round].tried[i] };
}

/** The guide that nobody had written, until the log showed that it was missing. */
export const MISSING: Doc = asked.missing as Doc;
/** What a good answer to the last question says once it is there. */
export const FOUND: string = asked.missing.good;
const more = MISSING.text.split(" ").length;
export const NEW_PAGE: Page = lay([MISSING], WORDS.length)[0];

export interface Shelf {
  pages: Page[];
  words: string[];
  chunks: Span[];
}
const shelves = new Map<string, Shelf>();
/** The guides as they are cut for a setting. Last year's come after this year's, and the one written later comes last of all. */
export function shelf(s: Pick<Setting, "length" | "share" | "old" | "grown">): Shelf {
  const key = `${s.length} ${s.share} ${s.old} ${s.grown}`;
  if (!shelves.has(key))
    shelves.set(key, {
      pages: [...PAGES, ...(s.old ? OLD_PAGES : []), ...(s.grown ? [NEW_PAGE] : [])],
      words: s.grown ? [...WORDS, ...NEW_PAGE.words] : WORDS,
      chunks: [...chunks(s), ...(s.grown ? cut(NEW_PAGE.at, s.length, s.share) : [])],
    });
  return shelves.get(key)!;
}
export const pageAt = (lib: Shelf, chunk: number): Page => lib.pages.find((p) => inside(lib.chunks[chunk][0], p.at))!;

/** How many numbers the embedding model gives each chunk. */
export const WIDE = numbers.wide;
function rows(text: string): Int8Array[] {
  const all = Int8Array.from(atob(text), (c) => c.charCodeAt(0));
  return Array.from({ length: all.length / WIDE }, (_, i) => all.subarray(i * WIDE, (i + 1) * WIDE));
}
/** The vectors of the 42 chunks, with the guide that was missing as one more. */
export const VECTORS = rows(numbers.chunks);
const questions = rows(numbers.questions);
/** The vector of a question. */
export const asking = (q: number, other: 0 | 1): Int8Array => questions[other * QUESTIONS.length + q];
/** Cosine similarity. 1 points the same way, and 0 has nothing in common. */
export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let [ab, aa, bb] = [0, 0, 0];
  for (let i = 0; i < a.length; i++) [ab, aa, bb] = [ab + a[i] * b[i], aa + a[i] * a[i], bb + b[i] * b[i]];
  return ab / Math.sqrt(aa * bb);
}
export const angle = (close: number): number => (Math.acos(Math.max(-1, Math.min(1, close))) * 180) / Math.PI;

/** How close every chunk is to a question, best first. The demonstration at the top compares the vectors themselves, as the page runs. */
export const closest = (q: number, other: 0 | 1, grown: 0 | 1 = 0): Hit[] =>
  VECTORS.slice(0, grown ? undefined : -1)
    .map((v, chunk) => ({ chunk, score: cosine(asking(q, other), v) }))
    .sort((a, b) => b.score - a.score);
/** The chunks it gets to read for a question, best first. */
export function reads(s: Setting, q: number): Hit[] {
  if (s.alone) return [];
  const stored = s.length === BEST.length && s.share === BEST.share && s.by === "meaning" && !s.old;
  return (stored ? closest(q, s.other, s.grown) : search(s, q)).slice(0, s.k);
}

/** Where the answer is, this year's and last year's. The last question has one only once its guide is written. */
export function answers(s: Pick<Setting, "old" | "grown">, q: number): { now?: Span; old?: Span } {
  const { answer, old } = QUESTIONS[q];
  return { now: answer ?? (s.grown ? [WORDS.length, WORDS.length + more - 1] : undefined), old: s.old ? old : undefined };
}
/** How much of the answer is in what it reads. */
export function caught(s: Setting, q: number): "whole" | "part" | "none" {
  const { now } = answers(s, q);
  if (!now || s.covered) return "none";
  const read = reads(s, q).map((h) => shelf(s).chunks[h.chunk]);
  let n = 0;
  for (let w = now[0]; w <= now[1]; w++) n += +read.some((c) => inside(w, c));
  return n === now[1] - now[0] + 1 ? "whole" : n ? "part" : "none";
}

export const RULES: readonly string[][] = [
  ["You help the staff of a phone company’s stores. Use the chunks below to answer the question in one or two sentences."],
  [
    "You help the staff of a phone company’s stores.",
    "Answer only from the chunks below. Don’t guess, and don’t invent a price.",
    "If the chunks don’t hold the answer, say only: I can’t find that in our documents.",
    "Keep it to one or two short sentences of plain Australian English.",
  ],
  [
    "You help the staff of a phone company’s stores. They ask in everyday words, with a customer waiting, so go by what they mean.",
    "Answer from the chunks below and from nothing else. In one or two short sentences, say what the rule means for this customer, with the price or the steps, and any exception. If the rule says no, say no and why.",
    "If none of the chunks covers the question, say only: I can’t find that in our documents.",
    "Write plain Australian English, with no dashes, no lists and no bold.",
  ],
];
/** What it is told when it has nothing to read. */
export const ALONE = ["You help the staff of a phone company’s stores. Answer in one or two short sentences, with the price or the steps.", "Write plain Australian English, with no dashes, no lists and no bold."];

export const question = (s: Pick<Setting, "other">, q: number): string => QUESTIONS[q][s.other ? "other" : "ask"];
/** A chunk as the model reads it: dots where the guide goes on, and where a line is covered up. */
export function told(s: Setting, q: number, chunk: number): { name: string; text: string } {
  const lib = shelf(s);
  const [a, b] = lib.chunks[chunk];
  const page = pageAt(lib, chunk);
  const hidden = s.covered ? answers(s, q).now : undefined;
  const words: string[] = a > page.at[0] ? ["…"] : [];
  for (let w = a; w <= b; w++) {
    if (!hidden || !inside(w, hidden)) words.push(lib.words[w]);
    else if (words.at(-1) !== "…") words.push("…");
  }
  if (b < page.at[1] && words.at(-1) !== "…") words.push("…");
  return { name: page.title, text: words.join(" ") };
}
export interface Prompt {
  system: string;
  user: string;
}
export function prompt(s: Setting, q: number): Prompt {
  const list = reads(s, q).map((h, i) => {
    const { name, text } = told(s, q, h.chunk);
    return `Chunk ${i + 1}, from the guide “${name}”:\n${text}\n\n`;
  });
  return { system: (s.alone ? ALONE : RULES[s.rules]).join("\n"), user: `${s.alone ? "" : list.join("") || "No chunk matched.\n\n"}Question: ${question(s, q)}` };
}

/** A short fingerprint of an exact prompt. Each recorded answer is kept under it, so no answer can stand under a prompt it wasn't written for. */
export function fingerprint({ system, user }: Prompt): string {
  let h = 0x811c9dc5;
  for (const c of `${system}\n\n${user}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return (h >>> 0).toString(36);
}

/** What a visitor can do to the answer in front of them. In all of these the model's chances for each word were kept too. */
export const SHOWN: Partial<Setting>[] = [{}, { other: 0 }, { covered: 1 }, { alone: 1 }, { covered: 1, other: 0 }, { alone: 1, other: 0 }, { grown: 1 }, { grown: 1, other: 0 }];
/** Everything that the page can show an answer for, the ones in front first. */
export function* looks(): Generator<{ s: Setting; q: number; shown: boolean }> {
  const all = [...QUESTIONS.keys()];
  for (const x of SHOWN) for (const q of all) if (!x.covered || QUESTIONS[q].answer) yield { s: { ...BEST, ...x }, q, shown: true };
  for (const [round, { tried }] of ROUNDS.entries()) for (const i of tried.keys()) for (const q of all) yield { s: trial(round, i), q, shown: false };
  for (const x of [{ old: 1 }, { share: 0 }] as Partial<Setting>[]) for (const q of all) yield { s: { ...BEST, ...x }, q, shown: false };
}
