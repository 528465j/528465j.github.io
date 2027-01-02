// What the language model wrote. scripts/record-answers.mjs asked it once for every prompt that this page can show.
// Nothing is written here while the page runs.
import saved from "./answers.json" with { type: "json" };
import { FOUND, fingerprint, pageAt, prompt, reads, shelf, type Setting } from "./assistant.ts";
import { QUESTIONS, terms } from "./model.ts";

type Said = [question: number, text: string, close?: number];
const all = saved.said as unknown as Record<string, Said>;
const entry = (s: Setting, q: number): Said | undefined => all[fingerprint(prompt(s, q))];
/** The answer, word for word. */
export const said = (s: Setting, q: number): string => entry(s, q)?.[1] ?? "";
/** The answer that a person checked. The last question has a better one once its guide is written. */
export const checked = (s: Setting, q: number): string => (s.grown && !QUESTIONS[q].answer ? FOUND : QUESTIONS[q].good);
/** How close the two are, as cosine similarity. scripts/embed-guides.py measured it. */
export const close = (s: Setting, q: number): number => entry(s, q)?.[2] ?? 0;
/** What an answer scores that is the checked one in every word but its price. */
export const ROUGH: number = saved.slip;

/** It said that it can’t find the answer. */
export const nothing = (s: Setting, q: number): boolean => /can’t find that/i.test(said(s, q));
/** The facts that each answer has to have from its guide, and the ones that it can’t, in the order of the questions. */
const FACTS: [has: RegExp[], not?: RegExp][] = [
  [[/\$12\b/], /\$(8|10)\b/],
  [[/\$199\b/], /(isn’t|not|doesn’t) cover/],
  [[/^no\b|can’t/i, /faulty/], /\$90\b/],
  [[/^(no|only)\b/i, /authoris|been added to/]],
  [[/pause/, /six months/]],
  [[/^yes\b|\$50\b/i]],
  [[/(own|official) app\b/]],
  [[/(old|home) line|stop the move|shouldn’t switch/, /alarm company (has tested|confirms)/]],
  [[/\block\b/i, /extension 7/]],
  [[/60 seconds|a minute/, /technician/]],
  [[/not cancel|keep (the|their) (number|service)/]],
  [[/\$100\b/]],
];
export type Mark = "Right" | "Partly right" | "Wrong" | "Not found" | "A guess";
/** What an answer is worth, whatever its words are like. No guide answers the last question until somebody writes one, so the right answer is to say so. */
export function mark(s: Setting, q: number): Mark {
  const [has, not] = FACTS[q] ?? [s.grown ? [/^no\b/i] : []];
  const own = said(s, q);
  if (nothing(s, q)) return has.length ? "Not found" : "Right";
  if (!has.length) return "A guess";
  const many = not?.test(own) ? 0 : has.filter((fact) => fact.test(own)).length;
  return many === has.length ? "Right" : many ? "Partly right" : "Wrong";
}
export const right = (s: Setting, q: number): boolean => mark(s, q) === "Right";

/** The guide to name under an answer: the one whose chunks share the most words with it. The app works that out, and never asks the model. */
export function cited(s: Setting, q: number): string | undefined {
  const lib = shelf(s);
  const own = terms(said(s, q));
  const words = new Map<string, Set<string>>();
  for (const { chunk } of reads(s, q)) {
    const { title } = pageAt(lib, chunk);
    const [a, b] = lib.chunks[chunk];
    words.set(title, new Set([...(words.get(title) ?? []), ...terms(lib.words.slice(a, b + 1).join(" "))]));
  }
  let [best, most] = [undefined as string | undefined, 0];
  for (const [title, all] of words) {
    const many = own.filter((w) => all.has(w)).length;
    if (many > most) [best, most] = [title, many];
  }
  return best;
}

/** One word of an answer, or a mark between two of them, with the chance that the model gave it. */
export interface Piece {
  text: string;
  /** In percent. Nothing else had as much as one percent where others is empty. */
  chance: number;
  others: { text: string; chance: number }[];
}
type Choice = Piece["others"][number];
/** What it weighed up, with the same text only once, and the likeliest first. */
function weighed(text: string, choices: Choice[]): Piece {
  const sums = new Map<string, number>();
  for (const c of choices) sums.set(c.text, (sums.get(c.text) ?? 0) + c.chance);
  const others = [...sums].filter(([t, chance]) => t !== text && Math.round(chance) > 0).sort((a, b) => b[1] - a[1]);
  return { text, chance: Math.min(100, Math.round(sums.get(text)!)), others: others.slice(0, 3).map(([t, chance]) => ({ text: t, chance: Math.round(chance) })) };
}
const chances = saved.next as unknown as Record<string, (string | [string, number, ...(string | number)[]])[]>;
const GOES_ON = /^[\p{L}\p{N}]/u;
/** An answer as it was written, word by word. The model writes some words in parts, such as “B” and “ali” or “$” and “12”. Here those are one choice, and each of its chances is the product of the parts’. */
export function pieces(s: Setting, q: number): Piece[] {
  const all: Piece[] = [];
  for (const x of chances[fingerprint(prompt(s, q))] ?? []) {
    const [text, chance, ...rest] = typeof x === "string" ? ([x, 100] as [string, number]) : x;
    const choices: Choice[] = [{ text, chance }, ...rest.flatMap((other, i) => (i % 2 ? [] : [{ text: String(other), chance: +rest[i + 1] }]))];
    const last = all.at(-1);
    if (!last || !/(^ |[\p{L}\p{N}$])$/u.test(last.text) || !GOES_ON.test(text)) {
      all.push(weighed(text, choices));
      continue;
    }
    // Where another choice doesn’t go on with the word, the word would have ended there
    const on = choices.map((c) => ({ text: last.text + (GOES_ON.test(c.text) ? c.text : ""), chance: (last.chance * c.chance) / 100 }));
    all[all.length - 1] = weighed(last.text + text, [...on, ...last.others]);
  }
  return all;
}
