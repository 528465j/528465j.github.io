import { count } from "../lib/html.ts";
import { guide } from "../lib/side.ts";
import type { BaseState, Demo, Step } from "../lib/types.ts";
import { beside as nextTo, table } from "./ledgers.ts";
import { LINE, LOW, PLANTED, RUNS, pullTo, split, type RunName } from "./model.ts";
import { DONE, SCENES, beside, money, opens, pictures, rail, type Paper } from "./run.ts";
import type { FileName } from "./trace.ts";

export interface State extends BaseState {
  part: "run" | "ledgers";
  /** The page as it is built holds every stage. A script then keeps one. */
  whole?: boolean;

  // One run, stage by stage
  /** The stage on show, from 1. */
  scene: number;
  /** How far its picture has got. */
  beat: number;
  /** Go on to the next stage without being asked. */
  auto: boolean;
  /** Stopped by the visitor, part of the way through. */
  held: boolean;
  /** One digit of the ledger is changed. */
  nudge: boolean;
  /** Whose column names are on show, whether a model is attached, and the name whose reason is open. */
  file: FileName;
  bare: boolean;
  name: string;
  /** The names the visitor has approved. */
  ok: string[];
  /** One amount has a letter in it. */
  garble: boolean;
  /** The check on show. Empty follows the run. */
  check: string;
  /** The report that is open. */
  paper: Paper;
  who: "a" | "b";

  // The two ledgers
  /** The materiality line, in dollars. */
  line: number;
  run: RunName;
  /** The mistake whose evidence is open. */
  open: string;
}

const initial: State = {
  step: 0, chip: "over", ask: 0, part: "run",
  scene: 1, beat: DONE, auto: false, held: false, nudge: false, file: "gl", bare: false, name: "", ok: [], garble: false, check: "", paper: "register", who: "a",
  line: LINE, run: "asis", open: "",
};

/** A step for each stage. Its words are the ones beside its picture. */
const stages: Step<State>[] = SCENES.map((x, i) => ({
  title: x.title,
  // Asked for each time a stage opens, because a visitor can turn motion off at any moment
  set: { part: "run", scene: i + 1, get beat() { return opens(); } },
  text: (s) => x.words(s, DONE).join(" "),
}));

export const demo: Demo<State> = {
  id: "vergence",
  initial,
  flies: true,
  label: "Synthetic data.",
  data: "One made-up company, with five errors planted on purpose. The differences, and the words about them, are output from the public code.",
  parts: [
    { id: "run", name: "One run", title: "Watch one run, start to finish", lede: "Two files go in. Seven stages later, every place they disagree is found, sized and explained. This is a real run of the public code, recorded and played back.", how: "It takes a little over a minute, and stops once for you. Press a stage to go straight to it.", top: true },
    { id: "ledgers", name: "The two ledgers", title: "Now test what it found", lede: "The errors were planted, so the right answer was known before the code ran.", how: "Press a row to read what Vergence wrote, drag the line, or break a ledger yourself." },
  ],
  view(s) {
    const run = RUNS[s.run];
    const { over, main } = table(s, run);
    return {
      parts: {
        "run-over": rail(s),
        run: pictures(s),
        "run-side": s.ask && s.part === "run" ? guide(demo, s, "h3") : beside(s),
        "ledgers-over": over,
        ledgers: main,
        "ledgers-side": nextTo(demo, s, run),
      },
    };
  },
  pull: (s, _handle, value) => ({ line: pullTo(s.line, Math.round(value)), chip: s.chip === "n" ? "over" : s.chip }),
  steps: [
    ...stages,
    {
      title: "Five errors, planted on purpose",
      set: { part: "ledgers" },
      text: () => "One made-up company, over one year. Each error is known, so there is something to mark the code against.",
    },
    {
      title: "Find every gap, and size it",
      set: { part: "ledgers", chip: "n" },
      text: (s) => `${PLANTED.length} errors show up as ${RUNS[s.run].found.length} differences, because each check reports what it sees. Nothing is merged, netted off or fixed.`,
    },
    {
      title: "One mistake, three alarms",
      set: { part: "ledgers", chip: "n", open: "D2" },
      text: () => "One line was copied, and three checks noticed. Deleting the copy would silence all three, so Vergence reports it and leaves it where it is.",
    },
    {
      title: "Draw the line",
      set: { part: "ledgers", line: 50_000 },
      text: (s) => {
        const { above: up, below } = split(RUNS[s.run], s.line);
        return `At ${money(s.line)}, only ${count(up.length, "difference")} is material. The other ${below.length} are still on the list, with a size and a reason.`;
      },
    },
    {
      title: "Try a mistake that balances",
      set: { part: "ledgers", run: "journal" },
      text: () => "Copy a whole journal and its debits still equal its credits, so the journal check stays quiet. The duplicate check and the trial balance both catch it.",
    },
  ],
  breaks: [],
  questions: [
    { q: "Who sets the line?", a: "The people who own the judgement. It sits in a settings file for each client, not in the code.", set: { part: "ledgers", chip: "line", run: "asis", line: LINE, open: "" } },
    {
      q: "Where does a language model fit?",
      a: "In one place: proposing what a column means, after an exact match and a synonym match have both failed. A person approves it. Everything after that is arithmetic.",
      set: { part: "run", scene: 2, beat: DONE, file: "gl", bare: false, name: "", auto: false },
    },
    { q: "Why is money never a floating-point number?", a: "Rounding in binary makes sub-cent differences that look exactly like real ones. Every amount here is an exact decimal.", set: { part: "ledgers", chip: "over", run: "asis", line: LOW, open: "" } },
    {
      q: "What would you change first?",
      a: "The approval step. Once a person approves one column for a provider, later proposals above the confidence mark go through without waiting. That favours speed over control.",
      set: { part: "run", scene: 3, beat: DONE, ok: [], auto: false },
    },
  ],
};
