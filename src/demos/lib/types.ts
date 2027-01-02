import type { Tape } from "./tape.ts";

/** Every demo's state carries these. The rest is up to the demo. */
export interface BaseState {
  /** 0 is free exploration. The guided steps count from 1. */
  step: number;
  /** The number in the sentence whose working is open. */
  chip: string;
  /** The panel question on show. 0 is none. */
  ask: number;
  /** The part on show while presenting, on a page that has several. */
  part?: string;
}

export interface Size {
  /** The chart, in pixels. */
  w: number;
  h: number;
  /** The size of the chart's words, in pixels. */
  text: number;
  /** The length of the tape, in pixels. */
  track: number;
  present: boolean;
}

/** Everything one state looks like. Plain strings, so the build can draw the page before any script runs. */
export interface View {
  say?: string;
  work?: string;
  tape?: Tape;
  sheet?: string;
  key?: string;
  /** Heading and paragraphs beside the sheet when no guided step is open. */
  title?: string;
  text?: string[];
  opts?: string;
  /** The chart as a table, for anyone who would rather read it. */
  table?: string;
  /** On a page with several parts, the contents of each named place. */
  parts?: Record<string, string>;
}

/** One part of a longer demo. Its place in the page is its id. */
export interface Part {
  id: string;
  /** The word in the bar that moves between parts. */
  name: string;
  title: string;
  lede: string;
  /** What to press. It is no use on paper, so it is left off there. */
  how?: string;
  /** Its steps bring the controls to the top of the screen, and not its title. */
  top?: boolean;
}

export interface Step<S> {
  title: string;
  set: Partial<S>;
  /** What the visitor has chosen that stays as they left it. Everything else starts afresh. */
  keep?: (keyof S)[];
  /** Written from the live result, so the words can never disagree with the chart. */
  text: (state: S) => string;
}

export interface Break<S> {
  id: string;
  label: string;
  set: Partial<S>;
}

export interface Question<S> {
  q: string;
  a: string;
  /** Optional: put the demo in the state that shows the answer. */
  set?: Partial<S>;
}

export interface Demo<S extends BaseState = any> {
  /** Short name used in interview links: /present/?show=ga4,cloud */
  id: string;
  initial: S;
  /** Says whether the data is made up. Starts the line under the demo. */
  label?: string;
  /** What the sample data is, in a few words. */
  data: string;
  /** Names the table version of the chart. */
  tableName?: string;
  /** A demo that takes more than one sheet. Its state then has a “part”, the one on show while presenting. */
  parts?: Part[];
  /** The chart's height on paper, where the usual one leaves the words too little room. */
  paper?: number;
  /** Anything with a data-fly name glides from one picture to the next. */
  flies?: boolean;
  view: (state: S, size: Size) => View;
  /** The tape moved. Returns the change it makes. */
  pull: (state: S, handle: string, value: number) => Partial<S>;
  steps: Step<S>[];
  /** A heading for the buttons below, where “Try to break it” would be the wrong tone. */
  breaksTitle?: string;
  breaks: Break<S>[];
  questions: Question<S>[];
}
