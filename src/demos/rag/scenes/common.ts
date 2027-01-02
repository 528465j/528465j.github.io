// What the eight stages have in common.
import { esc, patch } from "../../lib/html.ts";
import { STILL, cls, set, type Running } from "../../lib/run.ts";
import type { State } from "../demo.ts";
import { KEPT, OLD, type Doc } from "../extract.ts";
import { BEST, answers, question, type Setting } from "../assistant.ts";
import { QUESTIONS, WORDS, pageOf } from "../model.ts";

export interface Scene {
  /** Its name on the way above the picture. */
  stop: string;
  title: string;
  /** What it came to, under its name once it has run. */
  tally: (s: State) => string;
  /** How long each beat is held, in milliseconds. The last one is the pause before the next stage. */
  beats: number[];
  /** What this step was in the one built at Telstra, and what it is on this page. */
  mine: string;
  copy: (s: State) => string;
  words: (s: State) => string[];
  /** The beat on which each of those paragraphs joins the picture. */
  when: number[];
  /** What a visitor can change here. */
  tries?: (s: State, beat: number) => string;
  draw: (s: State, beat: number) => string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 2026-11-03 becomes 3 Nov 2026 */
export const day = (iso: string): string => `${+iso.slice(8)}\u00a0${MONTHS[+iso.slice(5, 7) - 1]}\u00a0${iso.slice(0, 4)}`;
const SAID = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen"];
export const few = (n: number): string => SAID[n] ?? String(n);
export const big = (text: string): string => text[0].toUpperCase() + text.slice(1);
export const list = (words: string[], last = "and"): string => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} ${last} ${words.at(-1)}`);

/** The setting that the run shows: the one the tuning kept, in the visitor's choice of words. */
export const setting = (s: Pick<State, "formal">, more: Partial<Setting> = {}): Setting => ({ ...BEST, other: s.formal ? 0 : 1, ...more });
export const asks = (s: State): string => esc(question(setting(s), s.need));
/** The question as it was asked at the counter, on one line. It goes with the visitor from one stage to the next. */
export const asked = (s: State, name = "Asked at the counter"): string => `<p class="asked" data-k="asked"><small>${name}</small> <b class="${cls(asks(s).length > 80 && "is-long")}" data-fly="q" data-rigid>${asks(s)}</b></p>`;

/** The guide that holds the answer, and the words that say it. The last question has neither. */
export function rule(need: number): { title: string; text: string } | undefined {
  const { now } = answers({ old: 0, grown: 0 }, need);
  return now && { title: pageOf(now[0]).title, text: WORDS.slice(now[0], now[1] + 1).join(" ") };
}
/** Sentence by sentence. */
export const sentences = (text: string): string[] => text.split(/(?<=[.?])\s+(?=[A-Z])/);
/** A text with the sentences of a rule picked out. */
export function marked(text: string, lines: string[]): string {
  let all = esc(text);
  for (const line of lines) for (const form of [esc(line), esc(line.replaceAll("’", "'"))]) all = all.replace(form, `<mark>${form}</mark>`);
  return all.replaceAll("</mark> <mark>", " ");
}

/** A chunk by its number, from the cut to the answer. */
export const tile = (i: number, look = "", more = "", tag = "b"): string => `<${tag} class="${cls("bit", look)}" data-k="c${i}" data-fly="c:${i}" style="--i:${i}"${more}>${i + 1}</${tag}>`;
/** The guides in the order of their chunks. */
export const guideOf = (title: string, old = false): Doc => (old ? OLD : KEPT).find((d) => d.title === title)!;

/** A list to choose from. In a picture, the same things can be pressed. */
export function choose(bind: keyof State, label: string, value: number, all: { value: number; name: string }[], also: Partial<State> = {}): string {
  const options = all.map((x) => `<option value="${x.value}"${x.value === value ? " selected" : ""}>${esc(x.name)}</option>`);
  return `<label class="choose" data-k="choose-${bind}"><span>${label}</span><select data-bind="${bind}" data-with="${patch({ ...STILL, ...also })}">${options.join("")}</select></label>`;
}
/** Something in a picture that can be pressed. The list beside the picture does the same, for a keyboard and for a thumb. */
export const quick = (s: Running, change: Partial<State>): string => (s.whole ? "" : ` ${set<State>(change)}`);
/** All the questions, in the visitor's choice of words. */
export const questions = (s: State, label: string, also: Partial<State> = {}): string => choose("need", label, s.need, QUESTIONS.map((q, value) => ({ value, name: s.formal ? q.ask : q.other })), also);
