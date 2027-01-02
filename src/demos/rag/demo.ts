import { DONE, opens, type Running } from "../lib/run.ts";
import { guide } from "../lib/side.ts";
import type { BaseState, Demo, Step } from "../lib/types.ts";
import type { PlaceId } from "./extract.ts";
import type { Way } from "./model.ts";
import { SCENES, beside, pictures, rail } from "./run.ts";
import * as search from "./search.ts";

export interface State extends BaseState, Running, Way {
  part: "run" | "search";

  // The run
  /** The question from the counter, and whether it is asked in the guides' own words. */
  need: number;
  formal: 0 | 1;
  /** The source that is open. Empty shows all four. */
  look: "" | PlaceId;
  /** Last year's guides were left in. */
  keepOld: 0 | 1;
  /** The guide that is being cut, and the blob that is open, by number. Below 0 follows the question. */
  page: number;
  blob: number;
  /** The chunks repeat nothing. */
  bare: 0 | 1;
  /** Matched by keyword. */
  byWord: 0 | 1;
  /** The line with the answer is covered, or no chunks are sent at all. */
  mode: "" | "covered" | "alone";
  /** The word of the answer whose choices are on show. Below 0 is the one that tells the most. */
  word: number;
  /** The setting on show in the tuning, by number. Below 0 is the last one kept. */
  trial: number;
  /** The line of the log that is open. Below 0 is the one that nobody could answer. */
  one: number;
  /** Whether each answer helped, as the visitor said. */
  votes: Record<string, 1 | -1 | 0>;

  /** The question in the test of the search. */
  q: number;
}

/** What stays as a visitor set it from one stage to the next. Anything they broke is put right when they move on. */
const KEPT = { need: 0, formal: 0, votes: {} } satisfies Partial<State>;
const BROKEN = { look: "", keepOld: 0, page: -1, blob: -1, bare: 0, byWord: 0, mode: "", word: -1, trial: -1, one: -1 } satisfies Partial<State>;
/** How a run from the start begins. */
export const FRESH: Partial<State> = { ...KEPT, ...BROKEN };
const initial: State = { step: 0, chip: "length", ask: 0, part: "run", scene: 1, beat: DONE, auto: false, held: false, ...KEPT, ...BROKEN, ...search.start };
const choices = Object.keys(KEPT) as (keyof State)[];
const tests = Object.keys(search.start) as (keyof State)[];

/** A step for each stage. Its words are the ones beside its picture. */
const stages: Step<State>[] = SCENES.map((x, i) => ({
  title: x.title,
  // Asked for each time a stage opens, because a visitor can turn motion off at any moment
  set: { part: "run", scene: i + 1, get beat() { return opens(); } },
  keep: [...choices, ...tests],
  text: (s) => x.words(s).join(" "),
}));

export const demo: Demo<State> = {
  id: "rag",
  initial,
  flies: true,
  label: "A made-up phone company.",
  data: "Its guides and questions were written for this page. The matching (all-MiniLM-L6-v2) and the answers (gpt-oss-20b) are recordings of two open models. The one I built ran on Azure OpenAI, inside Telstra.",
  tableName: "Every question, and the guides",
  paper: 164,
  parts: [
    { id: "run", name: "Watch it work", title: "Watch it work, from old sources to a tuned answer", lede: "A customer is flying to Bali tomorrow. Follow the answer out of four crowded sources, through Blob containers and a vector database, to Azure OpenAI and the reviews that make it better.", how: "It takes about two minutes. Press a stage to go straight to it, or ask something else.", top: true },
    { id: "search", name: "Test the search", title: "Now test the search", lede: "The answer can only be as good as the chunks behind it. So how to cut them is settled by a test: twelve questions with known answers.", how: "Drag the blue bar, change the question, or break it yourself." },
  ],
  view(s, size) {
    return {
      parts: {
        "run-over": rail(s),
        run: pictures(s),
        "run-side": s.ask && s.part === "run" ? guide(demo, s, "h3") : beside(s),
        "search-over": search.over(s),
        search: search.board(s, size),
        "search-side": search.beside(demo, s),
      },
    };
  },
  pull: (_s, _handle, value) => search.pullTo(value),
  steps: [...stages, ...search.steps.map((x) => ({ ...x, keep: [...choices, "scene" as const, "beat" as const] }))],
  breaks: [],
  questions: [
    {
      q: "Who built AskTelstra?",
      a: "Others did. I replicated it inside Telstra, refined my version, and talked it through with the data scientist behind the original.",
      set: { part: "run" },
    },
    ...search.questions,
  ],
};
