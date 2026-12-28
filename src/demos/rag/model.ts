// A made-up library's staff handbook, cut into passages, and what an assistant gets to read for each question.
// scripts/embed-handbook.py scored every passage against every question once. Matching by keyword runs live.
import handbook from "./handbook.json" with { type: "json" };
import saved from "./scores.json" with { type: "json" };

/** The first and last of a run of words, counted from 0. */
export type Span = readonly [first: number, last: number];
export interface Page {
  title: string;
  /** Its title and its text, as words. */
  words: string[];
  at: Span;
}

const said = (page: { title: string; text: string }): string[] => `${page.title}. ${page.text}`.split(" ");
function lay(list: { title: string; text: string }[], from: number): Page[] {
  let first = from;
  return list.map((page) => {
    const words = said(page);
    first += words.length;
    return { title: page.title, words, at: [first - words.length, first - 1] };
  });
}
export const PAGES = lay(handbook.pages, 0);
/** How many words the handbook has. Last year's pages, when they're left in, come after it. */
export const SIZE = PAGES.at(-1)!.at[1] + 1;
export const OLD_PAGES = lay(handbook.old, SIZE);
export const WORDS = [...PAGES, ...OLD_PAGES].flatMap((p) => p.words);

/** Where a run of words sits in a set of pages. */
function find(answer: string, pages: Page[]): Span {
  const run = answer.split(" ");
  const first = pages[0].at[0];
  for (let i = first; i <= pages.at(-1)!.at[1] - run.length + 1; i++) if (run.every((w, k) => WORDS[i + k] === w)) return [i, i + run.length - 1];
  throw new Error(`The handbook doesn’t say: ${answer}`);
}
export interface Question {
  /** Asked in the handbook's words, and in other words. */
  ask: string;
  other: string;
  /** Where the answer is. The last question has none. */
  answer?: Span;
  /** Where last year's answer is, if it was different. */
  old?: Span;
}
export const QUESTIONS: Question[] = handbook.questions.map((q: { ask: string; other: string; answer?: string; old?: string }) => ({
  ask: q.ask,
  other: q.other,
  answer: q.answer ? find(q.answer, PAGES) : undefined,
  old: q.old ? find(q.old, OLD_PAGES) : undefined,
}));
/** The questions with a known answer. These are the test. */
export const TESTS = QUESTIONS.filter((q) => q.answer).length;

export const LENGTHS = Array.from({ length: 19 }, (_, i) => 20 + 10 * i);
export type Share = 0 | 10 | 20;

export interface Way {
  /** Words in a passage, and the share of them that the next passage repeats, in percent. */
  length: number;
  share: Share;
  /** How many passages the assistant gets to read. */
  k: number;
  by: "meaning" | "words";
  other: 0 | 1;
  /** On when last year's pages were left in. */
  old: 0 | 1;
}

/** Passages of one length. Each repeats the end of the one before. */
export function cut([first, last]: Span, length: number, share: number): Span[] {
  const step = length - Math.round((length * share) / 100);
  const list: Span[] = [];
  for (let at = first; ; at += step) {
    list.push([at, Math.min(at + length - 1, last)]);
    if (at + length > last) return list;
  }
}
const cuts = new Map<string, Span[]>();
export function passages({ length, share, old }: Pick<Way, "length" | "share" | "old">): Span[] {
  const key = `${length} ${share} ${old}`;
  if (!cuts.has(key)) cuts.set(key, [...cut([0, SIZE - 1], length, share), ...(old ? cut([SIZE, WORDS.length - 1], length, share) : [])]);
  return cuts.get(key)!;
}

const bytes = new Map(saved.cuts.map((c) => [`${c.length} ${c.share}`, Uint8Array.from(atob(c.scores), (x) => x.charCodeAt(0))]));
/** How close each passage is to a question in meaning, from the embedding model. 1 means the same direction. */
function byMeaning(way: Way, q: number): number[] {
  const all = bytes.get(`${way.length} ${way.share}`)!;
  const wide = all.length / (2 * QUESTIONS.length);
  const row = (way.other * QUESTIONS.length + q) * wide;
  return Array.from({ length: passages(way).length }, (_, i) => all[row + i] / 255);
}

const SMALL = new Set("a an and any anyone are as at be by can did do does for from get had has have he her here his how i if in is it its long many me much my no not of off on or our out she so somebody someone that the their them then there they this to up us want was we what when where which who whose will with would you your".split(" "));
/** A word as keyword search sees it: small letters, no plural, and nothing for words too common to help. */
export function term(word: string): string {
  const w = word.toLowerCase().replace(/[’']s\b/g, "").replace(/[’']/g, "").replace(/[^a-z0-9$]/g, "");
  const one = w.length > 4 && w.endsWith("ies") ? w.slice(0, -3) + "y" : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
  return SMALL.has(w) || SMALL.has(one) ? "" : one;
}
export const TERMS = WORDS.map(term);
export const terms = (text: string): string[] => [...new Set(text.split(/\s+/).map(term))].filter(Boolean);

/** BM25, the usual way to search by keyword. Every passage is the same length, so its length correction is left out. */
export function byWords(question: string[], list: readonly Span[]): number[] {
  const scores = Array<number>(list.length).fill(0);
  for (const t of question) {
    const times = list.map(([a, b]) => TERMS.slice(a, b + 1).filter((x) => x === t).length);
    const holds = times.filter(Boolean).length;
    const rare = Math.log(1 + (list.length - holds + 0.5) / (holds + 0.5));
    times.forEach((n, i) => (scores[i] += (rare * n * 2.2) / (n + 1.2)));
  }
  return scores;
}

export function scoresFor(way: Way, q: number): number[] {
  const { ask, other } = QUESTIONS[q];
  return way.by === "meaning" ? byMeaning(way, q) : byWords(terms(way.other ? other : ask), passages(way));
}

/** Passages in the order they match, best first. In a tie, the earlier one. One that matches nothing is left out. */
export const ranked = (scores: readonly number[]): number[] => scores.map((_, i) => i).filter((i) => scores[i] > 0).sort((a, b) => scores[b] - scores[a] || a - b);

const inside = (word: number, [a, b]: Span): boolean => word >= a && word <= b;
export const span = ([a, b]: Span): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export interface Outcome {
  /** The passages the assistant reads, best first. */
  read: number[];
  best: number;
  /** How many of the answer's words are in them. */
  found: number;
  /** The place of the first passage holding any of the answer, counted from 1. Null when none that matches does. */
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
  const list = passages(way);
  const scores = scoresFor(way, q);
  const order = ranked(scores);
  const read = order.slice(0, way.k);
  const { answer, old } = QUESTIONS[q];
  const placeOf = (s: Span | undefined): number | null => {
    const i = s ? order.findIndex((p) => list[p][0] <= s[1] && list[p][1] >= s[0]) : -1;
    return i < 0 ? null : i + 1;
  };
  const found = answer ? span(answer).filter((w) => read.some((p) => inside(w, list[p]))).length : 0;
  const [place, oldPlace] = [placeOf(answer), way.old ? placeOf(old) : null];
  const late = oldPlace !== null && oldPlace <= way.k && (place === null || oldPlace < place);
  const kind = !answer ? "absent" : late ? "old" : found === answer[1] - answer[0] + 1 ? "whole" : found ? "part" : "none";
  const result: Outcome = { read, best: scores[order[0]] ?? 0, found, place, oldPlace, kind };
  outcomes.set(key, result);
  return result;
}

/** How each test question went. */
export const results = (way: Way): Outcome[] => Array.from({ length: TESTS }, (_, q) => outcome(way, q));
export const hits = (way: Way): number => results(way).filter((r) => r.kind === "whole").length;
/** The rule: the shortest passages that still put the whole answer to every test question in front of the assistant. */
export const shortest = (way: Way): number | null => LENGTHS.find((length) => hits({ ...way, length }) === TESTS) ?? null;

export const pageOf = (word: number): Page => [...PAGES, ...OLD_PAGES].find((p) => inside(word, p.at))!;
