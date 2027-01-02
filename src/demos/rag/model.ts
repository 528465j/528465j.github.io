// A phone company's guides, cut into chunks, and what the assistant gets to read for each question.
// scripts/embed-guides.py matched every chunk with every question once. Matching by keyword runs live.
import { KEPT, OLD, type Doc } from "./extract.ts";
import asked from "./questions.json" with { type: "json" };
import saved from "./scores.json" with { type: "json" };

/** The first and last of a run of words, counted from 0. */
export type Span = readonly [first: number, last: number];
export interface Page {
  title: string;
  doc: Doc;
  /** Its text, as words. Its title goes in front of every chunk, and isn't counted. */
  words: string[];
  at: Span;
}

export function lay(list: Doc[], from: number): Page[] {
  let first = from;
  return list.map((doc) => {
    const words = doc.text.split(" ");
    first += words.length;
    return { title: doc.title, doc, words, at: [first - words.length, first - 1] };
  });
}
export const PAGES = lay(KEPT, 0);
/** How many words the guides have. Last year's, when they're left in, come after them. */
export const SIZE = PAGES.at(-1)!.at[1] + 1;
export const OLD_PAGES = lay(OLD, SIZE);
export const WORDS = [...PAGES, ...OLD_PAGES].flatMap((p) => p.words);

/** Where a run of words sits in a set of pages. */
function find(answer: string, pages: Page[]): Span {
  const run = answer.split(" ");
  for (const { words, at } of pages) for (let i = 0; i + run.length <= words.length; i++) if (run.every((w, k) => words[i + k] === w)) return [at[0] + i, at[0] + i + run.length - 1];
  throw new Error(`The guides don’t say: ${answer}`);
}
export interface Question {
  /** Asked in the guides' words, and the way people ask at the counter. */
  ask: string;
  other: string;
  /** Where the answer is. The last question has none. */
  answer?: Span;
  /** Where last year's answer is, if it was different. */
  old?: Span;
  /** What a good answer says, checked by a person. */
  good: string;
}
export const QUESTIONS: Question[] = asked.questions.map((q: { ask: string; other: string; answer?: string; old?: string; good: string }) => ({
  ask: q.ask,
  other: q.other,
  answer: q.answer ? find(q.answer, PAGES) : undefined,
  old: q.old ? find(q.old, OLD_PAGES) : undefined,
  good: q.good,
}));
/** The questions with a known answer. These are the test. */
export const TESTS = QUESTIONS.filter((q) => q.answer).length;

export const LENGTHS = Array.from({ length: 14 }, (_, i) => 20 + 10 * i);
export type Share = 0 | 10 | 20;

export interface Way {
  /** Words in a chunk, and the share of them that the next chunk repeats, in percent. */
  length: number;
  share: Share;
  /** How many chunks the assistant gets to read. */
  k: number;
  by: "meaning" | "words";
  other: 0 | 1;
  /** On when last year's guides were left in. */
  old: 0 | 1;
}

/** A page cut into chunks of one length. Each repeats the end of the one before. */
export function cut([first, last]: Span, length: number, share: number): Span[] {
  const step = length - Math.round((length * share) / 100);
  const list: Span[] = [];
  for (let at = first; ; at += step) {
    list.push([at, Math.min(at + length - 1, last)]);
    if (at + length > last) return list;
  }
}
const cuts = new Map<string, Span[]>();
/** Every page is cut on its own, so no chunk runs from one subject into the next. */
export function chunks({ length, share, old }: Pick<Way, "length" | "share" | "old">): Span[] {
  const key = `${length} ${share} ${old}`;
  if (!cuts.has(key)) cuts.set(key, [...PAGES, ...(old ? OLD_PAGES : [])].flatMap((p) => cut(p.at, length, share)));
  return cuts.get(key)!;
}

const SMALL = new Set("a an and any anyone are as at be by can did do does for from get got had has have he her hers here his how i if in is it its long many me much my no not now of off on only or our out she so somebody someone that the their them then there they this to up us want was we what when where which who whose will with would you your".split(" "));
/** A word as keyword search sees it: small letters, no plural, and nothing for words too common to help. */
export function term(word: string): string {
  const w = word.toLowerCase().replace(/[’'](s|re|ve|ll|d)\b/g, "").replace(/[’']/g, "").replace(/[^a-z0-9$]/g, "");
  const one = w.length > 4 && w.endsWith("ies") ? w.slice(0, -3) + "y" : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
  return SMALL.has(w) || SMALL.has(one) ? "" : one;
}
export const TERMS = WORDS.map(term);
export const terms = (text: string): string[] => [...new Set(text.split(/\s+/).map(term))].filter(Boolean);

/** BM25, the usual way to search by keyword, over chunks given as terms. They are close to one length, so its length correction is left out. */
export function byWords(question: string[], list: readonly string[][]): number[] {
  const scores = Array<number>(list.length).fill(0);
  for (const t of question) {
    const times = list.map((chunk) => chunk.filter((x) => x === t).length);
    const holds = times.filter(Boolean).length;
    const rare = Math.log(1 + (list.length - holds + 0.5) / (holds + 0.5));
    times.forEach((n, i) => (scores[i] += (rare * n * 2.2) / (n + 1.2)));
  }
  return scores;
}

export interface Hit {
  chunk: number;
  score: number;
}
const DEPTH = saved.depth;
const best = new Map(saved.cuts.map((c) => [`${c.length} ${c.share}`, Uint8Array.from(atob(c.best), (x) => x.charCodeAt(0))]));
/** The chunks that come closest to a question in meaning, best first, from the embedding model. 1 means the same direction. */
function byMeaning({ length, share, other, old }: Way, q: number): Hit[] {
  const all = best.get(`${length} ${share}`)!;
  const now = chunks({ length, share, old: 0 }).length;
  const row = (other * QUESTIONS.length + q) * DEPTH * 3;
  // A byte for the chunk, and two for its score
  return Array.from({ length: DEPTH }, (_, i) => row + 3 * i)
    .map((at) => ({ chunk: all[at], score: (all[at + 1] * 256 + all[at + 2]) / 65535 }))
    .filter((h) => old || h.chunk < now);
}
/** What a search finds for a question, best first. In a tie, the earlier chunk. One that matches nothing is left out. */
export function search(way: Way, q: number): Hit[] {
  if (way.by === "meaning") return byMeaning(way, q);
  const { ask, other } = QUESTIONS[q];
  return byWords(terms(way.other ? other : ask), chunks(way).map(([a, b]) => [...terms(pageOf(a).title), ...TERMS.slice(a, b + 1)]))
    .map((score, chunk) => ({ chunk, score }))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score || a.chunk - b.chunk);
}

export const inside = (word: number, [a, b]: Span): boolean => word >= a && word <= b;
export const span = ([a, b]: Span): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export interface Outcome {
  /** The chunks the assistant reads, best first. */
  read: number[];
  best: number;
  /** How many of the answer's words are in them. */
  found: number;
  /** The place of the first chunk holding any of the answer, counted from 1. Null when none that was found does. */
  place: number | null;
  /** The same for last year's answer. */
  oldPlace: number | null;
  /** All of the answer, some, none, last year's rule first, or a question with no answer. */
  kind: "whole" | "part" | "none" | "old" | "absent";
}

const outcomes = new Map<string, Outcome>();
export function outcome(way: Way, q: number): Outcome {
  const key = `${way.length} ${way.share} ${way.k} ${way.by} ${way.other} ${way.old} ${q}`;
  if (outcomes.has(key)) return outcomes.get(key)!;
  const list = chunks(way);
  const order = search(way, q);
  const read = order.slice(0, way.k).map((h) => h.chunk);
  const { answer, old } = QUESTIONS[q];
  const placeOf = (s: Span | undefined): number | null => {
    const i = s ? order.findIndex((h) => list[h.chunk][0] <= s[1] && list[h.chunk][1] >= s[0]) : -1;
    return i < 0 ? null : i + 1;
  };
  const found = answer ? span(answer).filter((w) => read.some((p) => inside(w, list[p]))).length : 0;
  const [place, oldPlace] = [placeOf(answer), way.old ? placeOf(old) : null];
  const late = oldPlace !== null && oldPlace <= way.k && (place === null || oldPlace < place);
  const kind = !answer ? "absent" : late ? "old" : found === answer[1] - answer[0] + 1 ? "whole" : found ? "part" : "none";
  const result: Outcome = { read, best: order[0]?.score ?? 0, found, place, oldPlace, kind };
  outcomes.set(key, result);
  return result;
}

/** How each test question went. */
export const results = (way: Way): Outcome[] => Array.from({ length: TESTS }, (_, q) => outcome(way, q));
export const hits = (way: Way): number => results(way).filter((r) => r.kind === "whole").length;
/** The rule: the shortest chunks that still put the whole answer to every test question in front of the assistant. */
export const shortest = (way: Way): number | null => LENGTHS.find((length) => hits({ ...way, length }) === TESTS) ?? null;

export const pageOf = (word: number): Page => [...PAGES, ...OLD_PAGES].find((p) => inside(word, p.at))!;
