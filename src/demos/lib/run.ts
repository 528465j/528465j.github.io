// What every run has in common. A run is a demonstration told in stages, each with a picture that builds up in beats.
// With no script, on paper, or with motion turned off, every picture is drawn finished.
import { moves } from "./fly.ts";
import { patch } from "./html.ts";

/** What a demo's state carries while it has a run on show. */
export interface Running {
  /** The page as it is built holds every stage. A script then keeps one. */
  whole?: boolean;
  /** The stage on show, from 1. */
  scene: number;
  /** How far its picture has got. */
  beat: number;
  /** Go on to the next stage without being asked. */
  auto: boolean;
  /** Stopped by the visitor, part of the way through. */
  held: boolean;
}

/** The beat of a picture that is finished, or that was never played. */
export const DONE = 99;
/** The beat a stage opens on: the first one where things may move, and otherwise the finished picture. */
export const opens = (): number => (typeof matchMedia === "function" && moves() ? 0 : DONE);
/** The beat to play a picture again from, once a visitor has changed what it shows. */
export const again = (beat: number): number => (opens() ? DONE : beat);

/** Marks one thing in a group, so it can arrive a moment after the one before it. */
export const nth = (i: number): string => `style="--i:${i}"`;
export const cls = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(" ");

/** A change a visitor makes stops the run from moving on by itself. */
export const STILL = { auto: false, held: false, beat: DONE } satisfies Partial<Running>;
/** A change a visitor makes in a picture. */
export const set = <S extends Running>(change: Partial<S>): string => `data-set="${patch({ ...STILL, ...change })}"`;
/** Part of a picture that can be pressed. The page as it is built has no script yet, so there it is only the picture. */
export const press = (s: Running, look: string, attrs: string, inside: string): string => (s.whole ? `<span class="${look}">${inside}</span>` : `<button type="button" class="${look}" ${attrs}>${inside}</button>`);
/** A button beside the picture that stays down while its setting is on. */
export const pick = <S extends Running>(key: string, label: string, on: boolean, change: Partial<S>): string =>
  `<button type="button" class="btn btn--small" data-k="t-${key}" aria-pressed="${on}" ${set(change)}>${label}</button>`;
export const tries = (label: string, buttons: string): string => `<div class="tries" data-k="tries"><p data-k="tl">${label}</p><div class="tries__row" data-k="tr">${buttons}</div></div>`;
export const button = (key: string, label: string, attrs: string, main = false): string => `<button type="button" class="btn${main ? " btn--main" : ""}" data-k="b-${key}" ${attrs}>${label}</button>`;

/** Starts the run, holds it, or carries on. */
export const playButton = (s: Running, going: boolean, label: string, main: boolean): string =>
  `<button type="button" class="${cls("btn", main && "btn--main", "rail__play needs-js")}" data-k="play" data-play="${going ? "hold" : s.held ? "on" : "start"}"><i class="${going ? "is-going" : ""}" aria-hidden="true"></i>${label}</button>`;
